// 创建时间：2026-12-18
// 创建者：pj
// 作用：解析并校验模型返回的 JSON，回填真实证据摘录、校验代码引用与依据/置信度一致性。

import type { DiffBuildResult } from '../git/diff-builder';

export interface ResultValidationContext {
  evidenceById: Map<string, WhyWeaveIntent.EvidenceChunk>;
  repositories: WhyWeaveIntent.ScopeRepository[];
  diff: DiffBuildResult;
  hasTruncation: boolean;
  invalidEvidenceCount: number;
}

export interface ValidatedModelResult {
  goal: string;
  summary: string;
  decisions: WhyWeaveIntent.IntentDecision[];
  uncertainties: string[];
  droppedDecisions: number;
}

export interface ResultValidationOutcome {
  ok: boolean;
  result?: ValidatedModelResult;
  error?: string;
}

interface AllowedRange {
  start: number;
  end: number;
}

// 输入模型原始文本与校验上下文，解析 JSON 并执行证据/代码引用/一致性/置信度规则，返回规范化结果。
export function validateModelResult(rawText: string, context: ResultValidationContext): ResultValidationOutcome {
  const parsed = extractJsonObject(rawText);
  if (!parsed || typeof parsed !== 'object') return { ok: false, error: '模型返回不是有效 JSON。请确认模型支持 JSON 输出，或提高“最大输出 tokens”后重试。' };
  const root = parsed as Record<string, unknown>;
  if (root.result_version !== 2) return { ok: false, error: '模型返回的 result_version 不是 2。' };
  const goal = cleanText(root.goal, 2000);
  const summary = cleanText(root.summary, 4000);
  if (!goal && !summary) return { ok: false, error: '模型返回缺少 goal 与 summary。' };
  const rawDecisions = extractRawDecisions(root);
  if (!Array.isArray(rawDecisions) || rawDecisions.length === 0) {
    return { ok: false, error: '模型返回缺少 decisions。' };
  }
  const allowedRanges = buildAllowedRanges(context.repositories, context.diff);
  const uncertainties = normalizeUncertainties(root.uncertainties);
  const decisions: WhyWeaveIntent.IntentDecision[] = [];
  let droppedDecisions = 0;
  let decisionIndex = 0;
  for (const raw of rawDecisions.slice(0, 24)) {
    if (!raw || typeof raw !== 'object') {
      droppedDecisions += 1;
      continue;
    }
    const normalized = validateDecision(raw as Record<string, unknown>, context, allowedRanges, uncertainties);
    if (!normalized) {
      droppedDecisions += 1;
      continue;
    }
    decisionIndex += 1;
    decisions.push({ id: `d-${decisionIndex}`, ...normalized });
  }
  if (decisions.length === 0) return { ok: false, error: '模型返回的结论均未通过校验。' };
  if (context.hasTruncation) uncertainties.push('证据或 Diff 已按预算截断，结论可能不完整。');
  appendConflictUncertainty(decisions, uncertainties);
  return {
    ok: true,
    result: {
      goal,
      summary,
      decisions,
      uncertainties: dedupeStrings(uncertainties).slice(0, 20),
      droppedDecisions,
    },
  };
}

