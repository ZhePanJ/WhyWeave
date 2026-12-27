// 创建时间：2026-12-13
// 创建者：pj
// 作用：读取 Hook 采集到本机的会话事件与快照，汇总成项目空间“变更理解”列表所需的数据。

const fs = require('node:fs/promises');
const path = require('node:path');
const { createHash } = require('node:crypto');

const AUTHOR_NOTE_HEADINGS = ['WhyWeave 作者说明', 'WhyWeave Author Note'];
const MAX_CODE_REFS = 6;
const MAX_CODE_LINES = 240;
const CODE_CONTEXT_LINES = 30;
const MAX_SNAPSHOT_REFS = 10;
const STOP_GROUP_WINDOW_MS = 5 * 60 * 1000;
const TITLE_LIMIT = 140;
const JSON_FENCE_ALL_PATTERN = /```json\s*\r?\n?([\s\S]*?)```/gi;
const SNAPSHOT_ID_PATTERN = /^[0-9a-f][0-9a-f-]{7,63}$/i;
const COMMIT_ACTION_PATTERN = /(?:\bgit\s+(?:commit|push)\b|(?:请|帮我|帮忙)(?:一下)?(?:提交|推送)|(?:提交|推送)(?:一下)?(?:代码|改动|更改|变更)|已(?:提交|推送)|\bcommitted\b|\bcommit\s+(?:changes|code)\b)/i;

// 统一路径用于匹配：解析为绝对路径、去掉末尾分隔符，Windows 下忽略大小写。
function normalizePathKey(value) {
  if (typeof value !== 'string' || value.trim().length === 0) return null;
  const resolved = path.resolve(value.trim());
  const trimmed = resolved.length > 1 ? resolved.replace(/[\\/]+$/, '') : resolved;
  return process.platform === 'win32' ? trimmed.toLowerCase() : trimmed;
}

async function readJsonFile(filePath) {
  try {
    return JSON.parse(await fs.readFile(filePath, 'utf8'));
  } catch {
    return null;
  }
}

async function readTextFile(filePath) {
  try {
    return await fs.readFile(filePath, 'utf8');
  } catch {
    return null;
  }
}

// 读取全部事件 JSON，忽略损坏文件，按捕获时间倒序返回。
async function readCaptureEvents(eventsDirectory) {
  let names;
  try {
    names = await fs.readdir(eventsDirectory);
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }

  const events = await Promise.all(names
    .filter((name) => name.endsWith('.json'))
    .map((name) => readJsonFile(path.join(eventsDirectory, name))));
  return events
    .filter((event) => event
      && typeof event === 'object'
      && typeof event.event_id === 'string'
      && event.source
      && typeof event.source.client === 'string')
    .sort((left, right) => String(right.captured_at).localeCompare(String(left.captured_at)));
}

// 兼容 schema v1 的单仓库字段与 schema v2 的 repositories 数组。
function getEventRepositories(event) {
  const repositories = event.workspace?.repositories;
  if (Array.isArray(repositories)) {
    return repositories.filter((repository) => (
      repository && typeof repository.root === 'string' && repository.root.length > 0
    ));
  }

  const root = event.workspace?.repository_root;
  if (typeof root === 'string' && root.length > 0) {
    return [{
      root,
      branch: typeof event.branch === 'string' ? event.branch : event.workspace?.branch ?? null,
      head_sha: typeof event.head_sha === 'string' ? event.head_sha : event.workspace?.head_sha ?? null,
      remote_identity: event.remote_identity ?? event.workspace?.remote_identity ?? null,
    }];
  }
  return [];
}

// 提取文本首行作为标题，跳过空行、Markdown 标记和代码围栏。
function firstMeaningfulLine(text, limit = TITLE_LIMIT) {
  if (typeof text !== 'string') return '';
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/^[\s#>*+\-]+/u, '').trim();
    if (!line || line.startsWith('```')) continue;
    return line.length > limit ? `${line.slice(0, limit)}…` : line;
  }
  return '';
}

// 用户输入常以截图路径开头，去掉路径前缀后保留真正的指令文字。
function cleanPromptLine(text) {
  const line = firstMeaningfulLine(text);
  if (!/^(?:\/|~\/|[A-Za-z]:[\\/])/u.test(line)) return line;
  const withoutImage = line.replace(/^.*\.(?:png|jpe?g|gif|webp)\s+/iu, '');
  if (withoutImage && withoutImage !== line) return withoutImage;
  return line.replace(/^\S+\s+/u, '') || line;
}

function toLineNumber(value) {
  return Number.isInteger(value) && value > 0 ? value : null;
}

// 查找最后一个中英文作者说明标题的位置，没有标题时返回 -1。
// 输入：message 助手消息文本；输出：标题起始索引或 -1。
function findLastAuthorNoteHeadingIndex(message) {
  let latest = -1;
  for (const heading of AUTHOR_NOTE_HEADINGS) {
    latest = Math.max(latest, message.lastIndexOf(heading));
  }
  return latest;
}

