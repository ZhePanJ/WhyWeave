// 2026-12-16 pj 创建：查询层引用计数、引用位置、候选、调用层级与类型依赖测试
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { openRepositoryDatabase, inTransaction } = require('../code-index/store/repository');
const {
  findSymbols,
  getReferenceCounts,
  listFileDeclarations,
  getSymbolReferences,
  queryCandidateReferences,
  queryCallHierarchy,
  queryTypeDependencies,
} = require('../code-index/queries');

function buildQueryDb() {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'whyweave-queries-'));
  const db = openRepositoryDatabase(path.join(base, 'index.sqlite'));
  inTransaction(db, () => {
    const insertFile = db.prepare('INSERT INTO files (relative_path, language, sha256, size, mtime_ms, grammar_version, parse_status) VALUES (?, ?, ?, 10, 1, ?, ?)');
    const fileA = Number(insertFile.run('src/a.js', 'javascript', 'a'.repeat(64), '0.25.0', 'parsed').lastInsertRowid);
    const fileB = Number(insertFile.run('src/b.js', 'javascript', 'b'.repeat(64), '0.25.0', 'parsed').lastInsertRowid);
    const insertScope = db.prepare('INSERT INTO scopes (file_id, parent_scope_id, kind, name, start_byte, end_byte, start_row, start_column, end_row, end_column) VALUES (?, ?, ?, ?, ?, 100, 0, 0, 10, 0)');
    const scopeA = Number(insertScope.run(fileA, null, 'module', null, 0).lastInsertRowid);
    const scopeA2 = Number(insertScope.run(fileA, null, 'module', null, 1).lastInsertRowid);
    const classScope = Number(insertScope.run(fileA, scopeA, 'class', 'A', 2).lastInsertRowid);
    const scopeB = Number(insertScope.run(fileB, null, 'module', null, 0).lastInsertRowid);
    const insertSymbol = db.prepare('INSERT INTO symbols (file_id, scope_id, name, qualified_name, kind, signature, start_byte, end_byte, start_row, start_column, end_row, end_column) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 0, 1, 10)');
    const methodRun = Number(insertSymbol.run(fileA, classScope, 'run', 'A.run', 'method', 'run()', 10, 15).lastInsertRowid);
    const methodOther = Number(insertSymbol.run(fileA, classScope, 'other', 'A.other', 'method', 'other()', 20, 25).lastInsertRowid);
    const classA = Number(insertSymbol.run(fileA, scopeA, 'A', 'A', 'class', null, 0, 5).lastInsertRowid);
    const caller1 = Number(insertSymbol.run(fileA, scopeA2, 'callerOne', 'callerOne', 'function', 'callerOne()', 30, 35).lastInsertRowid);
    const caller2 = Number(insertSymbol.run(fileA, scopeA2, 'callerTwo', 'callerTwo', 'function', 'callerTwo()', 40, 45).lastInsertRowid);
    const helper = Number(insertSymbol.run(fileB, scopeB, 'helper', 'helper', 'function', 'helper()', 5, 10).lastInsertRowid);
    const baseClass = Number(insertSymbol.run(fileB, scopeB, 'Base', 'Base', 'class', null, 15, 20).lastInsertRowid);
    const iface = Number(insertSymbol.run(fileB, scopeB, 'Iface', 'Iface', 'interface', null, 25, 30).lastInsertRowid);
    const typeList = Number(insertSymbol.run(fileB, scopeB, 'List', 'List', 'class', null, 35, 40).lastInsertRowid);
    const insertRef = db.prepare('INSERT INTO reference_sites (file_id, scope_id, owner_symbol_id, name, role, detail, start_byte, end_byte, start_row, start_column, end_row, end_column) VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?)');
    const resolvedOne = Number(insertRef.run(fileA, scopeA2, caller1, 'run', 'call', 50, 53, 5, 2, 5, 5).lastInsertRowid);
    const resolvedTwo = Number(insertRef.run(fileA, scopeA2, caller1, 'run', 'call', 60, 63, 6, 2, 6, 5).lastInsertRowid);
    const resolvedThree = Number(insertRef.run(fileA, scopeA2, caller2, 'run', 'call', 70, 73, 7, 2, 7, 5).lastInsertRowid);
    const callHelper = Number(insertRef.run(fileA, scopeA2, methodRun, 'helper', 'call', 80, 86, 8, 2, 8, 8).lastInsertRowid);
    const ambiguousRef = Number(insertRef.run(fileB, scopeB, null, 'run', 'call', 90, 93, 9, 2, 9, 5).lastInsertRowid);
    const unresolvedRef = Number(insertRef.run(fileB, scopeB, null, 'run', 'read', 95, 98, 9, 10, 9, 13).lastInsertRowid);
    const readRef = Number(insertRef.run(fileA, scopeA, classA, 'helper', 'read', 10, 16, 1, 5, 1, 11).lastInsertRowid);
    const extendsRef = Number(insertRef.run(fileA, scopeA, classA, 'Base', 'extends', 1, 5, 0, 1, 0, 5).lastInsertRowid);
    const implementsRef = Number(insertRef.run(fileA, scopeA, classA, 'Iface', 'implements', 6, 11, 0, 6, 0, 11).lastInsertRowid);
    const typeUseRef = Number(insertRef.run(fileA, scopeA, classA, 'List', 'type_use', 12, 16, 0, 12, 0, 16).lastInsertRowid);
    const insertBinding = db.prepare('INSERT INTO reference_bindings (reference_id, status, target_symbol_id, target_file_id, method, confidence) VALUES (?, ?, ?, ?, ?, ?)');
    insertBinding.run(resolvedOne, 'resolved', methodRun, fileA, 'static_type', 'high');
    insertBinding.run(resolvedTwo, 'resolved', methodRun, fileA, 'static_type', 'high');
    insertBinding.run(resolvedThree, 'resolved', methodRun, fileA, 'static_type', 'high');
    insertBinding.run(callHelper, 'resolved', helper, fileB, 'import_path', 'high');
    insertBinding.run(ambiguousRef, 'ambiguous', null, null, 'static_type', 'medium');
    insertBinding.run(unresolvedRef, 'unresolved', null, null, null, 'low');
    insertBinding.run(readRef, 'resolved', helper, fileB, 'lexical_scope', 'high');
    insertBinding.run(extendsRef, 'resolved', baseClass, fileB, 'import_path', 'high');
    insertBinding.run(implementsRef, 'resolved', iface, fileB, 'import_path', 'high');
    insertBinding.run(typeUseRef, 'resolved', typeList, fileB, 'import_path', 'high');
    const insertCandidate = db.prepare('INSERT INTO reference_candidates (reference_id, candidate_symbol_id, rank, reason) VALUES (?, ?, ?, ?)');
    insertCandidate.run(ambiguousRef, methodRun, 0, '接收者类型可能为 A');
    insertCandidate.run(ambiguousRef, methodOther, 1, '同名方法');
  });
  return { base, db };
}

