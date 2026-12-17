// 2026-12-16 pj 创建：IndexService 扫描、状态、访问时间、取消与空间汇总测试
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { IndexService, normalizeRelativePath } = require('../code-index/service');

const MANIFEST = {
  runtime: { version: '0.27.3' },
  grammars: [{ language: 'javascript', extensions: ['.js'], version: '0.25.0' }],
};

function makeFacts(name) {
  return {
    scopes: [
      { kind: 'module', name: null, parentIndex: null, startByte: 0, endByte: 200, startRow: 0, startColumn: 0, endRow: 3, endColumn: 0 },
      { kind: 'function', name, parentIndex: 0, startByte: 10, endByte: 150, startRow: 1, startColumn: 0, endRow: 2, endColumn: 0 },
    ],
    symbols: [
      { name, qualifiedName: name, kind: 'function', scopeIndex: 0, signature: `${name}()`, startByte: 10, endByte: 20, startRow: 1, startColumn: 0, endRow: 1, endColumn: 10 },
    ],
    references: [
      { name, role: 'call', scopeIndex: 1, ownerSymbolIndex: 0, detail: null, startByte: 30, endByte: 34, startRow: 1, startColumn: 5, endRow: 1, endColumn: 9 },
    ],
  };
}

function createRepo() {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'whyweave-service-'));
  const repo = path.join(base, 'repo');
  const indexBase = path.join(base, 'index');
  fs.mkdirSync(path.join(repo, 'src'), { recursive: true });
  fs.writeFileSync(path.join(repo, 'src', 'a.js'), 'function a() { a(); }\n');
  fs.writeFileSync(path.join(repo, 'src', 'b.js'), 'function b() { b(); }\n');
  return { base, repo, indexBase };
}

