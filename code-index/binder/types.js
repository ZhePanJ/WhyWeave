// 2026-12-16 pj 创建：静态类型绑定器，按接收者类型、继承与实现关系解析成员访问与方法调用
'use strict';

const {
  parseDetail,
  getModuleIndex,
  resolveReceiverType,
  collectTypeMembersWithBases,
  findEnclosingTypeSymbol,
} = require('./modules');

function uniqueSymbols(symbols) {
  const seen = new Set();
  const result = [];
  for (const symbol of symbols || []) {
    const id = Number(symbol.symbol_id);
    if (!seen.has(id)) {
      seen.add(id);
      result.push(symbol);
    }
  }
  return result;
}

/**
 * 将静态类型成员查找结果转换为绑定决策，区分唯一解析与重载/多继承歧义。
 * 输入：成员符号数组与歧义原因文本；输出：绑定决策对象或 null。
 */
function decisionFromMembers(members, reason) {
  const unique = uniqueSymbols(members);
  if (unique.length === 0) {
    return null;
  }
  if (unique.length === 1) {
    return {
      status: 'resolved',
      method: 'static_type',
      confidence: 'high',
      target: { symbol_id: Number(unique[0].symbol_id), file_id: Number(unique[0].file_id) },
      candidates: [],
    };
  }
  return {
    status: 'ambiguous',
    method: 'static_type',
    confidence: 'medium',
    target: null,
    candidates: unique.map((symbol) => ({
      symbolId: Number(symbol.symbol_id),
      reason,
      confidence: 'medium',
    })),
  };
}

/**
 * 按接收者类型或 Java 隐式 this 解析方法的调用/读取/写入绑定。
 * 输入：引用点与绑定上下文；输出：static_type 绑定决策或 null（无法确定类型）。
 */
function resolveTypeBinding(site, context) {
  if (!['call', 'read', 'write'].includes(site.role)) {
    return null;
  }
  const index = getModuleIndex(context);
  const file = index.context.fileById.get(Number(site.file_id));
  if (!file) {
    return null;
  }
  const detail = parseDetail(site.detail);
  const receiverText = detail && detail.receiver ? detail.receiver : null;
  if (!receiverText) {
    if (file.language !== 'java') {
      return null;
    }
    const currentType = findEnclosingTypeSymbol(index, site);
    if (!currentType) {
      return null;
    }
    const members = collectTypeMembersWithBases(index, currentType, site.name, site.role);
    return decisionFromMembers(members, '当前类型及继承链存在多个同名成员');
  }
  const receiverType = resolveReceiverType(index, file, site, receiverText);
  if (!receiverType) {
    return null;
  }
  if (receiverType.status === 'ambiguous') {
    return {
      status: 'ambiguous',
      method: 'static_type',
      confidence: 'medium',
      target: null,
      candidates: receiverType.symbols.map((symbol) => ({
        symbolId: Number(symbol.symbol_id),
        reason: '接收者类型存在多个候选',
        confidence: 'medium',
      })),
    };
  }
  if (receiverType.status !== 'resolved') {
    return null;
  }
  const members = collectTypeMembersWithBases(index, receiverType.symbol, site.name, site.role);
  if (members.length === 0) {
    return null;
  }
  const reason = '接收者类型及继承/实现链存在多个同名成员';
  return decisionFromMembers(members, reason);
}

module.exports = {
  resolveTypeBinding,
};
