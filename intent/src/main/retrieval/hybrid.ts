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
const MAX_PROJECT_DOC_CHUNKS = 12;
const PROJECT_DOC_QUOTA_RATIO = 0.2;

// 输入索引、查询、变更单元与选项，执行 BM25 + 路径符号混合召回，并优先保留项目资料配额，返回去重排序且受预算约束的证据块。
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
  const selectedIds = new Set<string>();
  const processedIds = new Set<string>();
  const seenHashes = new Set<string>();
  const maxChunks = options.maxChunks ?? DEFAULT_MAX_CHUNKS;
  const maxChars = options.maxChars ?? DEFAULT_MAX_CHARS;
  const docQuota = Math.min(
    MAX_PROJECT_DOC_CHUNKS,
    Math.max(1, Math.floor(maxChunks * PROJECT_DOC_QUOTA_RATIO)),
  );
  let totalCharacters = 0;
  let omitted = 0;
  let truncated = false;
  // 输入候选块，尝试在数量和字符预算内加入结果并去重；返回加入结果、内容重复或预算不足。
  const trySelect = (chunk: WhyWeaveIntent.EvidenceChunk): 'added' | 'duplicate' | 'budget' => {
    if (selectedIds.has(chunk.id)) return 'added';
    if (selected.length >= maxChunks || totalCharacters + chunk.content.length > maxChars) return 'budget';
    const dedupeKey = `${chunk.contentHash}:${chunk.type}`;
    if (seenHashes.has(dedupeKey)) return 'duplicate';
    seenHashes.add(dedupeKey);
    selected.push(chunk);
    selectedIds.add(chunk.id);
    totalCharacters += chunk.content.length;
    return 'added';
  };
  // 输入候选块，只处理一次并把预算或去重导致的遗漏计入统计。
  const consume = (chunk: WhyWeaveIntent.EvidenceChunk): boolean => {
    if (processedIds.has(chunk.id)) return false;
    processedIds.add(chunk.id);
    const outcome = trySelect(chunk);
    if (outcome === 'added') return true;
    omitted += 1;
    if (outcome === 'budget') truncated = true;
    return false;
  };
  // 先在项目资料内部按来源轮询占用保留配额，避免大量代码注释挤掉已上传文档。
  const docGroups = groupDocumentCandidates(scored);
  const docPositions = docGroups.map(() => 0);
  let docSelected = 0;
  while (docSelected < docQuota) {
    let advanced = false;
    for (let index = 0; index < docGroups.length && docSelected < docQuota; index += 1) {
      const group = docGroups[index]!;
      const position = docPositions[index]!;
      if (position >= group.length) continue;
      docPositions[index] = position + 1;
      advanced = true;
      if (consume(group[position]!.chunk)) docSelected += 1;
    }
    if (!advanced) break;
  }
  for (const item of scored) consume(item.chunk);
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

// 输入已按分数倒序的候选，按资料源聚合 project_doc 块，保持组内原有分数顺序。
function groupDocumentCandidates(
  scored: Array<{ chunk: WhyWeaveIntent.EvidenceChunk; score: number }>,
): Array<Array<{ chunk: WhyWeaveIntent.EvidenceChunk; score: number }>> {
  const groups = new Map<string, Array<{ chunk: WhyWeaveIntent.EvidenceChunk; score: number }>>();
  for (const item of scored) {
    if (item.chunk.type !== 'project_doc') continue;
    const materialId = typeof item.chunk.metadata?.materialId === 'string' ? item.chunk.metadata.materialId : '';
    const key = materialId || item.chunk.sourceId || item.chunk.path || item.chunk.id;
    const group = groups.get(key) || [];
    group.push(item);
    groups.set(key, group);
  }
  return Array.from(groups.values());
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
