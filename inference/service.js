// 创建时间：2026-12-15
// 创建者：pj
// 作用：编排第三方 AI 推断流程：校验记录与配置、构造证据、单任务调度、调用模型、校验并持久化结果。

const { listSpaceChangeRecords } = require('../capture-reader');
const { FEATURE_FLAGS } = require('../feature-flags');
const { buildEvidenceBundle, summarizeEvidence } = require('./evidence');
const { PROMPT_VERSION, buildInferencePrompts } = require('./prompt');
const {
  PREPROCESS_PROMPT_VERSION,
  buildPreprocessPrompts,
  validatePreprocessResult,
} = require('./preprocess');
const {
  getInferenceConfig,
  getPublicInferenceConfig,
  requestInference,
} = require('./provider');
const { validateInferenceResult } = require('./validator');
const {
  isValidRecordId,
  getInferenceDirectory,
  readStoredInference,
  writeStoredInference,
} = require('./store');

const activeJobs = new Map();
const allowInferenceForAuthorRecords = FEATURE_FLAGS.inferenceForAuthorRecords === true;
const SECRET_PATTERNS = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\bsk-[A-Za-z0-9_-]{20,}\b/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\bgh[pousr]_[A-Za-z0-9]{20,}\b/,
];

// 在采集记录列表中定位指定记录及其关联记录组，关联组内记录按捕获时间排序以便共享同一推断。
async function findRecord(captureV1Directory, space, recordId) {
  if (!isValidRecordId(recordId)) return { ok: false, message: '记录标识无效。' };
  const listing = await listSpaceChangeRecords(captureV1Directory, space);
  if (!listing?.ok) return { ok: false, message: listing?.message || '无法读取编码记录。' };
  const records = Array.isArray(listing.records) ? listing.records : [];
  const record = records.find((item) => item.id === recordId);
  if (!record) return { ok: false, message: '在当前项目空间中没有找到这条记录。' };
  const recordsById = new Map(records.map((item) => [item.id, item]));
  const relatedIds = Array.isArray(record.groupRecordIds) ? record.groupRecordIds : [];
  const groupIds = [...new Set(relatedIds)].filter((id) => isValidRecordId(id) && recordsById.has(id));
  if (!groupIds.includes(recordId)) groupIds.push(recordId);
  const groupRecords = groupIds
    .map((id) => recordsById.get(id))
    .filter(Boolean)
    .sort((left, right) => {
      const diff = Date.parse(left.capturedAt) - Date.parse(right.capturedAt);
      return Number.isFinite(diff) && diff !== 0 ? diff : left.id.localeCompare(right.id);
    });
  const groupRecordIds = groupRecords.map((item) => item.id);
  const contextIds = new Set();
  for (const item of groupRecords) {
    for (const id of Array.isArray(item.discussionRecordIds) ? item.discussionRecordIds : []) {
      if (isValidRecordId(id) && !groupRecordIds.includes(id)) contextIds.add(id);
    }
  }
  return { ok: true, record, groupRecords, groupRecordIds, contextRecordIds: [...contextIds] };
}

// 扫描当前轮对话、候选前置讨论与代码文本，命中常见密钥模式时中止发送，避免把凭据交给第三方。
function containsSecret(bundle) {
  const texts = [
    bundle.userPrompt,
    bundle.finalReply,
    ...(bundle.discussionCandidates || []).flatMap((turn) => [turn.userPrompt, turn.assistantReply]),
    ...bundle.diffs.map((diff) => diff.content),
    ...bundle.untrackedFiles.map((file) => file.content),
  ];
  return texts.some((text) => typeof text === 'string'
    && SECRET_PATTERNS.some((pattern) => pattern.test(text)));
}

