// 创建时间：2026-12-15
// 创建者：pj
// 作用：从 Hook 采集的事件与快照构造受控的推断证据包，并按预算裁剪输入、diff 与未跟踪文件。

const fs = require('node:fs/promises');
const path = require('node:path');
const { createHash } = require('node:crypto');

const MAX_PROMPT_CHARS = 8000;
const MAX_REPLY_CHARS = 12000;
const MAX_DIFF_FILES = 80;
const MAX_DIFF_CHARS = 40000;
const MAX_HUNK_LINES = 120;
const MAX_UNTRACKED_FILES = 20;
const MAX_UNTRACKED_LINES = 200;
const MAX_UNTRACKED_CHARS = 12000;
const MIN_DIFF_SLICE_CHARS = 240;
const SNAPSHOT_ID_PATTERN = /^[0-9a-f][0-9a-f-]{7,63}$/i;
const LOCK_FILE_PATTERN = /(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|cargo\.lock|poetry\.lock|composer\.lock)$/i;

// 统一路径用于空间仓库匹配：解析为绝对路径、去掉末尾分隔符，Windows 下忽略大小写。
function normalizePathKey(value) {
  if (typeof value !== 'string' || value.trim().length === 0) return null;
  const resolved = path.resolve(value.trim());
  const trimmed = resolved.length > 1 ? resolved.replace(/[\\/]+$/, '') : resolved;
  return process.platform === 'win32' ? trimmed.toLowerCase() : trimmed;
}

// 把仓库根路径转换为发送给模型和界面展示的仓库名，不暴露本机绝对路径。
function getRepositoryLabel(repositoryRoot) {
  if (typeof repositoryRoot !== 'string' || !repositoryRoot.trim()) return null;
  const trimmed = repositoryRoot.trim().replace(/[\\/]+$/, '');
  return path.basename(trimmed) || trimmed;
}

function getSnapshotRepositoryRoot(snapshot) {
  const root = snapshot?.manifest?.repository?.root;
  return typeof root === 'string' && root.length > 0 ? root : null;
}

