// 2026-12-16 pj 创建：语言适配器公共工具，统一作用域/符号/引用事实结构与源码范围定位
'use strict';

const DEFAULT_OWNER_KINDS = ['class', 'interface', 'method', 'function'];

/**
 * 提取节点字节范围与行列范围。
 * 输入：Tree-sitter 节点；输出：范围对象。
 */
function nodeRange(node) {
  return {
    startByte: node.startIndex,
    endByte: node.endIndex,
    startRow: node.startPosition.row,
    startColumn: node.startPosition.column,
    endRow: node.endPosition.row,
    endColumn: node.endPosition.column,
  };
}

function rangeKey(node) {
  return `${node.startIndex}:${node.endIndex}`;
}

/**
 * 创建文件级提取状态，预置根模块作用域与已排除范围集合。
 * 输入：源文本、根节点与可选所属符号种类；输出：共享状态对象。
 */
function createFactState(text, rootNode, ownerKinds = DEFAULT_OWNER_KINDS) {
  const state = {
    text,
    scopes: [],
    scopeMeta: [],
    symbols: [],
    symbolMeta: [],
    references: [],
    excludedRanges: new Set(),
    ownerKinds: new Set(ownerKinds),
  };
  const rootRange = nodeRange(rootNode);
  state.scopes.push({ kind: 'module', name: null, parentIndex: null, ...rootRange });
  state.scopeMeta.push({ startByte: rootRange.startByte, endByte: rootRange.endByte, qualifier: '' });
  return state;
}

/**
 * 新增作用域并生成限定名前缀。
 * 输入：状态、种类、名称、父索引、节点与外层限定名；输出：新作用域索引。
 */
function addScope(state, kind, name, parentIndex, node, parentQualifier) {
  const index = state.scopes.length;
  state.scopes.push({ kind, name, parentIndex, ...nodeRange(node) });
  const qualifier = name ? [parentQualifier, name].filter(Boolean).join('.') : parentQualifier;
  state.scopeMeta.push({ startByte: node.startIndex, endByte: node.endIndex, qualifier });
  return index;
}

/**
 * 新增声明符号并生成限定名，同时记录源码范围。
 * 输入：状态、字段对象与节点；输出：新符号索引。
 */
function addSymbol(state, { name, kind, scopeIndex, node, signature = null }) {
  const index = state.symbols.length;
  const qualifier = state.scopeMeta[scopeIndex].qualifier;
  const qualifiedName = qualifier ? `${qualifier}.${name}` : name;
  state.symbols.push({
    name,
    qualifiedName,
    kind,
    scopeIndex,
    signature,
    ...nodeRange(node),
  });
  state.symbolMeta.push({ startByte: node.startIndex, endByte: node.endIndex, kind });
  return index;
}

/**
 * 查找包含指定字节位置的最小作用域索引。
 * 输入：状态与位置；输出：作用域索引。
 */
function findInnermostScope(state, pos) {
  let best = 0;
  let bestSpan = Number.POSITIVE_INFINITY;
  for (let index = 0; index < state.scopeMeta.length; index += 1) {
    const meta = state.scopeMeta[index];
    if (meta.startByte <= pos && pos < meta.endByte) {
      const span = meta.endByte - meta.startByte;
      if (span < bestSpan) {
        best = index;
        bestSpan = span;
      }
    }
  }
  return best;
}

/**
 * 查找包含指定字节位置的最小函数/类型所属符号索引。
 * 输入：状态与位置；输出：符号索引或 null。
 */
function findInnermostOwnerSymbol(state, pos) {
  let best = null;
  let bestSpan = Number.POSITIVE_INFINITY;
  for (let index = 0; index < state.symbolMeta.length; index += 1) {
    const meta = state.symbolMeta[index];
    if (!state.ownerKinds.has(meta.kind)) {
      continue;
    }
    if (meta.startByte <= pos && pos < meta.endByte) {
      const span = meta.endByte - meta.startByte;
      if (span < bestSpan) {
        best = index;
        bestSpan = span;
      }
    }
  }
  return best;
}

/**
 * 新增引用点，自动填充所属作用域与所属符号索引。
 * 输入：状态、名称节点、角色与可选 detail；输出：引用索引。
 */
function addReference(state, node, role, detail = null) {
  const pos = node.startIndex;
  const entry = {
    name: node.text,
    role,
    scopeIndex: findInnermostScope(state, pos),
    ownerSymbolIndex: findInnermostOwnerSymbol(state, pos),
    ...nodeRange(node),
  };
  if (detail) {
    entry.detail = detail;
  }
  state.references.push(entry);
  return state.references.length - 1;
}

/**
 * 生成引用并排除节点范围，避免通用遍历重复计入。
 * 输入：状态、节点、角色与可选 detail；输出：无。
 */
function emitAndExclude(state, node, role, detail = null) {
  if (state.excludedRanges.has(rangeKey(node))) {
    return;
  }
  state.excludedRanges.add(rangeKey(node));
  addReference(state, node, role, detail);
}

/**
 * 将节点及其子节点范围全部标记为排除，用于 import 路径等不参与普通引用的结构。
 * 输入：状态与节点；输出：无。
 */
function excludeSubtree(state, node) {
  if (!node) {
    return;
  }
  state.excludedRanges.add(rangeKey(node));
  for (const child of node.namedChildren) {
    excludeSubtree(state, child);
  }
}

module.exports = {
  DEFAULT_OWNER_KINDS,
  nodeRange,
  rangeKey,
  createFactState,
  addScope,
  addSymbol,
  addReference,
  emitAndExclude,
  excludeSubtree,
};
