// 2026-12-16 pj 创建：IndexService 仓库索引生命周期、串行任务、缓存目录与查询入口
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {
  canonicalizeRoot,
  deriveRepoId,
  resolveIndexPath,
  openCatalog,
  registerRepository,
  getRepositoryByRoot,
  touchRepositoryAccessed,
  updateRepositoryCache,
} = require('./store/catalog');
const {
  openRepositoryDatabase,
  closeDatabase,
  getIndexState,
} = require('./store/repository');
const {
  computeRepositoryIndexBytes,
  runEviction: runEvictionStore,
  DEFAULT_MAX_TOTAL_BYTES,
  DEFAULT_IDLE_DAYS,
} = require('./store/eviction');
const { scanRepository, buildRuntimeVersionsHash } = require('./scan/scanner');
const { bindRepository, BINDER_VERSION } = require('./binder/binder');
const { RepositoryWatcher } = require('./maintenance/watcher');
const {
  applyIncrementalChanges,
  reconcileRepository: reconcileRepositoryChanges,
} = require('./maintenance/incremental');
const { WorkerPool, DEFAULT_IDLE_TIMEOUT_MS } = require('./maintenance/worker-pool');
const {
  findSymbols,
  getReferenceCounts,
  listFileDeclarations,
  getFileIndexInfo,
  getSymbolReferences,
  queryCallHierarchy,
  queryTypeDependencies,
} = require('./queries');
const { resolveAssetsDir } = require('./assets/resolver');
const { loadManifest } = require('./assets/manifest');
const { ParserWorkerClient } = require('./parser/worker-client');

const DEFAULT_BASE_DIR = path.join('code-index', 'v1');

/**
 * 校验并规范化仓库相对路径，拒绝绝对路径、反斜杠越界、空段与父目录片段。
 * 输入：相对路径字符串；输出：POSIX 风格相对路径。
 */
function normalizeRelativePath(relativePath) {
  if (!relativePath || typeof relativePath !== 'string') {
    throw new Error('缺少仓库相对路径');
  }
  const normalized = relativePath.replace(/\\/g, '/');
  if (normalized.startsWith('/') || /^[A-Za-z]:/.test(normalized)) {
    throw new Error('相对路径不能是绝对路径');
  }
  const segments = normalized.split('/');
  for (const segment of segments) {
    if (!segment || segment === '.' || segment === '..') {
      throw new Error('相对路径包含非法片段');
    }
  }
  return normalized;
}

/**
 * 将 index_state 行与目录记录组装为可序列化状态对象。
 * 输入：目录记录、index_state 行、文件/符号计数与进度；输出：状态对象。
 */
function buildStatus({
  repoId,
  canonicalRoot,
  record,
  state,
  fileCount = 0,
  symbolCount = 0,
  indexed = false,
}) {
  let progress = null;
  if (state && state.progress_json) {
    try {
      progress = JSON.parse(state.progress_json);
    } catch (error) {
      progress = null;
    }
  }
  const syntaxStatus = state ? state.syntax_status : (record && record.cache_state === 'evicted' ? 'evicted' : 'empty');
  return {
    repoId,
    canonicalRoot,
    cacheState: record ? record.cache_state : 'empty',
    indexed: indexed && syntaxStatus !== 'empty' && syntaxStatus !== 'evicted',
    syntaxStatus,
    bindingStatus: state ? state.binding_status : 'empty',
    scanGeneration: state ? Number(state.scan_generation) : 0,
    runtimeVersionsHash: state ? state.runtime_versions_hash : null,
    parserVersion: state ? state.parser_version : null,
    binderVersion: state ? state.binder_version : null,
    truncated: Boolean(state && state.truncated),
    progress,
    lastSuccessAt: state ? state.last_success_at : null,
    errorMessage: state ? state.error_message : null,
    fileCount: Number(fileCount || 0),
    symbolCount: Number(symbolCount || 0),
    indexBytes: record ? Number(record.index_bytes || 0) : 0,
    lastIndexedAt: record ? record.last_indexed_at : null,
  };
}

