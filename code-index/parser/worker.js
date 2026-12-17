// 2026-12-16 pj 创建：Parser Worker 入口，接收主进程传入的 WASM 与文本并返回归一化语法事实
'use strict';

const { parentPort } = require('node:worker_threads');
const { Parser, Language } = require('web-tree-sitter');
const { getAdapter } = require('./adapters');

let initialized = false;
const grammars = new Map();
const parsers = new Map();

/**
 * 将结构化克隆传入的 WASM 数据统一转为 Uint8Array。
 * 输入：Buffer/Uint8Array/ArrayBuffer；输出：Uint8Array。
 */
function toUint8Array(value) {
  if (value instanceof Uint8Array) {
    return value;
  }
  return new Uint8Array(value);
}

/**
 * 初始化 web-tree-sitter 运行时，使用主进程传入的运行时 WASM 字节。
 * 输入：{ runtimeWasm }；输出：{ ok: true }。
 */
async function handleInit(message) {
  if (!initialized) {
    await Parser.init({ wasmBinary: toUint8Array(message.runtimeWasm) });
    initialized = true;
  }
  return { ok: true };
}

/**
 * 加载并缓存单个语言 grammar 与 parser，避免重复初始化。
 * 输入：{ language, wasm }；输出：{ ok: true, language }。
 */
async function handleLoadGrammar(message) {
  requireInitialized();
  if (!grammars.has(message.language)) {
    const language = await Language.load(toUint8Array(message.wasm));
    grammars.set(message.language, language);
    const parser = new Parser();
    parser.setLanguage(language);
    parsers.set(message.language, parser);
  }
  return { ok: true, language: message.language };
}

/**
 * 解析单个文件文本并调用语言适配器提取事实；语法树用后释放。
 * 输入：{ relativePath, language, text }；输出：{ ok: true, result }。
 */
function handleParse(message) {
  requireInitialized();
  const adapter = getAdapter(message.language);
  if (!adapter) {
    return { ok: true, result: { status: 'unsupported', language: message.language } };
  }
  const parser = parsers.get(message.language);
  if (!parser) {
    return { ok: true, result: { status: 'unsupported', language: message.language, message: 'grammar 未加载' } };
  }
  const tree = parser.parse(message.text);
  try {
    if (tree.rootNode.hasError) {
      return {
        ok: true,
        result: {
          status: 'parse_error',
          language: message.language,
          message: `语法错误: ${message.relativePath}`,
        },
      };
    }
    const facts = adapter.extractFacts({ text: message.text, rootNode: tree.rootNode });
    return { ok: true, result: { status: 'parsed', language: message.language, facts } };
  } finally {
    tree.delete();
  }
}

/**
 * 要求运行时已初始化，否则抛出明确错误。
 * 输入：无；输出：无，失败抛出异常。
 */
function requireInitialized() {
  if (!initialized) {
    throw new Error('Parser Worker 尚未初始化');
  }
}

/**
 * 分发主线程消息并回传结果或错误，不向主线程暴露异常栈对象。
 * 输入：消息对象；输出：无。
 */
async function dispatch(message) {
  const id = message && message.id;
  try {
    let response;
    if (message.type === 'init') {
      response = await handleInit(message);
    } else if (message.type === 'load-grammar') {
      response = await handleLoadGrammar(message);
    } else if (message.type === 'parse') {
      response = handleParse(message);
    } else {
      throw new Error(`未知 Worker 消息类型: ${message.type}`);
    }
    parentPort.postMessage({ id, ...response });
  } catch (error) {
    parentPort.postMessage({ id, ok: false, error: error.message });
  }
}

if (parentPort) {
  parentPort.on('message', (message) => {
    dispatch(message);
  });
}

module.exports = { handleParse };