// 输入单条模型 decision 与上下文，校验枚举、证据引用、代码引用与置信度，返回规范化决策或 null。
function validateDecision(
  raw: Record<string, unknown>,
  context: ResultValidationContext,
  allowedRanges: Map<string, AllowedRange[]>,
  uncertainties: string[],
): Omit<WhyWeaveIntent.IntentDecision, 'id'> | null {
  const text = cleanText(raw.text ?? raw.choice, 1200);
  if (!text) return null;
  const basis = raw.basis as WhyWeaveIntent.Basis;
  if (basis !== 'evidence' && basis !== 'mixed' && basis !== 'inference') return null;
  const supportRaw = raw.support as WhyWeaveIntent.Support;
  if (!['direct', 'indirect', 'conflict', 'none'].includes(supportRaw)) return null;
  const confidenceRaw = raw.confidence as WhyWeaveIntent.Confidence;
  if (!['high', 'medium', 'low'].includes(confidenceRaw)) return null;
  const evidenceRefs = resolveEvidenceRefs(raw.evidence_refs, context.evidenceById);
  const requestedIds = Array.isArray(raw.evidence_refs) ? raw.evidence_refs.filter((item) => typeof item === 'string') : [];
  const codeRefs = resolveCodeRefs(raw.code_refs, context.repositories, allowedRanges);
  if (codeRefs.length === 0) return null;

  let basisValue = basis;
  let support = supportRaw;
  let refs = evidenceRefs;
  if (basisValue === 'inference') {
    support = 'none';
    refs = [];
  } else {
    if (refs.length === 0) {
      basisValue = 'inference';
      support = 'none';
      uncertainties.push('部分决策引用的证据无效或缺失，已降级为推断。');
    } else if (support === 'none') {
      support = 'indirect';
    }
  }
  if (requestedIds.length > evidenceRefs.length && basis !== 'inference') {
    uncertainties.push('部分证据引用不在本次已校验证据集合中，已忽略。');
  }
  if (support === 'conflict') {
    uncertainties.push(`存在证据冲突：${text.slice(0, 80)}`);
  }
  const confidence = clampConfidence(confidenceRaw, {
    basis: basisValue,
    support,
    hasEvidence: refs.length > 0,
    hasTruncation: context.hasTruncation,
    hasInvalidEvidence: context.invalidEvidenceCount > 0,
  });
  return { text, basis: basisValue, support, confidence, evidenceRefs: refs, codeRefs };
}

// 输入模型证据引用数组与已校验证据集合，去重并回填服务端保存的摘录与定位。
function resolveEvidenceRefs(
  value: unknown,
  evidenceById: Map<string, WhyWeaveIntent.EvidenceChunk>,
): WhyWeaveIntent.EvidenceSnippet[] {
  if (!Array.isArray(value)) return [];
  const result: WhyWeaveIntent.EvidenceSnippet[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    if (typeof item !== 'string' || seen.has(item)) continue;
    const chunk = evidenceById.get(item);
    if (!chunk) continue;
    seen.add(item);
    result.push({
      id: chunk.id,
      type: chunk.type,
      title: chunk.title,
      excerpt: chunk.content,
      locator: {
        type: chunk.type,
        repoRoot: chunk.repoRoot,
        path: chunk.path,
        lineStart: chunk.lineStart,
        lineEnd: chunk.lineEnd,
        commit: chunk.commit,
        eventId: chunk.eventId,
        sessionId: chunk.sessionId,
        turnId: chunk.turnId,
        roundIndex: chunk.roundIndex,
        materialId: typeof chunk.metadata?.materialId === 'string' ? chunk.metadata.materialId : undefined,
      },
      contentHash: chunk.contentHash,
      association: chunk.association,
    });
    if (result.length >= 8) break;
  }
  return result;
}

// 输入模型代码引用，校验仓库、路径与行号位于已捕获 Diff 范围内并转换为内部结构。
function resolveCodeRefs(
  value: unknown,
  repositories: WhyWeaveIntent.ScopeRepository[],
  allowedRanges: Map<string, AllowedRange[]>,
): WhyWeaveIntent.CodeRef[] {
  if (!Array.isArray(value)) return [];
  const result: WhyWeaveIntent.CodeRef[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    if (!item || typeof item !== 'object') continue;
    const raw = item as Record<string, unknown>;
    const repository = cleanText(raw.repository, 120);
    const filePath = cleanPath(raw.path);
    const lineStart = toPositiveInt(raw.line_start);
    const lineEnd = toPositiveInt(raw.line_end);
    if (!filePath || !lineStart || !lineEnd || lineEnd < lineStart) continue;
    const repo = repositories.find((candidate) => candidate.name === repository || candidate.root === repository)
      || (repositories.length === 1 ? repositories[0] : undefined);
    if (!repo) continue;
    const key = `${repo.root}|${filePath}`;
    const ranges = allowedRanges.get(key);
    if (!ranges || !ranges.some((range) => lineStart >= range.start && lineEnd <= range.end)) continue;
    const dedupe = `${key}:${lineStart}:${lineEnd}`;
    if (seen.has(dedupe)) continue;
    seen.add(dedupe);
    result.push({ repoRoot: repo.root, path: filePath, lineStart, lineEnd });
    if (result.length >= 12) break;
  }
  return result;
}

