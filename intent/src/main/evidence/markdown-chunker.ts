// 创建时间：2026-12-18
// 创建者：pj
// 作用：将 Markdown 文档按标题层级与段落切分为带行号和内容哈希的证据块。

import { createHash } from 'node:crypto';

export interface MarkdownChunk {
  title: string;
  headingPath: string;
  lineStart: number;
  lineEnd: number;
  content: string;
  contentHash: string;
}

interface SectionLine {
  lineNo: number;
  text: string;
}

const MAX_CHUNK_CHARS = 3000;
const MAX_SINGLE_LINE_CHARS = 1500;

// 输入 Markdown 文本，识别标题层级并跳过围栏代码块切块；返回带标题路径、行号和哈希的块列表。
export function chunkMarkdown(markdown: string): MarkdownChunk[] {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const chunks: MarkdownChunk[] = [];
  const headingStack: Array<{ level: number; title: string }> = [];
  let currentTitle = '';
  let fenceMarker: string | null = null;
  let section: SectionLine[] = [];
  let sectionHeadingPath = '';

  const flushSection = (): void => {
    if (section.length === 0) return;
    const content = section.map((item) => item.text).join('\n').trim();
    if (!content) {
      section = [];
      return;
    }
    const pieces = splitLongSection(section);
    for (const piece of pieces) {
      const pieceContent = piece.map((item) => item.text).join('\n').trim();
      if (!pieceContent) continue;
      chunks.push({
        title: currentTitle || sectionHeadingPath || '文档',
        headingPath: sectionHeadingPath,
        lineStart: piece[0]!.lineNo,
        lineEnd: piece[piece.length - 1]!.lineNo,
        content: pieceContent,
        contentHash: createHash('sha256').update(pieceContent).digest('hex'),
      });
    }
    section = [];
  };

  for (let index = 0; index < lines.length; index += 1) {
    const text = lines[index] || '';
    const fence = /^\s*(```+|~~~+)/.exec(text);
    if (fence) {
      const marker = fence[1]!;
      if (!fenceMarker) fenceMarker = marker.slice(0, 3);
      else if (marker.startsWith(fenceMarker)) fenceMarker = null;
      section.push({ lineNo: index + 1, text });
      continue;
    }
    if (!fenceMarker) {
      const heading = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(text);
      if (heading) {
        flushSection();
        const level = heading[1]!.length;
        const title = heading[2]!.trim();
        while (headingStack.length > 0 && headingStack[headingStack.length - 1]!.level >= level) {
          headingStack.pop();
        }
        headingStack.push({ level, title });
        sectionHeadingPath = headingStack.map((item) => item.title).join(' / ');
        currentTitle = title;
        section.push({ lineNo: index + 1, text });
        continue;
      }
    }
    section.push({ lineNo: index + 1, text });
  }
  flushSection();
  return chunks;
}

// 输入单个标题段的行列表，按最大字符预算和空行分段；超长单行按字符上限拆分。
function splitLongSection(section: SectionLine[]): SectionLine[][] {
  const totalLength = section.reduce((sum, item) => sum + item.text.length + 1, 0);
  if (totalLength <= MAX_CHUNK_CHARS && !section.some((item) => item.text.length > MAX_CHUNK_CHARS)) {
    return [section];
  }
  const normalized: SectionLine[] = [];
  for (const item of section) {
    if (item.text.length <= MAX_SINGLE_LINE_CHARS) {
      normalized.push(item);
      continue;
    }
    for (let offset = 0; offset < item.text.length; offset += MAX_SINGLE_LINE_CHARS) {
      normalized.push({ lineNo: item.lineNo, text: item.text.slice(offset, offset + MAX_SINGLE_LINE_CHARS) });
    }
  }
  const pieces: SectionLine[][] = [];
  let current: SectionLine[] = [];
  let currentChars = 0;
  for (const item of normalized) {
    if (current.length > 0 && currentChars + item.text.length + 1 > MAX_CHUNK_CHARS) {
      pieces.push(current);
      current = [];
      currentChars = 0;
    }
    current.push(item);
    currentChars += item.text.length + 1;
  }
  if (current.length > 0) pieces.push(current);
  return pieces;
}