// 查找作者说明 JSON：优先标题后的代码块；没有标题时接受带 whyweave_author_note 标记的代码块。
function findAuthorNoteObject(message) {
  const headingIndex = findLastAuthorNoteHeadingIndex(message);
  const hasHeading = headingIndex >= 0;
  const scope = hasHeading ? message.slice(headingIndex) : message;
  let fallback = null;
  for (const match of scope.matchAll(JSON_FENCE_ALL_PATTERN)) {
    let note;
    try {
      note = JSON.parse(match[1]);
    } catch {
      continue;
    }
    if (!note || typeof note !== 'object') continue;
    if (note.kind === 'whyweave_author_note') return note;
    if (hasHeading && !note.kind && fallback === null) fallback = note;
  }
  return fallback;
}

// 从最终回复中解析结构化作者自述，兼容缺少标题但带 kind 标记的输出。
function parseAuthorNote(message) {
  if (typeof message !== 'string') return null;
  const note = findAuthorNoteObject(message);
  if (!note) return null;
  if (note.kind && note.kind !== 'whyweave_author_note') return null;

  const goal = typeof note.goal === 'string' ? note.goal.trim() : '';
  const summary = typeof note.implementation_summary === 'string' ? note.implementation_summary.trim() : '';
  if (!goal && !summary) return null;

  const decisions = Array.isArray(note.decisions) ? note.decisions : [];
  const decisionItems = [];
  for (const decision of decisions) {
    if (decisionItems.length >= 8) break;
    if (!decision || typeof decision.choice !== 'string' || decision.choice.trim().length === 0) continue;
    decisionItems.push({
      choice: decision.choice.trim(),
      reason: typeof decision.reason === 'string' ? decision.reason.trim() : '',
    });
  }

  const codeRefs = [];
  const seenRefs = new Set();
  for (const decision of decisions) {
    if (!Array.isArray(decision?.code_refs)) continue;
    for (const ref of decision.code_refs) {
      if (codeRefs.length >= MAX_CODE_REFS) break;
      if (!ref || typeof ref.path !== 'string' || ref.path.trim().length === 0) continue;
      const lineStart = toLineNumber(ref.line_start);
      const lineEnd = toLineNumber(ref.line_end);
      const key = `${ref.path}:${lineStart ?? ''}:${lineEnd ?? ''}`;
      if (seenRefs.has(key)) continue;
      seenRefs.add(key);
      codeRefs.push({
        path: ref.path.trim(),
        symbol: typeof ref.symbol === 'string' ? ref.symbol : null,
        lineStart,
        lineEnd,
      });
    }
  }

  return {
    goal,
    implementationSummary: summary,
    decisionsCount: decisions.length,
    decisions: decisionItems,
    codeRefs,
  };
}