function createParserStub({ delayMs = 0 } = {}) {
  let calls = 0;
  return {
    get calls() {
      return calls;
    },
    async parse({ relativePath }) {
      calls += 1;
      if (delayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
      const baseName = path.basename(relativePath, path.extname(relativePath));
      return { status: 'parsed', language: 'javascript', facts: makeFacts(baseName) };
    },
  };
}

test('IndexService 扫描、绑定、状态查询不更新 LRU，关系查询更新 LRU', async () => {
  const { base, repo, indexBase } = createRepo();
  let nowValue = 1000;
  const parser = createParserStub();
  const service = new IndexService({
    baseDir: indexBase,
    manifest: MANIFEST,
    parserClient: parser,
    now: () => nowValue,
  });
  try {
    const empty = service.getStatus(repo);
    assert.equal(empty.syntaxStatus, 'empty');
    assert.equal(empty.indexed, false);
    const emptyDeclarations = service.getFileDeclarations(repo, 'src/a.js');
    assert.equal(emptyDeclarations.status, 'empty');
    assert.deepEqual(emptyDeclarations.declarations, []);

    const result = await service.startIndex(repo);
    assert.equal(result.status, 'ready');
    assert.equal(result.parsed, 2);
    const status = service.getStatus(repo);
    assert.equal(status.syntaxStatus, 'ready');
    assert.equal(status.bindingStatus, 'ready');
    assert.equal(status.indexed, true);
    assert.equal(status.fileCount, 2);
    assert.equal(status.symbolCount, 2);
    assert.ok(status.indexBytes >= 0);
    const catalog = service.ensureCatalog();
    const before = catalog.prepare('SELECT last_accessed_at FROM repository_cache').get().last_accessed_at;
    nowValue = 2000;
    service.getStatus(repo);
    service.getFileDeclarations(repo, 'src/a.js');
    const afterPolling = catalog.prepare('SELECT last_accessed_at FROM repository_cache').get().last_accessed_at;
    assert.equal(afterPolling, before);
    const declarations = service.getFileDeclarations(repo, 'src/a.js');
    assert.equal(declarations.declarations.length, 1);
    assert.equal(declarations.declarations[0].name, 'a');
    assert.equal(declarations.declarations[0].resolvedCount, 1);
    const symbolId = declarations.declarations[0].symbolId;
    service.getSymbolReferences(repo, symbolId, { now: 3000 });
    const afterRelation = catalog.prepare('SELECT last_accessed_at FROM repository_cache').get().last_accessed_at;
    assert.equal(afterRelation, 3000);
    service.openRepository(repo, { now: 4000 });
    const afterOpen = catalog.prepare('SELECT last_accessed_at FROM repository_cache').get().last_accessed_at;
    assert.equal(afterOpen, 4000);
    const summary = service.aggregateSpaceStatus([repo]);
    assert.equal(summary.summary.total, 1);
    assert.equal(summary.summary.indexed, 1);
    assert.equal(summary.repositories[0].symbolCount, 2);
    assert.throws(() => normalizeRelativePath('../secret.js'), /非法片段/);
    assert.throws(() => normalizeRelativePath('/etc/passwd'), /绝对路径/);
  } finally {
    await service.shutdown();
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test('IndexService 重复启动复用同一任务且不重复解析', async () => {
  const { base, repo, indexBase } = createRepo();
  const parser = createParserStub({ delayMs: 5 });
  const service = new IndexService({
    baseDir: indexBase,
    manifest: MANIFEST,
    parserClient: parser,
    now: () => 5000,
  });
  try {
    const first = service.startIndex(repo);
    const second = service.startIndex(repo);
    assert.equal(first, second);
    const result = await first;
    assert.equal(result.status, 'ready');
    assert.equal(parser.calls, 2);
    assert.equal(service.getActiveRepoIds().size, 0);
  } finally {
    await service.shutdown();
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test('IndexService 打开未索引仓库自动后台启动扫描且不等待完成', async () => {
  const { base, repo, indexBase } = createRepo();
  const parser = createParserStub({ delayMs: 15 });
  const service = new IndexService({
    baseDir: indexBase,
    manifest: MANIFEST,
    parserClient: parser,
    autoWatch: false,
    now: () => 9000,
  });
  try {
    const opened = await service.openRepositoryAndSync(repo, { now: 9000 });
    assert.equal(opened.autoIndexStarted, true);
    assert.notEqual(opened.syntaxStatus, 'ready');
    await waitForService(() => service.getStatus(repo).syntaxStatus === 'ready');
    assert.equal(parser.calls, 2);
    assert.equal(service.getStatus(repo).fileCount, 2);
  } finally {
    await service.shutdown();
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test('IndexService 取消扫描后状态为 partial 且任务可再次启动', async () => {
  const { base, repo, indexBase } = createRepo();
  const parser = createParserStub({ delayMs: 5 });
  const service = new IndexService({
    baseDir: indexBase,
    manifest: MANIFEST,
    parserClient: parser,
    now: () => 6000,
  });
  try {
    let cancelRequested = false;
    const promise = service.startIndex(repo, {
      onProgress(event) {
        if (!cancelRequested && event.phase === 'parsing' && event.processed >= 1) {
          cancelRequested = true;
          assert.equal(service.cancelIndex(repo), true);
        }
      },
    });
    const result = await promise;
    assert.equal(result.status, 'cancelled');
    const status = service.getStatus(repo);
    assert.equal(status.syntaxStatus, 'partial');
    assert.equal(service.cancelIndex(repo), false);
    const retry = await service.startIndex(repo, { force: true });
    assert.equal(retry.status, 'ready');
    assert.equal(service.getStatus(repo).syntaxStatus, 'ready');
  } finally {
    await service.shutdown();
    fs.rmSync(base, { recursive: true, force: true });
  }
});

function waitForService(predicate, timeoutMs = 2000) {
  return new Promise((resolve, reject) => {
    const startedAt = Date.now();
    const check = () => {
      if (predicate()) {
        resolve();
        return;
      }
      if (Date.now() - startedAt > timeoutMs) {
        reject(new Error('等待服务状态超时'));
        return;
      }
      setTimeout(check, 10);
    };
    check();
  });
}

test('IndexService 增量应用只重解析变化文件且不更新 LRU 访问时间', async () => {
  const { base, repo, indexBase } = createRepo();
  const parser = createParserStub();
  const service = new IndexService({
    baseDir: indexBase,
    manifest: MANIFEST,
    parserClient: parser,
    autoWatch: false,
    now: () => 7000,
  });
  try {
    const initial = await service.startIndex(repo);
    assert.equal(initial.status, 'ready');
    assert.equal(parser.calls, 2);
    const catalog = service.ensureCatalog();
    const beforeAccess = catalog.prepare('SELECT last_accessed_at FROM repository_cache').get().last_accessed_at;
    fs.writeFileSync(path.join(repo, 'src', 'a.js'), 'function a() { a(); return 2; }\n');
    fs.writeFileSync(path.join(repo, 'src', 'c.js'), 'function c() { c(); }\n');
    const applied = await service.applyFileChanges(repo, [
      { relativePath: 'src/a.js', type: 'modified' },
      { relativePath: 'src/c.js', type: 'added' },
    ]);
    assert.equal(applied.status, 'ready');
    assert.equal(applied.parsed, 2);
    assert.equal(parser.calls, 4);
    const declarations = service.getFileDeclarations(repo, 'src/c.js');
    assert.equal(declarations.declarations[0].name, 'c');
    const afterAccess = catalog.prepare('SELECT last_accessed_at FROM repository_cache').get().last_accessed_at;
    assert.equal(afterAccess, beforeAccess);
  } finally {
    await service.shutdown();
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test('IndexService 监听变化自动增量更新且关闭时释放监听', async () => {
  const { base, repo, indexBase } = createRepo();
  const parser = createParserStub();
  const service = new IndexService({
    baseDir: indexBase,
    manifest: MANIFEST,
    parserClient: parser,
    autoWatch: true,
    watchRecursive: false,
    watcherPollIntervalMs: 20,
    watcherDebounceMs: 10,
    now: () => 8000,
  });
  try {
    const initial = await service.startIndex(repo);
    assert.equal(initial.status, 'ready');
    assert.equal(service.watchers.size, 1);
    const catalog = service.ensureCatalog();
    const beforeAccess = catalog.prepare('SELECT last_accessed_at FROM repository_cache').get().last_accessed_at;
    fs.writeFileSync(path.join(repo, 'src', 'a.js'), 'function a() { a(); return 3; }\n');
    await waitForService(() => parser.calls >= 3 && service.getStatus(repo).scanGeneration >= 2);
    assert.equal(parser.calls, 3);
    const afterAccess = catalog.prepare('SELECT last_accessed_at FROM repository_cache').get().last_accessed_at;
    assert.equal(afterAccess, beforeAccess);
    fs.unlinkSync(path.join(repo, 'src', 'b.js'));
    await waitForService(() => !fs.existsSync(path.join(repo, 'src', 'b.js'))
      && service.getStatus(repo).fileCount === 1);
    await service.shutdown();
    assert.equal(service.watchers.size, 0);
  } finally {
    await service.shutdown();
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test('IndexService 重新打开仓库校验补齐遗漏变化且仅解析变化文件', async () => {
  const { base, repo, indexBase } = createRepo();
  const parser = createParserStub();
  const service = new IndexService({
    baseDir: indexBase,
    manifest: MANIFEST,
    parserClient: parser,
    autoWatch: false,
    now: () => 9000,
  });
  try {
    await service.startIndex(repo);
    assert.equal(parser.calls, 2);
    fs.writeFileSync(path.join(repo, 'src', 'a.js'), 'function a() { a(); return 4; }\n');
    fs.writeFileSync(path.join(repo, 'src', 'c.js'), 'function c() { c(); }\n');
    fs.unlinkSync(path.join(repo, 'src', 'b.js'));
    const opened = await service.openRepositoryAndSync(repo, { now: 9100 });
    assert.equal(opened.reconcile.status, 'ready');
    assert.equal(opened.reconcile.changed, 3);
    assert.equal(opened.syntaxStatus, 'ready');
    assert.equal(opened.fileCount, 2);
    assert.equal(parser.calls, 4);
    const declarations = service.getFileDeclarations(repo, 'src/c.js');
    assert.equal(declarations.declarations[0].name, 'c');
    const again = await service.openRepositoryAndSync(repo, { now: 9200 });
    assert.equal(again.reconcile, undefined);
  } finally {
    await service.shutdown();
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test('IndexService 重启后重新打开已索引仓库会启动文件监听并增量更新', async () => {
  const { base, repo, indexBase } = createRepo();
  const firstParser = createParserStub();
  const first = new IndexService({
    baseDir: indexBase,
    manifest: MANIFEST,
    parserClient: firstParser,
    autoWatch: false,
    now: () => 1000,
  });
  let second = null;
  try {
    await first.startIndex(repo);
    await first.shutdown();

    const secondParser = createParserStub();
    second = new IndexService({
      baseDir: indexBase,
      manifest: MANIFEST,
      parserClient: secondParser,
      autoWatch: true,
      watchRecursive: false,
      watcherPollIntervalMs: 20,
      watcherDebounceMs: 10,
      now: () => 2000,
    });
    const opened = await second.openRepositoryAndSync(repo, { now: 2000 });
    assert.equal(opened.syntaxStatus, 'ready');
    assert.equal(second.watchers.size, 1);
    assert.equal(second.watchers.values().next().value.mode, 'polling');
    const generationBefore = second.getStatus(repo).scanGeneration;

    fs.writeFileSync(path.join(repo, 'src', 'a.js'), 'function a() { a(); return 5; }\n');
    await waitForService(() => secondParser.calls >= 1
      && second.getStatus(repo).scanGeneration > generationBefore);
    assert.equal(secondParser.calls, 1);
    assert.equal(second.watchers.size, 1);
  } finally {
    if (second) await second.shutdown();
    await first.shutdown();
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test('IndexService 淘汰前停止 Worker 并关闭连接，再次访问自动重建', async () => {
  const { base, repo, indexBase } = createRepo();
  const parser = createParserStub();
  const stoppedWorkers = [];
  let workerPoolClosed = false;
  const workerPool = {
    activeRepoIds: () => new Set(),
    async acquire() {
      throw new Error('不应调用池创建 Worker');
    },
    release() {},
    async stopRepository(repoId) {
      stoppedWorkers.push(repoId);
      return true;
    },
    async shutdown() {
      workerPoolClosed = true;
    },
  };
  const service = new IndexService({
    baseDir: indexBase,
    manifest: MANIFEST,
    parserClient: parser,
    workerPool,
    autoWatch: false,
    maxTotalBytes: 0,
    now: () => 1000,
  });
  try {
    await service.startIndex(repo);
    const statusBefore = service.getStatus(repo);
    assert.equal(statusBefore.syntaxStatus, 'ready');
    const indexPath = path.join(indexBase, 'repositories', statusBefore.repoId, 'index.sqlite');
    assert.equal(fs.existsSync(indexPath), true);
    await waitForService(() => service.getActiveRepoIds().size === 0);
    const eviction = await service.runEviction({ maxTotalBytes: 0, idleDays: 36500, now: 1000 });
    assert.deepEqual(eviction.evictedRepoIds, [statusBefore.repoId]);
    assert.deepEqual(stoppedWorkers, [statusBefore.repoId]);
    assert.equal(fs.existsSync(indexPath), false);
    assert.equal(fs.existsSync(`${indexPath}-wal`), false);
    assert.equal(fs.existsSync(`${indexPath}-shm`), false);
    assert.equal(fs.existsSync(path.join(repo, 'src', 'a.js')), true);
    assert.equal(service.handles.has(statusBefore.repoId), false);
    const catalog = service.ensureCatalog();
    const row = catalog.prepare('SELECT cache_state FROM repository_cache WHERE repo_id = ?').get(statusBefore.repoId);
    assert.equal(row.cache_state, 'evicted');

    const beforeRebuildCalls = parser.calls;
    const reopened = await service.openRepositoryAndSync(repo, { now: 2000 });
    assert.equal(reopened.wasEvicted, true);
    assert.equal(reopened.autoRebuildStarted, true);
    await waitForService(() => parser.calls >= beforeRebuildCalls + 2
      && service.getStatus(repo).syntaxStatus === 'ready');
    assert.equal(service.getStatus(repo).fileCount, 2);
    await service.shutdown();
    assert.equal(workerPoolClosed, true);
  } finally {
    await service.shutdown();
    fs.rmSync(base, { recursive: true, force: true });
  }
});