class IndexService {
  /**
   * 创建索引服务，延迟打开目录库与仓库库，写任务按仓库串行化并配置监听、Worker 池与淘汰参数。
   * 输入：{ baseDir, appPath?, assetsDir?, workerPath?, manifest?, parserClient?, workerPool?, now?,
   *   autoWatch?, watcherDebounceMs?, watcherPollIntervalMs?, watchRecursive?, workerIdleTimeoutMs?,
   *   maxTotalBytes?, idleDays? }；输出：服务实例。
   */
  constructor(options = {}) {
    if (!options.baseDir) {
      throw new Error('IndexService 需要 baseDir');
    }
    this.baseDir = options.baseDir;
    this.appPath = options.appPath || null;
    this.assetsDir = options.assetsDir || (this.appPath ? resolveAssetsDir(this.appPath) : null);
    this.injectedManifest = options.manifest || null;
    this.workerPath = options.workerPath || null;
    this.injectedParserClient = options.parserClient || null;
    this.autoWatch = options.autoWatch !== false;
    this.watcherDebounceMs = options.watcherDebounceMs === undefined ? 200 : options.watcherDebounceMs;
    this.watcherPollIntervalMs = options.watcherPollIntervalMs === undefined ? 5000 : options.watcherPollIntervalMs;
    this.watchRecursive = options.watchRecursive !== false;
    this.maxTotalBytes = options.maxTotalBytes === undefined ? DEFAULT_MAX_TOTAL_BYTES : options.maxTotalBytes;
    this.idleDays = options.idleDays === undefined ? DEFAULT_IDLE_DAYS : options.idleDays;
    this.workerIdleTimeoutMs = options.workerIdleTimeoutMs === undefined
      ? DEFAULT_IDLE_TIMEOUT_MS
      : options.workerIdleTimeoutMs;
    this.now = options.now || (() => Date.now());
    this.workerPool = options.workerPool || (options.parserClient ? null : new WorkerPool({
      createClient: () => {
        if (!this.assetsDir) {
          throw new Error('缺少 Tree-sitter 资源目录，无法创建 Parser Worker');
        }
        return new ParserWorkerClient({
          assetsDir: this.assetsDir,
          workerPath: this.workerPath || undefined,
        });
      },
      idleTimeoutMs: this.workerIdleTimeoutMs,
      now: this.now,
    }));
    this.catalogDb = null;
    this.handles = new Map();
    this.tasks = new Map();
    this.queues = new Map();
    this.watchers = new Map();
    this.reconcileTasks = new Map();
    this.reconciledRepoIds = new Set();
    this.openedRepoIds = new Set();
    this.shuttingDown = false;
  }

  /**
   * 懒打开目录库迁移，返回目录数据库连接。
   * 输入：无；输出：catalog 连接。
   */
  ensureCatalog() {
    if (!this.catalogDb) {
      this.catalogDb = openCatalog(this.baseDir);
    }
    return this.catalogDb;
  }

  /**
   * 按仓库租约获取 Parser Worker 客户端，任务完成后必须调用 release；测试可注入替身。
   * 输入：repo_id；输出：{ client, release }。
   */
  async acquireParserClient(repoId) {
    if (this.injectedParserClient) {
      return { client: this.injectedParserClient, release() {} };
    }
    if (!this.workerPool) {
      throw new Error('当前索引服务未配置 Parser Worker 池');
    }
    const client = await this.workerPool.acquire(repoId);
    let released = false;
    return {
      client,
      release: () => {
        if (released) {
          return;
        }
        released = true;
        this.workerPool.release(repoId);
      },
    };
  }

  /**
   * 加载 grammar manifest，优先使用构造时注入的测试清单。
   * 输入：无；输出：manifest 对象。
   */
  ensureManifest() {
    if (this.injectedManifest) {
      return this.injectedManifest;
    }
    if (!this.assetsDir) {
      throw new Error('缺少 Tree-sitter 资源目录，无法读取 grammar manifest');
    }
    return loadManifest(this.assetsDir);
  }

  /**
   * 打开或复用仓库数据库句柄，记录规范化路径与目录条目。
   * 输入：规范化根路径与是否允许创建；输出：句柄对象或 null。
   */
  ensureHandle(canonicalRoot, { create = true } = {}) {
    const catalog = this.ensureCatalog();
    const repoId = deriveRepoId(canonicalRoot);
    if (this.handles.has(repoId)) {
      return this.handles.get(repoId);
    }
    let record = getRepositoryByRoot(catalog, canonicalRoot);
    if (!record) {
      if (!create) {
        return null;
      }
      record = registerRepository(catalog, this.baseDir, canonicalRoot, this.now());
    }
    const indexPath = resolveIndexPath(this.baseDir, repoId);
    if (!create && !fs.existsSync(indexPath)) {
      return null;
    }
    const db = openRepositoryDatabase(indexPath);
    const handle = {
      repoId,
      canonicalRoot,
      indexPath,
      db,
      record,
    };
    this.handles.set(repoId, handle);
    return handle;
  }