// 输入仓库列表与 Diff 结果，构造允许引用的 仓库根|路径 -> 行号范围 映射。
function buildAllowedRanges(
  repositories: WhyWeaveIntent.ScopeRepository[],
  diff: DiffBuildResult,
): Map<string, AllowedRange[]> {
  const repositoryRoots = new Map<string, string>();
  for (const repo of repositories) repositoryRoots.set(`${repo.name}|${repo.root}`, repo.root);
  const map = new Map<string, AllowedRange[]>();
  for (const file of diff.files) {
    const key = `${file.repoRoot}|${file.path}`;
    const ranges: AllowedRange[] = [];
    for (const hunk of file.hunks) {
      const start = Math.max(1, hunk.newStart);
      const end = Math.max(start, hunk.newStart + Math.max(1, hunk.newLines) - 1);
      ranges.push({ start, end });
    }
    if (ranges.length > 0) map.set(key, ranges);
  }
  return map;
}

// 输入期望置信度与约束，按 inference/冲突/截断/direct 证据规则返回允许的最高置信度。
function clampConfidence(
  requested: WhyWeaveIntent.Confidence,
  context: {
    basis: WhyWeaveIntent.Basis;
    support: WhyWeaveIntent.Support;
    hasEvidence: boolean;
    hasTruncation: boolean;
    hasInvalidEvidence: boolean;
  },
): WhyWeaveIntent.Confidence {
  const rank: Record<WhyWeaveIntent.Confidence, number> = { low: 0, medium: 1, high: 2 };
  let allowed: number = 2;
  if (context.basis === 'inference') allowed = Math.min(allowed, 1);
  if (context.hasTruncation || context.hasInvalidEvidence) allowed = Math.min(allowed, 1);
  if (context.support === 'conflict') allowed = Math.min(allowed, 1);
  if (requested === 'high' && !(context.hasEvidence && context.support === 'direct' && !context.hasTruncation)) {
    allowed = Math.min(allowed, 1);
  }
  const finalRank = Math.min(rank[requested], allowed);
  return finalRank === 2 ? 'high' : (finalRank === 1 ? 'medium' : 'low');
}

// 从根对象提取 decisions 数组，兼容 intent_groups[].decisions 嵌套结构。
function extractRawDecisions(root: Record<string, unknown>): unknown[] {
  if (Array.isArray(root.decisions)) return root.decisions;
  if (Array.isArray(root.intent_groups)) {
    const flattened: unknown[] = [];
    for (const group of root.intent_groups) {
      if (group && typeof group === 'object' && Array.isArray((group as Record<string, unknown>).decisions)) {
        flattened.push(...((group as Record<string, unknown>).decisions as unknown[]));
      }
    }
    return flattened;
  }
  return [];
}

// 输入任意模型输出文本，尝试代码围栏与完整文本中的顶层 JSON 对象，兼容额外说明、思考内容和尾逗号。
function extractJsonObject(rawText: string): unknown {
  if (typeof rawText !== 'string') return null;
  const text = rawText.replace(/^\uFEFF/, '').trim();
  if (!text) return null;
  const candidates: string[] = [];
  const fencePattern = /```[a-zA-Z0-9_-]*\s*([\s\S]*?)```/g;
  for (let match = fencePattern.exec(text); match; match = fencePattern.exec(text)) {
    const fenced = (match[1] || '').trim();
    if (fenced) candidates.push(fenced);
  }
  candidates.push(text);
  const objects: unknown[] = [];
  for (const candidate of candidates) {
    const whole = parseJsonCandidate(candidate);
    if (whole !== null) objects.push(whole);
    for (const item of collectTopLevelJsonObjects(candidate)) objects.push(item);
  }
  if (objects.length === 0) return null;
  for (let index = objects.length - 1; index >= 0; index -= 1) {
    const item = objects[index];
    if (item && typeof item === 'object' && !Array.isArray(item) && 'result_version' in item) {
      return item;
    }
  }
  return objects[objects.length - 1];
}

