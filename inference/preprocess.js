// 2026-12-17 pj 创建：构造前置讨论预处理提示词并校验 AI 返回的摘要与忽略列表。

const { extractJsonText } = require('./validator');

const PREPROCESS_PROMPT_VERSION = 'context-preprocess-v1';
const MAX_SUMMARY_ITEMS = 20;
const MAX_SUMMARY_TEXT = 800;
const MAX_LIST_ITEMS = 6;
const MAX_LIST_ITEM_CHARS = 240;

const PREPROCESS_SYSTEM_PROMPT = `你是 WhyWeave 的前置讨论预处理助手。你的任务只做两件事：
1. 剔除明显没有技术内容的讨论轮次，例如仅要求提交/推送代码、状态确认、问候闲聊、纯操作指令或环境账号事务；将这些轮次放入 ignored 并说明原因。
2. 对剩余包含技术信息的讨论轮次，按 record_id 生成结构化摘要，保留目标、要点、约束、已确定决策、被否决方案和未决问题。

注意：你不需要判断讨论是否与当前代码改动相关，也不要假设代码 diff 内容；只要讨论本身包含可能有用的技术背景就保留并摘要。不要编造未出现的信息。
必须覆盖输入中的每一个 record_id：每个 record_id 只能出现在 summaries 或 ignored 其中一处。
只输出 JSON，不要输出 Markdown、代码块或额外文字，格式必须符合给定 schema。

输出 JSON：
{
  "summaries": [
    {
      "record_id": "候选中的 record_id",
      "goal": "该轮讨论的主题或目标",
      "key_points": ["要点"],
      "constraints": ["约束条件"],
      "decisions": ["已确定的决策"],
      "rejected": ["被否决的方案"],
      "open_questions": ["未决问题"]
    }
  ],
  "ignored": [
    { "record_id": "候选中的 record_id", "reason": "忽略原因" }
  ]
}`;

function clampText(value, maxLength) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  return trimmed.length > maxLength ? `${trimmed.slice(0, maxLength)}…` : trimmed;
}

function normalizeList(value, maxItems = MAX_LIST_ITEMS, maxChars = MAX_LIST_ITEM_CHARS) {
  if (!Array.isArray(value)) return [];
  const items = [];
  for (const item of value) {
    const text = clampText(item, maxChars);
    if (text && !items.includes(text)) items.push(text);
    if (items.length >= maxItems) break;
  }
  return items;
}

// 生成只包含候选前置讨论的预处理提示词，不携带当前轮代码 diff 或文件内容。
function buildPreprocessPrompts(candidates) {
  const payload = {
    discussions: (Array.isArray(candidates) ? candidates : []).map((candidate) => ({
      record_id: candidate.recordId,
      captured_at: candidate.capturedAt,
      user_prompt: candidate.userPrompt,
      assistant_reply: candidate.assistantReply,
    })),
  };
  return {
    system: PREPROCESS_SYSTEM_PROMPT,
    user: `<discussions>\n${JSON.stringify(payload, null, 2)}\n</discussions>`,
  };
}

// 校验预处理结果：record_id 必须全部覆盖且不能重复，摘要与忽略原因按长度和条目上限规范化。
function validatePreprocessResult(content, candidates) {
  const jsonText = extractJsonText(content);
  if (!jsonText) return { ok: false, message: '预处理模型返回的内容不是有效 JSON。' };
  let raw;
  try {
    raw = JSON.parse(jsonText);
  } catch {
    return { ok: false, message: '预处理模型返回的 JSON 无法解析。' };
  }
  if (!raw || typeof raw !== 'object') return { ok: false, message: '预处理模型返回的 JSON 结构无效。' };

  const candidateMap = new Map();
  for (const candidate of Array.isArray(candidates) ? candidates : []) {
    if (candidate && typeof candidate.recordId === 'string') candidateMap.set(candidate.recordId, candidate);
  }
  const seen = new Map();
  const summaries = [];
  for (const item of Array.isArray(raw.summaries) ? raw.summaries : []) {
    if (summaries.length >= MAX_SUMMARY_ITEMS || !item || typeof item !== 'object') break;
    const recordId = typeof item.record_id === 'string' ? item.record_id.trim() : '';
    if (!candidateMap.has(recordId) || seen.has(recordId)) continue;
    const summary = {
      recordId,
      capturedAt: candidateMap.get(recordId).capturedAt ?? null,
      goal: clampText(item.goal, 300),
      keyPoints: normalizeList(item.key_points),
      constraints: normalizeList(item.constraints),
      decisions: normalizeList(item.decisions),
      rejected: normalizeList(item.rejected),
      openQuestions: normalizeList(item.open_questions),
    };
    if (!summary.goal && summary.keyPoints.length === 0 && summary.constraints.length === 0
      && summary.decisions.length === 0 && summary.rejected.length === 0
      && summary.openQuestions.length === 0) {
      continue;
    }
    seen.set(recordId, 'summary');
    summaries.push(summary);
  }

  const ignored = [];
  for (const item of Array.isArray(raw.ignored) ? raw.ignored : []) {
    if (ignored.length >= MAX_SUMMARY_ITEMS || !item || typeof item !== 'object') break;
    const recordId = typeof item.record_id === 'string' ? item.record_id.trim() : '';
    if (!candidateMap.has(recordId) || seen.has(recordId)) continue;
    seen.set(recordId, 'ignored');
    ignored.push({
      recordId,
      reason: clampText(item.reason, 300) || '模型判定为明显无关内容。',
    });
  }

  for (const recordId of candidateMap.keys()) {
    if (!seen.has(recordId)) {
      return { ok: false, message: `预处理结果缺少讨论 ${recordId} 的摘要或忽略说明。` };
    }
  }
  // 按捕获时间顺序输出摘要，避免模型调整顺序影响主推断上下文。
  summaries.sort((left, right) => String(left.capturedAt ?? '').localeCompare(String(right.capturedAt ?? ''))
    || left.recordId.localeCompare(right.recordId));
  return { ok: true, summaries, ignored };
}

module.exports = {
  PREPROCESS_PROMPT_VERSION,
  buildPreprocessPrompts,
  validatePreprocessResult,
};
