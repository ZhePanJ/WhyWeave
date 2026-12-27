// 2026-12-16 pj 创建：单仓库索引库 schema、约束、事务与 index_state 测试
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { DatabaseSync } = require('node:sqlite');
const { applyMigrations, getSchemaVersion, REPOSITORY_MIGRATIONS } = require('../../code-index/store/migrations');
const {
  closeDatabase,
  getIndexState,
  inTransaction,
  openRepositoryDatabase,
  updateIndexState,
} = require('../../code-index/store/repository');

// 创建临时数据库目录，调用方负责在关闭连接后移除目录。
// 输入：无；输出：临时目录与测试数据库路径。
function createTempDbPath() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'whyweave-store-'));
  return { dir, dbPath: path.join(dir, 'repositories', 'repo1', 'index.sqlite') };
}

// 关闭数据库连接后再删除临时目录，避免 Windows 上因文件占用删除失败。
// 输入：数据库连接与临时目录；输出：无。
function cleanupDatabaseDir(db, dir) {
  try {
    closeDatabase(db);
  } finally {
    removeTempDir(dir);
  }
}

// 删除临时目录，并在 Windows 文件句柄短暂占用时重试。
// 输入：临时目录路径；输出：无。
function removeTempDir(dir) {
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
}

function insertSampleFacts(db) {
  db.exec('BEGIN');
  const file = db.prepare(
    `INSERT INTO files (relative_path, language, sha256, size, mtime_ms, grammar_version, parse_status)
     VALUES ('a.js', 'javascript', 'abc', 10, 1, '0.25.0', 'parsed')`
  ).run();
  const fileId = Number(file.lastInsertRowid);
  const scope = db.prepare(
    `INSERT INTO scopes (file_id, kind, start_byte, end_byte, start_row, start_column, end_row, end_column)
     VALUES (?, 'function', 0, 9, 0, 0, 0, 9)`
  ).run(fileId);
  const scopeId = Number(scope.lastInsertRowid);
  const symbol = db.prepare(
    `INSERT INTO symbols (file_id, scope_id, name, qualified_name, kind, start_byte, end_byte,
       start_row, start_column, end_row, end_column)
     VALUES (?, ?, 'f', 'f', 'function', 0, 9, 0, 0, 0, 9)`
  ).run(fileId, scopeId);
  const symbolId = Number(symbol.lastInsertRowid);
  const site = db.prepare(
    `INSERT INTO reference_sites (file_id, scope_id, owner_symbol_id, name, role, start_byte, end_byte,
       start_row, start_column, end_row, end_column)
     VALUES (?, ?, ?, 'f', 'call', 20, 21, 1, 0, 1, 1)`
  ).run(fileId, scopeId, symbolId);
  const referenceId = Number(site.lastInsertRowid);
  db.prepare(
    `INSERT INTO reference_bindings (reference_id, status, target_symbol_id, method, confidence)
     VALUES (?, 'resolved', ?, 'lexical_scope', 'high')`
  ).run(referenceId, symbolId);
  db.prepare(
    `INSERT INTO reference_candidates (reference_id, candidate_symbol_id, rank, reason)
     VALUES (?, ?, 0, 'same_name')`
  ).run(referenceId, symbolId);
  db.exec('COMMIT');
  return { fileId, scopeId, symbolId, referenceId };
}

test('openRepositoryDatabase 创建全部表并设置版本 3', (t) => {
  const { dir, dbPath } = createTempDbPath();
  const db = openRepositoryDatabase(dbPath);
  t.after(() => cleanupDatabaseDir(db, dir));
  assert.equal(getSchemaVersion(db), 3);
  const tables = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
    .all()
    .map((row) => row.name);
  for (const name of [
    'files', 'index_state', 'reference_bindings', 'reference_candidates',
    'reference_sites', 'scopes', 'symbols',
  ]) {
    assert.ok(tables.includes(name), `缺少表 ${name}`);
  }
  const indexes = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'index'")
    .all()
    .map((row) => row.name);
  assert.ok(indexes.includes('idx_reference_sites_name'), '缺少引用名称索引');
  for (const indexName of [
    'idx_scopes_parent',
    'idx_symbols_scope',
    'idx_reference_sites_scope',
    'idx_reference_bindings_target_file',
  ]) {
    assert.ok(indexes.includes(indexName), `缺少外键级联索引 ${indexName}`);
  }
  const journal = db.prepare('PRAGMA journal_mode').get();
  assert.equal(String(journal.journal_mode).toLowerCase(), 'wal');
  const foreignKeys = db.prepare('PRAGMA foreign_keys').get();
  assert.equal(Number(foreignKeys.foreign_keys), 1);
});

