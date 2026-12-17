// 2026-12-16 pj 创建：仓库文件变化监听、忽略规则协同、去抖合并与非递归平台周期校验
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createIgnoreMatcher } = require('../scan/ignore');

/**
 * 将可能为 Buffer 或带分隔符的监听文件名规范化为 POSIX 相对路径。
 * 输入：原始监听文件名；输出：规范化相对路径或空字符串。
 */
function normalizeWatchPath(rawName) {
  if (rawName === null || rawName === undefined) {
    return '';
  }
  const text = Buffer.isBuffer(rawName) ? rawName.toString('utf8') : String(rawName);
  let normalized = text.replace(/\\/g, '/').replace(/^\.\//, '');
  while (normalized.startsWith('/')) {
    normalized = normalized.slice(1);
  }
  const segments = normalized.split('/').filter(Boolean);
  if (segments.length === 0 || segments.some((segment) => segment === '.' || segment === '..')) {
    return '';
  }
  return segments.join('/');
}

/**
 * 递归收集仓库内可见文件的大小与 mtime 快照，跳过忽略项与符号链接。
 * 输入：根目录、忽略判断器与内部目录遍历函数；输出：Map<relativePath, snapshotKey>。
 */
function collectFileSnapshot(rootPath, shouldIgnore) {
  const snapshot = new Map();
  const visit = (absoluteDir, relativeDir) => {
    let entries;
    try {
      entries = fs.readdirSync(absoluteDir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.isSymbolicLink()) {
        continue;
      }
      const relativePath = relativeDir ? `${relativeDir}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        if (shouldIgnore(relativePath, true)) {
          continue;
        }
        visit(path.join(absoluteDir, entry.name), relativePath);
        continue;
      }
      if (!entry.isFile()) {
        continue;
      }
      if (shouldIgnore(relativePath, false)) {
        continue;
      }
      try {
        const stat = fs.statSync(path.join(absoluteDir, entry.name));
        snapshot.set(relativePath, `${stat.size}:${Math.trunc(stat.mtimeMs)}`);
      } catch {
        // 文件在枚举期间消失时忽略该条，后续校验会补上删除变化。
      }
    }
  };
  visit(rootPath, '');
  return snapshot;
}

class RepositoryWatcher {
  /**
   * 创建仓库监听器，保存忽略判断器、去抖与轮询参数，此时尚未开始监听。
   * 输入：{ rootDir, debounceMs, pollIntervalMs, recursive, shouldIgnore, listIndexedFiles, onChange }；
   * 输出：监听器实例。
   */
  constructor(options = {}) {
    if (!options.rootDir) {
      throw new Error('RepositoryWatcher 需要 rootDir');
    }
    this.rootDir = options.rootDir;
    this.debounceMs = options.debounceMs === undefined ? 200 : options.debounceMs;
    this.pollIntervalMs = options.pollIntervalMs === undefined ? 5000 : options.pollIntervalMs;
    this.allowRecursive = options.recursive !== false;
    this.onChange = typeof options.onChange === 'function' ? options.onChange : null;
    this.listIndexedFiles = typeof options.listIndexedFiles === 'function' ? options.listIndexedFiles : null;
    this.rootPath = null;
    this.shouldIgnore = typeof options.shouldIgnore === 'function' ? options.shouldIgnore : null;
    this.watcher = null;
    this.pollTimer = null;
    this.flushTimer = null;
    this.pending = new Map();
    this.knownPaths = new Set();
    this.snapshot = new Map();
    this.mode = 'idle';
    this.started = false;
    this.stopped = false;
  }

  /**
   * 启动监听：递归可用时使用 fs.watch，否则启动周期快照校验并加载已知索引文件集合。
   * 输入：无；输出：启动完成后的 Promise。
   */
  async start() {
    if (this.started) {
      return;
    }
    this.stopped = false;
    this.started = true;
    this.rootPath = fs.realpathSync(this.rootDir);
    if (!this.shouldIgnore) {
      this.shouldIgnore = createIgnoreMatcher({ rootDir: this.rootPath }).shouldIgnore;
    }
    if (this.listIndexedFiles) {
      const indexed = await this.listIndexedFiles();
      this.knownPaths = new Set((indexed || []).map(normalizeWatchPath).filter(Boolean));
    }
    if (this.allowRecursive) {
      try {
        this.watcher = fs.watch(this.rootPath, { recursive: true }, (eventType, filename) => {
          this.handleFsEvent(eventType, filename);
        });
        this.watcher.on('error', () => {
          if (this.stopped) {
            return;
          }
          this.closeFsWatcher();
          this.startPolling();
        });
        this.mode = 'recursive';
        return;
      } catch {
        this.closeFsWatcher();
      }
    }
    this.startPolling();
  }

  /**
   * 关闭原生 fs.watch 句柄，忽略关闭异常。
   * 输入：无；输出：无。
   */
  closeFsWatcher() {
    if (this.watcher) {
      try {
        this.watcher.close();
      } catch {
        // 已关闭的句柄无需处理。
      }
      this.watcher = null;
    }
  }

  /**
   * 启动周期快照校验，建立首份快照并定时比较新增/修改/删除文件。
   * 输入：无；输出：无。
   */
  startPolling() {
    this.mode = 'polling';
    if (!this.shouldIgnore) {
      this.shouldIgnore = createIgnoreMatcher({ rootDir: this.rootPath }).shouldIgnore;
    }
    this.snapshot = collectFileSnapshot(this.rootPath, this.shouldIgnore);
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
    }
    this.pollTimer = setInterval(() => {
      if (!this.stopped) {
        void this.pollOnce();
      }
    }, this.pollIntervalMs);
    if (typeof this.pollTimer.unref === 'function') {
      this.pollTimer.unref();
    }
  }

  /**
   * 执行一次快照比较并把变化路径加入去抖队列，同时更新快照。
   * 输入：无；输出：本次识别到并进入队列的相对路径数组。
   */
  async pollOnce() {
    if (this.stopped || !this.rootPath) {
      return [];
    }
    const nextSnapshot = collectFileSnapshot(this.rootPath, this.shouldIgnore);
    const queued = [];
    for (const [relativePath, stamp] of nextSnapshot) {
      const previous = this.snapshot.get(relativePath);
      if (previous === undefined || previous !== stamp) {
        if (this.queuePath(relativePath)) {
          queued.push(relativePath);
        }
      }
    }
    for (const relativePath of this.snapshot.keys()) {
      if (!nextSnapshot.has(relativePath)) {
        if (this.queuePath(relativePath)) {
          queued.push(relativePath);
        }
      }
    }
    this.snapshot = nextSnapshot;
    return queued;
  }

  /**
   * 处理 fs.watch 回调，将文件路径规范化为仓库相对路径并放入去抖队列。
   * 输入：事件类型与原始文件名；输出：无。
   */
  handleFsEvent(eventType, filename) {
    if (this.stopped) {
      return;
    }
    const relativePath = normalizeWatchPath(filename);
    if (!relativePath) {
      return;
    }
    let isDirectory = false;
    try {
      const absolutePath = path.join(this.rootPath, relativePath);
      const stat = fs.statSync(absolutePath);
      isDirectory = stat.isDirectory();
      if (!isDirectory && !stat.isFile()) {
        return;
      }
    } catch {
      isDirectory = false;
    }
    if (this.shouldIgnore(relativePath, isDirectory)) {
      return;
    }
    if (isDirectory) {
      return;
    }
    void eventType;
    this.queuePath(relativePath);
  }

  /**
   * 外部显式登记一个仓库相对路径变化，供测试或补漏触发使用；忽略路径不入队。
   * 输入：仓库相对路径字符串；输出：是否进入去抖队列。
   */
  recordPath(rawRelativePath) {
    if (this.stopped) {
      return false;
    }
    const relativePath = normalizeWatchPath(rawRelativePath);
    if (!relativePath) {
      return false;
    }
    if (this.shouldIgnore && this.shouldIgnore(relativePath, false)) {
      return false;
    }
    return this.queuePath(relativePath);
  }

  /**
   * 把非忽略路径加入待处理集合，并重置去抖定时器，合并短时间内的多次事件。
   * 输入：规范化相对路径；输出：是否实际入队。
   */
  queuePath(relativePath) {
    const normalized = normalizeWatchPath(relativePath);
    if (!normalized) {
      return false;
    }
    if (this.shouldIgnore && this.shouldIgnore(normalized, false)) {
      return false;
    }
    this.pending.set(normalized, true);
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
    }
    this.flushTimer = setTimeout(() => {
      this.flushTimer = null;
      void this.flush().catch(() => {});
    }, this.debounceMs);
    if (typeof this.flushTimer.unref === 'function') {
      this.flushTimer.unref();
    }
    return true;
  }

  /**
   * 立即取出待处理路径，结合文件系统状态与已知索引文件集合生成新增/修改/删除变化。
   * 输入：无；输出：去重后的变化对象数组 [{ relativePath, type }]。
   */
  async flush() {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    if (this.stopped || this.pending.size === 0) {
      return [];
    }
    const paths = [...this.pending.keys()].sort();
    this.pending.clear();
    const changes = [];
    for (const relativePath of paths) {
      if (this.shouldIgnore && this.shouldIgnore(relativePath, false)) {
        continue;
      }
      const absolutePath = path.join(this.rootPath, relativePath);
      let stat = null;
      try {
        stat = fs.statSync(absolutePath);
      } catch {
        stat = null;
      }
      if (stat && stat.isDirectory()) {
        continue;
      }
      if (!stat) {
        this.knownPaths.delete(relativePath);
        changes.push({ relativePath, type: 'deleted' });
        continue;
      }
      if (!stat.isFile()) {
        continue;
      }
      const type = this.knownPaths.has(relativePath) ? 'modified' : 'added';
      this.knownPaths.add(relativePath);
      changes.push({ relativePath, type });
    }
    if (changes.length > 0 && this.onChange) {
      await this.onChange(changes);
    }
    return changes;
  }

  /**
   * 返回监听是否处于活动状态，供测试与生命周期检查使用。
   * 输入：无；输出：布尔值。
   */
  isActive() {
    return this.started && !this.stopped;
  }

  /**
   * 停止监听并释放 fs.watch、去抖与轮询定时器，可重复调用。
   * 输入：无；输出：无。
   */
  stop() {
    this.stopped = true;
    this.started = false;
    this.mode = 'idle';
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    this.closeFsWatcher();
    this.pending.clear();
  }
}

module.exports = {
  normalizeWatchPath,
  collectFileSnapshot,
  RepositoryWatcher,
};
