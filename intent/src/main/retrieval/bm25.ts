// 创建时间：2026-12-18
// 创建者：pj
// 作用：实现 BM25 评分的确定性公式与参数，供本地证据索引检索使用。

export const BM25_K1 = 1.2;
export const BM25_B = 0.75;

// 输入词项 IDF、词频、文档长度、平均长度与统计总数，返回 BM25 分值。
export function bm25TermScore(
  idf: number,
  termFrequency: number,
  docLength: number,
  averageDocLength: number,
): number {
  if (termFrequency <= 0) return 0;
  const safeAvg = averageDocLength > 0 ? averageDocLength : 1;
  const denominator = termFrequency + BM25_K1 * (1 - BM25_B + BM25_B * (docLength / safeAvg));
  return idf * ((termFrequency * (BM25_K1 + 1)) / (denominator || 1));
}

// 输入文档总数与包含词项的文档数，返回 BM25 的平滑 IDF。
export function bm25Idf(documentCount: number, documentFrequency: number): number {
  const n = Math.max(0, documentCount);
  const df = Math.max(0, Math.min(documentFrequency, n));
  return Math.log(1 + (n - df + 0.5) / (df + 0.5));
}
