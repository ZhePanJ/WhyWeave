// 2026-12-16 pj 创建：单仓库引用绑定入口、优先级调度与绑定结果持久化
'use strict';

const { inTransaction, updateIndexState } = require('../store/repository');
const { resolveLexically } = require('./lexical');
const { toCandidateRows } = require('./candidates');
const { resolveModuleBinding, parseDetail } = require('./modules');
const { resolveTypeBinding } = require('./types');
const { supportsReferenceRole } = require('../parser/adapters/capabilities');

const BINDER_VERSION = '2';
const bindingStatementsCache = new WeakMap();

/**
 * 获取并缓存单仓库绑定写入所需的预编译语句。
 * 输入：仓库数据库连接；输出：包含 upsert、删除候选与插入候选语句的对象。
 */
function getBindingStatements(db) {
  let statements = bindingStatementsCache.get(db);
  if (!statements) {
    statements = {
      upsertBinding: db.prepare(`
        INSERT INTO reference_bindings (reference_id, status, target_symbol_id, target_file_id, method, confidence)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(reference_id) DO UPDATE SET
          status = excluded.status,
          target_symbol_id = excluded.target_symbol_id,
          target_file_id = excluded.target_file_id,
          method = excluded.method,
          confidence = excluded.confidence
      `),
      deleteCandidates: db.prepare('DELETE FROM reference_candidates WHERE reference_id = ?'),
      insertCandidate: db.prepare(`
        INSERT OR IGNORE INTO reference_candidates (reference_id, candidate_symbol_id, rank, reason)
        VALUES (?, ?, ?, ?)
      `),
    };
    bindingStatementsCache.set(db, statements);
  }
  return statements;
}

/**
 * 从仓库数据库加载作用域、符号、文件与引用点，构建内存绑定上下文。
 * 输入：仓库数据库连接；输出：包含作用域树、按作用域符号表和文件状态表的上下文。
 */
function loadBindingContext(db) {
  const files = db.prepare('SELECT file_id, relative_path, language, parse_status FROM files').all();
  const scopes = db.prepare('SELECT * FROM scopes').all();
  const symbols = db.prepare('SELECT * FROM symbols').all();
  const references = db.prepare('SELECT * FROM reference_sites ORDER BY file_id, start_byte, reference_id').all();
  const scopeById = new Map();
  for (const scope of scopes) {
    scopeById.set(Number(scope.scope_id), scope);
  }
  const symbolsByScope = new Map();
  const symbolById = new Map();
  for (const symbol of symbols) {
    symbolById.set(Number(symbol.symbol_id), symbol);
    if (symbol.scope_id === null || symbol.scope_id === undefined) {
      continue;
    }
    const scopeId = Number(symbol.scope_id);
    if (!symbolsByScope.has(scopeId)) {
      symbolsByScope.set(scopeId, new Map());
    }
    const byName = symbolsByScope.get(scopeId);
    if (!byName.has(symbol.name)) {
      byName.set(symbol.name, []);
    }
    byName.get(symbol.name).push(symbol);
  }
  const fileById = new Map();
  for (const file of files) {
    fileById.set(Number(file.file_id), file);
  }
  return { files, fileById, scopes, scopeById, symbols, symbolById, symbolsByScope, references };
}

/**
 * 解析单个引用点的绑定决策：先处理不支持文件，再按词法作用域、导入路径与静态类型依次尝试。
 * 输入：引用点、绑定上下文；输出：含状态、方法、目标、置信度与候选的决策对象。
 */
function resolveReference(site, context) {
  const file = context.fileById.get(Number(site.file_id));
  if (!file || file.language === 'unsupported' || file.parse_status === 'unsupported') {
    return {
      status: 'unsupported',
      method: null,
      confidence: null,
      target: null,
      candidates: [],
    };
  }
  if (!supportsReferenceRole(file.language, site.role)) {
    return {
      status: 'unsupported',
      method: null,
      confidence: null,
      target: null,
      candidates: [],
      reason: '当前语言能力表未支持该引用角色',
    };
  }
  if (site.role === 'import') {
    const moduleDecision = resolveModuleBinding(site, context);
    if (moduleDecision) {
      return moduleDecision;
    }
    return {
      status: 'unresolved',
      method: 'import_path',
      confidence: 'low',
      target: null,
      candidates: [],
      reason: '尚未解析导入目标',
    };
  }
  const detail = parseDetail(site.detail);
  const hasReceiver = Boolean(detail && detail.receiver);
  if (!hasReceiver) {
    const lexical = resolveLexically(site, context.scopeById, context.symbolsByScope);
    if (lexical) {
      return lexical;
    }
  }
  const moduleDecision = resolveModuleBinding(site, context);
  if (moduleDecision) {
    return moduleDecision;
  }
  const typeDecision = resolveTypeBinding(site, context);
  if (typeDecision) {
    return typeDecision;
  }
  return {
    status: 'unresolved',
    method: null,
    confidence: 'low',
    target: null,
    candidates: [],
    reason: '作用域内未找到可靠声明',
  };
}