// 把已存推断中的 AI 预处理与摘要筛选统计合并到实时证据预览，供界面在结果就绪后展示。
function mergeStoredContextPreview(preview, evidence) {
  if (!preview || !evidence) return preview;
  const fields = {
    discussionSummarizedCount: evidence.discussion_turns_summarized,
    discussionPreprocessIgnoredCount: evidence.discussion_turns_preprocess_ignored,
    discussionSelectedCount: evidence.discussion_turns_selected,
    discussionExcludedByInferenceCount: evidence.discussion_turns_excluded_by_inference,
  };
  const merged = { ...preview };
  let changed = false;
  for (const [key, value] of Object.entries(fields)) {
    if (!Number.isInteger(value)) continue;
    merged[key] = value;
    changed = true;
  }
  return changed ? merged : preview;
}

// 组装 getInferenceState 的返回值，按已存结果状态与当前证据/模型配置判断是否过期。
function buildStoredState(stored, config, preview, bundle) {
  if (!stored) return { ok: true, state: 'none', config: getPublicInferenceConfig(config), preview };
  if (stored.state !== 'ready' || !stored.result) {
    return {
      ok: true,
      state: 'failed',
      message: stored.message || '生成推断失败。',
      config: getPublicInferenceConfig(config),
      preview,
    };
  }
  const stale = stored.evidence?.bundle_sha256 !== bundle.bundleSha256
    || stored.model?.prompt_version !== PROMPT_VERSION
    || stored.model?.model !== config.model;

  return {
    ok: true,
    state: stale ? 'stale' : 'ready',
    result: stored.result,
    meta: {
      createdAt: stored.created_at,
      model: stored.model,
      usage: stored.usage || null,
      durationMs: stored.duration_ms ?? null,
      evidence: stored.evidence,
      preprocess: stored.preprocess || null,
      contextSelection: stored.context_selection || null,
      recordIds: Array.isArray(stored.record_ids) ? stored.record_ids : [stored.record_id],
      lastError: stored.last_error || null,
    },
    config: getPublicInferenceConfig(config),
    preview: mergeStoredContextPreview(preview, stored.evidence),
  };
}

// 查询一条记录的推断状态：关联组共享结果；已有作者自述或无代码变更证据时返回 not_applicable。
async function getInferenceState({ captureV1Directory, space, recordId, userDataDirectory }) {
  const found = await findRecord(captureV1Directory, space, recordId);
  if (!found.ok) return found;
  const config = await getInferenceConfig(userDataDirectory);
  if (!allowInferenceForAuthorRecords && found.record.status !== 'missing') {
    return { ok: true, state: 'not_applicable', config: getPublicInferenceConfig(config) };
  }
  const groupRecordIds = found.groupRecordIds;
  const storageId = groupRecordIds[0] || recordId;
  const evidence = await buildEvidenceBundle(captureV1Directory, space, groupRecordIds, {
    discussionRecordIds: found.contextRecordIds,
  });
  if (!evidence.ok) return evidence;
  const bundle = evidence.bundle;
  const preview = summarizeEvidence(bundle);
  if (!bundle.hasCodeChanges) {
    return {
      ok: true,
      state: 'not_applicable',
      reason: 'no_code_changes',
      message: '这条记录没有捕获到可发送的代码变更证据（diff 或未跟踪文件），不生成推断。',
      config: getPublicInferenceConfig(config),
      preview,
    };
  }
  const directory = getInferenceDirectory(userDataDirectory);
  if (activeJobs.has(storageId)) {
    const stored = await readStoredInference(directory, storageId);
    const base = buildStoredState(stored, config, preview, bundle);
    return { ...base, state: 'running' };
  }
  const stored = await readStoredInference(directory, storageId);
  return buildStoredState(stored, config, preview, bundle);
}

// 保存失败结果：已有可展示结果时保留旧结果并附加 last_error，否则写入 failed 状态。
async function persistFailure(directory, storageId, message, recordIds = []) {
  const existing = await readStoredInference(directory, storageId);
  const now = new Date().toISOString();
  if (existing && existing.state === 'ready') {
    await writeStoredInference(directory, storageId, {
      ...existing,
      last_error: { message, at: now },
    });
    return;
  }
  await writeStoredInference(directory, storageId, {
    schema_version: 1,
    record_id: storageId,
    record_ids: recordIds.length > 0 ? recordIds : [storageId],
    state: 'failed',
    created_at: now,
    message,
  });
}

