// 2026-12-16 pj 创建：目录库仓库身份、注册、访问时间与缓存状态测试
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const {
  canonicalizeRoot,
  deriveRepoId,
  getRepository,
  getRepositoryByRoot,
  listRepositories,
  openCatalog,
  registerRepository,
  resolveIndexPath,
  touchRepositoryAccessed,
  updateRepositoryCache,
} = require('../../code-index/store/catalog');
const { closeDatabase } = require('../../code-index/store/repository');

// 创建目录库测试工作区，并在测试结束时先关闭数据库再删除临时目录。
// 输入：测试上下文；输出：临时目录、索引根目录、仓库路径与目录库连接。
function createWorkspace(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'whyweave-catalog-'));
  const baseDir = path.join(dir, 'index-root');
  const repoA = path.join(dir, 'space-a', 'repo');
  const repoB = path.join(dir, 'space-b', 'repo');
  fs.mkdirSync(repoA, { recursive: true });
  fs.mkdirSync(repoB, { recursive: true });
  const db = openCatalog(baseDir);
  t.after(() => {
    try {
      closeDatabase(db);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
    }
  });
  return { dir, baseDir, repoA, repoB, db };
}

test('repo_id 由规范化真实根路径稳定派生，同名不同路径互相隔离', (t) => {
  const { repoA, repoB } = createWorkspace(t);
  const rootA = canonicalizeRoot(repoA);
  const rootB = canonicalizeRoot(repoB);
  assert.equal(deriveRepoId(rootA), deriveRepoId(canonicalizeRoot(repoA)));
  assert.notEqual(deriveRepoId(rootA), deriveRepoId(rootB));
  assert.equal(rootA.endsWith(path.join('space-a', 'repo')), true);
  assert.throws(() => canonicalizeRoot(path.join(repoA, 'missing')), /ENOENT/);
  assert.throws(() => canonicalizeRoot(''), /缺少仓库根路径/);
});

test('registerRepository 幂等写入并按根路径唯一约束', (t) => {
  const { baseDir, repoA, db } = createWorkspace(t);
  const root = canonicalizeRoot(repoA);
  const created = registerRepository(db, baseDir, root, 1000);
  assert.equal(created.canonical_root, root);
  assert.equal(created.cache_state, 'empty');
  assert.equal(created.index_bytes, 0);
  assert.equal(created.last_accessed_at, 1000);
  assert.equal(created.index_path, `repositories/${created.repo_id}/index.sqlite`);
  assert.equal(resolveIndexPath(baseDir, created.repo_id), path.join(baseDir, created.index_path));
  const again = registerRepository(db, baseDir, root, 2000);
  assert.equal(again.repo_id, created.repo_id);
  assert.equal(again.last_accessed_at, 1000);
  assert.equal(db.prepare('SELECT COUNT(*) AS count FROM repository_cache').get().count, 1);
  assert.equal(getRepositoryByRoot(db, root).repo_id, created.repo_id);
});

test('touchRepositoryAccessed 与 updateRepositoryCache 更新对应字段', (t) => {
  const { baseDir, repoA, db } = createWorkspace(t);
  const root = canonicalizeRoot(repoA);
  const record = registerRepository(db, baseDir, root, 100);
  const touched = touchRepositoryAccessed(db, record.repo_id, 500);
  assert.equal(touched.last_accessed_at, 500);
  const updated = updateRepositoryCache(db, record.repo_id, {
    cacheState: 'ready',
    indexBytes: 4096,
    lastIndexedAt: 600,
  });
  assert.equal(updated.cache_state, 'ready');
  assert.equal(updated.index_bytes, 4096);
  assert.equal(updated.last_indexed_at, 600);
  assert.equal(updated.last_accessed_at, 500);
  assert.equal(getRepository(db, 'missing'), null);
});

test('listRepositories 按最近访问时间升序排列', (t) => {
  const { baseDir, repoA, repoB, db } = createWorkspace(t);
  const first = registerRepository(db, baseDir, canonicalizeRoot(repoA), 300);
  const second = registerRepository(db, baseDir, canonicalizeRoot(repoB), 100);
  touchRepositoryAccessed(db, first.repo_id, 50);
  const ordered = listRepositories(db).map((row) => row.repo_id);
  assert.deepEqual(ordered, [first.repo_id, second.repo_id]);
});