/**
 * 将单个引用点的决策写入 reference_bindings 与 reference_candidates，并复用预编译语句。
 * 输入：数据库连接、引用点绑定结果与是否先清理该引用点旧候选；输出：无。
 */
function persistBinding(db, binding, { clearCandidates = true } = {}) {
  const target = binding.target || null;
  const targetSymbolId = target && target.symbol_id !== null && target.symbol_id !== undefined
    ? Number(target.symbol_id)
    : null;
  const targetFileId = target && target.file_id !== null && target.file_id !== undefined
    ? Number(target.file_id)
    : null;
  const statements = getBindingStatements(db);
  statements.upsertBinding.run(
    Number(binding.referenceId),
    binding.status,
    targetSymbolId,
    targetFileId,
    binding.method || null,
    binding.confidence || null
  );
  if (clearCandidates) {
    statements.deleteCandidates.run(Number(binding.referenceId));
  }
  for (const row of toCandidateRows(binding.candidates || [])) {
    statements.insertCandidate.run(Number(binding.referenceId), row.symbol_id, row.rank, row.reason);
  }
}

/**
 * 清空并重建全仓库引用绑定，更新 binding_status 与绑定器版本。
 * 输入：仓库数据库连接与可选的绑定决策覆盖函数；输出：绑定统计。
 */
function bindRepository(db, { resolveReferenceOverride = null } = {}) {
  const context = loadBindingContext(db);
  const results = [];
  for (const site of context.references) {
    let decision;
    if (resolveReferenceOverride) {
      decision = resolveReferenceOverride(site, context) || resolveReference(site, context);
    } else {
      decision = resolveReference(site, context);
    }
    results.push({ referenceId: Number(site.reference_id), fileId: Number(site.file_id), ...decision });
  }
  inTransaction(db, () => {
    db.prepare('DELETE FROM reference_candidates').run();
    db.prepare('DELETE FROM reference_bindings').run();
    for (const binding of results) {
      persistBinding(db, binding, { clearCandidates: false });
    }
  });
  const stats = {
    total: results.length,
    resolved: results.filter((entry) => entry.status === 'resolved').length,
    ambiguous: results.filter((entry) => entry.status === 'ambiguous').length,
    unresolved: results.filter((entry) => entry.status === 'unresolved').length,
    unsupported: results.filter((entry) => entry.status === 'unsupported').length,
  };
  const state = updateIndexState(db, {
    bindingStatus: 'ready',
    binderVersion: BINDER_VERSION,
  });
  if (state && state.syntax_status !== 'ready') {
    updateIndexState(db, { bindingStatus: 'partial' });
  }
  return stats;
}

/**
 * 将所有指向已失效目标的绑定置回待解析状态，并清空候选。
 * 输入：仓库数据库连接；输出：无。
 */
function invalidateBindings(db) {
  inTransaction(db, () => {
    db.prepare('DELETE FROM reference_candidates').run();
    db.prepare(`
      UPDATE reference_bindings
      SET status = 'unresolved', target_symbol_id = NULL, target_file_id = NULL, method = NULL, confidence = NULL
    `).run();
  });
  updateIndexState(db, { bindingStatus: 'pending', errorMessage: null });
}

/**
 * 重新绑定仓库并确保失效标记被覆盖，供扫描/增量流程调用。
 * 输入：数据库连接与选项；输出：绑定统计。
 */
function rebindRepository(db, options = {}) {
  return bindRepository(db, options);
}

module.exports = {
  BINDER_VERSION,
  loadBindingContext,
  resolveReference,
  persistBinding,
  bindRepository,
  invalidateBindings,
  rebindRepository,
};
