// 2026-12-16 pj 创建：SQLite 目录库 catalog.sqlite 管理仓库身份、缓存元数据与访问时间
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { migrateCatalog } = require('./migrations');
const { openDatabase } = require('./repository');

const CATALOG_FILE_NAME = 'catalog.sqlite';
const REPOSITORIES_DIR_NAME = 'repositories';

/**
 * 将仓库根路径规范化成真实绝对路径，不存在时报错。
 * 输入：用户/项目空间提供的仓库路径；输出：规范化真实路径。
 */
function canonicalizeRoot(rootPath) {
  if (!rootPath || typeof rootPath !== 'string') {
    throw new Error('缺少仓库根路径');
  }
  return fs.realpathSync(path.resolve(rootPath));
}

/**
 * 由规范化根路径稳定派生 repo_id。
 * 输入：规范化真实根路径；输出：64 位十六进制字符串。
 */
function deriveRepoId(canonicalRoot) {
  return crypto.createHash('sha256').update(canonicalRoot).digest('hex');
}

/**
 * 计算仓库索引库相对目录的路径（相对 baseDir 使用 / 分隔）。
 * 输入：repo_id；输出：repositories/<repo_id>/index.sqlite。
 */
function repositoryRelativeIndexPath(repoId) {
  return `${REPOSITORIES_DIR_NAME}/${repoId}/index.sqlite`;
}

/**
 * 解析仓库索引库绝对路径。
 * 输入：baseDir 与 repo_id；输出：绝对路径。
 */
function resolveIndexPath(baseDir, repoId) {
  return path.join(baseDir, REPOSITORIES_DIR_NAME, repoId, 'index.sqlite');
}

/**
 * 打开目录库并执行迁移。
 * 输入：索引根目录 baseDir；输出：已迁移的 catalog 连接。
 */
function openCatalog(baseDir) {
  fs.mkdirSync(baseDir, { recursive: true });
  const catalogPath = path.join(baseDir, CATALOG_FILE_NAME);
  const db = openDatabase(catalogPath);
  migrateCatalog(db);
  return db;
}

/**
 * 注册或更新仓库缓存记录，返回当前记录。
 * 输入：catalog 连接、baseDir、规范化根路径与可选时间戳；输出：repository_cache 记录。
 */
function registerRepository(db, baseDir, canonicalRoot, now = Date.now()) {
  const repoId = deriveRepoId(canonicalRoot);
  const indexPath = repositoryRelativeIndexPath(repoId);
  const existing = db.prepare('SELECT * FROM repository_cache WHERE canonical_root = ?').get(canonicalRoot);
  if (existing) {
    return existing;
  }
  db.prepare(
    `INSERT INTO repository_cache
      (repo_id, canonical_root, last_accessed_at, cache_state, index_path, index_bytes, last_indexed_at)
     VALUES (?, ?, ?, 'empty', ?, 0, NULL)`
  ).run(repoId, canonicalRoot, now, indexPath);
  return getRepository(db, repoId);
}

/**
 * 按 repo_id 读取仓库缓存记录，不存在返回 null。
 * 输入：catalog 连接与 repo_id；输出：记录对象或 null。
 */
function getRepository(db, repoId) {
  return db.prepare('SELECT * FROM repository_cache WHERE repo_id = ?').get(repoId) || null;
}

/**
 * 按规范化根路径读取仓库缓存记录，不存在返回 null。
 * 输入：catalog 连接与 canonicalRoot；输出：记录对象或 null。
 */
function getRepositoryByRoot(db, canonicalRoot) {
  return db.prepare('SELECT * FROM repository_cache WHERE canonical_root = ?').get(canonicalRoot) || null;
}

/**
 * 更新仓库的显式访问时间，仅供打开仓库或实际关系查询调用。
 * 输入：catalog 连接、repo_id 与时间戳；输出：更新后的记录或 null。
 */
function touchRepositoryAccessed(db, repoId, now = Date.now()) {
  db.prepare('UPDATE repository_cache SET last_accessed_at = ? WHERE repo_id = ?').run(now, repoId);
  return getRepository(db, repoId);
}

/**
 * 更新仓库缓存状态、索引大小与最近索引时间。
 * 输入：catalog 连接、repo_id 与补丁字段；输出：更新后的记录或 null。
 */
function updateRepositoryCache(db, repoId, patch) {
  const updates = [];
  const values = [];
  const mapping = {
    cacheState: 'cache_state',
    indexBytes: 'index_bytes',
    lastIndexedAt: 'last_indexed_at',
  };
  for (const [field, column] of Object.entries(mapping)) {
    if (patch[field] !== undefined) {
      updates.push(`${column} = ?`);
      values.push(patch[field]);
    }
  }
  if (updates.length > 0) {
    db.prepare(`UPDATE repository_cache SET ${updates.join(', ')} WHERE repo_id = ?`).run(...values, repoId);
  }
  return getRepository(db, repoId);
}

/**
 * 按最近访问时间从旧到新列出全部仓库记录。
 * 输入：catalog 连接；输出：记录数组。
 */
function listRepositories(db) {
  return db.prepare('SELECT * FROM repository_cache ORDER BY last_accessed_at ASC, repo_id ASC').all();
}

module.exports = {
  CATALOG_FILE_NAME,
  REPOSITORIES_DIR_NAME,
  canonicalizeRoot,
  deriveRepoId,
  repositoryRelativeIndexPath,
  resolveIndexPath,
  openCatalog,
  registerRepository,
  getRepository,
  getRepositoryByRoot,
  touchRepositoryAccessed,
  updateRepositoryCache,
  listRepositories,
};
