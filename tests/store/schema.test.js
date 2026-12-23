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

function createTempDbPath(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'whyweave-store-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return path.join(dir, 'repositories', 'repo1', 'index.sqlite');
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
  const dbPath = createTempDbPath(t);
  const db = openRepositoryDatabase(dbPath);
  t.after(() => closeDatabase(db));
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
  const dbPath = createTempDbPath(t);
  const first = openRepositoryDatabase(dbPath);
  const { fileId } = inTransaction(first, () => insertSampleFactsOutsideTransaction(first));
  assert.ok(fileId > 0);
  closeDatabase(first);
  const second = openRepositoryDatabase(dbPath);
  t.after(() => closeDatabase(second));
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
  const db = openRepositoryDatabase(createTempDbPath(t));
  t.after(() => closeDatabase(db));
  const { fileId } = insertSampleFacts(db);
  db.prepare('SELECT COUNT(*) FROM reference_bindings').get();
  db.prepare('DELETE FROM files WHERE file_id = ?').run(fileId);
  for (const table of ['scopes', 'symbols', 'reference_sites', 'reference_bindings', 'reference_candidates']) {
    assert.equal(db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get().count, 0, `${table} 未清空`);
  }
});

test('inTransaction 在异常时回滚全部写入', (t) => {
  const db = openRepositoryDatabase(createTempDbPath(t));
  t.after(() => closeDatabase(db));
  assert.throws(() => {
    inTransaction(db, () => {
      db.prepare("INSERT INTO files (relative_path, parse_status) VALUES ('b.js', 'parsed')").run();
      throw new Error('boom');
    });
  }, /boom/);
  assert.equal(db.prepare('SELECT COUNT(*) AS count FROM files').get().count, 0);
});

test('index_state 可读取并局部更新字段', (t) => {
  const db = openRepositoryDatabase(createTempDbPath(t));
  t.after(() => closeDatabase(db));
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
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const db = new DatabaseSync(path.join(dir, 'future.sqlite'));
  t.after(() => db.close());
  db.exec('PRAGMA user_version = 99');
  assert.throws(() => applyMigrations(db, REPOSITORY_MIGRATIONS), /高于当前支持的/);
});