  /**
   * 停止监听、关闭并移除仓库数据库句柄，供淘汰或退出使用。
   * 输入：仓库根路径或 repo_id；输出：是否关闭了存在的句柄。
   */
  closeRepositoryHandle(repoIdOrRoot) {
    let repoId = repoIdOrRoot;
    if (repoIdOrRoot && fs.existsSync(repoIdOrRoot)) {
      try {
        repoId = deriveRepoId(canonicalizeRoot(repoIdOrRoot));
      } catch (error) {
        repoId = repoIdOrRoot;
      }
    } else if (repoIdOrRoot && typeof repoIdOrRoot === 'string' && !/^[0-9a-f]{64}$/.test(repoIdOrRoot)) {
      try {
        repoId = deriveRepoId(canonicalizeRoot(repoIdOrRoot));
      } catch (error) {
        repoId = repoIdOrRoot;
      }
    }
    this.stopWatcher(repoId);
    if (this.workerPool) {
      void this.workerPool.stopRepository(repoId).catch(() => {});
    }
    const handle = this.handles.get(repoId);
    if (!handle) {
      return false;
    }
    closeDatabase(handle.db);
    this.handles.delete(repoId);
    this.openedRepoIds.delete(repoId);
    this.reconciledRepoIds.delete(repoId);
    return true;
  }

  /**
   * 显式打开仓库并刷新 LRU 访问时间，识别已淘汰仓库并重置为空状态以便自动重建。
   * 输入：仓库根路径与可选时间戳；输出：仓库索引状态（淘汰重开时带 wasEvicted 标记）。
   */
  openRepository(rootPath, { now = this.now() } = {}) {
    const canonicalRoot = canonicalizeRoot(rootPath);
    const catalog = this.ensureCatalog();
    const repoId = deriveRepoId(canonicalRoot);
    const existing = getRepositoryByRoot(catalog, canonicalRoot);
    const indexPath = resolveIndexPath(this.baseDir, repoId);
    const wasEvicted = Boolean(existing && (existing.cache_state === 'evicted' || !fs.existsSync(indexPath)));
    registerRepository(catalog, this.baseDir, canonicalRoot, now);
    touchRepositoryAccessed(catalog, repoId, now);
    if (wasEvicted) {
      updateRepositoryCache(catalog, repoId, { cacheState: 'empty', indexBytes: 0 });
    }
    const handle = this.ensureHandle(canonicalRoot, { create: true });
    this.openedRepoIds.add(repoId);
    const status = this.readStatusFromHandle(handle);
    return wasEvicted ? { ...status, wasEvicted: true } : status;
  }

  /**
   * 显式打开仓库并触发后台自动建索引、遗漏校验或淘汰重建，并在索引可读时启动文件监听，返回可供界面立即展示的状态。
   * 输入：仓库根路径与 { now }；输出：状态对象，附 autoIndexStarted、autoRebuildStarted 或 reconcile 摘要。
   */
  async openRepositoryAndSync(rootPath, { now = this.now() } = {}) {
    const status = this.openRepository(rootPath, { now });
    const autoIndex = status.wasEvicted || ['empty', 'error'].includes(status.syntaxStatus);
    if (autoIndex) {
      void this.startIndex(rootPath, { now }).catch(() => {});
      return {
        ...status,
        autoIndexStarted: true,
        ...(status.wasEvicted ? { autoRebuildStarted: true } : {}),
      };
    }
    const indexable = ['ready', 'truncated', 'partial'].includes(status.syntaxStatus);
    if (!indexable) {
      return status;
    }
    let reconcile = null;
    if (!this.reconciledRepoIds.has(status.repoId)) {
      this.reconciledRepoIds.add(status.repoId);
      const result = await this.reconcileRepository(rootPath, { now });
      if (result.status !== 'ready' && result.status !== 'unchanged') {
        this.reconciledRepoIds.delete(status.repoId);
      }
      reconcile = {
        status: result.status,
        changed: Array.isArray(result.changes) ? result.changes.length : 0,
        error: result.error || null,
      };
    }
    const latest = reconcile ? this.getStatus(rootPath) : status;
    if (['ready', 'truncated'].includes(latest.syntaxStatus)) {
      await this.startWatcherForRepository(latest.repoId, latest.canonicalRoot).catch(() => {});
    }
    return reconcile ? { ...latest, reconcile } : latest;
  }

  /**
   * 更新仓库访问时间，仅供关系查询与显式打开使用。
   * 输入：规范化根路径与时间戳；输出：无。
   */
  touchRepository(canonicalRoot, now) {
    const catalog = this.ensureCatalog();
    const repoId = deriveRepoId(canonicalRoot);
    touchRepositoryAccessed(catalog, repoId, now);
  }

