// 2026-12-16 pj 创建：代码索引缓存体积统计与按容量/闲置期限的 LRU 淘汰
'use strict';

const fs = require('node:fs');
const { getRepository, listRepositories, resolveIndexPath, updateRepositoryCache } = require('./catalog');
const { closeDatabase, openRepositoryDatabase } = require('./repository');

const DEFAULT_MAX_TOTAL_BYTES = 512 * 1024 * 1024;
const DEFAULT_IDLE_DAYS = 30;
const SIDECAR_SUFFIXES = ['', '-wal', '-shm'];
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * 计算单个仓库索引文件及 -wal/-shm sidecar 的总磁盘字节数。
 * 输入：baseDir 与 repo_id；输出：字节数，文件缺失部分计 0。
 */
function computeRepositoryIndexBytes(baseDir, repoId) {
  const indexPath = resolveIndexPath(baseDir, repoId);
  let total = 0;
  for (const suffix of SIDECAR_SUFFIXES) {
    try {
      total += fs.statSync(`${indexPath}${suffix}`).size;
    } catch (error) {
      if (error.code !== 'ENOENT') {
        throw error;
      }
    }
  }
  return total;
}

/**
 * 删除仓库索引主文件与 -wal/-shm sidecar，文件不存在时忽略。
 * 输入：baseDir 与 repo_id；输出：无。
 */
function deleteRepositoryIndexFiles(baseDir, repoId) {
  const indexPath = resolveIndexPath(baseDir, repoId);
  for (const suffix of SIDECAR_SUFFIXES) {
    fs.rmSync(`${indexPath}${suffix}`, { force: true });
  }
}

/**
 * 刷新目录库中所有未淘汰仓库的索引体积并返回总字节数。
 * 输入：catalog 连接与 baseDir；输出：全部仓库索引体积总和。
 */
function refreshCacheSizes(catalogDb, baseDir) {
  let totalBytes = 0;
  for (const repository of listRepositories(catalogDb)) {
    if (repository.cache_state === 'evicted') {
      continue;
    }
    const indexBytes = computeRepositoryIndexBytes(baseDir, repository.repo_id);
    totalBytes += indexBytes;
    if (indexBytes !== repository.index_bytes) {
      updateRepositoryCache(catalogDb, repository.repo_id, { indexBytes });
    }
  }
  return totalBytes;
}

/**
 * 选出可淘汰候选：排除活动仓库与已淘汰仓库，按最近访问时间从旧到新排序。
 * 输入：目录库记录、活动仓库集合与当前时间；输出：候选记录数组。
 */
function selectCandidates(repositories, activeRepoIds, now) {
  return repositories
    .filter((repository) => !activeRepoIds.has(repository.repo_id))
    .filter((repository) => repository.cache_state !== 'evicted')
    .filter((repository) => repository.cache_state !== 'indexing')
    .sort((left, right) => left.last_accessed_at - right.last_accessed_at || left.repo_id.localeCompare(right.repo_id));
}

/**
 * 执行单个仓库淘汰：调用前置钩子停止 Worker/关闭连接，删除索引文件并标记 evicted。
 * 输入：catalog 连接、baseDir、仓库记录、当前时间与前置钩子；输出：无。
 */
async function evictRepository(catalogDb, baseDir, repository, now, hooks) {
  if (typeof hooks.beforeEvict === 'function') {
    await hooks.beforeEvict(repository);
  }
  deleteRepositoryIndexFiles(baseDir, repository.repo_id);
  updateRepositoryCache(catalogDb, repository.repo_id, {
    cacheState: 'evicted',
    indexBytes: 0,
  });
  void now;
}

/**
 * 按闲置期限与容量预算执行 LRU 淘汰，活动仓库不参与；返回本次淘汰摘要。
 * 输入：{ catalogDb, baseDir, budgetBytes, idleDays, now, activeRepoIds, beforeEvict }；
 * 输出：{ evictedRepoIds, totalBytes }。
 */
async function runEviction(options) {
  const catalogDb = options.catalogDb;
  const baseDir = options.baseDir;
  const now = options.now === undefined ? Date.now() : options.now;
  const budgetBytes = options.budgetBytes === undefined ? DEFAULT_MAX_TOTAL_BYTES : options.budgetBytes;
  const idleDays = options.idleDays === undefined ? DEFAULT_IDLE_DAYS : options.idleDays;
  const activeRepoIds = options.activeRepoIds || new Set();
  const hooks = { beforeEvict: options.beforeEvict };
  let totalBytes = refreshCacheSizes(catalogDb, baseDir);
  const candidates = selectCandidates(listRepositories(catalogDb), activeRepoIds, now);
  const evictedRepoIds = [];
  const idleCutoff = now - idleDays * DAY_MS;

  for (const repository of candidates) {
    if (repository.last_accessed_at >= idleCutoff && totalBytes <= budgetBytes) {
      break;
    }
    const freedBytes = computeRepositoryIndexBytes(baseDir, repository.repo_id);
    await evictRepository(catalogDb, baseDir, repository, now, hooks);
    totalBytes -= freedBytes;
    evictedRepoIds.push(repository.repo_id);
  }
  return { evictedRepoIds, totalBytes };
}

/**
 * 确保仓库连接可用：已淘汰仓库重新创建空索引库并返回连接。
 * 输入：catalog 连接、baseDir、repo_id；输出：已打开的仓库数据库连接。
 */
function openOrRecreateRepository(catalogDb, baseDir, repoId, now = Date.now()) {
  const repository = getRepository(catalogDb, repoId);
  if (!repository) {
    throw new Error(`未知仓库: ${repoId}`);
  }
  const indexPath = resolveIndexPath(baseDir, repoId);
  const db = openRepositoryDatabase(indexPath);
  if (repository.cache_state === 'evicted') {
    updateRepositoryCache(catalogDb, repoId, { cacheState: 'empty', indexBytes: 0 });
  }
  void now;
  return db;
}

/**
 * 关闭数据库连接辅助导出，供调用方在淘汰前释放连接。
 * 输入：数据库连接；输出：无。
 */
function closeRepositoryHandle(db) {
  closeDatabase(db);
}

module.exports = {
  DEFAULT_MAX_TOTAL_BYTES,
  DEFAULT_IDLE_DAYS,
  computeRepositoryIndexBytes,
  deleteRepositoryIndexFiles,
  refreshCacheSizes,
  runEviction,
  openOrRecreateRepository,
  closeRepositoryHandle,
};
