// 创建时间：2026-12-24
// 创建者：pj
// 作用：监听当前项目空间各仓库的文件变化，防抖后通知渲染进程刷新阅读器文件树。

const fs = require('node:fs');
const path = require('node:path');

const READER_WATCH_DEBOUNCE_MS = 250;
const READER_WATCH_IGNORED_NAMES = new Set(['.git']);

// 将 fs.watch 提供的路径规范化为仓库相对 POSIX 路径，非法或穿越路径返回 null。
// 输入：rawPath 原始文件名或路径；输出：规范化相对路径或 null。
function normalizeWatchPath(rawPath) {
  if (typeof rawPath !== 'string') return null;
  let normalized = rawPath.replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\/+/, '');
  normalized = normalized.replace(/\/+$/, '');
  if (!normalized || normalized === '.') return null;
  const segments = normalized.split('/');
  if (segments.some((segment) => !segment || segment === '.' || segment === '..')) return null;
  return normalized;
}

// 判断相对路径是否位于阅读器文件树忽略的目录内，目前仅忽略 .git。
// 输入：relativePath 仓库相对路径；输出：是否忽略。
function isIgnoredWatchPath(relativePath) {
  return relativePath.split('/').some((segment) => READER_WATCH_IGNORED_NAMES.has(segment));
}

class ReaderSpaceWatcher {
  // 初始化监听器，保存变更回调与去抖间隔。
  // 输入：options.onChange 变更批回调、options.debounceMs 去抖毫秒数；输出：无。
  constructor(options = {}) {
    this.onChange = options.onChange;
    this.debounceMs = options.debounceMs ?? READER_WATCH_DEBOUNCE_MS;
    this.watchers = new Map();
    this.roots = new Map();
    this.pendingChanges = new Map();
    this.timer = null;
    this.spaceDirectoryName = null;
  }

  // 启动空间内各仓库的递归监听；无法监听的仓库跳过，由手动刷新与聚焦刷新兜底。
  // 输入：spaceDirectoryName 空间目录名、repositories 仓库数组；输出：无。
  start(spaceDirectoryName, repositories) {
    this.stop();
    this.spaceDirectoryName = spaceDirectoryName;
    const list = Array.isArray(repositories) ? repositories : [];
    list.forEach((repository, repositoryIndex) => {
      const rootPath = typeof repository?.path === 'string' ? repository.path.trim() : '';
      if (!rootPath) return;
      try {
        const watcher = fs.watch(rootPath, { recursive: true }, (_eventType, filename) => {
          this.handleFileEvent(repositoryIndex, filename);
        });
        watcher.on('error', () => this.closeRepositoryWatcher(repositoryIndex));
        this.watchers.set(repositoryIndex, watcher);
        this.roots.set(repositoryIndex, rootPath);
      } catch {
        // 仓库当前不可监听时保持静默，避免影响阅读器打开。
      }
    });
  }

  // 处理单个文件系统事件，规范化路径并加入本次去抖批次。
  // 输入：repositoryIndex 仓库索引、filename fs.watch 文件名；输出：无。
  handleFileEvent(repositoryIndex, filename) {
    if (!this.spaceDirectoryName || typeof filename !== 'string' || !filename) return;
    const rootPath = this.roots.get(repositoryIndex);
    const candidate = rootPath && path.isAbsolute(filename)
      ? path.relative(rootPath, filename)
      : filename;
    const relativePath = normalizeWatchPath(candidate);
    if (!relativePath || isIgnoredWatchPath(relativePath)) return;
    const key = `${repositoryIndex}:${relativePath}`;
    this.pendingChanges.set(key, { repositoryIndex, path: relativePath });
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush(), this.debounceMs);
  }

  // 将去抖批次合并为一次变更事件推送给主进程回调。
  // 输入：无；输出：无。
  flush() {
    this.timer = null;
    const spaceDirectoryName = this.spaceDirectoryName;
    if (!spaceDirectoryName || this.pendingChanges.size === 0) return;
    const changes = [...this.pendingChanges.values()];
    this.pendingChanges.clear();
    try {
      this.onChange?.({ spaceDirectoryName, changes });
    } catch {
      // 推送失败不影响后续文件监听。
    }
  }

  // 关闭并移除指定仓库的监听句柄。
  // 输入：repositoryIndex 仓库索引；输出：无。
  closeRepositoryWatcher(repositoryIndex) {
    const watcher = this.watchers.get(repositoryIndex);
    this.watchers.delete(repositoryIndex);
    this.roots.delete(repositoryIndex);
    if (!watcher) return;
    try {
      watcher.close();
    } catch {
      // 已关闭的句柄无需处理。
    }
  }

  // 停止全部仓库监听并清空未发送的变更批次，用于切换空间或返回欢迎页。
  // 输入：无；输出：无。
  stop() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    for (const repositoryIndex of [...this.watchers.keys()]) {
      this.closeRepositoryWatcher(repositoryIndex);
    }
    this.roots.clear();
    this.pendingChanges.clear();
    this.spaceDirectoryName = null;
  }
}

module.exports = { ReaderSpaceWatcher };