  /**
   * 从已打开句柄读取完整状态（不更新访问时间）。
   * 输入：仓库句柄；输出：状态对象。
   */
  readStatusFromHandle(handle) {
    const state = getIndexState(handle.db);
    const fileCount = handle.db.prepare('SELECT COUNT(*) AS count FROM files').get().count;
    const symbolCount = handle.db.prepare('SELECT COUNT(*) AS count FROM symbols').get().count;
    const record = this.ensureCatalog()
      .prepare('SELECT * FROM repository_cache WHERE repo_id = ?')
      .get(handle.repoId);
    const syntaxStatus = state ? state.syntax_status : 'empty';
    return buildStatus({
      repoId: handle.repoId,
      canonicalRoot: handle.canonicalRoot,
      record,
      state,
      fileCount,
      symbolCount,
      indexed: syntaxStatus !== 'empty',
    });
  }

  /**
   * 查询仓库索引状态，不创建索引文件也不更新 LRU 访问时间。
   * 输入：仓库根路径；输出：状态对象（未登记时返回 empty 状态）。
   */
  getStatus(rootPath) {
    const canonicalRoot = canonicalizeRoot(rootPath);
    const catalog = this.ensureCatalog();
    const repoId = deriveRepoId(canonicalRoot);
    const record = getRepositoryByRoot(catalog, canonicalRoot);
    if (!record) {
      return buildStatus({
        repoId,
        canonicalRoot,
        record: null,
        state: null,
        fileCount: 0,
        symbolCount: 0,
        indexed: false,
      });
    }
    const indexPath = resolveIndexPath(this.baseDir, repoId);
    if (record.cache_state === 'evicted' || !fs.existsSync(indexPath)) {
      return buildStatus({
        repoId,
        canonicalRoot,
        record,
        state: null,
        fileCount: 0,
        symbolCount: 0,
        indexed: false,
      });
    }
    const handle = this.ensureHandle(canonicalRoot, { create: false });
    if (!handle) {
      return buildStatus({
        repoId,
        canonicalRoot,
        record,
        state: null,
        fileCount: 0,
        symbolCount: 0,
        indexed: false,
      });
    }
    return this.readStatusFromHandle(handle);
  }

  /**
   * 按仓库串行执行异步写任务，保证同一仓库不并发扫描/写入。
   * 输入：repo_id 与异步函数；输出：异步函数结果的 Promise。
   */
  enqueueWrite(repoId, taskFn) {
    const previous = this.queues.get(repoId) || Promise.resolve();
    const next = previous.catch(() => {}).then(taskFn);
    const guard = next.finally(() => {
      if (this.queues.get(repoId) === guard) {
        this.queues.delete(repoId);
      }
    });
    guard.catch(() => {});
    this.queues.set(repoId, guard);
    return next;
  }

  /**
   * 启动或返回进行中的仓库索引任务；完成后自动全仓绑定并更新目录缓存。
   * 输入：仓库根路径与 { force, onProgress, isCancelled, now }；
   * 输出：扫描结果摘要 Promise。
   */
  startIndex(rootPath, options = {}) {
    const canonicalRoot = canonicalizeRoot(rootPath);
    const catalog = this.ensureCatalog();
    const repoId = deriveRepoId(canonicalRoot);
    const existingTask = this.tasks.get(repoId);
    if (existingTask) {
      return existingTask.promise;
    }
    const record = registerRepository(catalog, this.baseDir, canonicalRoot, this.now());
    const task = {
      cancelled: false,
      abortController: new AbortController(),
      promise: null,
    };
    task.promise = this.enqueueWrite(repoId, async () => {
      this.stopWatcher(repoId);
      const handle = this.ensureHandle(canonicalRoot, { create: true });
      const manifest = this.ensureManifest();
      const lease = await this.acquireParserClient(repoId);
      const parserClient = lease.client;
      const parserVersion = '1';
      const binderVersion = BINDER_VERSION;
      let result;
      try {
        result = await scanRepository({
          db: handle.db,
          rootDir: canonicalRoot,
          manifest,
          parserClient,
          parserVersion,
          binderVersion,
          runtimeVersionsHash: buildRuntimeVersionsHash(manifest, parserVersion),
          force: Boolean(options.force),
          onProgress: options.onProgress || null,
          isCancelled: () => task.cancelled || Boolean(options.isCancelled && options.isCancelled()),
          signal: task.abortController.signal,
          now: options.now || this.now(),
        });
        if (result.status !== 'cancelled' && this.handles.has(repoId)) {
          bindRepository(handle.db);
        }
        const cacheState = result.status === 'cancelled' ? 'empty' : 'indexed';
        updateRepositoryCache(catalog, repoId, {
          cacheState,
          indexBytes: computeRepositoryIndexBytes(this.baseDir, repoId),
          lastIndexedAt: result.status === 'cancelled' ? record.last_indexed_at : this.now(),
        });
        if ((result.status === 'ready' || result.status === 'truncated') && this.handles.has(repoId) && !this.shuttingDown) {
          await this.startWatcherForRepository(repoId, canonicalRoot).catch(() => {});
        }
        return result;
      } catch (error) {
        updateRepositoryCache(catalog, repoId, {
          indexBytes: computeRepositoryIndexBytes(this.baseDir, repoId),
        });
        return { status: 'error', error: error.message };
      } finally {
        lease.release();
      }
    });
    this.tasks.set(repoId, task);
    task.promise.finally(() => {
      if (this.tasks.get(repoId) === task) {
        this.tasks.delete(repoId);
      }
    }).catch(() => {});
    return task.promise;
  }

