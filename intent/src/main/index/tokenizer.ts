// 创建时间：2026-12-18
// 创建者：pj
// 作用：提供适合中英文与技术标识符的证据索引分词（camelCase/snake_case 子词 + 中文 2-gram）。

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'this', 'that', 'from', 'are', 'was', 'were', 'have', 'has',
  'will', 'can', 'not', 'but', 'you', 'your', 'into', 'when', 'then', 'than', 'too', 'very',
  '的', '了', '和', '是', '在', '就', '都', '也', '而', '及', '与', '着', '或', '一个', '我们',
]);

// 输入文本，返回去重后的查询词项列表，包含完整标识符、拆分子词与中文二元组。
export function tokenizeQuery(text: string): string[] {
  return Array.from(analyzeText(text).keys());
}

// 输入文本，返回词项到出现次数的映射；英文保留完整标识符与拆分子词，中文生成 2-gram。
export function analyzeText(text: string): Map<string, number> {
  const frequencies = new Map<string, number>();
  if (typeof text !== 'string' || !text.trim()) return frequencies;
  const segments = text.match(/[A-Za-z_$][A-Za-z0-9_$]*|[\u4e00-\u9fff]+|\d+/g) || [];
  for (const rawSegment of segments) {
    const segment = rawSegment.toLowerCase();
    if (/^[\u4e00-\u9fff]+$/.test(segment)) {
      if (segment.length === 1) {
        addTerm(frequencies, segment);
      } else {
        for (let i = 0; i < segment.length - 1; i += 1) addTerm(frequencies, segment.slice(i, i + 2));
      }
      continue;
    }
    if (/^\d+$/.test(segment)) {
      if (segment.length >= 2) addTerm(frequencies, segment);
      continue;
    }
    if (segment.length >= 2) addTerm(frequencies, segment);
    const camelParts = rawSegment
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .toLowerCase()
      .split(/[^a-z0-9]+/);
    for (const part of camelParts) {
      if (part.length >= 2) addTerm(frequencies, part);
    }
    for (const part of segment.split('_')) {
      if (part.length >= 2) addTerm(frequencies, part);
    }
  }
  return frequencies;
}

// 输入词频映射与词项，忽略停用词并累加出现次数。
function addTerm(frequencies: Map<string, number>, term: string): void {
  if (!term || STOP_WORDS.has(term)) return;
  frequencies.set(term, (frequencies.get(term) || 0) + 1);
}
