// 2026-12-16 pj 创建：词法作用域绑定与遮蔽解析
'use strict';

const WRITEABLE_KINDS = new Set(['variable', 'parameter', 'field', 'property']);
const CALLABLE_KINDS = new Set(['function', 'method', 'class', 'interface', 'enum', 'record']);
const TYPE_KINDS = new Set(['class', 'interface', 'enum', 'record', 'type']);

/**
 * 根据引用角色过滤可绑定声明的种类。
 * 输入：角色与符号种类；输出：是否可能为目标。
 */
function isCompatibleSymbol(role, kind) {
  if (role === 'write') {
    return WRITEABLE_KINDS.has(kind);
  }
  if (role === 'call') {
    return CALLABLE_KINDS.has(kind);
  }
  if (role === 'type_use' || role === 'extends' || role === 'implements') {
    return TYPE_KINDS.has(kind);
  }
  if (role === 'import') {
    return false;
  }
  return true;
}

/**
 * 沿作用域父链查找最近可见的同名声明，返回解析结果或候选列表。
 * 输入：引用点、作用域表、按作用域组织的声明表；输出：绑定决策对象。
 */
function resolveLexically(site, scopeById, symbolsByScope) {
  if (site.role === 'import') {
    return null;
  }
  let scopeId = site.scope_id === null || site.scope_id === undefined ? null : Number(site.scope_id);
  const visited = new Set();
  while (scopeId !== null && !visited.has(scopeId)) {
    visited.add(scopeId);
    const declared = symbolsByScope.get(scopeId);
    if (declared) {
      const sameName = declared.get(site.name) || [];
      if (sameName.length > 0) {
        const compatible = sameName.filter((symbol) => isCompatibleSymbol(site.role, symbol.kind));
        if (compatible.length === 0) {
          return {
            status: 'unresolved',
            method: 'lexical_scope',
            confidence: 'low',
            candidates: [],
            reason: '同名声明种类与引用角色不匹配',
          };
        }
        if (compatible.length === 1) {
          return {
            status: 'resolved',
            method: 'lexical_scope',
            confidence: 'high',
            target: compatible[0],
            candidates: [],
          };
        }
        return {
          status: 'ambiguous',
          method: 'lexical_scope',
          confidence: 'medium',
          candidates: compatible.map((symbol) => ({
            symbolId: Number(symbol.symbol_id),
            reason: '同一作用域存在多个同名声明',
            confidence: 'medium',
          })),
        };
      }
    }
    const scope = scopeById.get(scopeId);
    if (!scope || scope.parent_scope_id === null || scope.parent_scope_id === undefined) {
      break;
    }
    scopeId = Number(scope.parent_scope_id);
  }
  return null;
}

module.exports = {
  isCompatibleSymbol,
  resolveLexically,
};
