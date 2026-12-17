// 2026-12-16 pj 创建：词法作用域绑定、遮蔽、候选与未支持状态测试
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { openRepositoryDatabase, inTransaction, updateIndexState } = require('../../code-index/store/repository');
const { replaceFileFacts } = require('../../code-index/scan/scanner');
const { bindRepository, invalidateBindings, BINDER_VERSION } = require('../../code-index/binder/binder');
const { getIndexState } = require('../../code-index/store/repository');

function range(row, startColumn, endColumn) {
  return { startByte: startColumn, endByte: endColumn, startRow: 0, startColumn, endRow: 0, endColumn };
}

function buildScopesAndSymbols() {
  const scopes = [
    { kind: 'module', name: null, parentIndex: null, startByte: 0, endByte: 1000, startRow: 0, startColumn: 0, endRow: 100, endColumn: 0 },
    { kind: 'function', name: 'outer', parentIndex: 0, startByte: 100, endByte: 800, startRow: 10, startColumn: 0, endRow: 80, endColumn: 0 },
    { kind: 'block', name: null, parentIndex: 1, startByte: 300, endByte: 500, startRow: 30, startColumn: 0, endRow: 50, endColumn: 0 },
  ];
  const symbols = [
    { name: 'x', qualifiedName: 'x', kind: 'variable', scopeIndex: 0, signature: null, ...range(null, 1, 2) },
    { name: 'outer', qualifiedName: 'outer', kind: 'function', scopeIndex: 0, signature: 'outer()', ...range(null, 3, 8) },
    { name: 'x', qualifiedName: 'outer.x', kind: 'parameter', scopeIndex: 1, signature: null, ...range(null, 4, 5) },
    { name: 'y', qualifiedName: 'outer.y', kind: 'variable', scopeIndex: 2, signature: null, ...range(null, 6, 7) },
    { name: 'dup', qualifiedName: 'outer.dup', kind: 'variable', scopeIndex: 1, signature: null, ...range(null, 8, 9) },
    { name: 'dup', qualifiedName: 'outer.dup', kind: 'parameter', scopeIndex: 1, signature: null, ...range(null, 10, 11) },
  ];
  const references = [
    { name: 'x', role: 'read', scopeIndex: 2, ownerSymbolIndex: 1, detail: null, ...range(null, 20, 21) },
    { name: 'y', role: 'read', scopeIndex: 2, ownerSymbolIndex: 1, detail: null, ...range(null, 22, 23) },
    { name: 'x', role: 'read', scopeIndex: 0, ownerSymbolIndex: null, detail: null, ...range(null, 24, 25) },
    { name: 'outer', role: 'call', scopeIndex: 1, ownerSymbolIndex: 1, detail: null, ...range(null, 26, 31) },
    { name: 'missing', role: 'read', scopeIndex: 2, ownerSymbolIndex: 1, detail: null, ...range(null, 32, 39) },
    { name: 'dup', role: 'read', scopeIndex: 1, ownerSymbolIndex: 1, detail: null, ...range(null, 40, 43) },
  ];
  return { scopes, symbols, references };
}

