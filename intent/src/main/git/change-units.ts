// 创建时间：2026-12-18
// 创建者：pj
// 作用：从 Diff 文件提取 hunk、符号（可选代码索引适配器）与检索关键词的变更单元。

import path from 'node:path';
import type { DiffBuildResult, DiffFile } from './diff-builder';

export interface ChangeUnit {
  repositoryLabel: string;
  path: string;
  status: 'A' | 'M' | 'D' | 'R' | 'C' | '?';
  hunks: Array<{ oldStart: number; oldLines: number; newStart: number; newLines: number }>;
  symbols: Array<{ name: string; kind: string; lineStart: number; lineEnd: number }>;
  keywords: string[];
  addedLineCount: number;
  deletedLineCount: number;
}

export interface SymbolLookup {
  findSymbols(repoRoot: string, filePath: string): Promise<Array<{ name: string; kind: string; lineStart: number; lineEnd: number }>>;
}

// 输入 Diff 构建结果与可选符号查询适配器，输出变更单元列表；适配器失败时降级为启发式符号提取。
export async function extractChangeUnits(
  diff: DiffBuildResult,
  symbolLookup?: SymbolLookup,
): Promise<ChangeUnit[]> {
  const units: ChangeUnit[] = [];
  for (const file of diff.files) {
    let symbols: ChangeUnit['symbols'] = [];
    if (symbolLookup) {
      try {
        symbols = await symbolLookup.findSymbols(file.repoRoot, file.path);
      } catch {
        symbols = [];
      }
    }
    if (symbols.length === 0) symbols = extractHeuristicSymbols(file);
    units.push({
      repositoryLabel: file.repoName,
      path: file.path,
      status: file.status,
      hunks: file.hunks.map((hunk) => ({
        oldStart: hunk.oldStart,
        oldLines: hunk.oldLines,
        newStart: hunk.newStart,
        newLines: hunk.newLines,
      })),
      symbols: symbols.slice(0, 60),
      keywords: extractKeywords(file),
      addedLineCount: file.addedLines,
      deletedLineCount: file.deletedLines,
    });
  }
  return units;
}

// 输入 Diff 文件，结合 hunk 与启发式声明正则提取符号范围列表。
function extractHeuristicSymbols(file: DiffFile): ChangeUnit['symbols'] {
  const symbols: Array<{ name: string; kind: string; lineStart: number; lineEnd: number }> = [];
  const patterns: Array<{ kind: string; regex: RegExp }> = [
    { kind: 'function', regex: /\b(?:async\s+)?(?:function|def)\s+([A-Za-z_$][\w$]*)/ },
    { kind: 'class', regex: /\b(?:class|interface|struct|enum)\s+([A-Za-z_$][\w$]*)/ },
    { kind: 'type', regex: /\b(?:type)\s+([A-Za-z_$][\w$]*)/ },
    { kind: 'variable', regex: /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>/ },
    { kind: 'method', regex: /^\s*(?:public|private|protected|static|async|export)?\s*([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*(?::\s*[\w<>\[\], |]+)?\s*\{/ },
  ];
  for (const hunk of file.hunks) {
    let lineNumber = hunk.newStart;
    for (const line of hunk.lines) {
      const isAdded = line.startsWith('+') && !line.startsWith('+++');
      const isContext = line.startsWith(' ');
      if (isAdded || isContext) {
        const raw = line.slice(1);
        if (isAdded) {
          for (const pattern of patterns) {
            const match = pattern.regex.exec(raw);
            if (match && match[1]) {
              symbols.push({
                name: match[1],
                kind: pattern.kind,
                lineStart: lineNumber,
                lineEnd: Math.max(lineNumber, Math.min(lineNumber + 24, hunk.newStart + hunk.newLines - 1)),
              });
              break;
            }
          }
        }
        lineNumber += 1;
      }
    }
  }
  const deduped = new Map<string, ChangeUnit['symbols'][number]>();
  for (const symbol of symbols) deduped.set(`${symbol.name}:${symbol.lineStart}`, symbol);
  return Array.from(deduped.values());
}

// 输入 Diff 文件，提取路径、新增行标识符和中文词项组成关键词列表。
function extractKeywords(file: DiffFile): string[] {
  const words = new Set<string>();
  const pathParts = file.path.split('/');
  for (const part of pathParts) {
    for (const token of splitIdentifiers(part)) words.add(token);
  }
  for (const hunk of file.hunks) {
    for (const line of hunk.addedLines) {
      for (const token of splitIdentifiers(line)) words.add(token);
      for (const phrase of line.match(/[\u4e00-\u9fff]{2,8}/g) || []) words.add(phrase);
    }
  }
  return Array.from(words).filter((word) => word.length >= 2).slice(0, 80);
}

// 输入标识符文本，按非字母数字分割并拆分 camelCase/snake_case 为小写词项。
function splitIdentifiers(value: string): string[] {
  const base = path.basename(value);
  const tokens = base
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[^A-Za-z0-9_$]+/)
    .flatMap((part) => part.split('_'))
    .map((part) => part.trim().toLowerCase())
    .filter((part) => part.length >= 2);
  return tokens;
}
