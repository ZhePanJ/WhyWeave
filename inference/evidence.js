// 创建时间：2026-12-15
// 创建者：pj
// 作用：从 Hook 采集的事件与快照构造受控的推断证据包，并按预算裁剪输入、diff 与未跟踪文件。

const fs = require('node:fs/promises');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { stripAuthorNoteText } = require('../capture-reader');

const MAX_PROMPT_CHARS = 8000;
const MAX_REPLY_CHARS = 12000;
const MAX_DIFF_FILES = 80;
const MAX_DIFF_CHARS = 40000;
const MAX_HUNK_LINES = 120;
const MAX_UNTRACKED_FILES = 20;
const MAX_UNTRACKED_LINES = 200;
const MAX_UNTRACKED_CHARS = 12000;
const MAX_DISCUSSION_CANDIDATES = 20;
const MAX_DISCUSSION_CONTEXT_CHARS = 30000;
const MAX_DISCUSSION_USER_CHARS = 6000;
const MAX_DISCUSSION_REPLY_CHARS = 8000;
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

// 解析单行 hunk 头中的新旧行号、行数与尾部上下文标签；格式不合法时返回 null。
function parseHunkHeader(line) {
  const match = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@(.*)$/.exec(line || '');
  if (!match) return null;
  const oldStart = Number(match[1]);
  const oldCount = match[2] === undefined ? 1 : Number(match[2]);
  const newStart = Number(match[3]);
  const newCount = match[4] === undefined ? 1 : Number(match[4]);
  if (!Number.isFinite(oldStart) || !Number.isFinite(oldCount)
    || !Number.isFinite(newStart) || !Number.isFinite(newCount)) return null;
  return {
    oldStart,
    oldCount,
    newStart,
    newCount,
    tail: match[5] || '',
  };
}

// 输入一条完整 hunk 文本，输出行数组、行号元数据与可引用的新文件行号范围；头部不合法时返回 null。
function createHunkSegment(text) {
  const lines = text.split('\n');
  const header = parseHunkHeader(lines[0]);
  if (!header) return null;
  return {
    text,
    lines,
    oldStart: header.oldStart,
    oldCount: header.oldCount,
    newStart: header.newStart,
    newCount: header.newCount,
    tail: header.tail,
    lineCount: lines.length,
    range: { start: header.newStart, end: header.newStart + Math.max(header.newCount - 1, 0) },
  };
}

// 根据起始行号、上下文标签与保留的正文行重新生成带准确计数的 hunk 文本与行号范围。
function buildHunkText(meta, keptLines) {
  let oldCount = 0;
  let newCount = 0;
  for (const line of keptLines) {
    if (line.startsWith('\\')) continue;
    if (line.startsWith('-')) oldCount += 1;
    else if (line.startsWith('+')) newCount += 1;
    else if (line.startsWith(' ')) {
      oldCount += 1;
      newCount += 1;
    }
  }
  const formatRange = (start, count) => (count === 1 ? `${start}` : `${start},${count}`);
  const headerLine = `@@ -${formatRange(meta.oldStart, oldCount)} +${formatRange(meta.newStart, newCount)} @@${meta.tail}`;
  return {
    text: [headerLine, ...keptLines].join('\n'),
    lineCount: keptLines.length + 1,
    range: { start: meta.newStart, end: meta.newStart + Math.max(newCount - 1, 0) },
  };
}

// 把新文件起始行与行数格式化为紧凑的行范围说明，用于省略提示和遗漏记录。
function formatNewFileRange(start, count) {
  const normalizedCount = Number.isFinite(count) ? Math.max(count, 0) : 0;
  if (normalizedCount <= 1) return `新文件行 ${start}`;
  return `新文件行 ${start}-${start + normalizedCount - 1}`;
}