  /**
   * 停止并移除指定仓库的文件监听器；不存在时返回 false。
   * 输入：repo_id；输出：是否停止了监听器。
   */
  stopWatcher(repoId) {
    const watcher = this.watchers.get(repoId);
    if (!watcher) {
      return false;
    }
    this.watchers.delete(repoId);
    watcher.stop();
    return true;
  }

  /**
   * 为已索引仓库启动文件监听，变化经防抖后串行进入增量处理且不更新 LRU。
   * 输入：repo_id 与规范化根路径；输出：监听器实例或 null。
   */
  async startWatcherForRepository(repoId, canonicalRoot) {
    if (!this.autoWatch || this.shuttingDown) {
      return null;
    }
    const existing = this.watchers.get(repoId);
    if (existing && existing.isActive()) {
      return existing;
    }
    this.stopWatcher(repoId);
    const handle = this.handles.get(repoId);
    const watcher = new RepositoryWatcher({
      rootDir: canonicalRoot,
      debounceMs: this.watcherDebounceMs,
      pollIntervalMs: this.watcherPollIntervalMs,
      recursive: this.watchRecursive,
      listIndexedFiles: () => {
        const current = this.handles.get(repoId);
        if (!current) {
          return [];
        }
        return current.db.prepare('SELECT relative_path FROM files').all()
          .map((row) => row.relative_path);
      },
      onChange: (changes) => {
        if (this.shuttingDown) {
          return Promise.resolve();
        }
        return this.enqueueWrite(
          repoId,
          () => this.applyChangesInQueue(repoId, canonicalRoot, changes, { now: this.now() })
        );
      },
    });
    this.watchers.set(repoId, watcher);
    try {
      await watcher.start();
    } catch (error) {
      this.stopWatcher(repoId);
      throw error;
    }
    if (this.shuttingDown || this.handles.get(repoId) !== handle) {
      this.stopWatcher(repoId);
      return null;
    }
    return watcher;
  }

  /**
   * 在写队列内执行增量变化处理并刷新目录缓存体积与时间，不触碰 LRU 访问时间。
   * 输入：repo_id、规范化根路径、变化数组与增量选项；输出：增量处理结果摘要。
   */
  async applyChangesInQueue(repoId, canonicalRoot, changes, options = {}) {
    const handle = this.ensureHandle(canonicalRoot, { create: false });
    if (!handle) {
      return { status: 'skipped', changed: 0, processed: 0, parsed: 0, removed: 0 };
    }
    const manifest = this.ensureManifest();
    const nowValue = options.now === undefined ? this.now() : options.now;
    const lease = await this.acquireParserClient(repoId);
    let result;
    try {
      result = await applyIncrementalChanges({
        db: handle.db,
        rootDir: canonicalRoot,
        changes,
        manifest,
        parserClient: lease.client,
        shouldIgnore: options.shouldIgnore || null,
        ignoreMatcher: options.ignoreMatcher || null,
        languageForExtension: options.languageForExtension || null,
        grammarVersionFor: options.grammarVersionFor || null,
        maxFileBytes: options.maxFileBytes,
        onProgress: options.onProgress || null,
        isCancelled: options.isCancelled || null,
        signal: options.signal || null,
        now: nowValue,
        force: Boolean(options.force),
        bindFn: options.bindFn,
      });
    } catch (error) {
      result = { status: 'error', error: error.message, changed: 0, processed: 0, parsed: 0, removed: 0 };
    } finally {
      lease.release();
    }
    const patch = { indexBytes: computeRepositoryIndexBytes(this.baseDir, repoId) };
    if (result.status === 'ready') {
      patch.cacheState = 'indexed';
      patch.lastIndexedAt = nowValue;
    } else if (!['error', 'cancelled', 'unchanged'].includes(result.status)) {
      patch.cacheState = 'indexed';
    }
    updateRepositoryCache(this.ensureCatalog(), repoId, patch);
    return result;
  }

