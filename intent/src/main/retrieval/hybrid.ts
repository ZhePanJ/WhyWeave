// 创建时间：2026-12-18
// 创建者：pj
// 作用：合并路径/符号精确匹配与 BM25 分数，完成去重、排序、预算裁剪与排除字段过滤。

import type { EvidenceIndexStore } from '../index/store';
import { tokenizeQuery } from '../index/tokenizer';
import type { ChangeUnit } from '../git/change-units';
import type { RetrievalQuery } from './query-builder';

export interface HybridRetrievalOptions {
  excludedUserInputIds?: string[];
  excludedRecordIds?: string[];
  maxChunks?: number;
  maxChars?: number;
  signal?: AbortSignal;
}

export interface HybridRetrievalResult {
  chunks: WhyWeaveIntent.EvidenceChunk[];
  omitted: number;
  truncated: boolean;
  totalCharacters: number;
}

const DEFAULT_MAX_CHUNKS = 60;
const DEFAULT_MAX_CHARS = 140_000;

// 输入索引、查询、变更单元与选项，执行 BM25 + 路径符号混合召回，返回去重排序并受预算约束的证据块。
export function retrieveHybridEvidence(
  store: EvidenceIndexStore,
  query: RetrievalQuery,
  units: ChangeUnit[],
  options: HybridRetrievalOptions = {},
): HybridRetrievalResult {
  const excludedUserInputs = new Set(options.excludedUserInputIds || []);
  const excludedRecords = new Set(options.excludedRecordIds || []);
  const allChunks = store.allChunks();
  const allowed = allChunks.filter((chunk) => !isExcluded(chunk, excludedUserInputs, excludedRecords));
  const allowedIds = new Set(allowed.map((chunk) => chunk.id));
  const terms = tokenizeQuery(query.text || query.terms.join(' '));
  const hits = store.searchBm25(terms, 200).filter((hit) => allowedIds.has(hit.chunkId));
  const bm25Scores = new Map(hits.map((hit) => [hit.chunkId, hit.score]));
  const chunkMap = new Map(allowed.map((chunk) => [chunk.id, chunk]));
  const matchedPaths = new Set(query.changedPaths);
  const keywords = query.keywords.map((word) => word.toLowerCase()).filter((word) => word.length >= 2);
  const scored: Array<{ chunk: WhyWeaveIntent.EvidenceChunk; score: number }> = [];
  for (const chunk of allowed) {
    const lexical = pathSymbolScore(chunk, units, matchedPaths, keywords);
    const bm25 = bm25Scores.get(chunk.id) || 0;
    if (lexical <= 0 && bm25 <= 0) continue;
    let score = lexical + bm25;
    if (chunk.type === 'user_input') {
      score += Math.min(1.5, (chunk.roundIndex || 1) * 0.15);
    }
    scored.push({ chunk, score });
  }
  scored.sort((a, b) => b.score - a.score || a.chunk.id.localeCompare(b.chunk.id));
  const selected: WhyWeaveIntent.EvidenceChunk[] = [];
  const seenHashes = new Set<string>();
  const maxChunks = options.maxChunks ?? DEFAULT_MAX_CHUNKS;
  const maxChars = options.maxChars ?? DEFAULT_MAX_CHARS;
  let totalCharacters = 0;
  let omitted = 0;
  let truncated = false;
  for (const item of scored) {
    if (selected.length >= maxChunks || totalCharacters + item.chunk.content.length > maxChars) {
      omitted += 1;
      truncated = true;
      continue;
    }
    const dedupeKey = `${item.chunk.contentHash}:${item.chunk.type}`;
    if (seenHashes.has(dedupeKey)) {
      omitted += 1;
      continue;
    }
    seenHashes.add(dedupeKey);
    selected.push(item.chunk);
    totalCharacters += item.chunk.content.length;
  }
  // 近期用户输入即使词汇未命中，也至少保留最近两轮作为需求变化证据候选。
  const recentInputs = allowed
    .filter((chunk) => chunk.type === 'user_input')
    .sort((a, b) => (b.roundIndex || 0) - (a.roundIndex || 0))
    .slice(0, 2);
  for (const input of recentInputs) {
    if (selected.some((chunk) => chunk.id === input.id)) continue;
    if (totalCharacters + input.content.length > maxChars || selected.length >= maxChunks) {
      truncated = true;
      omitted += 1;
      continue;
    }
    selected.push(input);
    totalCharacters += input.content.length;
  }
  return { chunks: selected, omitted, truncated, totalCharacters };
}

// 输入证据块与排除集合，判断其是否被手动排除字段过滤。
function isExcluded(
  chunk: WhyWeaveIntent.EvidenceChunk,
  excludedUserInputs: Set<string>,
  excludedRecords: Set<string>,
): boolean {
  const metadata = chunk.metadata || {};
  const inputId = typeof metadata.excludedUserInputId === 'string' ? metadata.excludedUserInputId : chunk.eventId;
  const recordId = typeof metadata.excludedRecordId === 'string' ? metadata.excludedRecordId : chunk.eventId;
  if (inputId && excludedUserInputs.has(inputId)) return true;
  if (recordId && excludedRecords.has(recordId)) return true;
  return false;
}

// 输入证据块、变更单元、变更路径与关键词，计算路径、符号和行号邻近的精确匹配加分。
function pathSymbolScore(
  chunk: WhyWeaveIntent.EvidenceChunk,
  units: ChangeUnit[],
  changedPaths: Set<string>,
  keywords: string[],
): number {
  let score = 0;
  const chunkPath = chunk.path || '';
  if (chunkPath && changedPaths.has(chunkPath)) score += 8;
  if (chunkPath) {
    const base = chunkPath.split('/').pop() || chunkPath;
    for (const changedPath of changedPaths) {
      if (changedPath === chunkPath) continue;
      if (changedPath.endsWith(`/${chunkPath}`) || chunkPath.endsWith(`/${changedPath}`)) score += 4;
      const changedBase = changedPath.split('/').pop() || changedPath;
      if (base === changedBase) score += 3;
    }
  }
  if (chunk.type === 'comment' && chunk.path) {
    for (const unit of units) {
      if (unit.path !== chunk.path) continue;
      const start = chunk.lineStart || 0;
      const end = chunk.lineEnd || start;
      for (const hunk of unit.hunks) {
        const hunkStart = hunk.newStart - 20;
        const hunkEnd = hunk.newStart + Math.max(1, hunk.newLines) + 20;
        if (end >= hunkStart && start <= hunkEnd) score += 6;
      }
    }
  }
  if (chunk.type === 'commit') score += 0.2;
  const haystack = `${chunk.title}\n${chunk.headingPath || ''}\n${chunk.path || ''}\n${chunk.content}`.toLowerCase();
  let keywordHits = 0;
  for (const keyword of keywords.slice(0, 80)) {
    if (haystack.includes(keyword)) keywordHits += 0.35;
  }
  score += Math.min(6, keywordHits);
  return score;
}