// 输入单个 JSON 候选文本，尝试直接解析与移除尾逗号后解析；成功返回解析值，失败返回 null。
function parseJsonCandidate(text: string): unknown {
  const trimmed = text.trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed);
  } catch {
    try {
      return JSON.parse(stripTrailingCommas(trimmed));
    } catch {
      return null;
    }
  }
}

// 输入文本，扫描并解析所有顶层 {...} 对象；跳过字符串内部括号，解析失败时继续查找后续对象。
function collectTopLevelJsonObjects(text: string): unknown[] {
  const objects: unknown[] = [];
  for (let index = 0; index < text.length; index += 1) {
    if (text[index] !== '{') continue;
    const end = findJsonObjectEnd(text, index);
    if (end < 0) continue;
    const parsed = parseJsonCandidate(text.slice(index, end + 1));
    if (parsed !== null) {
      objects.push(parsed);
      index = end;
    }
  }
  return objects;
}

// 输入文本与起始左花括号位置，按 JSON 字符串与转义规则返回匹配的右花括号位置；未闭合返回 -1。
function findJsonObjectEnd(text: string, start: number): number {
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let index = start; index < text.length; index += 1) {
    const char = text[index];
    if (inString) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') {
      inString = true;
    } else if (char === '{') {
      depth += 1;
    } else if (char === '}') {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  return -1;
}

// 输入 JSON 文本，移除对象或数组末尾逗号；字符串内部内容保持不变，返回修复后的文本。
function stripTrailingCommas(text: string): string {
  let result = '';
  let inString = false;
  let escaped = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (inString) {
      result += char;
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') {
      inString = true;
      result += char;
      continue;
    }
    if (char === ',') {
      let next = index + 1;
      while (next < text.length && /\s/.test(text[next])) next += 1;
      if (text[next] === '}' || text[next] === ']') continue;
    }
    result += char;
  }
  return result;
}

// 输入不确定性列表，过滤非字符串并清理长度。
function normalizeUncertainties(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim().slice(0, 600));
}

// 输入已校验决策，若存在 conflict 支持项则追加冲突说明到不确定性列表。
function appendConflictUncertainty(decisions: WhyWeaveIntent.IntentDecision[], uncertainties: string[]): void {
  for (const decision of decisions) {
    if (decision.support !== 'conflict') continue;
    const text = `存在证据冲突：${decision.text.slice(0, 100)}`;
    if (!uncertainties.includes(text)) uncertainties.push(text);
  }
}

// 输入候选字符串列表，按首次出现顺序去重。
function dedupeStrings(values: string[]): string[] {
  return Array.from(new Set(values.filter((value) => value.trim().length > 0)));
}

// 输入未知值，转换为裁剪后的字符串或空字符串。
function cleanText(value: unknown, maxLength: number): string {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

// 输入未知路径，清理控制字符并拒绝绝对路径与穿越片段。
function cleanPath(value: unknown): string {
  if (typeof value !== 'string') return '';
  const normalized = value.trim().replace(/\\/g, '/').replace(/[\u0000-\u001f]/g, '');
  if (!normalized || normalized.startsWith('/') || normalized.split('/').includes('..')) return '';
  const cleaned = normalized.replace(/^\.\//, '').replace(/\/+/g, '/');
  return cleaned.slice(0, 400);
}

// 输入未知值，转换为正整数或 null。
function toPositiveInt(value: unknown): number | null {
  const number = typeof value === 'number' ? value : Number(value);
  return Number.isInteger(number) && number > 0 ? number : null;
}