// 为单个超大 hunk 生成只含完整行的前缀片段与剩余省略标记；在 maxLines/maxChars 内放不下正文时返回 null。
function createPartialHunk(hunk, maxLines, maxChars) {
  const body = hunk.lines.slice(1);
  if (body.length === 0 || maxLines <= 1 || maxChars <= 0) return null;
  const maxBodyLines = Math.min(body.length, maxLines - 1);
  const prefixOld = [0];
  const prefixNew = [0];
  let bodyChars = 0;
  let bestAny = 0;
  let bestSafe = 0;
  for (let index = 0; index < maxBodyLines; index += 1) {
    const line = body[index];
    const oldIncrement = line.startsWith('-') || line.startsWith(' ') ? 1 : 0;
    const newIncrement = line.startsWith('+') || line.startsWith(' ') ? 1 : 0;
    prefixOld.push(prefixOld[index] + oldIncrement);
    prefixNew.push(prefixNew[index] + newIncrement);
    bodyChars += line.length + (index > 0 ? 1 : 0);
    const approximateChars = hunk.lines[0].length + 1 + bodyChars;
    if (approximateChars > maxChars - 24) break;
    bestAny = index + 1;
    const next = body[index + 1];
    if (next === undefined || (line.startsWith(' ') && (next.startsWith('+') || next.startsWith('-')))) {
      bestSafe = index + 1;
    }
  }
  if (bestAny === 0) return null;
  let count = bestSafe > 0 && bestSafe * 2 >= bestAny ? bestSafe : bestAny;
  while (count > 0) {
    const fragment = buildHunkText(hunk, body.slice(0, count));
    const consumedNew = prefixNew[count];
    const consumedOld = prefixOld[count];
    const omittedNewStart = hunk.newStart + consumedNew;
    const omittedNewCount = Math.max(hunk.newCount - consumedNew, 0);
    const omittedOldStart = hunk.oldStart + consumedOld;
    const omittedOldCount = Math.max(hunk.oldCount - consumedOld, 0);
    const omittedLineCount = body.length - count;
    const marker = `@@ -${omittedOldStart},${omittedOldCount} +${omittedNewStart},${omittedNewCount} @@ …[省略 hunk 其余 ${omittedLineCount} 行：${formatNewFileRange(omittedNewStart, omittedNewCount)}]`;
    const cost = 2 + fragment.text.length + marker.length;
    if (cost <= maxChars) {
      return {
        fragment,
        marker,
        cost,
        omittedNewStart,
        omittedNewCount,
        omittedLineCount,
      };
    }
    count -= 1;
  }
  return null;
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

// 按 diff --git 边界把整份 patch 拆分为单文件段落，分离文件头与完整 hunk 列表并保持正文空白。
function parsePatchSections(patchText) {
  if (typeof patchText !== 'string' || patchText.length === 0) return [];
  const lines = (patchText.endsWith('\n') ? patchText.slice(0, -1) : patchText).split('\n');
  const rawSections = [];
  let current = null;
  for (const line of lines) {
    if (line.startsWith('diff --git ')) {
      if (current) rawSections.push(current);
      current = { headerLines: [], hunkTexts: [], hunkLines: null };
    } else if (!current) {
      continue;
    } else if (line.startsWith('@@ ')) {
      if (current.hunkLines) current.hunkTexts.push(current.hunkLines.join('\n'));
      current.hunkLines = [line];
    } else if (current.hunkLines) {
      current.hunkLines.push(line);
    } else {
      current.headerLines.push(line);
    }
  }
  if (current) {
    if (current.hunkLines) current.hunkTexts.push(current.hunkLines.join('\n'));
    rawSections.push(current);
  }
  const parsed = [];
  for (const section of rawSections) {
    const header = section.headerLines.join('\n').trim();
    const pathText = [header, ...section.hunkTexts].join('\n');
    const filePath = extractPatchPath(pathText);
    if (!filePath) continue;
    parsed.push({
      path: filePath,
      header,
      hunks: section.hunkTexts
        .map((text) => createHunkSegment(text))
        .filter(Boolean),
    });
  }
  return parsed;
}

// 给 diff 文件打分：当前轮输入、回复和候选前置讨论提到的文件优先，lockfile 等生成物降权。
function scoreDiffPath(filePath, prompt, reply, contextText = '') {
  const baseName = path.posix.basename(filePath);
  let score = 0;
  if (reply && (reply.includes(filePath) || reply.includes(baseName))) score += 100;
  if (prompt && (prompt.includes(filePath) || prompt.includes(baseName))) score += 50;
  if (contextText && (contextText.includes(filePath) || contextText.includes(baseName))) score += 15;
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

// 合并所有快照元数据并按路径去重构造候选 diff，在文件与字符预算内按完整 hunk 选择，必要时拆分超大 hunk。
async function collectDiffs(snapshotResults, prompt, reply, contextText, omissions) {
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
        score: scoreDiffPath(section.path, prompt, reply, contextText),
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
    if (candidate.header.length + 1 > remaining) {
      omissions.push(`其余 ${candidates.length - diffs.length} 个文件 diff 超出字符预算，未包含。`);
      break;
    }

    let charsLeft = remaining - candidate.header.length;
    let linesLeft = MAX_HUNK_LINES;
    let truncated = false;
    const parts = [];
    const lineRanges = [];
    const omittedRanges = [];
    for (const hunk of candidate.hunks) {
      const fullCost = 1 + hunk.text.length;
      if (hunk.lineCount <= linesLeft && fullCost <= charsLeft) {
        parts.push(hunk.text);
        charsLeft -= fullCost;
        linesLeft -= hunk.lineCount;
        lineRanges.push(hunk.range);
        continue;
      }
      truncated = true;
      const lineFits = hunk.lineCount <= linesLeft;
      const charFits = fullCost <= charsLeft;
      const reasons = [];
      if (!lineFits) reasons.push(`单文件 ${MAX_HUNK_LINES} 行预算`);
      if (!charFits) reasons.push('总字符预算');
      const reasonText = `超出${reasons.join('或')}`;
      const oversized = hunk.lineCount > MAX_HUNK_LINES || hunk.text.length > MAX_DIFF_CHARS;
      if (oversized) {
        const partial = createPartialHunk(hunk, linesLeft, charsLeft);
        if (partial) {
          parts.push(partial.fragment.text);
          parts.push(partial.marker);
          charsLeft -= partial.cost;
          linesLeft -= partial.fragment.lineCount;
          lineRanges.push(partial.fragment.range);
          omittedRanges.push({
            start: partial.omittedNewStart,
            count: partial.omittedNewCount,
            reason: reasonText,
          });
          continue;
        }
      }
      omittedRanges.push({ start: hunk.newStart, count: hunk.newCount, reason: reasonText });
      const marker = `@@ -${hunk.oldStart},${hunk.oldCount} +${hunk.newStart},${hunk.newCount} @@ …[省略 hunk：${formatNewFileRange(hunk.newStart, hunk.newCount)}（${Math.max(hunk.lineCount - 1, 0)} 行）]`;
      if (1 + marker.length <= charsLeft) {
        parts.push(marker);
        charsLeft -= 1 + marker.length;
      }
    }
    if (omittedRanges.length > 0) {
      const detail = omittedRanges
        .map((item) => `${formatNewFileRange(item.start, item.count)}（${item.reason}）`)
        .join('、');
      omissions.push(`文件 ${displayPath} 的 diff 已按 hunk 裁剪：省略 ${detail}。`);
    }
    const content = [candidate.header, ...parts].join('\n');
    usedChars += content.length;
    diffs.push({
      path: candidate.path,
      repository: candidate.repository,
      repositoryName: candidate.repositoryName,
      content,
      hunks: parts,
      truncated,
      lineRanges,
    });
  }
  return diffs;
}

// 读取快照中保存的未跟踪文件内容，按仓库与路径去重，跳过二进制并遵守行数与字符预算。
async function collectUntrackedFiles(snapshotResults, prompt, reply, contextText, omissions) {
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
        score: scoreDiffPath(entry.path, prompt, reply, contextText),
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

// 按记录标识读取前置讨论事件，提取每轮用户输入与已剥离作者说明的助手回复，按时间升序返回。
function collectDiscussionTurnCandidates(events, contextRecordIds, targetIds) {
  const eventsById = new Map(events.map((event) => [event.event_id, event]));
  const targetSet = new Set(targetIds);
  const seen = new Set();
  const candidates = [];
  for (const recordId of contextRecordIds) {
    if (seen.has(recordId) || targetSet.has(recordId)) continue;
    seen.add(recordId);
    const event = eventsById.get(recordId);
    if (!event) continue;
    const hookEvent = event.source?.hook_event;
    const sessionId = typeof event.session?.session_id === 'string' ? event.session.session_id : null;
    const userPrompt = hookEvent === 'Stop'
      ? (findPromptBefore(events, sessionId, event.captured_at)
        || (typeof event.payload?.user_prompt === 'string' ? event.payload.user_prompt : ''))
      : (typeof event.payload?.user_prompt === 'string' ? event.payload.user_prompt : '');
    const assistantReply = hookEvent === 'Stop'
      && typeof event.payload?.last_assistant_message === 'string'
      ? stripAuthorNoteText(event.payload.last_assistant_message)
      : '';
    if (!userPrompt.trim() && !assistantReply.trim()) continue;
    candidates.push({
      recordId,
      capturedAt: typeof event.captured_at === 'string' ? event.captured_at : null,
      userPrompt,
      assistantReply,
    });
  }
  return candidates.sort((left, right) => String(left.capturedAt ?? '').localeCompare(String(right.capturedAt ?? '')));
}

// 按轮次数量和字符预算裁剪候选前置讨论，不做相关性筛选，交给后续 AI 预处理过滤和摘要。
function prepareDiscussionCandidates(candidates, omissions) {
  const all = Array.isArray(candidates) ? candidates : [];
  let selected = all;
  let truncated = false;
  if (all.length > MAX_DISCUSSION_CANDIDATES) {
    selected = all.slice(-MAX_DISCUSSION_CANDIDATES);
    truncated = true;
    omissions.push(`前置讨论共 ${all.length} 轮，超出 ${MAX_DISCUSSION_CANDIDATES} 轮上限，仅保留最近 ${selected.length} 轮。`);
  }
  let remainingChars = MAX_DISCUSSION_CONTEXT_CHARS;
  const turns = selected.map((turn, index) => {
    const turnsLeft = Math.max(selected.length - index, 1);
    const turnBudget = Math.max(400, Math.floor(remainingChars / turnsLeft));
    const userBudget = Math.max(200, Math.min(MAX_DISCUSSION_USER_CHARS, Math.floor(turnBudget * 0.45)));
    const replyBudget = Math.max(200, Math.min(MAX_DISCUSSION_REPLY_CHARS, Math.max(turnBudget - userBudget, 200)));
    if ((turn.userPrompt || '').length > userBudget || (turn.assistantReply || '').length > replyBudget) {
      truncated = true;
    }
    const userPrompt = truncateText(turn.userPrompt, userBudget, `前置讨论 ${turn.recordId} 用户输入`, omissions);
    const assistantReply = truncateText(turn.assistantReply, replyBudget, `前置讨论 ${turn.recordId} 回复`, omissions);
    remainingChars = Math.max(remainingChars - userPrompt.length - assistantReply.length, 0);
    return { ...turn, userPrompt, assistantReply };
  });
  return { turns, truncated };
}

// 构造记录或关联记录组的证据包：校验事件归属空间，合并当前轮对话、候选前置讨论、
// 空间仓库快照与排除项，并计算包含上下文统计的证据哈希。
async function buildEvidenceBundle(captureV1Directory, space, recordIdsInput, options = {}) {
  const requestedIds = Array.isArray(recordIdsInput) ? recordIdsInput : [recordIdsInput];
  const recordIds = [...new Set(requestedIds)];
  if (recordIds.length === 0 || recordIds.some((id) => (
    typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(id)
  ))) {
    return { ok: false, message: '记录标识无效。' };
  }
  const rawContextIds = Array.isArray(options?.discussionRecordIds) ? options.discussionRecordIds : [];
  const contextRecordIds = [...new Set(rawContextIds)].filter((id) => (
    typeof id === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(id) && !recordIds.includes(id)
  ));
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
    const rawFinalReply = hookEvent === 'Stop'
      && typeof targetEvent.payload?.last_assistant_message === 'string'
      ? targetEvent.payload.last_assistant_message
      : '';
    const finalReply = stripAuthorNoteText(rawFinalReply);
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
  const contextCandidates = collectDiscussionTurnCandidates(events, contextRecordIds, recordIds);
  const preparedDiscussion = prepareDiscussionCandidates(contextCandidates, omissions);
  const contextText = preparedDiscussion.turns
    .map((turn) => `${turn.userPrompt}\n${turn.assistantReply}`)
    .join('\n');
  const diffs = await collectDiffs(snapshotResults, promptText, replyText, contextText, omissions);
  const untrackedFiles = await collectUntrackedFiles(
    snapshotResults,
    promptText,
    replyText,
    contextText,
    omissions,
  );
  const primaryEvent = targetEvents[0];

  const bundle = {
    version: 3,
    recordId: recordIds[0],
    recordIds,
    capturedAt: typeof primaryEvent.captured_at === 'string' ? primaryEvent.captured_at : null,
    client: primaryEvent.source?.client || 'unknown',
    clientVersion: typeof primaryEvent.source?.client_version === 'string'
      ? primaryEvent.source.client_version
      : null,
    captureState: combineCaptureStates(targetEvents),
    hasCodeChanges: diffs.length > 0 || untrackedFiles.length > 0,
    userPrompt: promptText,
    finalReply: replyText,
    discussionCandidates: preparedDiscussion.turns,
    contextStats: {
      candidateCount: preparedDiscussion.turns.length,
      truncated: preparedDiscussion.truncated,
    },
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
  const discussionTurns = Array.isArray(bundle.discussionCandidates) ? bundle.discussionCandidates : [];
  const discussionChars = discussionTurns.reduce((sum, turn) => (
    sum + (turn.userPrompt?.length || 0) + (turn.assistantReply?.length || 0)
  ), 0);
  const includedFiles = bundle.diffs.length + bundle.untrackedFiles.length;
  const includedChars = promptChars + replyChars + discussionChars
    + bundle.diffs.reduce((sum, diff) => sum + diff.content.length, 0)
    + bundle.untrackedFiles.reduce((sum, file) => sum + file.content.length, 0);
  const repositoryNames = [...new Set((bundle.repositories || [])
    .map((repository) => getRepositoryLabel(repository?.root))
    .filter(Boolean))];
  const contextStats = bundle.contextStats || {};
  return {
    bundleSha256: bundle.bundleSha256,
    captureState: bundle.captureState,
    hasCodeChanges: bundle.hasCodeChanges === true,
    recordCount: Array.isArray(bundle.recordIds) ? bundle.recordIds.length : 1,
    repositoryNames,
    promptChars,
    replyChars,
    discussionCandidateCount: discussionTurns.length,
    discussionChars,
    changedFiles: bundle.changedFiles.length,
    includedFiles,
    includedDiffs: bundle.diffs.length,
    includedUntracked: bundle.untrackedFiles.length,
    includedChars,
    truncated: bundle.diffs.some((diff) => diff.truncated)
      || bundle.untrackedFiles.some((file) => file.truncated)
      || contextStats.truncated === true,
    excludedFiles: bundle.excludedFiles,
    warnings: bundle.warnings,
    omissions: bundle.omissions,
  };
}

module.exports = { buildEvidenceBundle, summarizeEvidence, getRepositoryLabel };