  /**
   * 对已索引仓库应用增量变化（新增/修改/删除），按仓库串行执行并返回摘要。
   * 输入：仓库根路径、变化数组与增量选项；输出：增量处理结果 Promise。
   */
  applyFileChanges(rootPath, changes, options = {}) {
    const canonicalRoot = canonicalizeRoot(rootPath);
    const catalog = this.ensureCatalog();
    const repoId = deriveRepoId(canonicalRoot);
    const record = getRepositoryByRoot(catalog, canonicalRoot);
    const indexPath = resolveIndexPath(this.baseDir, repoId);
    if (!record || record.cache_state === 'evicted' || !fs.existsSync(indexPath)) {
      return Promise.resolve({ status: 'skipped', changed: 0, processed: 0, parsed: 0, removed: 0 });
    }
    return this.enqueueWrite(
      repoId,
      () => this.applyChangesInQueue(repoId, canonicalRoot, changes, options)
    );
  }

  /**
   * 在写队列内执行仓库哈希重校验并更新目录缓存，保留失败/取消时的旧索引状态。
   * 输入：repo_id、规范化根路径与校验选项；输出：校验结果摘要。
   */
  async reconcileRepositoryInQueue(repoId, canonicalRoot, options = {}) {
    const handle = this.ensureHandle(canonicalRoot, { create: false });
    if (!handle) {
      return { status: 'skipped', changes: [] };
    }
    const manifest = this.ensureManifest();
    const nowValue = options.now === undefined ? this.now() : options.now;
    const lease = await this.acquireParserClient(repoId);
    let result;
    try {
      result = await reconcileRepositoryChanges({
        db: handle.db,
        rootDir: canonicalRoot,
        manifest,
        parserClient: lease.client,
        shouldIgnore: options.shouldIgnore || null,
        ignoreMatcher: options.ignoreMatcher || null,
        languageForExtension: options.languageForExtension || null,
        grammarVersionFor: options.grammarVersionFor || null,
        maxFileBytes: options.maxFileBytes,
        maxFiles: options.maxFiles,
        onProgress: options.onProgress || null,
        isCancelled: options.isCancelled || null,
        signal: options.signal || null,
        now: nowValue,
        force: Boolean(options.force),
        bindFn: options.bindFn,
      });
    } catch (error) {
      result = { status: 'error', error: error.message, changes: [] };
    } finally {
      lease.release();
    }
    const patch = { indexBytes: computeRepositoryIndexBytes(this.baseDir, repoId) };
    if (result.status === 'ready') {
      patch.cacheState = 'indexed';
      patch.lastIndexedAt = nowValue;
    }
    updateRepositoryCache(this.ensureCatalog(), repoId, patch);
    return result;
  }

  /**
   * 重新打开仓库时校验文件哈希补齐监听遗漏变化，同仓库校验任务复用同一 Promise。
   * 输入：仓库根路径与校验选项；输出：校验结果摘要 Promise。
   */
  reconcileRepository(rootPath, options = {}) {
    const canonicalRoot = canonicalizeRoot(rootPath);
    const catalog = this.ensureCatalog();
    const repoId = deriveRepoId(canonicalRoot);
    const record = getRepositoryByRoot(catalog, canonicalRoot);
    const indexPath = resolveIndexPath(this.baseDir, repoId);
    if (!record || record.cache_state === 'evicted' || !fs.existsSync(indexPath)) {
      return Promise.resolve({ status: 'skipped', changes: [] });
    }
    const existing = this.reconcileTasks.get(repoId);
    if (existing) {
      return existing;
    }
    const promise = this.enqueueWrite(
      repoId,
      () => this.reconcileRepositoryInQueue(repoId, canonicalRoot, options)
    );
    this.reconcileTasks.set(repoId, promise);
    promise.finally(() => {
      if (this.reconcileTasks.get(repoId) === promise) {
        this.reconcileTasks.delete(repoId);
      }
    }).catch(() => {});
    return promise;
  }

  /**
   * 执行 LRU/闲置淘汰：跳过活动仓库，淘汰前停监听与 Worker、检查点关闭连接，再删除索引文件。
   * 输入：可选 { now, maxTotalBytes, idleDays, activeRepoIds }；输出：淘汰摘要。
   */
  async runEviction(options = {}) {
    if (this.shuttingDown) {
      return { evictedRepoIds: [], totalBytes: 0 };
    }
    const catalog = this.ensureCatalog();
    const active = new Set(options.activeRepoIds || this.getActiveRepoIds());
    if (this.workerPool) {
      for (const repoId of this.workerPool.activeRepoIds()) {
        active.add(repoId);
      }
    }
    const nowValue = options.now === undefined ? this.now() : options.now;
    return runEvictionStore({
      catalogDb: catalog,
      baseDir: this.baseDir,
      budgetBytes: options.maxTotalBytes === undefined ? this.maxTotalBytes : options.maxTotalBytes,
      idleDays: options.idleDays === undefined ? this.idleDays : options.idleDays,
      now: nowValue,
      activeRepoIds: active,
      beforeEvict: async (repository) => {
        const repoId = repository.repo_id;
        this.stopWatcher(repoId);
        if (this.workerPool) {
          await this.workerPool.stopRepository(repoId);
        }
        const handle = this.handles.get(repoId);
        if (handle) {
          try {
            handle.db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
          } catch {
            // 检查点失败仍继续关闭连接并删除索引文件。
          }
          closeDatabase(handle.db);
          this.handles.delete(repoId);
          this.openedRepoIds.delete(repoId);
        }
        this.reconciledRepoIds.delete(repoId);
      },
    });
  }