test('重复打开同库保持幂等且唯一约束生效', (t) => {
  const { dir, dbPath } = createTempDbPath();
  const first = openRepositoryDatabase(dbPath);
  let openDb = first;
  t.after(() => {
    try {
      if (openDb) {
        closeDatabase(openDb);
      }
    } finally {
      removeTempDir(dir);
    }
  });
  const { fileId } = inTransaction(first, () => insertSampleFactsOutsideTransaction(first));
  assert.ok(fileId > 0);
  closeDatabase(first);
  openDb = null;
  const second = openRepositoryDatabase(dbPath);
  openDb = second;
  assert.equal(second.prepare('SELECT COUNT(*) AS count FROM files').get().count, 1);
  assert.throws(
    () => second.prepare("INSERT INTO files (relative_path) VALUES ('a.js')").run(),
    /UNIQUE/
  );
});

function insertSampleFactsOutsideTransaction(db) {
  const file = db.prepare("INSERT INTO files (relative_path, parse_status) VALUES ('a.js', 'parsed')").run();
  return { fileId: Number(file.lastInsertRowid) };
}

test('删除文件级联清理作用域、符号、引用、绑定与候选', (t) => {
  const { dir, dbPath } = createTempDbPath();
  const db = openRepositoryDatabase(dbPath);
  t.after(() => cleanupDatabaseDir(db, dir));
  const { fileId } = insertSampleFacts(db);
  db.prepare('SELECT COUNT(*) FROM reference_bindings').get();
  db.prepare('DELETE FROM files WHERE file_id = ?').run(fileId);
  for (const table of ['scopes', 'symbols', 'reference_sites', 'reference_bindings', 'reference_candidates']) {
    assert.equal(db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get().count, 0, `${table} 未清空`);
  }
});

test('inTransaction 在异常时回滚全部写入', (t) => {
  const { dir, dbPath } = createTempDbPath();
  const db = openRepositoryDatabase(dbPath);
  t.after(() => cleanupDatabaseDir(db, dir));
  assert.throws(() => {
    inTransaction(db, () => {
      db.prepare("INSERT INTO files (relative_path, parse_status) VALUES ('b.js', 'parsed')").run();
      throw new Error('boom');
    });
  }, /boom/);
  assert.equal(db.prepare('SELECT COUNT(*) AS count FROM files').get().count, 0);
});

test('index_state 可读取并局部更新字段', (t) => {
  const { dir, dbPath } = createTempDbPath();
  const db = openRepositoryDatabase(dbPath);
  t.after(() => cleanupDatabaseDir(db, dir));
  assert.equal(getIndexState(db).syntax_status, 'empty');
  const updated = updateIndexState(db, {
    syntaxStatus: 'partial',
    bindingStatus: 'ready',
    scanGeneration: 3,
    runtimeVersionsHash: 'hash-1',
    truncated: true,
    progressJson: { done: 2, total: 5 },
    errorMessage: 'too large',
  });
  assert.equal(updated.syntax_status, 'partial');
  assert.equal(updated.binding_status, 'ready');
  assert.equal(updated.scan_generation, 3);
  assert.equal(updated.truncated, 1);
  assert.deepEqual(JSON.parse(updated.progress_json), { done: 2, total: 5 });
  const partialUpdate = updateIndexState(db, { errorMessage: null });
  assert.equal(partialUpdate.syntax_status, 'partial');
  assert.equal(partialUpdate.error_message, null);
});

test('applyMigrations 拒绝高于代码支持的 schema 版本', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'whyweave-migration-'));
  const db = new DatabaseSync(path.join(dir, 'future.sqlite'));
  t.after(() => {
    try {
      db.close();
    } finally {
      removeTempDir(dir);
    }
  });
  db.exec('PRAGMA user_version = 99');
  assert.throws(() => applyMigrations(db, REPOSITORY_MIGRATIONS), /高于当前支持的/);
});