// 合并关联记录的捕获状态：全部完整才完整，全部失败才失败，其余按部分捕获处理。
function combineCaptureStates(events) {
  const states = events
    .map((event) => (typeof event.capture_state === 'string' ? event.capture_state : null))
    .filter(Boolean);
  if (states.length === 0) return null;
  if (states.every((state) => state === 'complete')) return 'complete';
  if (states.every((state) => state === 'failed')) return 'failed';
  return 'partial';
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

// 读取采集目录中的全部事件，忽略损坏文件并按捕获时间升序返回。
async function readEvents(eventsDirectory) {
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
    .filter((event) => event && typeof event === 'object' && typeof event.event_id === 'string')
    .sort((left, right) => String(left.captured_at).localeCompare(String(right.captured_at)));
}

function getEventRepositories(event) {
  const repositories = event?.workspace?.repositories;
  if (Array.isArray(repositories)) {
    return repositories.filter((repository) => (
      repository && typeof repository.root === 'string' && repository.root.length > 0
    ));
  }
  const root = event?.workspace?.repository_root;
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

// 按字符预算截断文本，超限时记录遗漏说明供模型和界面感知证据不完整。
function truncateText(text, maxChars, label, omissions) {
  if (typeof text !== 'string') return '';
  if (text.length <= maxChars) return text;
  omissions.push(`${label} 超出 ${maxChars} 字符上限，已截断。`);
  return `${text.slice(0, maxChars)}\n…[${label}已截断]`;
}

// 从 patch 的 hunk 头解析新文件行号范围，用于校验模型引用的行号是否落在捕获范围内。
function parseHunkRanges(sectionText) {
  const ranges = [];
  const pattern = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/gm;
  let match;
  while ((match = pattern.exec(sectionText)) !== null) {
    const start = Number(match[1]);
    const count = match[2] === undefined ? 1 : Number(match[2]);
    if (!Number.isFinite(start) || start < 1) continue;
    ranges.push({ start, end: start + Math.max(count - 1, 0) });
  }
  return ranges;
}

// 解析 tracked.patch 的路径：优先使用 +++ b/，删除文件回退到 --- a/，最后解析 diff --git 行。
function extractPatchPath(sectionText) {
  const plusMatch = /^\+\+\+ b\/(.+)$/m.exec(sectionText);
  if (plusMatch && plusMatch[1] !== '/dev/null') return plusMatch[1].trim();
  const minusMatch = /^--- a\/(.+)$/m.exec(sectionText);
  if (minusMatch && minusMatch[1] !== '/dev/null') return minusMatch[1].trim();
  const gitMatch = /^diff --git a\/(.+?) b\/(.+)$/m.exec(sectionText);
  if (gitMatch) return gitMatch[2].trim();
  return null;
}

// 按 diff --git 边界把整份 patch 拆分为单文件段落，保留原始 hunk 文本。
function parsePatchSections(patchText) {
  if (typeof patchText !== 'string' || patchText.length === 0) return [];
  const sections = [];
  const lines = patchText.split('\n');
  let current = null;
  for (const line of lines) {
    if (line.startsWith('diff --git ')) {
      if (current) sections.push(current);
      current = [line];
    } else if (current) {
      current.push(line);
    }
  }
  if (current) sections.push(current);
  const parsed = [];
  for (const sectionLines of sections) {
    const text = sectionLines.join('\n');
    const filePath = extractPatchPath(text);
    if (!filePath) continue;
    parsed.push({
      path: filePath,
      hunkRanges: parseHunkRanges(text),
      hunks: text.split(/\n(?=@@ )/).map((part) => part.trim()).filter(Boolean),
      text,
    });
  }
  return parsed;
}

// 给 diff 文件打分：最终回复和用户输入提到的文件优先，lockfile 等生成物降权。
function scoreDiffPath(filePath, prompt, reply) {
  const baseName = path.posix.basename(filePath);
  let score = 0;
  if (reply && (reply.includes(filePath) || reply.includes(baseName))) score += 100;
  if (prompt && (prompt.includes(filePath) || prompt.includes(baseName))) score += 50;
  if (LOCK_FILE_PATTERN.test(filePath)) score -= 80;
  if (/\.(?:md|txt|rst)$/i.test(filePath)) score -= 5;
  return score;
}

// 读取单个快照清单与 tracked.patch，汇总仓库、变更文件、排除项与警告。
async function readSnapshotEvidence(snapshotsDirectory, snapshotId) {
  if (typeof snapshotId !== 'string' || !SNAPSHOT_ID_PATTERN.test(snapshotId)) return null;
  const snapshotDirectory = path.join(snapshotsDirectory, snapshotId);
  const manifest = await readJsonFile(path.join(snapshotDirectory, 'manifest.json'));
  if (!manifest || typeof manifest !== 'object') return null;
  const patchPath = typeof manifest.tracked_patch?.path === 'string'
    ? path.posix.normalize(manifest.tracked_patch.path)
    : null;
  let patchText = '';
  if (patchPath && !patchPath.startsWith('..') && !path.posix.isAbsolute(patchPath)) {
    patchText = (await readTextFile(path.join(snapshotDirectory, patchPath))) || '';
  }
  return { snapshotDirectory, manifest, sections: parsePatchSections(patchText) };
}

// 合并所有快照的元数据，按仓库与路径去重构造候选 diff，并按优先级和字符预算裁剪。
async function collectDiffs(snapshotResults, prompt, reply, omissions) {
  const candidates = [];
  const seen = new Set();
  for (const snapshot of snapshotResults) {
    const repository = getSnapshotRepositoryRoot(snapshot);
    const repositoryKey = normalizePathKey(repository) || '';
    const repositoryName = getRepositoryLabel(repository);
    for (const section of snapshot.sections) {
      const key = `${repositoryKey}:${section.path}`;
      if (seen.has(key)) continue;
      seen.add(key);
      candidates.push({
        ...section,
        repository,
        repositoryName,
        score: scoreDiffPath(section.path, prompt, reply),
      });
    }
  }
  candidates.sort((left, right) => (
    right.score - left.score
    || left.path.localeCompare(right.path)
    || String(left.repositoryName || '').localeCompare(String(right.repositoryName || ''))
  ));

  const diffs = [];
  let usedChars = 0;
  for (const candidate of candidates) {
    const displayPath = candidate.repositoryName
      ? `${candidate.repositoryName}/${candidate.path}`
      : candidate.path;
    if (diffs.length >= MAX_DIFF_FILES) {
      omissions.push(`其余 ${candidates.length - diffs.length} 个文件 diff 超出文件数量上限，未包含。`);
      break;
    }
    const remaining = MAX_DIFF_CHARS - usedChars;
    if (remaining < MIN_DIFF_SLICE_CHARS) {
      omissions.push(`其余 ${candidates.length - diffs.length} 个文件 diff 超出字符预算，未包含。`);
      break;
    }
    const lines = candidate.text.split('\n');
    let truncated = false;
    let text = lines.slice(0, MAX_HUNK_LINES).join('\n');
    if (lines.length > MAX_HUNK_LINES) {
      truncated = true;
      text += '\n…[diff 已截断]';
      omissions.push(`文件 ${displayPath} 的 diff 超过 ${MAX_HUNK_LINES} 行，已截断。`);
    }
    if (text.length > remaining) {
      truncated = true;
      text = `${text.slice(0, remaining)}\n…[diff 已截断]`;
      omissions.push(`文件 ${displayPath} 的 diff 超出总字符预算，已截断。`);
    }
    usedChars += text.length;
    diffs.push({
      path: candidate.path,
      repository: candidate.repository,
      repositoryName: candidate.repositoryName,
      content: text,
      hunks: text.split(/\n(?=@@ )/).map((part) => part.trim()).filter(Boolean),
      truncated,
      lineRanges: candidate.hunkRanges,
    });
  }
  return diffs;
}

// 读取快照中保存的未跟踪文件内容，按仓库与路径去重，跳过二进制并遵守行数与字符预算。
async function collectUntrackedFiles(snapshotResults, prompt, reply, omissions) {
  const candidates = [];
  const seen = new Set();
  for (const snapshot of snapshotResults) {
    const repository = getSnapshotRepositoryRoot(snapshot);
    const repositoryKey = normalizePathKey(repository) || '';
    const repositoryName = getRepositoryLabel(repository);
    const entries = Array.isArray(snapshot.manifest.untracked_files)
      ? snapshot.manifest.untracked_files
      : [];
    for (const entry of entries) {
      if (!entry || typeof entry.path !== 'string' || typeof entry.stored_path !== 'string') continue;
      const key = `${repositoryKey}:${entry.path}`;
      if (seen.has(key)) continue;
      seen.add(key);
      candidates.push({
        path: entry.path,
        storedPath: entry.stored_path,
        snapshotDirectory: snapshot.snapshotDirectory,
        repository,
        repositoryName,
        score: scoreDiffPath(entry.path, prompt, reply),
      });
    }
  }
  candidates.sort((left, right) => (
    right.score - left.score
    || left.path.localeCompare(right.path)
    || String(left.repositoryName || '').localeCompare(String(right.repositoryName || ''))
  ));

  const files = [];
  let usedChars = 0;
  for (const candidate of candidates) {
    const displayPath = candidate.repositoryName
      ? `${candidate.repositoryName}/${candidate.path}`
      : candidate.path;
    if (files.length >= MAX_UNTRACKED_FILES) {
      omissions.push(`其余 ${candidates.length - files.length} 个未跟踪文件超出数量上限，未包含。`);
      break;
    }
    if (usedChars >= MAX_UNTRACKED_CHARS) {
      omissions.push(`其余 ${candidates.length - files.length} 个未跟踪文件超出字符预算，未包含。`);
      break;
    }
    const normalizedStored = path.posix.normalize(candidate.storedPath);
    if (normalizedStored.startsWith('..') || path.posix.isAbsolute(normalizedStored)) continue;
    const absoluteStored = path.resolve(candidate.snapshotDirectory, normalizedStored);
    const rootPrefix = `${path.resolve(candidate.snapshotDirectory)}${path.sep}`;
    if (!absoluteStored.startsWith(rootPrefix)) continue;
    let buffer;
    try {
      buffer = await fs.readFile(absoluteStored);
    } catch {
      continue;
    }
    if (buffer.includes(0)) {
      omissions.push(`未跟踪文件 ${displayPath} 为二进制文件，未包含。`);
      continue;
    }
    const rawLines = buffer.toString('utf8').split('\n');
    let truncated = rawLines.length > MAX_UNTRACKED_LINES;
    if (truncated) omissions.push(`未跟踪文件 ${displayPath} 超过 ${MAX_UNTRACKED_LINES} 行，已截断。`);
    let content = rawLines.slice(0, MAX_UNTRACKED_LINES).join('\n');
    const remaining = MAX_UNTRACKED_CHARS - usedChars;
    let lineCount = Math.min(rawLines.length, MAX_UNTRACKED_LINES);
    if (content.length > remaining) {
      truncated = true;
      content = content.slice(0, remaining);
      lineCount = Math.min(lineCount, content.split('\n').length);
      omissions.push(`未跟踪文件 ${displayPath} 超出总字符预算，已截断。`);
    }
    usedChars += content.length;
    files.push({
      path: candidate.path,
      repository: candidate.repository,
      repositoryName: candidate.repositoryName,
      content: truncated ? `${content}\n…[已截断]` : content,
      truncated,
      lineCount: Math.max(lineCount, 1),
    });
  }
  return files;
}

// 在 Stop 事件之前查找同一会话最近的一条用户输入，与记录列表的归属口径保持一致。
function findPromptBefore(events, sessionId, stopTime) {
  if (!sessionId) return '';
  const stopMillis = Date.parse(stopTime);
  let latestPrompt = '';
  for (const event of events) {
    if (event.source?.hook_event !== 'UserPromptSubmit') continue;
    if (event.session?.session_id !== sessionId) continue;
    if (Number.isNaN(stopMillis) || Date.parse(event.captured_at) > stopMillis) continue;
    const prompt = typeof event.payload?.user_prompt === 'string' ? event.payload.user_prompt : '';
    if (prompt.trim()) latestPrompt = prompt;
  }
  return latestPrompt;
}

// 构造记录或关联记录组的证据包：校验事件归属空间，合并对话、空间仓库快照与排除项并计算哈希。
async function buildEvidenceBundle(captureV1Directory, space, recordIdsInput) {
  const requestedIds = Array.isArray(recordIdsInput) ? recordIdsInput : [recordIdsInput];
  const recordIds = [...new Set(requestedIds)];
  if (recordIds.length === 0 || recordIds.some((id) => (
    typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(id)
  ))) {
    return { ok: false, message: '记录标识无效。' };
  }
  const eventsDirectory = path.join(captureV1Directory, 'events');
  const snapshotsDirectory = path.join(captureV1Directory, 'snapshots');
  const events = await readEvents(eventsDirectory);
  const eventsById = new Map(events.map((item) => [item.event_id, item]));
  const targetEvents = recordIds.map((id) => eventsById.get(id)).filter(Boolean);
  if (targetEvents.length === 0) return { ok: false, message: '没有找到这条记录对应的事件。' };

  const spaceRoots = new Set((space.repositories || [])
    .map((repository) => normalizePathKey(repository?.path))
    .filter(Boolean));
  const repositories = [];
  const seenRepositoryRoots = new Set();
  for (const targetEvent of targetEvents) {
    const matched = getEventRepositories(targetEvent)
      .filter((repository) => spaceRoots.has(normalizePathKey(repository.root)));
    if (matched.length === 0) {
      return { ok: false, message: '这条记录不属于当前项目空间。' };
    }
    for (const repository of matched) {
      const rootKey = normalizePathKey(repository.root);
      if (!rootKey || seenRepositoryRoots.has(rootKey)) continue;
      seenRepositoryRoots.add(rootKey);
      repositories.push({
        root: repository.root,
        branch: typeof repository.branch === 'string' ? repository.branch : null,
        headSha: typeof repository.head_sha === 'string' ? repository.head_sha : null,
      });
    }
  }

  const omissions = [];
  const prompts = [];
  const replies = [];
  const addUniqueText = (list, value) => {
    if (typeof value === 'string' && value.trim() && !list.includes(value)) list.push(value);
  };
  for (const targetEvent of targetEvents) {
    const hookEvent = targetEvent.source?.hook_event;
    const sessionId = typeof targetEvent.session?.session_id === 'string'
      ? targetEvent.session.session_id
      : null;
    const finalReply = hookEvent === 'Stop'
      && typeof targetEvent.payload?.last_assistant_message === 'string'
      ? targetEvent.payload.last_assistant_message
      : '';
    const userPrompt = hookEvent === 'Stop'
      ? (findPromptBefore(events, sessionId, targetEvent.captured_at)
        || (typeof targetEvent.payload?.user_prompt === 'string' ? targetEvent.payload.user_prompt : ''))
      : (typeof targetEvent.payload?.user_prompt === 'string' ? targetEvent.payload.user_prompt : '');
    addUniqueText(prompts, userPrompt);
    addUniqueText(replies, finalReply);
  }

  const snapshotIds = [];
  const seenSnapshotIds = new Set();
  for (const targetEvent of targetEvents) {
    for (const snapshotId of Array.isArray(targetEvent.snapshot_refs) ? targetEvent.snapshot_refs : []) {
      if (seenSnapshotIds.has(snapshotId)) continue;
      seenSnapshotIds.add(snapshotId);
      snapshotIds.push(snapshotId);
    }
  }
  const snapshotResults = (await Promise.all(snapshotIds
    .map((snapshotId) => readSnapshotEvidence(snapshotsDirectory, snapshotId))))
    .filter(Boolean)
    .filter((snapshot) => {
      const root = normalizePathKey(getSnapshotRepositoryRoot(snapshot));
      return root !== null && spaceRoots.has(root);
    });

  const changedFiles = [];
  const excludedFiles = [];
  const warnings = [];
  const seenFiles = new Set();
  const seenExcluded = new Set();
  for (const snapshot of snapshotResults) {
    const manifest = snapshot.manifest;
    const repositoryRoot = getSnapshotRepositoryRoot(snapshot);
    for (const entry of Array.isArray(manifest.git_status) ? manifest.git_status : []) {
      if (!entry || typeof entry.path !== 'string') continue;
      const key = `${repositoryRoot || ''}:${entry.path}`;
      if (seenFiles.has(key)) continue;
      seenFiles.add(key);
      changedFiles.push({
        path: entry.path,
        status: typeof entry.status === 'string' ? entry.status.trim() : '',
        repository: repositoryRoot,
      });
    }
    for (const entry of Array.isArray(manifest.excluded_files) ? manifest.excluded_files : []) {
      if (!entry || typeof entry.path !== 'string') continue;
      const key = `${repositoryRoot || ''}:${entry.path}`;
      if (seenExcluded.has(key)) continue;
      seenExcluded.add(key);
      excludedFiles.push({
        path: entry.path,
        reason: typeof entry.reason === 'string' ? entry.reason : 'excluded',
        bytes: Number.isFinite(entry.bytes) ? entry.bytes : null,
        repository: repositoryRoot,
      });
    }
    for (const warning of Array.isArray(manifest.warnings) ? manifest.warnings : []) {
      if (typeof warning === 'string' && !warnings.includes(warning)) warnings.push(warning);
    }
  }
  for (const targetEvent of targetEvents) {
    for (const warning of Array.isArray(targetEvent.warnings) ? targetEvent.warnings : []) {
      if (typeof warning === 'string' && !warnings.includes(warning)) warnings.push(warning);
    }
  }

  const promptText = truncateText(prompts.join('\n\n---\n\n'), MAX_PROMPT_CHARS, '用户输入', omissions);
  const replyText = truncateText(replies.join('\n\n---\n\n'), MAX_REPLY_CHARS, '最终回复', omissions);
  const diffs = await collectDiffs(snapshotResults, promptText, replyText, omissions);
  const untrackedFiles = await collectUntrackedFiles(snapshotResults, promptText, replyText, omissions);
  const primaryEvent = targetEvents[0];

  const bundle = {
    version: 1,
    recordId: recordIds[0],
    recordIds,
    capturedAt: typeof primaryEvent.captured_at === 'string' ? primaryEvent.captured_at : null,
    client: primaryEvent.source?.client || 'unknown',
    clientVersion: typeof primaryEvent.source?.client_version === 'string'
      ? primaryEvent.source.client_version
      : null,
    captureState: combineCaptureStates(targetEvents),
    userPrompt: promptText,
    finalReply: replyText,
    repositories,
    changedFiles,
    diffs,
    untrackedFiles,
    excludedFiles,
    warnings,
    omissions,
  };
  bundle.bundleSha256 = createHash('sha256').update(JSON.stringify(bundle)).digest('hex');
  return { ok: true, bundle };
}

// 生成发送前的证据摘要，用于界面展示和二次确认，不包含源码正文。
function summarizeEvidence(bundle) {
  const promptChars = typeof bundle.userPrompt === 'string' ? bundle.userPrompt.length : 0;
  const replyChars = typeof bundle.finalReply === 'string' ? bundle.finalReply.length : 0;
  const includedFiles = bundle.diffs.length + bundle.untrackedFiles.length;
  const includedChars = promptChars + replyChars
    + bundle.diffs.reduce((sum, diff) => sum + diff.content.length, 0)
    + bundle.untrackedFiles.reduce((sum, file) => sum + file.content.length, 0);
  const repositoryNames = [...new Set((bundle.repositories || [])
    .map((repository) => getRepositoryLabel(repository?.root))
    .filter(Boolean))];
  return {
    bundleSha256: bundle.bundleSha256,
    captureState: bundle.captureState,
    recordCount: Array.isArray(bundle.recordIds) ? bundle.recordIds.length : 1,
    repositoryNames,
    promptChars,
    replyChars,
    changedFiles: bundle.changedFiles.length,
    includedFiles,
    includedDiffs: bundle.diffs.length,
    includedUntracked: bundle.untrackedFiles.length,
    includedChars,
    truncated: bundle.diffs.some((diff) => diff.truncated)
      || bundle.untrackedFiles.some((file) => file.truncated),
    excludedFiles: bundle.excludedFiles,
    warnings: bundle.warnings,
    omissions: bundle.omissions,
  };
}

module.exports = { buildEvidenceBundle, summarizeEvidence, getRepositoryLabel };