  /**
   * 刷新仓库索引，复用 startIndex 的串行化与扫描逻辑。
   * 输入：仓库根路径与扫描选项；输出：扫描结果摘要 Promise。
   */
  refreshIndex(rootPath, options = {}) {
    return this.startIndex(rootPath, options);
  }

  /**
   * 取消正在进行的仓库索引任务。
   * 输入：仓库根路径；输出：是否存在活动任务并可取消。
   */
  cancelIndex(rootPath) {
    const canonicalRoot = canonicalizeRoot(rootPath);
    const repoId = deriveRepoId(canonicalRoot);
    const task = this.tasks.get(repoId);
    if (!task) {
      return false;
    }
    task.cancelled = true;
    task.abortController.abort();
    return true;
  }

  /**
   * 打开已存在的仓库库供只读查询；未索引或已淘汰时返回空结果标记，不创建数据库。
   * 输入：根路径与是否更新访问时间；输出：{ handle, status }。
   */
  openForQuery(rootPath, { touch = false, now = this.now() } = {}) {
    const canonicalRoot = canonicalizeRoot(rootPath);
    const catalog = this.ensureCatalog();
    const repoId = deriveRepoId(canonicalRoot);
    const record = getRepositoryByRoot(catalog, canonicalRoot);
    const indexPath = resolveIndexPath(this.baseDir, repoId);
    if (!record || record.cache_state === 'evicted' || !fs.existsSync(indexPath)) {
      return {
        handle: null,
        status: buildStatus({ repoId, canonicalRoot, record: record || null, state: null }),
      };
    }
    if (touch) {
      touchRepositoryAccessed(catalog, repoId, now);
    }
    const handle = this.ensureHandle(canonicalRoot, { create: true });
    return { handle, status: this.readStatusFromHandle(handle) };
  }

  /**
   * 查询文件内声明及其已解析引用计数与候选数量。
   * 输入：仓库根路径、相对路径与选项；输出：含 status 与 declarations 的对象。
   */
  getFileDeclarations(rootPath, relativePath, options = {}) {
    const normalized = normalizeRelativePath(relativePath);
    const { handle, status } = this.openForQuery(rootPath, options);
    if (!handle) {
      return { status: status.syntaxStatus, relativePath: normalized, declarations: [], file: null, indexStatus: status };
    }
    const file = getFileIndexInfo(handle.db, normalized);
    return {
      status: status.syntaxStatus,
      relativePath: normalized,
      declarations: listFileDeclarations(handle.db, normalized),
      file,
      indexStatus: status,
    };
  }

  /**
   * 查询仓库内符号（按名称或限定名），不更新访问时间。
   * 输入：仓库根路径与查询文本；输出：符号数组。
   */
  findSymbols(rootPath, query) {
    const { handle } = this.openForQuery(rootPath, { touch: false });
    if (!handle) {
      return [];
    }
    return findSymbols(handle.db, query);
  }

  /**
   * 查询符号的引用分组；作为关系查询会更新 LRU 访问时间。
   * 输入：仓库根路径、符号 ID 与选项；输出：引用分组对象。
   */
  getSymbolReferences(rootPath, symbolId, options = {}) {
    const { handle, status } = this.openForQuery(rootPath, {
      touch: true,
      now: options.now || this.now(),
    });
    if (!handle) {
      return {
        status: status.syntaxStatus,
        symbol: null,
        resolved: [],
        candidates: [],
        unresolved: [],
        unsupported: [],
      };
    }
    const result = getSymbolReferences(handle.db, Number(symbolId));
    if (!result) {
      return {
        status: 'not_found',
        symbol: null,
        resolved: [],
        candidates: [],
        unresolved: [],
        unsupported: [],
      };
    }
    return { status: status.syntaxStatus, ...result };
  }

