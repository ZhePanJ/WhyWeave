// 2026-12-16 pj 创建：候选引用收集、排序与原因文本生成
'use strict';

/**
 * 将候选符号列表去重并按置信度排序，生成候选记录。
 * 输入：候选数组（每项含 symbolId、reason、confidence）；输出：规范化候选数组。
 */
function normalizeCandidates(candidates) {
  const bySymbol = new Map();
  for (const candidate of candidates || []) {
    if (!candidate || candidate.symbolId === null || candidate.symbolId === undefined) {
      continue;
    }
    const key = String(candidate.symbolId);
    const existing = bySymbol.get(key);
    if (!existing) {
      bySymbol.set(key, {
        symbolId: Number(candidate.symbolId),
        reason: candidate.reason || '同名候选',
        confidence: candidate.confidence || 'low',
      });
    } else if (candidate.confidence === 'high' && existing.confidence !== 'high') {
      existing.confidence = 'high';
      existing.reason = candidate.reason || existing.reason;
    }
  }
  const confidenceOrder = { high: 0, medium: 1, low: 2 };
  return [...bySymbol.values()].sort((left, right) => {
    const diff = (confidenceOrder[left.confidence] ?? 3) - (confidenceOrder[right.confidence] ?? 3);
    if (diff !== 0) {
      return diff;
    }
    return left.symbolId - right.symbolId;
  });
}

/**
 * 将候选记录转换为数据库写入所需行，附带从 0 开始的排名。
 * 输入：候选数组；输出：{ symbol_id, rank, reason } 数组。
 */
function toCandidateRows(candidates) {
  return normalizeCandidates(candidates).map((candidate, index) => ({
    symbol_id: candidate.symbolId,
    rank: index,
    reason: candidate.reason,
  }));
}

module.exports = {
  normalizeCandidates,
  toCandidateRows,
};
