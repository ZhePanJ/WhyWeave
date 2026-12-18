// 创建时间：2026-12-18
// 创建者：pj
// 作用：按项目空间的仓库递归搜索文件路径和文本内容，返回可在代码阅读器中定位的结果。

import fsPromises from 'node:fs/promises';
import path from 'node:path';

const SEARCH_MAX_FILE_BYTES = 512 * 1024;
const SEARCH_MAX_FILES = 15000;
const SEARCH_MAX_RESULTS = 80;
const SEARCH_MAX_MATCHES_PER_FILE = 3;
const SEARCH_SNIPPET_LENGTH = 180;
const SEARCH_IGNORED_DIRECTORIES = new Set([
  '.git',
  'node_modules',
  'dist',
  'build',
  'out',
  'coverage',
  '.next',
  '.nuxt',
  '__pycache__',
  'vendor',
  'target',
  '.idea',
]);

export interface SearchRepositoryInput {
  repositoryIndex: number;
  rootPath: string;
}

export interface WorkspaceSearchRequest {
  repositories: SearchRepositoryInput[];
  query: string;
  maxResults?: number;
}

export interface WorkspaceSearchResult {
  repositoryIndex: number;
  path: string;
  name: string;
  matchType: 'path' | 'content';
  line: number | null;
  column: number | null;
  snippet: string;
}

export interface WorkspaceSearchResponse {
  ok: true;
  results: WorkspaceSearchResult[];
  truncated: boolean;
}

interface SearchFileEntry {
  repositoryIndex: number;
  rootPath: string;
  path: string;
  name: string;
}

interface ContentSearchHit extends WorkspaceSearchResult {
  score: number;
}

// 规范化搜索词：仅去掉首尾空白并限制长度，空搜索返回 null。
// 输入：query 任意值；输出：可搜索的非空字符串或 null。
export function normalizeSearchQuery(query: unknown): string | null {
  if (typeof query !== 'string') return null;
  const trimmed = query.trim();
  if (!trimmed || trimmed.length > 200) return null;
  return trimmed;
}

// 判断目录名是否应在大范围工作区搜索中跳过。
// 输入：name 目录名；输出：是否跳过。
function shouldSkipDirectory(name: string): boolean {
  return SEARCH_IGNORED_DIRECTORIES.has(name) || name.startsWith('.git');
}

// 递归收集仓库内可搜索文件，忽略符号链接、被跳过目录并受文件总数上限约束。
// 输入：rootPath 仓库真实根路径、repositoryIndex 仓库序号、relativePath 当前相对路径、entries 收集数组；
// 输出：是否因达到文件数上限而截断。
async function collectSearchFiles(
  rootPath: string,
  repositoryIndex: number,
  relativePath: string,
  entries: SearchFileEntry[],
): Promise<boolean> {
  const directoryPath = relativePath ? path.join(rootPath, ...relativePath.split('/')) : rootPath;
  let children;
  try {
    children = await fsPromises.readdir(directoryPath, { withFileTypes: true });
  } catch {
    return false;
  }
  for (const child of children) {
    if (entries.length >= SEARCH_MAX_FILES) return true;
    if (child.isSymbolicLink()) continue;
    const childRelativePath = relativePath ? `${relativePath}/${child.name}` : child.name;
    if (child.isDirectory()) {
      if (shouldSkipDirectory(child.name)) continue;
      if (await collectSearchFiles(rootPath, repositoryIndex, childRelativePath, entries)) return true;
      continue;
    }
    if (!child.isFile()) continue;
    if (child.name.endsWith('.min.js') || child.name.endsWith('.map')) continue;
    entries.push({
      repositoryIndex,
      rootPath,
      path: childRelativePath,
      name: child.name,
    });
  }
  return false;
}

// 从匹配行中截取关键词附近的单行摘要，替换换行并避免返回过长文本。
// 输入：lineText 原始行、startIndex 匹配下标、queryLength 匹配长度；输出：单行摘要字符串。
function createSnippet(lineText: string, startIndex: number, queryLength: number): string {
  const trimmedLine = lineText.trim();
  if (trimmedLine.length <= SEARCH_SNIPPET_LENGTH) return trimmedLine;
  const half = Math.max(0, Math.floor((SEARCH_SNIPPET_LENGTH - queryLength) / 2));
  const start = Math.max(0, startIndex - half);
  const end = Math.min(lineText.length, start + SEARCH_SNIPPET_LENGTH);
  const prefix = start > 0 ? '…' : '';
  const suffix = end < lineText.length ? '…' : '';
  return `${prefix}${lineText.slice(start, end).trim()}${suffix}`;
}

