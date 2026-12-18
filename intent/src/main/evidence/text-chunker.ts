// 创建时间：2026-12-18
// 创建者：pj
// 作用：将长文本（如每轮用户输入）按字符预算分段并生成内容哈希，保留轮次定位。

import { createHash } from 'node:crypto';

export interface TextSegment {
  index: number;
  content: string;
  contentHash: string;
}

// 输入文本与最大分段字符数，优先按换行/标点切分，返回按序号排列的分段列表。
export function chunkText(text: string, maxChars = 2000): TextSegment[] {
  const normalized = text.replace(/\r\n?/g, '\n').trim();
  if (!normalized) return [];
  const segments: string[] = [];
  let remaining = normalized;
  while (remaining.length > maxChars) {
    let cut = remaining.lastIndexOf('\n', maxChars);
    if (cut < Math.floor(maxChars * 0.5)) {
      cut = Math.max(
        remaining.lastIndexOf('。', maxChars),
        remaining.lastIndexOf('. ', maxChars),
        remaining.lastIndexOf('！', maxChars),
        remaining.lastIndexOf('？', maxChars),
      );
    }
    if (cut < Math.floor(maxChars * 0.5)) cut = maxChars;
    const piece = remaining.slice(0, cut).trim();
    if (piece) segments.push(piece);
    remaining = remaining.slice(cut).trim();
  }
  if (remaining) segments.push(remaining);
  return segments.map((content, index) => ({
    index,
    content,
    contentHash: createHash('sha256').update(content).digest('hex'),
  }));
}