// 执行一次关联组推断任务：有前置讨论时先调用 AI 过滤明显无关内容并生成摘要，
// 再把摘要与代码证据交给主模型筛选相关摘要并推断，最后校验结果并持久化。
async function runInferenceJob({
  directory,
  storageId,
  recordIds,
  bundle,
  preview,
  config,
  controller,
  notify,
  job,
}) {
  const startedAt = Date.now();
  try {
    const candidates = Array.isArray(bundle.discussionCandidates) ? bundle.discussionCandidates : [];
    let summaries = [];
    let preprocess = { skipped: true, ignored: [], model: null, usage: null };
    if (candidates.length > 0) {
      const preprocessPrompts = buildPreprocessPrompts(candidates);
      const preprocessResponse = await requestInference(preprocessPrompts, config, controller.signal);
      const parsed = validatePreprocessResult(preprocessResponse.content, candidates);
      if (!parsed.ok) {
        const error = new Error(`前置讨论预处理失败：${parsed.message}`);
        error.code = 'PREPROCESS_INVALID_OUTPUT';
        throw error;
      }
      summaries = parsed.summaries;
      preprocess = {
        skipped: false,
        ignored: parsed.ignored,
        model: preprocessResponse.model || config.model,
        usage: preprocessResponse.usage || null,
      };
    }
    const prompts = buildInferencePrompts(bundle, {
      summaries,
      preprocessStats: { ignoredCount: preprocess.ignored.length },
    });
    const response = await requestInference(prompts, config, controller.signal);
    const validation = validateInferenceResult(response.content, bundle, {
      contextSummaryIds: summaries.map((summary) => summary.recordId),
    });
    if (!validation.ok) {
      const error = new Error(validation.message);
      error.code = 'INVALID_OUTPUT';
      throw error;
    }
    const contextSelection = validation.contextSelection || { usedRecordIds: [], excluded: [] };
    const now = new Date().toISOString();
    const stored = {
      schema_version: 1,
      record_id: storageId,
      record_ids: recordIds,
      state: 'ready',
      created_at: now,
      updated_at: now,
      model: {
        provider: config.provider,
        model: config.model,
        resolved_model: response.model || config.model,
        prompt_version: PROMPT_VERSION,
        preprocess_prompt_version: PREPROCESS_PROMPT_VERSION,
        evidence_version: bundle.version,
      },
      preprocess: {
        skipped: preprocess.skipped,
        prompt_version: PREPROCESS_PROMPT_VERSION,
        model: preprocess.model,
        usage: preprocess.usage,
        summarized_count: summaries.length,
        ignored_count: preprocess.ignored.length,
        ignored: preprocess.ignored,
      },
      context_selection: {
        used_record_ids: contextSelection.usedRecordIds,
        excluded: contextSelection.excluded,
      },
      evidence: {
        bundle_sha256: preview.bundleSha256,
        capture_state: preview.captureState,
        has_code_changes: preview.hasCodeChanges === true,
        record_count: preview.recordCount ?? recordIds.length,
        discussion_candidates: preview.discussionCandidateCount || 0,
        discussion_turns_summarized: summaries.length,
        discussion_turns_preprocess_ignored: preprocess.ignored.length,
        discussion_turns_selected: contextSelection.usedRecordIds.length,
        discussion_turns_excluded_by_inference: contextSelection.excluded.length,
        repository_names: preview.repositoryNames || [],
        changed_files: preview.changedFiles,
        included_files: preview.includedFiles,
        included_chars: preview.includedChars,
        truncated: preview.truncated,
        omissions: preview.omissions,
      },
      result: validation.result,
      usage: response.usage,
      duration_ms: Date.now() - startedAt,
    };
    await writeStoredInference(directory, storageId, stored);
    notify?.({ recordId: storageId, recordIds, state: 'ready' });
  } catch (error) {
    const cancelled = error.code === 'INFERENCE_CANCELLED' || controller.signal.aborted;
    const message = cancelled ? '已取消推断。' : (error.message || '生成推断失败。');
    await persistFailure(directory, storageId, message, recordIds).catch(() => {});
    notify?.({ recordId: storageId, recordIds, state: 'failed', message });
  } finally {
    if (activeJobs.get(storageId) === job) activeJobs.delete(storageId);
  }
}