  /**
   * 查询符号调用方与被调用方；作为关系查询会更新 LRU 访问时间。
   * 输入：仓库根路径、符号 ID 与方向；输出：调用层级对象。
   */
  getCallHierarchy(rootPath, symbolId, direction = 'both', options = {}) {
    const { handle, status } = this.openForQuery(rootPath, {
      touch: true,
      now: options.now || this.now(),
    });
    if (!handle) {
      return { status: status.syntaxStatus, symbol: null, callers: [], callees: [] };
    }
    const result = queryCallHierarchy(handle.db, Number(symbolId), direction);
    if (!result) {
      return { status: 'not_found', symbol: null, callers: [], callees: [] };
    }
    return { status: status.syntaxStatus, ...result };
  }

  /**
   * 查询符号的静态类型依赖边；作为关系查询会更新 LRU 访问时间。
   * 输入：仓库根路径、符号 ID 与选项；输出：依赖边对象。
   */
  getTypeDependencies(rootPath, symbolId, options = {}) {
    const { handle, status } = this.openForQuery(rootPath, {
      touch: true,
      now: options.now || this.now(),
    });
    if (!handle) {
      return { status: status.syntaxStatus, symbol: null, edges: [] };
    }
    const result = queryTypeDependencies(handle.db, Number(symbolId));
    if (!result) {
      return { status: 'not_found', symbol: null, edges: [] };
    }
    return { status: status.syntaxStatus, ...result };
  }

  /**
   * 查询单个符号计数（已解析/候选），不更新访问时间。
   * 输入：仓库根路径与符号 ID；输出：计数对象。
   */
  getReferenceCounts(rootPath, symbolId) {
    const { handle } = this.openForQuery(rootPath, { touch: false });
    if (!handle) {
      return { resolvedCount: 0, candidateCount: 0 };
    }
    return getReferenceCounts(handle.db, Number(symbolId));
  }

  /**
   * 汇总项目空间中各仓库状态，只汇总计数，不合并图查询结果。
   * 输入：仓库根路径数组；输出：{ repositories, summary }。
   */
  aggregateSpaceStatus(repoRoots) {
    const repositories = [];
    for (const rootPath of repoRoots || []) {
      try {
        repositories.push({ rootPath, ...this.getStatus(rootPath) });
      } catch (error) {
        repositories.push({
          rootPath,
          errorMessage: error.message,
          syntaxStatus: 'error',
          indexed: false,
        });
      }
    }
    const summary = {
      total: repositories.length,
      indexed: repositories.filter((entry) => entry.indexed).length,
      indexing: repositories.filter((entry) => entry.syntaxStatus === 'scanning').length,
      truncated: repositories.filter((entry) => entry.truncated).length,
      error: repositories.filter((entry) => entry.syntaxStatus === 'error').length,
      fileCount: repositories.reduce((sum, entry) => sum + (entry.fileCount || 0), 0),
      symbolCount: repositories.reduce((sum, entry) => sum + (entry.symbolCount || 0), 0),
    };
    return { repositories, summary };
  }

  /**
   * 返回当前活动仓库 repo_id 集合（打开句柄、正在扫描、排队任务或活跃 Worker），供淘汰跳过。
   * 输入：无；输出：repo_id 字符串集合。
   */
  getActiveRepoIds() {
    const active = new Set(this.openedRepoIds);
    for (const repoId of this.queues.keys()) {
      active.add(repoId);
    }
    for (const repoId of this.tasks.keys()) {
      active.add(repoId);
    }
    for (const repoId of this.reconcileTasks.keys()) {
      active.add(repoId);
    }
    if (this.workerPool) {
      for (const repoId of this.workerPool.activeRepoIds()) {
        active.add(repoId);
      }
    }
    return active;
  }

  /**
   * 停止监听、取消任务、等待排队写入、关闭仓库句柄与 Worker 池并关闭目录库。
   * 输入：无；输出：无。
   */
  async shutdown() {
    this.shuttingDown = true;
    for (const repoId of [...this.watchers.keys()]) {
      this.stopWatcher(repoId);
    }
    for (const task of this.tasks.values()) {
      task.cancelled = true;
      task.abortController.abort();
    }
    const pending = [...this.tasks.values()].map((task) => task.promise.catch(() => {}));
    await Promise.all(pending);
    const queued = [...this.queues.values()].map((promise) => promise.catch(() => {}));
    await Promise.all(queued);
    await Promise.all([...this.reconcileTasks.values()].map((promise) => promise.catch(() => {})));
    for (const handle of this.handles.values()) {
      closeDatabase(handle.db);
    }
    this.handles.clear();
    this.openedRepoIds.clear();
    this.reconciledRepoIds.clear();
    if (this.workerPool) {
      await this.workerPool.shutdown();
    }
    closeDatabase(this.catalogDb);
    this.catalogDb = null;
  }
}

module.exports = {
  DEFAULT_BASE_DIR,
  normalizeRelativePath,
  buildStatus,
  IndexService,
};