// 从最终回复中移除 WhyWeave 作者说明结构化块，避免推断证据重复包含自述并干扰模型判断。
function stripAuthorNoteText(message) {
  if (typeof message !== 'string') return '';
  let text = message.replace(JSON_FENCE_ALL_PATTERN, (block, body) => {
    try {
      const note = JSON.parse(body);
      if (note && note.kind === 'whyweave_author_note') return '';
    } catch {
      // 非合法 JSON 的代码块保持原样。
    }
    return block;
  });
  const headingIndex = findLastAuthorNoteHeadingIndex(text);
  if (headingIndex >= 0) {
    const lineStart = text.lastIndexOf('\n', headingIndex) + 1;
    const prefix = text.slice(lineStart, headingIndex);
    text = text.slice(0, /^[ \t]*#{0,6}[ \t]*$/.test(prefix) ? lineStart : headingIndex);
  }
  return text.trim();
}

// 读取快照清单，汇总变更文件列表；快照缺失或损坏时返回 null。
async function readSnapshotSummary(snapshotsDirectory, snapshotId, cache) {
  if (typeof snapshotId !== 'string' || !SNAPSHOT_ID_PATTERN.test(snapshotId)) return null;
  if (cache.has(snapshotId)) return cache.get(snapshotId);

  const pending = (async () => {
    const manifest = await readJsonFile(path.join(snapshotsDirectory, snapshotId, 'manifest.json'));
    if (!manifest || !Array.isArray(manifest.git_status)) return null;
    const files = [];
    const seen = new Set();
    for (const entry of manifest.git_status) {
      if (!entry || typeof entry.path !== 'string' || seen.has(entry.path)) continue;
      seen.add(entry.path);
      files.push({
        path: entry.path,
        status: typeof entry.status === 'string' ? entry.status.trim() : '',
      });
    }
    return {
      snapshotId,
      capturedAt: typeof manifest.captured_at === 'string' ? manifest.captured_at : null,
      captureState: typeof manifest.capture_state === 'string' ? manifest.capture_state : null,
      repository: typeof manifest.repository?.root === 'string' ? manifest.repository.root : null,
      files: files.map((file) => ({ ...file, repository: manifest.repository?.root ?? null })),
    };
  })();
  cache.set(snapshotId, pending);
  return pending;
}

// 把事件中的仓库映射到项目空间仓库，返回命中的仓库及其在空间中的序号。
function matchSpaceRepositories(event, spaceRepositories) {
  const matched = [];
  const seen = new Set();
  for (const repository of getEventRepositories(event)) {
    const key = normalizePathKey(repository.root);
    const spaceRepository = key ? spaceRepositories.get(key) : null;
    if (!spaceRepository || seen.has(key)) continue;
    seen.add(key);
    matched.push({
      path: spaceRepository.path,
      name: path.basename(spaceRepository.path) || spaceRepository.path,
      spaceIndex: spaceRepository.index,
      branch: typeof repository.branch === 'string' ? repository.branch : null,
      headSha: typeof repository.head_sha === 'string' ? repository.head_sha : null,
    });
  }
  return matched;
}

// 合并多个快照的变更文件，按“仓库 + 路径”去重并记录来源仓库。
async function collectChangedFiles(snapshotRefs, snapshotsDirectory, cache) {
  const summaries = (await Promise.all(
    (Array.isArray(snapshotRefs) ? snapshotRefs : [])
      .map((snapshotId) => readSnapshotSummary(snapshotsDirectory, snapshotId, cache)),
  )).filter(Boolean);

  const files = [];
  const seen = new Set();
  for (const summary of summaries) {
    for (const file of summary.files) {
      const key = `${file.repository ?? ''}:${file.path}`;
      if (seen.has(key)) continue;
      seen.add(key);
      files.push(file);
    }
  }
  return { summaries, files };
}

// 在会话的用户输入里找到 Stop 之前最近的一条，用于补全缺失的作者说明标题。
function findPromptBefore(prompts, stopTime) {
  if (!Array.isArray(prompts) || prompts.length === 0) return '';
  const stopMillis = Date.parse(stopTime);
  if (Number.isNaN(stopMillis)) return prompts.at(-1).prompt;
  for (let index = prompts.length - 1; index >= 0; index -= 1) {
    const promptMillis = Date.parse(prompts[index].capturedAt);
    if (Number.isNaN(promptMillis) || promptMillis <= stopMillis) return prompts[index].prompt;
  }
  return '';
}

function uniqueBranches(repositories) {
  return [...new Set(repositories.map((repository) => repository.branch).filter(Boolean))];
}

// 把作者说明中的代码引用限制在本记录实际捕获到的文件中，并标注唯一来源仓库，避免跨仓库路径混入。
function scopeAuthorCodeRefs(codeRefs, files) {
  if (!Array.isArray(codeRefs) || codeRefs.length === 0) return [];
  const filesByPath = new Map();
  for (const file of Array.isArray(files) ? files : []) {
    if (!file || typeof file.path !== 'string') continue;
    const key = file.path.replaceAll('\\', '/').replace(/^\.\//, '');
    const repository = typeof file.repository === 'string' ? file.repository : null;
    const existing = filesByPath.get(key);
    if (!existing) {
      filesByPath.set(key, { repository });
    } else if (existing.repository !== repository) {
      existing.repository = null;
    }
  }
  const scoped = [];
  for (const ref of codeRefs) {
    if (!ref || typeof ref.path !== 'string') continue;
    const key = ref.path.replaceAll('\\', '/').replace(/^\.\//, '');
    const matched = filesByPath.get(key);
    if (!matched) continue;
    scoped.push({
      ...ref,
      path: key,
      repository: matched.repository,
    });
  }
  return scoped;
}

// 构造一条 Stop 事件对应的编码记录；未命中项目空间仓库时返回 null，并按命中仓库裁剪快照、文件与代码引用。
async function buildStopRecord(event, context, lastPrompt) {
  const repositories = matchSpaceRepositories(event, context.spaceRepositories);
  if (repositories.length === 0) return null;

  const { summaries, files: changedFiles } = await collectChangedFiles(
    event.snapshot_refs,
    context.snapshotsDirectory,
    context.snapshotCache,
  );
  const allowedRoots = new Set(repositories.map((repository) => normalizePathKey(repository.path)));
  const scopedSummaries = summaries.filter((summary) => (
    !summary.repository || allowedRoots.has(normalizePathKey(summary.repository))
  ));
  const files = changedFiles.filter((file) => (
    !file.repository || allowedRoots.has(normalizePathKey(file.repository))
  ));
  const assistantMessage = typeof event.payload?.last_assistant_message === 'string'
    ? event.payload.last_assistant_message
    : '';
  const userPrompt = typeof lastPrompt === 'string' && lastPrompt.trim()
    ? lastPrompt
    : (typeof event.payload?.user_prompt === 'string' ? event.payload.user_prompt : '');
  const authorNote = parseAuthorNote(assistantMessage);
  const codeRefs = scopeAuthorCodeRefs(authorNote?.codeRefs ?? [], files);
  const fallbackTitle = cleanPromptLine(userPrompt)
    || firstMeaningfulLine(assistantMessage)
    || (files.length > 0 ? path.basename(files[0].path) : '')
    || '未命名编码记录';

  return {
    id: event.event_id,
    kind: 'stop',
    capturedAt: typeof event.captured_at === 'string' ? event.captured_at : null,
    client: event.source.client,
    clientVersion: typeof event.source.client_version === 'string' ? event.source.client_version : null,
    sessionId: typeof event.session?.session_id === 'string' ? event.session.session_id : null,
    repositories,
    branches: uniqueBranches(repositories),
    status: authorNote ? 'author' : 'missing',
    title: authorNote?.goal || fallbackTitle,
    summary: authorNote?.implementationSummary || '',
    userPrompt,
    lastReply: assistantMessage,
    decisionsCount: authorNote?.decisionsCount ?? 0,
    decisions: authorNote?.decisions ?? [],
    codeRefs,
    files,
    filesCount: files.length,
    snapshotCount: scopedSummaries.length,
    snapshotRefs: scopedSummaries
      .map((summary) => summary.snapshotId)
      .filter((snapshotId) => typeof snapshotId === 'string'),
    captureState: typeof event.capture_state === 'string' ? event.capture_state : null,
    warnings: Array.isArray(event.warnings) ? event.warnings : [],
    groupRecordIds: [event.event_id],
  };
}

// 构造只有用户输入、没有捕获到 Stop 的会话记录，标记为作者说明未捕获。
function buildPromptRecord(event, context) {
  const repositories = matchSpaceRepositories(event, context.spaceRepositories);
  if (repositories.length === 0) return null;
  const userPrompt = typeof event.payload?.user_prompt === 'string' ? event.payload.user_prompt : '';
  const title = cleanPromptLine(userPrompt);
  if (!title) return null;

  return {
    id: event.event_id,
    kind: 'prompt',
    capturedAt: typeof event.captured_at === 'string' ? event.captured_at : null,
    client: event.source.client,
    clientVersion: typeof event.source.client_version === 'string' ? event.source.client_version : null,
    sessionId: typeof event.session?.session_id === 'string' ? event.session.session_id : null,
    repositories,
    branches: uniqueBranches(repositories),
    status: 'missing',
    title,
    summary: '',
    userPrompt,
    lastReply: '',
    decisionsCount: 0,
    decisions: [],
    codeRefs: [],
    files: [],
    filesCount: 0,
    snapshotCount: 0,
    snapshotRefs: [],
    captureState: typeof event.capture_state === 'string' ? event.capture_state : null,
    warnings: Array.isArray(event.warnings) ? event.warnings : [],
    groupRecordIds: [event.event_id],
  };
}

// 为同一次多项目交互产生的 Stop 记录生成关联分组键：优先使用 turn_id，否则用会话、回复与输入匹配。
function getStopGroupKey(entry) {
  if (!entry.sessionId) return null;
  const client = entry.record.client || 'unknown';
  if (entry.turnId) return `${client}|${entry.sessionId}|turn:${entry.turnId}`;
  const reply = typeof entry.assistantMessage === 'string' ? entry.assistantMessage.trim() : '';
  if (!reply) return null;
  const prompt = typeof entry.userPrompt === 'string' ? entry.userPrompt.trim() : '';
  const replyHash = createHash('sha256').update(reply).digest('hex');
  const promptHash = createHash('sha256').update(prompt).digest('hex');
  return `${client}|${entry.sessionId}|reply:${replyHash}|prompt:${promptHash}`;
}

// 把同一次多项目交互的 Stop 记录归为一组，并写入每条记录的 groupRecordIds 供推断与详情页关联。
function applyStopRecordGroups(entries) {
  const sorted = [...entries]
    .filter((entry) => entry?.record && typeof entry.record.id === 'string')
    .sort((left, right) => {
      const diff = Date.parse(left.record.capturedAt) - Date.parse(right.record.capturedAt);
      return Number.isFinite(diff) && diff !== 0 ? diff : left.record.id.localeCompare(right.record.id);
    });
  const activeClusters = new Map();
  const clusters = [];
  for (const entry of sorted) {
    const key = getStopGroupKey(entry);
    if (!key) continue;
    const millis = Date.parse(entry.record.capturedAt);
    const active = activeClusters.get(key);
    const withinWindow = Boolean(entry.turnId) || (active
      && Number.isFinite(millis)
      && Number.isFinite(active.lastMillis)
      && Math.abs(millis - active.lastMillis) <= STOP_GROUP_WINDOW_MS);
    if (active && withinWindow) {
      active.ids.push(entry.record.id);
      active.lastMillis = millis;
      continue;
    }
    const cluster = { ids: [entry.record.id], lastMillis: millis };
    activeClusters.set(key, cluster);
    clusters.push(cluster);
  }
  const byId = new Map(sorted.map((entry) => [entry.record.id, entry.record]));
  for (const cluster of clusters) {
    for (const id of cluster.ids) {
      const record = byId.get(id);
      if (record) record.groupRecordIds = [...cluster.ids];
    }
  }
}

// 判断无文件变更的记录是否表现为提交动作：标题、用户输入或回复首行命中提交指令。
function looksLikeCommitAction(record) {
  const text = [
    record.title,
    record.userPrompt,
    firstMeaningfulLine(record.lastReply),
  ].filter(Boolean).join('\n');
  return COMMIT_ACTION_PATTERN.test(text);
}

// 生成记录在会话时间线中的归属键；缺少会话标识时按单条记录独立处理。
function getTimelineSessionKey(record) {
  return record.sessionId ? `${record.client || 'unknown'}|${record.sessionId}` : `record:${record.id}`;
}

// 按时间线为记录分类：有文件变更为实现，无文件但 HEAD 变化或命中提交指令为提交，其余为讨论；
// 同轮多仓库分组中没有文件变更的空记录标记为 empty，避免误并入后续实现。
function classifyChangeRecords(sortedRecords) {
  const byId = new Map(sortedRecords.map((record) => [record.id, record]));
  const groupHasFileChanges = new Map();
  for (const record of sortedRecords) {
    const groupIds = Array.isArray(record.groupRecordIds) ? record.groupRecordIds : [record.id];
    const hasChanges = groupIds.some((id) => {
      const member = byId.get(id);
      return Array.isArray(member?.files) && member.files.length > 0;
    });
    groupHasFileChanges.set(record.id, hasChanges);
  }

  const lastHeads = new Map();
  for (const record of sortedRecords) {
    const sessionKey = getTimelineSessionKey(record);
    let headChanged = false;
    for (const repository of record.repositories || []) {
      if (!repository?.path || !repository.headSha) continue;
      const key = `${sessionKey}|${repository.path}`;
      const previous = lastHeads.get(key);
      if (previous && previous !== repository.headSha) headChanged = true;
      lastHeads.set(key, repository.headSha);
    }

    record.hasFileChanges = Array.isArray(record.files) && record.files.length > 0;
    if (record.hasFileChanges) {
      record.recordType = 'implementation';
    } else if (record.kind === 'prompt') {
      record.recordType = 'discussion';
    } else if (Array.isArray(record.groupRecordIds)
      && record.groupRecordIds.length > 1
      && groupHasFileChanges.get(record.id)) {
      record.recordType = 'empty';
    } else if (headChanged || looksLikeCommitAction(record)) {
      record.recordType = 'commit';
    } else {
      record.recordType = 'discussion';
    }
  }
  return sortedRecords;
}

// 按会话时间线合并记录：讨论挂到下一个实现记录的上下文，提交挂到前一个实现记录，
// 仅返回有代码变更的实现记录并重新计算分组与作者说明统计。
function organizeChangeRecords(allRecords) {
  const sorted = classifyChangeRecords([...allRecords].sort((left, right) => {
    const diff = Date.parse(left.capturedAt) - Date.parse(right.capturedAt);
    return Number.isFinite(diff) && diff !== 0 ? diff : String(left.id).localeCompare(String(right.id));
  }));
  const pendingBySession = new Map();
  const lastImplementationBySession = new Map();
  const visible = [];
  for (const record of sorted) {
    const sessionKey = getTimelineSessionKey(record);
    if (record.recordType === 'implementation') {
      const pending = pendingBySession.get(sessionKey) || [];
      record.discussionRecordIds = pending.map((item) => item.id);
      record.discussionCount = pending.length;
      record.commitRecordIds = [];
      record.commitCount = 0;
      pendingBySession.delete(sessionKey);
      visible.push(record);
      lastImplementationBySession.set(sessionKey, record);
    } else if (record.recordType === 'commit') {
      const target = lastImplementationBySession.get(sessionKey);
      if (target) {
        target.commitRecordIds.push(record.id);
        target.commitCount = target.commitRecordIds.length;
      }
    } else if (record.recordType === 'discussion') {
      if (!pendingBySession.has(sessionKey)) pendingBySession.set(sessionKey, []);
      pendingBySession.get(sessionKey).push(record);
    }
  }

  const visibleById = new Map(visible.map((record) => [record.id, record]));
  const visibleIds = new Set(visibleById.keys());
  for (const record of visible) {
    const groupIds = (Array.isArray(record.groupRecordIds) ? record.groupRecordIds : [])
      .filter((id) => visibleIds.has(id));
    if (!groupIds.includes(record.id)) groupIds.push(record.id);
    record.groupRecordIds = groupIds;
  }
  for (const record of visible) {
    const groupRecords = record.groupRecordIds.map((id) => visibleById.get(id)).filter(Boolean);
    const discussionIds = [...new Set(groupRecords.flatMap((item) => item.discussionRecordIds || []))];
    const commitIds = [...new Set(groupRecords.flatMap((item) => item.commitRecordIds || []))];
    for (const item of groupRecords) {
      item.discussionRecordIds = discussionIds;
      item.discussionCount = discussionIds.length;
      item.commitRecordIds = commitIds;
      item.commitCount = commitIds.length;
    }
  }
  visible.sort((left, right) => String(right.capturedAt ?? '').localeCompare(String(left.capturedAt ?? '')));
  const author = visible.filter((record) => record.status === 'author').length;
  return {
    records: visible,
    counts: {
      total: visible.length,
      author,
      missing: visible.length - author,
      hidden: sorted.length - visible.length,
    },
  };
}

// 读取指定项目空间的全部编码记录：按会话归并讨论与提交后，只返回有代码变更的实现记录。
async function listSpaceChangeRecords(captureV1Directory, space) {
  const spaceRepositories = new Map();
  for (const [index, repository] of space.repositories.entries()) {
    const key = normalizePathKey(repository?.path);
    if (!key) continue;
    spaceRepositories.set(key, { index, path: repository.path });
  }
  if (spaceRepositories.size === 0) {
    return { ok: true, records: [], counts: { total: 0, author: 0, missing: 0 } };
  }

  const eventsDirectory = path.join(captureV1Directory, 'events');
  const snapshotsDirectory = path.join(captureV1Directory, 'snapshots');
  const context = {
    spaceRepositories,
    snapshotsDirectory,
    snapshotCache: new Map(),
  };

  let events;
  try {
    events = await readCaptureEvents(eventsDirectory);
  } catch (error) {
    return { ok: false, message: `无法读取采集目录：${error.message}` };
  }

  const records = [];
  const sessionsWithStop = new Set();
  const promptsBySession = new Map();
  for (const event of events) {
    if (event.source.hook_event !== 'UserPromptSubmit') continue;
    const sessionId = typeof event.session?.session_id === 'string' ? event.session.session_id : null;
    const prompt = typeof event.payload?.user_prompt === 'string' ? event.payload.user_prompt : '';
    if (!sessionId || !prompt.trim()) continue;
    if (!promptsBySession.has(sessionId)) promptsBySession.set(sessionId, []);
    promptsBySession.get(sessionId).push({ capturedAt: event.captured_at, prompt });
  }
  for (const prompts of promptsBySession.values()) {
    prompts.sort((left, right) => String(left.capturedAt).localeCompare(String(right.capturedAt)));
  }

  const pendingPrompts = [];
  const stopEntries = [];
  for (const event of events) {
    const hookEvent = typeof event.source.hook_event === 'string' ? event.source.hook_event : '';
    const sessionId = typeof event.session?.session_id === 'string' ? event.session.session_id : null;
    if (hookEvent === 'Stop') {
      if (sessionId) sessionsWithStop.add(sessionId);
      const lastPrompt = findPromptBefore(promptsBySession.get(sessionId), event.captured_at);
      const record = await buildStopRecord(event, context, lastPrompt);
      if (record) {
        records.push(record);
        stopEntries.push({
          record,
          sessionId,
          turnId: typeof event.session?.turn_id === 'string' ? event.session.turn_id : null,
          assistantMessage: typeof event.payload?.last_assistant_message === 'string'
            ? event.payload.last_assistant_message
            : '',
          userPrompt: typeof lastPrompt === 'string' && lastPrompt.trim()
            ? lastPrompt
            : (typeof event.payload?.user_prompt === 'string' ? event.payload.user_prompt : ''),
        });
      }
    } else if (hookEvent === 'UserPromptSubmit') {
      pendingPrompts.push(event);
    }
  }
  applyStopRecordGroups(stopEntries);

  const sessionsWithPromptRecord = new Set();
  for (const event of pendingPrompts) {
    const sessionId = typeof event.session?.session_id === 'string' ? event.session.session_id : null;
    if (sessionId && (sessionsWithStop.has(sessionId) || sessionsWithPromptRecord.has(sessionId))) continue;
    const record = buildPromptRecord(event, context);
    if (!record) continue;
    if (sessionId) sessionsWithPromptRecord.add(sessionId);
    records.push(record);
  }

  const organized = organizeChangeRecords(records);
  return {
    ok: true,
    records: organized.records,
    counts: organized.counts,
  };
}

// 解析 diff 头中的路径：去掉 a/、b/ 前缀、行尾制表符与 Git 的引号转义。
function normalizeDiffPath(value) {
  let result = String(value || '').trim();
  if (result.startsWith('"') && result.endsWith('"')) {
    try {
      result = JSON.parse(result);
    } catch {
      result = result.slice(1, -1);
    }
  }
  const tabIndex = result.indexOf('\t');
  if (tabIndex >= 0) result = result.slice(0, tabIndex);
  return result.replace(/^(?:a|b)\//, '').replace(/^\.\//, '');
}

// 把 unified diff 拆成按文件分组的分段，并解析每个 hunk 的旧/新行号与内容。
function parsePatchSections(patchText) {
  const sections = [];
  let current = null;
  let hunk = null;
  let oldLine = 0;
  let newLine = 0;

  for (const rawLine of String(patchText).split(/\r?\n/)) {
    if (rawLine.startsWith('diff --git ')) {
      current = { path: null, hunks: [] };
      sections.push(current);
      hunk = null;
      continue;
    }
    if (!current) continue;

    if (!hunk && rawLine.startsWith('--- ')) {
      const candidate = normalizeDiffPath(rawLine.slice(4));
      if (candidate !== '/dev/null') current.path = candidate;
      continue;
    }
    if (!hunk && rawLine.startsWith('+++ ')) {
      const candidate = normalizeDiffPath(rawLine.slice(4));
      if (candidate !== '/dev/null') current.path = candidate;
      continue;
    }

    const header = rawLine.match(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/);
    if (header) {
      oldLine = Number(header[1]);
      newLine = Number(header[3]);
      hunk = {
        oldStart: oldLine,
        oldCount: header[2] === undefined ? 1 : Number(header[2]),
        newStart: newLine,
        newCount: header[4] === undefined ? 1 : Number(header[4]),
        lines: [{ type: 'hunk', text: rawLine.trim() }],
      };
      current.hunks.push(hunk);
      continue;
    }
    if (!hunk) continue;

    if (rawLine.startsWith('+')) {
      hunk.lines.push({ type: 'add', oldLine: null, newLine, text: rawLine.slice(1) });
      newLine += 1;
    } else if (rawLine.startsWith('-')) {
      hunk.lines.push({ type: 'del', oldLine, newLine: null, text: rawLine.slice(1) });
      oldLine += 1;
    } else if (rawLine.startsWith(' ')) {
      hunk.lines.push({ type: 'context', oldLine, newLine, text: rawLine.slice(1) });
      oldLine += 1;
      newLine += 1;
    } else if (rawLine.startsWith('\\')) {
      hunk.lines.push({ type: 'meta', text: rawLine.trim() });
    } else {
      hunk = null;
    }
  }
  return sections;
}

// 只保留与代码锚点行号范围重叠的 hunk；没有行号时返回该文件的全部 hunk。
function selectPatchHunks(section, lineStart, lineEnd) {
  if (!lineStart) return section.hunks;
  const end = lineEnd && lineEnd >= lineStart ? lineEnd : lineStart;
  return section.hunks.filter((hunk) => {
    const oldEnd = hunk.oldStart + Math.max(hunk.oldCount, 1) - 1;
    const newEnd = hunk.newStart + Math.max(hunk.newCount, 1) - 1;
    const overlapsOld = hunk.oldStart <= end && lineStart <= oldEnd;
    const overlapsNew = hunk.newStart <= end && lineStart <= newEnd;
    return overlapsOld || overlapsNew;
  });
}

// 大 hunk 只保留与代码锚点相关的上下文；命中行超出范围时返回完整 hunk 由上层截断。
function clipHunkAroundRange(hunk, lineStart, lineEnd) {
  if (!lineStart) return hunk.lines;
  const end = lineEnd && lineEnd >= lineStart ? lineEnd : lineStart;
  const matches = [];
  hunk.lines.forEach((line, index) => {
    if (index === 0) return;
    const lineNumber = Number.isInteger(line.newLine) ? line.newLine : line.oldLine;
    if (!Number.isInteger(lineNumber)) return;
    if (lineNumber >= lineStart && lineNumber <= end) matches.push(index);
  });
  if (matches.length === 0) return hunk.lines;

  const bodyStart = Math.max(1, matches[0] - CODE_CONTEXT_LINES);
  const bodyEnd = Math.min(hunk.lines.length, matches.at(-1) + CODE_CONTEXT_LINES + 1);
  const clipped = [hunk.lines[0]];
  if (bodyStart > 1) clipped.push({ type: 'meta', text: '…' });
  clipped.push(...hunk.lines.slice(bodyStart, bodyEnd));
  if (bodyEnd < hunk.lines.length) clipped.push({ type: 'meta', text: '…' });
  return clipped;
}

// 把选中的 hunks 拉平成可渲染的行，超过上限时标记截断。
function flattenHunkLines(hunks, lineStart, lineEnd) {
  const lines = [];
  let truncated = false;
  for (const hunk of hunks) {
    for (const line of clipHunkAroundRange(hunk, lineStart, lineEnd)) {
      if (lines.length >= MAX_CODE_LINES) {
        truncated = true;
        break;
      }
      lines.push(line);
    }
    if (truncated) break;
  }
  return { lines, truncated };
}

// 把清单里的存储路径解析到快照目录内，拒绝越界路径。
function resolveSnapshotFile(snapshotDirectory, storedPath) {
  if (typeof storedPath !== 'string' || storedPath.length === 0) return null;
  const root = path.resolve(snapshotDirectory);
  const resolved = path.resolve(root, storedPath);
  if (resolved !== root && !resolved.startsWith(`${root}${path.sep}`)) return null;
  return resolved;
}

// 读取未跟踪文件快照的内容，按锚点行号截取，并把每一行标记为新增。
async function readUntrackedSnippet(snapshotDirectory, entry, lineStart, lineEnd) {
  const filePath = resolveSnapshotFile(snapshotDirectory, entry.stored_path);
  if (!filePath) return null;
  const text = await readTextFile(filePath);
  if (text === null) return null;

  const allLines = text.split(/\r?\n/);
  if (allLines.length > 0 && allLines.at(-1) === '') allLines.pop();
  if (allLines.length === 0 || (lineStart && lineStart > allLines.length)) {
    return {
      kind: 'file',
      lines: [],
      truncated: false,
      lineStart: lineStart ?? 1,
      lineEnd: lineEnd ?? lineStart ?? 0,
    };
  }

  const start = lineStart && lineStart > 0 ? lineStart : 1;
  const requestedEnd = lineEnd && lineEnd >= start ? lineEnd : (lineStart ? start : allLines.length);
  const end = Math.min(requestedEnd, allLines.length);
  let lines = allLines.slice(start - 1, end).map((content, index) => ({
    type: 'add',
    oldLine: null,
    newLine: start + index,
    text: content,
  }));
  const truncated = lines.length > MAX_CODE_LINES;
  if (truncated) lines = lines.slice(0, MAX_CODE_LINES);
  return { kind: 'file', lines, truncated, lineStart: start, lineEnd: end };
}

// 在记录关联的快照中查找代码锚点：优先未跟踪文件内容，其次 tracked.patch 中重叠的 hunks。
async function readCapturedChangeCode(
  captureV1Directory,
  snapshotRefs,
  filePath,
  lineStart,
  lineEnd,
  repositoryRoots,
) {
  const targetPath = typeof filePath === 'string' ? filePath.trim().replace(/^\.\//, '') : '';
  if (!targetPath) return { ok: false, message: '代码路径无效。' };

  const roots = new Set((Array.isArray(repositoryRoots) ? repositoryRoots : [])
    .map(normalizePathKey)
    .filter(Boolean));
  const snapshotIds = (Array.isArray(snapshotRefs) ? snapshotRefs : [])
    .filter((snapshotId) => typeof snapshotId === 'string' && SNAPSHOT_ID_PATTERN.test(snapshotId))
    .slice(0, MAX_SNAPSHOT_REFS);
  if (snapshotIds.length === 0) {
    return { ok: true, found: false, message: '这条记录没有可读取的代码快照。' };
  }

  let fallback = null;
  for (const snapshotId of snapshotIds) {
    const snapshotDirectory = path.join(captureV1Directory, 'snapshots', snapshotId);
    const manifest = await readJsonFile(path.join(snapshotDirectory, 'manifest.json'));
    if (!manifest) continue;
    if (roots.size > 0) {
      const root = normalizePathKey(manifest.repository?.root);
      if (!root || !roots.has(root)) continue;
    }

    const untracked = (Array.isArray(manifest.untracked_files) ? manifest.untracked_files : [])
      .find((entry) => entry && entry.path === targetPath);
    if (untracked) {
      const snippet = await readUntrackedSnippet(snapshotDirectory, untracked, lineStart, lineEnd);
      if (snippet) {
        return {
          ok: true,
          found: true,
          snapshotId,
          path: targetPath,
          message: snippet.lines.length > 0 ? '' : '该文件在指定行范围内没有可展示的内容。',
          ...snippet,
        };
      }
      continue;
    }

    const patchName = typeof manifest.tracked_patch?.path === 'string' ? manifest.tracked_patch.path : null;
    const patchPath = patchName ? resolveSnapshotFile(snapshotDirectory, patchName) : null;
    if (!patchPath) continue;
    const patchText = await readTextFile(patchPath);
    if (!patchText) continue;

    const section = parsePatchSections(patchText)
      .find((candidate) => candidate.path === targetPath);
    if (!section) continue;

    const { lines, truncated } = flattenHunkLines(
      selectPatchHunks(section, lineStart, lineEnd),
      lineStart,
      lineEnd,
    );
    const result = {
      ok: true,
      found: true,
      kind: 'patch',
      snapshotId,
      path: targetPath,
      lines,
      truncated,
      lineStart,
      lineEnd,
      message: lines.length > 0 ? '' : '该文件在指定行范围内没有捕获到变更。',
    };
    if (lines.length > 0) return result;
    fallback ??= result;
  }

  return fallback || {
    ok: true,
    found: false,
    message: '没有在该记录关联的快照中找到这个文件的变更代码。',
  };
}

module.exports = { listSpaceChangeRecords, readCapturedChangeCode, stripAuthorNoteText };