test('声明计数只统计 resolved，候选与未解析单独返回且不计入精确计数', () => {
  const { base, db } = buildQueryDb();
  try {
    const declarations = listFileDeclarations(db, 'src/a.js');
    const runDecl = declarations.find((item) => item.name === 'run');
    const otherDecl = declarations.find((item) => item.name === 'other');
    assert.equal(runDecl.resolvedCount, 3);
    assert.equal(runDecl.candidateCount, 1);
    assert.equal(otherDecl.resolvedCount, 0);
    assert.equal(otherDecl.candidateCount, 1);
    assert.equal(declarations.some((item) => item.kind === 'variable'), false);
    assert.deepEqual(getReferenceCounts(db, runDecl.symbolId), { resolvedCount: 3, candidateCount: 1 });
    const candidates = queryCandidateReferences(db, runDecl.symbolId);
    assert.equal(candidates.length, 1);
    assert.equal(candidates[0].status, 'ambiguous');
    assert.equal(candidates[0].reason, '接收者类型可能为 A');
    assert.equal(candidates[0].filePath, 'src/b.js');
    assert.equal(candidates[0].startRow, 9);
    assert.equal(candidates[0].startColumn, 2);
    assert.equal(candidates[0].method, 'static_type');
    assert.equal(candidates[0].rank, 0);
    const refs = getSymbolReferences(db, runDecl.symbolId);
    assert.equal(refs.symbol.qualifiedName, 'A.run');
    assert.equal(refs.resolved.length, 3);
    assert.equal(refs.resolved[0].filePath, 'src/a.js');
    assert.equal(refs.resolved[0].method, 'static_type');
    assert.equal(refs.resolved[0].confidence, 'high');
    assert.equal(refs.resolved[0].startRow, 5);
    assert.equal(refs.candidates.length, 1);
    assert.ok(refs.unresolved.some((item) => item.role === 'read'));
    assert.equal(refs.resolved.some((item) => item.status === 'ambiguous'), false);
    assert.equal(getSymbolReferences(db, 99999), null);
    assert.deepEqual(findSymbols(db, 'A.run').map((item) => item.qualifiedName), ['A.run']);
  } finally {
    db.close();
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test('调用层级区分调用方与被调用方并汇总重复调用次数', () => {
  const { base, db } = buildQueryDb();
  try {
    const runSymbol = db.prepare("SELECT symbol_id FROM symbols WHERE qualified_name = 'A.run'").get();
    const hierarchy = queryCallHierarchy(db, runSymbol.symbol_id, 'both');
    assert.equal(hierarchy.symbol.qualifiedName, 'A.run');
    const callers = new Map(hierarchy.callers.map((item) => [item.name, item.callCount]));
    assert.equal(callers.get('callerOne'), 2);
    assert.equal(callers.get('callerTwo'), 1);
    assert.equal(hierarchy.callees.length, 1);
    assert.equal(hierarchy.callees[0].name, 'helper');
    assert.equal(hierarchy.callees[0].callCount, 1);
    const onlyCallers = queryCallHierarchy(db, runSymbol.symbol_id, 'callers');
    assert.equal(onlyCallers.callees.length, 0);
    const onlyCallees = queryCallHierarchy(db, runSymbol.symbol_id, 'callees');
    assert.equal(onlyCallees.callers.length, 0);
    assert.equal(onlyCallees.callees[0].name, 'helper');
  } finally {
    db.close();
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test('类型依赖查询返回继承、实现与类型使用边，过滤已解析之外的引用', () => {
  const { base, db } = buildQueryDb();
  try {
    const classA = db.prepare("SELECT symbol_id FROM symbols WHERE qualified_name = 'A'").get();
    const deps = queryTypeDependencies(db, classA.symbol_id);
    assert.equal(deps.symbol.qualifiedName, 'A');
    const byRole = new Map(deps.edges.map((edge) => [edge.role, edge]));
    assert.equal(byRole.get('extends').targetName, 'Base');
    assert.equal(byRole.get('implements').targetName, 'Iface');
    assert.equal(byRole.get('type_use').targetName, 'List');
    assert.equal(byRole.has('read'), false);
    assert.equal(deps.edges.every((edge) => edge.targetFilePath === 'src/b.js'), true);
    assert.equal(deps.edges.every((edge) => edge.method === 'import_path' && edge.confidence === 'high'), true);
    assert.equal(byRole.get('extends').count, 1);
    assert.equal(queryTypeDependencies(db, 99999), null);
  } finally {
    db.close();
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test('引用计数、位置、候选、调用层级、类型依赖与符号搜索使用索引', () => {
  const { base, db } = buildQueryDb();
  try {
    const symbolId = db.prepare("SELECT symbol_id FROM symbols WHERE qualified_name = 'A.run'").get().symbol_id;
    const explain = (sql, params) => db.prepare(`EXPLAIN QUERY PLAN ${sql}`).all(...params).map((row) => row.detail);
    const plans = [
      explain("SELECT COUNT(*) FROM reference_bindings WHERE status = 'resolved' AND target_symbol_id = ?", [symbolId]),
      explain(`SELECT r.reference_id FROM reference_bindings b
        JOIN reference_sites r ON r.reference_id = b.reference_id
        JOIN files f ON f.file_id = r.file_id
        WHERE b.status = 'resolved' AND b.target_symbol_id = ?`, [symbolId]),
      explain(`SELECT r.reference_id FROM reference_candidates rc
        JOIN reference_bindings b ON b.reference_id = rc.reference_id
        JOIN reference_sites r ON r.reference_id = rc.reference_id
        WHERE rc.candidate_symbol_id = ? AND b.status = 'ambiguous'`, [symbolId]),
      explain(`SELECT r.reference_id FROM reference_sites r
        JOIN reference_bindings b ON b.reference_id = r.reference_id
        WHERE r.name = ? AND b.status = 'unresolved'`, ['run']),
      explain(`SELECT s.symbol_id, COUNT(*) FROM reference_bindings b
        JOIN reference_sites r ON r.reference_id = b.reference_id
        JOIN symbols s ON s.symbol_id = r.owner_symbol_id
        WHERE b.status = 'resolved' AND b.target_symbol_id = ? AND r.role = 'call'
        GROUP BY s.symbol_id`, [symbolId]),
      explain(`SELECT s.symbol_id, COUNT(*) FROM reference_sites r
        JOIN reference_bindings b ON b.reference_id = r.reference_id
        JOIN symbols s ON s.symbol_id = b.target_symbol_id
        WHERE b.status = 'resolved' AND r.owner_symbol_id = ? AND r.role = 'call'
        GROUP BY s.symbol_id`, [symbolId]),
      explain(`SELECT r.role, s.symbol_id FROM reference_sites r
        JOIN reference_bindings b ON b.reference_id = r.reference_id
        JOIN symbols s ON s.symbol_id = b.target_symbol_id
        WHERE b.status = 'resolved' AND r.owner_symbol_id = ?
          AND r.role IN ('extends', 'implements', 'type_use')`, [symbolId]),
      explain(`SELECT s.symbol_id FROM symbols s JOIN files f ON f.file_id = s.file_id
        WHERE s.name = ? OR s.qualified_name = ? OR s.name LIKE ?`, ['A.run', 'A.run', 'A.run%']),
    ];
    const details = plans.flat();
    assert.equal(details.some((detail) => /^SCAN (reference_|symbols)/.test(detail)), false);
    assert.ok(details.some((detail) => detail.includes('idx_reference_bindings_target_status')));
    assert.ok(details.some((detail) => detail.includes('idx_reference_candidates_symbol')));
    assert.ok(details.some((detail) => detail.includes('idx_reference_sites_name')));
    assert.ok(details.some((detail) => detail.includes('idx_reference_sites_owner_role')));
  } finally {
    db.close();
    fs.rmSync(base, { recursive: true, force: true });
  }
});
