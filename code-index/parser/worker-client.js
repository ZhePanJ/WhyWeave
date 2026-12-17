// 2026-12-16 pj 创建：主进程侧 Parser Worker 客户端，懒启动、按需传 WASM、请求超时与错误处理
'use strict';

const path = require('node:path');
const { Worker } = require('node:worker_threads');
const { loadRuntimeAssets, readGrammarWasm } = require('../assets/resolver');
const { getAdapter } = require('./adapters');

const DEFAULT_TIMEOUT_MS = 30000;

class ParserWorkerClient {
  /**
   * 创建客户端，保存资源目录与 worker 脚本路径，此时不启动 Worker。
   * 输入：{ assetsDir, workerPath?, timeoutMs? }；输出：客户端实例。
   */
  constructor(options) {
    if (!options || !options.assetsDir) {
      throw new Error('ParserWorkerClient 需要 assetsDir');
    }
    this.assetsDir = options.assetsDir;
    this.workerPath = options.workerPath || path.join(__dirname, 'worker.js');
    this.timeoutMs = options.timeoutMs || DEFAULT_TIMEOUT_MS;
    this.worker = null;
    this.nextId = 1;
    this.pending = new Map();
    this.runtimeAssets = null;
    this.grammarPromises = new Map();
  }

  /**
   * 返回 Worker 是否已启动，供懒启动验证使用。
   * 输入：无；输出：布尔值。
   */
  isStarted() {
    return this.worker !== null;
  }

  /**
   * 解析单个文件文本：校验语言支持、懒启动 Worker、按需加载 grammar 后请求解析。
   * 输入：{ relativePath, language, text }；输出：解析结果（parsed/parse_error/unsupported）。
   */
  async parse(payload) {
    const adapter = getAdapter(payload.language);
    const runtime = this.ensureRuntimeAssets();
    const grammar = runtime.manifest.grammars.find((entry) => entry.language === payload.language);
    if (!adapter || !grammar) {
      return { status: 'unsupported', language: payload.language };
    }
    await this.ensureWorkerReady();
    await this.ensureGrammar(payload.language, grammar);
    return this.request('parse', {
      relativePath: payload.relativePath,
      language: payload.language,
      text: payload.text,
    });
  }

  /**
   * 终止 Worker 并拒绝所有未完成请求，可重复调用。
   * 输入：无；输出：Promise，Worker 结束后完成。
   */
  async terminate() {
    const worker = this.worker;
    this.resetWorker(new Error('Parser Worker 已终止'));
    if (worker) {
      await worker.terminate();
    }
  }

  /**
   * 读取并缓存运行时 manifest 与 WASM 字节。
   * 输入：无；输出：{ manifest, runtimeWasm }。
   */
  ensureRuntimeAssets() {
    if (!this.runtimeAssets) {
      this.runtimeAssets = loadRuntimeAssets(this.assetsDir);
    }
    return this.runtimeAssets;
  }

  /**
   * 懒启动 Worker 并完成运行时初始化，并发调用共享同一 Promise。
   * 输入：无；输出：初始化完成的 Promise。
   */
  ensureWorkerReady() {
    if (this.readyPromise) {
      return this.readyPromise;
    }
    const runtime = this.ensureRuntimeAssets();
    this.worker = new Worker(this.workerPath);
    this.worker.on('message', (message) => this.handleMessage(message));
    this.worker.on('error', (error) => this.resetWorker(error));
    this.worker.on('exit', (code) => {
      if (code !== 0) {
        this.resetWorker(new Error(`Parser Worker 异常退出: ${code}`));
      }
    });
    this.readyPromise = this.request('init', { runtimeWasm: runtime.runtimeWasm }).then(() => undefined);
    return this.readyPromise;
  }

  /**
   * 按语言加载 grammar 并缓存 Promise，保证同语言只加载一次。
   * 输入：语言 ID 与 manifest grammar 条目；输出：加载完成的 Promise。
   */
  ensureGrammar(language, grammar) {
    if (!this.grammarPromises.has(language)) {
      const wasm = readGrammarWasm(this.assetsDir, this.ensureRuntimeAssets().manifest, language);
      this.grammarPromises.set(language, this.request('load-grammar', { language, wasm }));
    }
    return this.grammarPromises.get(language);
  }

  /**
   * 发送请求消息并等待对应响应，超时或 Worker 失败时拒绝。
   * 输入：消息类型与负载；输出：response.result 的 Promise。
   */
  request(type, payload) {
    const worker = this.worker;
    if (!worker) {
      return Promise.reject(new Error('Parser Worker 未启动'));
    }
    const id = this.nextId;
    this.nextId += 1;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`Parser Worker 请求超时: ${type}`));
      }, this.timeoutMs);
      this.pending.set(id, { resolve, reject, timer });
      worker.postMessage({ id, type, ...payload });
    });
  }

  /**
   * 处理 Worker 响应消息，完成或拒绝对应请求。
   * 输入：Worker 回传消息；输出：无。
   */
  handleMessage(message) {
    const entry = this.pending.get(message.id);
    if (!entry) {
      return;
    }
    this.pending.delete(message.id);
    clearTimeout(entry.timer);
    if (message.ok) {
      entry.resolve(message.result === undefined ? { ok: true } : message.result);
    } else {
      entry.reject(new Error(message.error || 'Parser Worker 请求失败'));
    }
  }

  /**
   * 清理 Worker 状态并拒绝全部未完成请求，供错误/退出/终止共用。
   * 输入：触发原因错误；输出：无。
   */
  resetWorker(reason) {
    if (this.worker) {
      this.worker.removeAllListeners();
      this.worker = null;
    }
    this.readyPromise = null;
    this.grammarPromises.clear();
    for (const entry of this.pending.values()) {
      clearTimeout(entry.timer);
      entry.reject(reason);
    }
    this.pending.clear();
  }
}

module.exports = {
  ParserWorkerClient,
  DEFAULT_TIMEOUT_MS,
};
