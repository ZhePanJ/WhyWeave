// 2026-12-16 pj 创建：缓存体积统计、LRU/闲置淘汰与 evicted 重建测试
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const {
  computeRepositoryIndexBytes,
  runEviction,
} = require('../../code-index/store/eviction');
const {
  canonicalizeRoot,
  getRepository,
  openCatalog,
  registerRepository,
  resolveIndexPath,
  updateRepositoryCache,
} = require('../../code-index/store/catalog');
const { closeDatabase } = require('../../code-index/store/repository');

// 创建淘汰测试工作区，并在测试结束时先关闭目录库再删除临时目录。
// 输入：测试上下文；输出：临时目录、索引根目录与目录库连接。
function createWorkspace(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'whyweave-eviction-'));
  const baseDir = path.join(dir, 'index-root');
  const catalogDb = openCatalog(baseDir);
  t.after(() => {
    try {
      closeDatabase(catalogDb);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
    }
  });
  return { dir, baseDir, catalogDb };
}

function createRepoWithIndex(catalogDb, baseDir, name, { accessedAt, mainBytes = 1000, walBytes = 100, shmBytes = 10, state = 'ready' }) {
  const root = path.join(baseDir, '..', 'repos', name);
  fs.mkdirSync(root, { recursive: true });
  const repository = registerRepository(catalogDb, baseDir, canonicalizeRoot(root), accessedAt);
  const indexPath = resolveIndexPath(baseDir, repository.repo_id);
  fs.mkdirSync(path.dirname(indexPath), { recursive: true });
  fs.writeFileSync(indexPath, Buffer.alloc(mainBytes));
  if (walBytes > 0) fs.writeFileSync(`${indexPath}-wal`, Buffer.alloc(walBytes));
  if (shmBytes > 0) fs.writeFileSync(`${indexPath}-shm`, Buffer.alloc(shmBytes));
  updateRepositoryCache(catalogDb, repository.repo_id, {
    cacheState: state,
    indexBytes: mainBytes + walBytes + shmBytes,
  });
  return { repository, indexPath, totalBytes: mainBytes + walBytes + shmBytes };
}

test('computeRepositoryIndexBytes 包含主文件与 -wal/-shm sidecar', (t) => {
  const { baseDir, catalogDb } = createWorkspace(t);
  const { repository, totalBytes } = createRepoWithIndex(catalogDb, baseDir, 'repo-a', { accessedAt: 100 });
  assert.equal(computeRepositoryIndexBytes(baseDir, repository.repo_id), totalBytes);
  assert.equal(computeRepositoryIndexBytes(baseDir, 'missing-repo'), 0);
});

test('超容量预算按最近访问时间淘汰最久未使用仓库并删除 sidecar', async (t) => {
  const { baseDir, catalogDb } = createWorkspace(t);
  const oldest = createRepoWithIndex(catalogDb, baseDir, 'oldest', { accessedAt: 100 });
  const middle = createRepoWithIndex(catalogDb, baseDir, 'middle', { accessedAt: 200 });
  const newest = createRepoWithIndex(catalogDb, baseDir, 'newest', { accessedAt: 300 });
  const hookCalls = [];
  const result = await runEviction({
    catalogDb,
    baseDir,
    budgetBytes: newest.totalBytes + middle.totalBytes,
    idleDays: 3650,
    now: 1000,
    beforeEvict: async (repository) => hookCalls.push(repository.repo_id),
  });
  assert.deepEqual(result.evictedRepoIds, [oldest.repository.repo_id]);
  assert.deepEqual(hookCalls, [oldest.repository.repo_id]);
  assert.equal(fs.existsSync(oldest.indexPath), false);
  assert.equal(fs.existsSync(`${oldest.indexPath}-wal`), false);
  assert.equal(fs.existsSync(`${oldest.indexPath}-shm`), false);
  assert.equal(fs.existsSync(middle.indexPath), true);
  const evictedRow = getRepository(catalogDb, oldest.repository.repo_id);
  assert.equal(evictedRow.cache_state, 'evicted');
  assert.equal(evictedRow.index_bytes, 0);
  assert.equal(evictedRow.canonical_root, oldest.repository.canonical_root);
  assert.equal(evictedRow.last_accessed_at, 100);
  assert.equal(result.totalBytes, newest.totalBytes + middle.totalBytes);
});

test('超过闲置天数时即使未超预算也淘汰，活动仓库不参与淘汰', async (t) => {
  const { baseDir, catalogDb } = createWorkspace(t);
  const now = 10 * 24 * 60 * 60 * 1000;
  const idle = createRepoWithIndex(catalogDb, baseDir, 'idle', { accessedAt: 1 });
  const active = createRepoWithIndex(catalogDb, baseDir, 'active', { accessedAt: 1 });
  const fresh = createRepoWithIndex(catalogDb, baseDir, 'fresh', { accessedAt: now - 1000 });
  const result = await runEviction({
    catalogDb,
    baseDir,
    budgetBytes: 1000000,
    idleDays: 1,
    now,
    activeRepoIds: new Set([active.repository.repo_id]),
  });
  assert.deepEqual(result.evictedRepoIds, [idle.repository.repo_id]);
  assert.equal(fs.existsSync(idle.indexPath), false);
  assert.equal(fs.existsSync(active.indexPath), true);
  assert.equal(getRepository(catalogDb, active.repository.repo_id).cache_state, 'ready');
  assert.equal(fs.existsSync(fresh.indexPath), true);
});

test('正在索引的仓库不被淘汰，单个活动仓库超预算时保留', async (t) => {
  const { baseDir, catalogDb } = createWorkspace(t);
  const indexing = createRepoWithIndex(catalogDb, baseDir, 'indexing', {
    accessedAt: 1,
    state: 'indexing',
  });
  const active = createRepoWithIndex(catalogDb, baseDir, 'active', { accessedAt: 2 });
  const result = await runEviction({
    catalogDb,
    baseDir,
    budgetBytes: 1,
    idleDays: 3650,
    now: 1000,
    activeRepoIds: new Set([active.repository.repo_id]),
  });
  assert.deepEqual(result.evictedRepoIds, []);
  assert.equal(fs.existsSync(indexing.indexPath), true);
  assert.equal(fs.existsSync(active.indexPath), true);
});
