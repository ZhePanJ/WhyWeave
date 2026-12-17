// 创建时间：2026-12-15
// 创建者：pj
// 作用：解析并校验模型返回的推断 JSON，剔除结构不合法或无法在证据包中定位的代码引用。

const MAX_DECISIONS = 8;
const MAX_UNCERTAINTIES = 6;
const MAX_REFS_PER_DECISION = 4;
const MAX_TEXT_LENGTH = 500;

const CONFIDENCE_VALUES = new Set(['high', 'medium', 'low']);

// 去掉模型可能包裹的代码围栏，并在存在前后缀时截取最外层 JSON 对象文本。
function extractJsonText(content) {
  if (typeof content !== 'string') return '';
  let text = content.trim();
  const fence = /^```(?:json)?\s*([\s\S]*?)```$/i.exec(text);
  if (fence) text = fence[1].trim();
  if (text.startsWith('{') && text.endsWith('}')) return text;
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  return start >= 0 && end > start ? text.slice(start, end + 1) : '';
}

function clampText(value, maxLength = MAX_TEXT_LENGTH) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  return trimmed.length > maxLength ? `${trimmed.slice(0, maxLength)}…` : trimmed;
}

function toLineNumber(value) {
  return Number.isInteger(value) && value > 0 ? value : null;
}

// 收集证据包中按“仓库+路径”区分的可引用行号范围：diff 取 hunk 范围，未跟踪文件取已捕获行数。
function buildAllowedRanges(bundle) {
  const ranges = new Map();
  const pathKeys = new Map();
  const addRanges = (item, itemRanges) => {
    const repository = typeof item.repositoryName === 'string' ? item.repositoryName : '';
    const key = `${repository}\u0000${item.path}`;
    ranges.set(key, [...(ranges.get(key) || []), ...itemRanges]);
    if (!pathKeys.has(item.path)) pathKeys.set(item.path, new Set());
    pathKeys.get(item.path).add(key);
  };
  for (const diff of bundle.diffs) addRanges(diff, diff.lineRanges);
  for (const file of bundle.untrackedFiles) {
    addRanges(file, [{ start: 1, end: Math.max(file.lineCount, 1) }]);
  }
  const repositories = new Set([...ranges.keys()]
    .map((key) => key.split('\u0000')[0])
    .filter(Boolean));
  return { ranges, pathKeys, repositories };
}

// 校验并过滤单条证据引用：仓库与路径必须存在于证据包，行号必须落在已捕获范围内。
function validateEvidenceRefs(rawRefs, allowed) {
  if (!Array.isArray(rawRefs)) return [];
  const { ranges: allowedRanges, pathKeys, repositories } = allowed;
  const onlyRepository = repositories.size === 1 ? [...repositories][0] : '';
  const valid = [];
  for (const ref of rawRefs) {
    if (valid.length >= MAX_REFS_PER_DECISION) break;
    if (!ref || typeof ref.path !== 'string') continue;
    const filePath = ref.path.trim();
    const rawRepository = typeof ref.repository === 'string' ? ref.repository.trim() : '';
    let key = null;
    if (rawRepository) {
      const candidate = `${rawRepository}\u0000${filePath}`;
      if (allowedRanges.has(candidate)) key = candidate;
    } else if (onlyRepository) {
      const candidate = `${onlyRepository}\u0000${filePath}`;
      if (allowedRanges.has(candidate)) key = candidate;
    } else {
      const keys = [...(pathKeys.get(filePath) || [])];
      if (keys.length === 1) key = keys[0];
    }
    if (!key) continue;
    const ranges = allowedRanges.get(key);
    if (!ranges || ranges.length === 0) continue;
    const lineStart = toLineNumber(ref.line_start);
    const lineEnd = toLineNumber(ref.line_end);
    if (lineStart === null || lineEnd === null || lineEnd < lineStart) continue;
    const withinRange = ranges.some((range) => lineStart >= range.start && lineEnd <= range.end);
    if (!withinRange) continue;
    const repository = key.split('\u0000')[0] || null;
    valid.push({ repository, path: filePath, lineStart, lineEnd });
  }
  return valid;
}

