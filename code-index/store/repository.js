// 2026-12-16 pj 创建：单仓库索引库连接、事务与 index_state 读写
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { migrateRepository } = require('./migrations');

const BUSY_TIMEOUT_MS = 5000;

/**
 * 打开 SQLite 数据库并设置外键、WAL 与 busy_timeout。
 * 输入：数据库文件路径与可选创建目录开关；输出：DatabaseSync 连接。
 */
function openDatabase(dbPath, options = {}) {
  if (options.createDir !== false) {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON');
  db.exec('PRAGMA journal_mode = WAL');
  db.exec(`PRAGMA busy_timeout = ${BUSY_TIMEOUT_MS}`);
  return db;
}

/**
 * 在一个立即事务中执行同步写函数，异常时回滚并重新抛出。
 * 输入：数据库连接与同步函数；输出：函数返回值。
 */
function inTransaction(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

/**
 * 确保 index_state 单行存在并返回其内容。
 * 输入：仓库库连接；输出：index_state 字段对象。
 */
function getIndexState(db) {
  db.prepare('INSERT OR IGNORE INTO index_state (id) VALUES (1)').run();
  return db.prepare('SELECT * FROM index_state WHERE id = 1').get();
}

/**
 * 更新 index_state 指定字段，忽略未提供的字段。
 * 输入：仓库库连接与字段补丁对象；输出：更新后的 index_state 对象。
 */
function updateIndexState(db, patch) {
  const allowed = {
    syntax_status: patch.syntaxStatus,
    binding_status: patch.bindingStatus,
    scan_generation: patch.scanGeneration,
    runtime_versions_hash: patch.runtimeVersionsHash,
    parser_version: patch.parserVersion,
    binder_version: patch.binderVersion,
    progress_json: patch.progressJson === undefined ? undefined : JSON.stringify(patch.progressJson),
    last_success_at: patch.lastSuccessAt,
    truncated: patch.truncated === undefined ? undefined : (patch.truncated ? 1 : 0),
    error_message: patch.errorMessage === undefined ? undefined : patch.errorMessage,
  };
  const entries = Object.entries(allowed).filter(([, value]) => value !== undefined);
  if (entries.length > 0) {
    const assignments = entries.map(([column]) => `${column} = ?`).join(', ');
    const values = entries.map(([, value]) => value);
    db.prepare(`UPDATE index_state SET ${assignments} WHERE id = 1`).run(...values);
  }
  return getIndexState(db);
}

/**
 * 打开单仓库索引库：创建父目录、执行迁移并确保 index_state 存在。
 * 输入：index.sqlite 路径；输出：已初始化 schema 的数据库连接。
 */
function openRepositoryDatabase(indexPath) {
  const db = openDatabase(indexPath);
  migrateRepository(db);
  getIndexState(db);
  return db;
}

/**
 * 关闭数据库连接，空值安全。
 * 输入：数据库连接或 null；输出：无。
 */
function closeDatabase(db) {
  if (db) {
    db.close();
  }
}

module.exports = {
  openDatabase,
  inTransaction,
  getIndexState,
  updateIndexState,
  openRepositoryDatabase,
  closeDatabase,
};