// 统计文本内容中的匹配行，最多返回每文件上限条内容命中。
// 输入：file 文件项、queryLower 小写搜索词、queryLength 搜索词长度、content 文件文本；输出：内容命中数组。
function findContentHits(
  file: SearchFileEntry,
  queryLower: string,
  queryLength: number,
  content: string,
): ContentSearchHit[] {
  const hits: ContentSearchHit[] = [];
  const lines = content.split(/\r?\n/u);
  for (let index = 0; index < lines.length; index += 1) {
    const lineText = lines[index];
    const columnIndex = lineText.toLowerCase().indexOf(queryLower);
    if (columnIndex < 0) continue;
    hits.push({
      repositoryIndex: file.repositoryIndex,
      path: file.path,
      name: file.name,
      matchType: 'content',
      line: index + 1,
      column: columnIndex + 1,
      snippet: createSnippet(lineText, columnIndex, queryLength),
      score: columnIndex,
    });
    if (hits.length >= SEARCH_MAX_MATCHES_PER_FILE) break;
  }
  return hits;
}

// 尝试读取并搜索单个文本文件；二进制、过大或读取失败时跳过。
// 输入：file 文件项、queryLower 小写搜索词、queryLength 搜索词长度；输出：内容命中数组。
async function searchFileContent(
  file: SearchFileEntry,
  queryLower: string,
  queryLength: number,
): Promise<ContentSearchHit[]> {
  const filePath = path.join(file.rootPath, ...file.path.split('/'));
  try {
    const stat = await fsPromises.stat(filePath);
    if (!stat.isFile() || stat.size === 0 || stat.size > SEARCH_MAX_FILE_BYTES) return [];
    const buffer = await fsPromises.readFile(filePath);
    if (buffer.includes(0)) return [];
    return findContentHits(file, queryLower, queryLength, buffer.toString('utf8'));
  } catch {
    return [];
  }
}

// 搜索项目空间内多个仓库的文件路径和文本内容：路径命中优先，其次按文件汇总内容命中。
// 输入：request 包含仓库列表、搜索词和可选结果上限；输出：搜索结果与是否截断。
export async function searchWorkspaceRepositories(
  request: WorkspaceSearchRequest,
): Promise<WorkspaceSearchResponse> {
  const query = normalizeSearchQuery(request.query);
  const maxResults = Number.isInteger(request.maxResults)
    ? Math.min(Math.max(request.maxResults ?? SEARCH_MAX_RESULTS, 1), SEARCH_MAX_RESULTS)
    : SEARCH_MAX_RESULTS;
  if (!query) return { ok: true, results: [], truncated: false };

  const files: SearchFileEntry[] = [];
  let truncated = false;
  for (const repository of request.repositories) {
    if (!Number.isInteger(repository.repositoryIndex) || typeof repository.rootPath !== 'string') continue;
    let realRoot: string;
    try {
      realRoot = await fsPromises.realpath(repository.rootPath);
    } catch {
      continue;
    }
    if (await collectSearchFiles(realRoot, repository.repositoryIndex, '', files)) {
      truncated = true;
      break;
    }
  }

  const queryLower = query.toLowerCase();
  const pathHits: WorkspaceSearchResult[] = [];
  for (const file of files) {
    if (!file.path.toLowerCase().includes(queryLower)) continue;
    pathHits.push({
      repositoryIndex: file.repositoryIndex,
      path: file.path,
      name: file.name,
      matchType: 'path',
      line: null,
      column: null,
      snippet: file.path,
    });
  }
  pathHits.sort((left, right) => left.path.length - right.path.length || left.path.localeCompare(right.path));

  const results: WorkspaceSearchResult[] = pathHits.slice(0, maxResults);
  if (pathHits.length > maxResults) truncated = true;
  if (results.length >= maxResults) return { ok: true, results, truncated };

  const contentHits: ContentSearchHit[] = [];
  for (const file of files) {
    const hits = await searchFileContent(file, queryLower, query.length);
    contentHits.push(...hits);
    if (results.length + contentHits.length >= maxResults * 2) {
      truncated = true;
      break;
    }
  }
  contentHits.sort((left, right) => (
    left.path.localeCompare(right.path)
    || (left.line ?? 0) - (right.line ?? 0)
    || left.score - right.score
  ));
  for (const hit of contentHits) {
    if (results.length >= maxResults) {
      truncated = true;
      break;
    }
    const { score: _score, ...result } = hit;
    results.push(result);
  }
  return { ok: true, results, truncated };
}