// 规范化主推断返回的上下文选择结果：只保留预处理摘要中存在的 record_id，并限制排除原因长度。
function normalizeContextSelection(raw, allowedIds) {
  const allowed = new Set(Array.isArray(allowedIds) ? allowedIds : []);
  const usedRecordIds = [];
  const excluded = [];
  if (!raw || typeof raw !== 'object') return { usedRecordIds, excluded };
  for (const value of Array.isArray(raw.used_summary_ids) ? raw.used_summary_ids : []) {
    const recordId = typeof value === 'string' ? value.trim() : '';
    if (allowed.has(recordId) && !usedRecordIds.includes(recordId)) usedRecordIds.push(recordId);
  }
  const seenExcluded = new Set();
  for (const item of Array.isArray(raw.excluded_summaries) ? raw.excluded_summaries : []) {
    if (!item || typeof item !== 'object') continue;
    const recordId = typeof item.record_id === 'string' ? item.record_id.trim() : '';
    if (!allowed.has(recordId) || seenExcluded.has(recordId)) continue;
    seenExcluded.add(recordId);
    excluded.push({
      recordId,
      reason: clampText(item.reason, 300) || '与当前代码变更无关。',
    });
  }
  return { usedRecordIds, excluded };
}

// 校验并规范化推断结果：限制条目数量与长度，丢弃缺少有效引用的 decision，输出可供界面安全渲染的数据。
function validateInferenceResult(content, bundle, options = {}) {
  const jsonText = extractJsonText(content);
  if (!jsonText) return { ok: false, message: '模型返回的内容不是有效 JSON。' };
  let raw;
  try {
    raw = JSON.parse(jsonText);
  } catch {
    return { ok: false, message: '模型返回的 JSON 无法解析。' };
  }
  if (!raw || typeof raw !== 'object') return { ok: false, message: '模型返回的 JSON 结构无效。' };

  const goal = clampText(raw.goal, 120);
  const summary = clampText(raw.summary, 800);
  if (!goal || !summary) return { ok: false, message: '模型返回结果缺少目标或摘要。' };

  const allowedRanges = buildAllowedRanges(bundle);
  const decisions = [];
  const droppedDecisions = [];
  for (const item of Array.isArray(raw.decisions) ? raw.decisions : []) {
    if (decisions.length >= MAX_DECISIONS) break;
    if (!item || typeof item !== 'object') continue;
    const choice = clampText(item.choice, 300);
    if (!choice) continue;
    const evidence = validateEvidenceRefs(item.evidence, allowedRanges);
    if (evidence.length === 0) {
      droppedDecisions.push(choice);
      continue;
    }
    decisions.push({
      choice,
      reason: clampText(item.reason, 400) || '未记录',
      confidence: CONFIDENCE_VALUES.has(item.confidence) ? item.confidence : 'low',
      evidence,
    });
  }

  const uncertainties = [];
  for (const item of Array.isArray(raw.uncertainties) ? raw.uncertainties : []) {
    if (uncertainties.length >= MAX_UNCERTAINTIES) break;
    const text = clampText(item, 300);
    if (text) uncertainties.push(text);
  }
  if (droppedDecisions.length > 0) {
    uncertainties.unshift(`有 ${droppedDecisions.length} 条实现选择未能对应到已捕获的代码位置，已忽略。`);
  }

  return {
    ok: true,
    result: {
      goal,
      summary,
      decisions,
      uncertainties: uncertainties.slice(0, MAX_UNCERTAINTIES),
      confidence: CONFIDENCE_VALUES.has(raw.confidence) ? raw.confidence : 'medium',
    },
    contextSelection: normalizeContextSelection(raw.context_selection, options.contextSummaryIds),
  };
}

module.exports = { validateInferenceResult, extractJsonText };