function setupRepo() {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'whyweave-binder-'));
  const dbPath = path.join(base, 'index.sqlite');
  const db = openRepositoryDatabase(dbPath);
  replaceFileFacts(db, {
    relativePath: 'src/a.js',
    language: 'javascript',
    sha256: 'a'.repeat(64),
    size: 100,
    mtimeMs: 1,
    grammarVersion: '0.25.0',
    parseStatus: 'parsed',
  }, buildScopesAndSymbols());
  replaceFileFacts(db, {
    relativePath: 'src/note.txt',
    language: 'unsupported',
    sha256: 'b'.repeat(64),
    size: 10,
    mtimeMs: 1,
    grammarVersion: null,
    parseStatus: 'unsupported',
  }, null);
  inTransaction(db, () => {
    const file = db.prepare('SELECT file_id FROM files WHERE relative_path = ?').get('src/note.txt');
    const scope = db.prepare('SELECT scope_id FROM scopes WHERE file_id = ?').get(file.file_id);
    if (!scope) {
      db.prepare('INSERT INTO scopes (file_id, parent_scope_id, kind, start_byte, end_byte, start_row, start_column, end_row, end_column) VALUES (?, NULL, ?, 0, 5, 0, 0, 0, 5)')
        .run(file.file_id, 'module');
    }
    const scopeId = db.prepare('SELECT scope_id FROM scopes WHERE file_id = ?').get(file.file_id).scope_id;
    db.prepare('INSERT INTO reference_sites (file_id, scope_id, owner_symbol_id, name, role, start_byte, end_byte, start_row, start_column, end_row, end_column) VALUES (?, ?, NULL, ?, ?, 0, 1, 0, 0, 0, 1)')
      .run(file.file_id, scopeId, 'anything', 'read');
  });
  updateIndexState(db, { syntaxStatus: 'ready' });
  return { base, db };
}

test('词法绑定按最近作用域解析并保留遮蔽与候选/未解析/不支持状态', () => {
  const { base, db } = setupRepo();
  try {
    const stats = bindRepository(db);
    assert.equal(stats.total, 7);
    assert.equal(stats.resolved, 4);
    assert.equal(stats.ambiguous, 1);
    assert.equal(stats.unresolved, 1);
    assert.equal(stats.unsupported, 1);
    const bindings = db.prepare(`
      SELECT r.name, r.role, r.start_column, b.status, b.method, b.confidence, s.qualified_name AS target
      FROM reference_sites r
      JOIN reference_bindings b ON b.reference_id = r.reference_id
      LEFT JOIN symbols s ON s.symbol_id = b.target_symbol_id
      ORDER BY r.file_id, r.start_column
    `).all().map((row) => ({ ...row }));
    const byColumn = new Map(bindings.map((row) => [row.start_column, row]));
    assert.equal(byColumn.get(20).target, 'outer.x');
    assert.equal(byColumn.get(22).target, 'outer.y');
    assert.equal(byColumn.get(24).target, 'x');
    assert.equal(byColumn.get(26).target, 'outer');
    assert.equal(byColumn.get(26).method, 'lexical_scope');
    assert.equal(byColumn.get(26).confidence, 'high');
    assert.equal(byColumn.get(32).status, 'unresolved');
    assert.equal(byColumn.get(40).status, 'ambiguous');
    assert.equal(byColumn.get(40).target, null);
    const ambiguousCandidates = db.prepare(`
      SELECT COUNT(*) AS count FROM reference_candidates rc
      JOIN reference_sites r ON r.reference_id = rc.reference_id
      WHERE r.start_column = 40
    `).get().count;
    assert.equal(ambiguousCandidates, 2);
    const unsupported = db.prepare(`
      SELECT b.status FROM reference_bindings b
      JOIN reference_sites r ON r.reference_id = b.reference_id
      JOIN files f ON f.file_id = r.file_id
      WHERE f.relative_path = 'src/note.txt'
    `).get();
    assert.equal(unsupported.status, 'unsupported');
    const state = getIndexState(db);
    assert.equal(state.binding_status, 'ready');
    assert.equal(state.binder_version, BINDER_VERSION);
  } finally {
    db.close();
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test('invalidateBindings 将已有绑定置为失效待解析并清除候选', () => {
  const { base, db } = setupRepo();
  try {
    bindRepository(db);
    invalidateBindings(db);
    const remainingResolved = db.prepare("SELECT COUNT(*) AS count FROM reference_bindings WHERE status = 'resolved'").get().count;
    assert.equal(remainingResolved, 0);
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM reference_candidates').get().count, 0);
    assert.equal(getIndexState(db).binding_status, 'pending');
    bindRepository(db);
    assert.equal(getIndexState(db).binding_status, 'ready');
  } finally {
    db.close();
    fs.rmSync(base, { recursive: true, force: true });
  }
});
