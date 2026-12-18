// 创建时间：2026-12-18
// 创建者：pj
// 作用：从变更代码文件的 Diff 附近提取代码注释作为 comment 证据块。

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { DiffBuildResult, DiffFile } from '../git/diff-builder';
import { resolveInsideRoot } from '../safety/path-guard';

const COMMENT_CONTEXT_LINES = 12;
const MAX_COMMENT_CHUNKS = 80;
const NON_COMMENT_EXTENSIONS = new Set(['.md', '.markdown', '.mdx', '.rst', '.txt']);
const NON_COMMENT_FILES = new Set(['.gitignore', '.gitattributes', '.dockerignore', '.npmignore']);

// 输入 Diff 构建结果，读取变更代码文件并提取变更行附近的注释块；文档、忽略文件与不可读文件跳过。
export async function collectCommentEvidence(diff: DiffBuildResult): Promise<WhyWeaveIntent.EvidenceChunk[]> {
  const chunks: WhyWeaveIntent.EvidenceChunk[] = [];
  for (const file of diff.files) {
    if (file.status === 'D') continue;
    if (!isCommentEligibleFile(file.path)) continue;
    if (chunks.length >= MAX_COMMENT_CHUNKS) break;
    let lines: string[];
    try {
      const content = await fs.promises.readFile(resolveInsideRoot(file.repoRoot, file.path), 'utf8');
      lines = content.replace(/\r\n?/g, '\n').split('\n');
    } catch {
      continue;
    }
    const ranges = changedLineRanges(file);
    if (ranges.length === 0) continue;
    const blocks = extractCommentBlocks(lines, ranges);
    for (const block of blocks) {
      if (chunks.length >= MAX_COMMENT_CHUNKS) break;
      const content = block.lines.join('\n').trim();
      if (!content) continue;
      const contentHash = createHash('sha256').update(content).digest('hex');
      chunks.push({
        id: `ev-comment-${createHash('sha256')
          .update(`${file.repoRoot}|${file.path}|${block.lineStart}|${block.lineEnd}|${contentHash}`)
          .digest('hex')
          .slice(0, 16)}`,
        type: 'comment',
        sourceId: `comment:${file.repoRoot}:${file.path}:${block.lineStart}`,
        title: `注释 · ${file.repoName}/${file.path}:${block.lineStart}-${block.lineEnd}`,
        repoRoot: file.repoRoot,
        path: file.path,
        lineStart: block.lineStart,
        lineEnd: block.lineEnd,
        content,
        contentHash,
        metadata: { repoName: file.repoName, status: file.status },
      });
    }
  }
  return chunks;
}

// 输入仓库相对路径，判断是否属于应提取注释的代码文件，排除 Markdown/文本资料和常见忽略文件。
function isCommentEligibleFile(filePath: string): boolean {
  const base = path.posix.basename(filePath).toLowerCase();
  if (NON_COMMENT_FILES.has(base)) return false;
  return !NON_COMMENT_EXTENSIONS.has(path.posix.extname(base));
}

// 输入 Diff 文件，返回新增行号附近的区间（含上下文），并限制区间数量。
function changedLineRanges(file: DiffFile): Array<{ start: number; end: number }> {
  const ranges: Array<{ start: number; end: number }> = [];
  for (const hunk of file.hunks) {
    if (hunk.addedLines.length === 0) {
      const start = Math.max(1, hunk.newStart - COMMENT_CONTEXT_LINES);
      const end = hunk.newStart + Math.max(1, hunk.newLines) + COMMENT_CONTEXT_LINES;
      ranges.push({ start, end });
      continue;
    }
    let lineNumber = hunk.newStart;
    let changedStart: number | null = null;
    let changedEnd: number | null = null;
    for (const line of hunk.lines) {
      if (line.startsWith('+') && !line.startsWith('+++')) {
        if (changedStart === null) changedStart = lineNumber;
        changedEnd = lineNumber;
        lineNumber += 1;
      } else if (line.startsWith('-') && !line.startsWith('---')) {
        // 删除行不推进新文件行号。
      } else if (line.startsWith(' ')) {
        lineNumber += 1;
      }
    }
    if (changedStart !== null && changedEnd !== null) {
      ranges.push({
        start: Math.max(1, changedStart - COMMENT_CONTEXT_LINES),
        end: changedEnd + COMMENT_CONTEXT_LINES,
      });
    }
  }
  return ranges.slice(0, 20);
}

// 输入源码行与变更区间，提取区间附近的注释块并合并相邻注释行。
function extractCommentBlocks(
  lines: string[],
  ranges: Array<{ start: number; end: number }>,
): Array<{ lineStart: number; lineEnd: number; lines: string[] }> {
  const wanted = new Set<number>();
  for (const range of ranges) {
    for (let line = range.start; line <= Math.min(range.end, lines.length); line += 1) wanted.add(line);
  }
  const blocks: Array<{ lineStart: number; lineEnd: number; lines: string[] }> = [];
  let current: { lineStart: number; lineEnd: number; lines: string[] } | null = null;
  let inBlockComment = false;
  for (let lineNo = 1; lineNo <= lines.length; lineNo += 1) {
    const raw = lines[lineNo - 1] || '';
    const trimmed = raw.trim();
    const isComment = inBlockComment || isCommentStart(trimmed);
    if (isComment) {
      if (trimmed.includes('/*') && !trimmed.includes('*/')) inBlockComment = true;
      if (trimmed.includes('*/')) inBlockComment = false;
    }
    if (!wanted.has(lineNo) || !isComment) {
      if (current) {
        blocks.push(current);
        current = null;
      }
      continue;
    }
    if (!current) current = { lineStart: lineNo, lineEnd: lineNo, lines: [] };
    current.lineEnd = lineNo;
    current.lines.push(trimmed);
  }
  if (current) blocks.push(current);
  return blocks.filter((block) => block.lines.join('').replace(/[/*#\s-]/g, '').length >= 4).slice(0, 40);
}

// 输入单行 trim 后文本，判断是否以常见注释标记开头或位于块注释内。
function isCommentStart(trimmed: string): boolean {
  return trimmed.startsWith('//')
    || trimmed.startsWith('#')
    || trimmed.startsWith('/*')
    || trimmed.startsWith('*')
    || trimmed.startsWith('"""')
    || trimmed.startsWith("'''");
}