// 手动触发生成：按关联记录组仅启动一次推断，已有相同证据缓存时复用，否则启动异步单任务。
async function generateInferenceState({
  captureV1Directory,
  space,
  recordId,
  userDataDirectory,
  force,
  notify,
}) {
  const found = await findRecord(captureV1Directory, space, recordId);
  if (!found.ok) return found;
  if (!allowInferenceForAuthorRecords && found.record.status !== 'missing') {
    return { ok: false, message: '这条记录已有作者自述，无需生成第三方 AI 推断。' };
  }
  const groupRecordIds = found.groupRecordIds;
  const storageId = groupRecordIds[0] || recordId;
  if (activeJobs.has(storageId)) {
    const runningJob = activeJobs.get(storageId);
    return {
      ok: true,
      state: 'running',
      preview: runningJob.preview,
      config: runningJob.publicConfig,
    };
  }
  const evidence = await buildEvidenceBundle(captureV1Directory, space, groupRecordIds, {
    discussionRecordIds: found.contextRecordIds,
  });
  if (!evidence.ok) return evidence;
  const bundle = evidence.bundle;
  if (!bundle.hasCodeChanges) {
    return {
      ok: false,
      code: 'NO_CODE_CHANGES',
      message: '这条记录没有捕获到可发送的代码变更证据（diff 或未跟踪文件），不生成推断。',
    };
  }
  const config = await getInferenceConfig(userDataDirectory);
  const publicConfig = getPublicInferenceConfig(config);
  if (!config.apiKey) {
    return {
      ok: false,
      code: 'NOT_CONFIGURED',
      message: '尚未配置第三方 AI：请在设置中填写模型 ID 和 API Key，或设置环境变量 WHYWEAVE_INFERENCE_API_KEY 后重启应用。',
      config: publicConfig,
    };
  }
  if (containsSecret(bundle)) {
    return {
      ok: false,
      code: 'SECRET_DETECTED',
      message: '证据中疑似包含密钥内容，已停止发送。请检查本轮对话或代码变更。',
    };
  }
  const preview = summarizeEvidence(bundle);
  const directory = getInferenceDirectory(userDataDirectory);
  if (!force) {
    const cached = buildStoredState(
      await readStoredInference(directory, storageId),
      config,
      preview,
      bundle,
    );
    if (cached.ok && cached.state === 'ready') return cached;
  }
  const controller = new AbortController();
  const job = {
    controller,
    preview,
    publicConfig,
    storageId,
    recordIds: groupRecordIds,
  };
  activeJobs.set(storageId, job);
  notify?.({ recordId: storageId, recordIds: groupRecordIds, state: 'running' });
  void runInferenceJob({
    directory,
    storageId,
    recordIds: groupRecordIds,
    bundle,
    preview,
    config,
    controller,
    notify,
    job,
  });
  return { ok: true, state: 'running', preview, config: publicConfig };
}

// 取消进行中的推断任务；传入关联组内任意记录标识都能命中同一任务，没有任务时返回成功。
function cancelInferenceState(recordId) {
  for (const job of activeJobs.values()) {
    if (job.storageId === recordId || job.recordIds?.includes(recordId)) {
      job.controller.abort();
      break;
    }
  }
  return { ok: true };
}

module.exports = { getInferenceState, generateInferenceState, cancelInferenceState };
