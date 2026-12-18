// 创建时间：2026-12-18
// 创建者：pj
// 作用：在发送前校验候选证据的来源存在性、路径边界、行号范围、摘录哈希、事件轮次与提交范围。

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { GitClient } from '../git/git-client';
import type { MaterialsStore } from '../materials/store';
import type { RawCaptureEvent } from '../capture/event-reader';
import { parseAuthorNote, formatAuthorNote } from '../capture/author-notes';
import { resolveExistingInsideRoot, resolveInsideRoot, isPathInside } from '../safety/path-guard';

export interface EvidenceValidationContext {
  materials: MaterialsStore;
  eventsById: Map<string, RawCaptureEvent>;
  scope: WhyWeaveIntent.BranchScope;
}

export interface EvidenceValidationResult {
  valid: WhyWeaveIntent.EvidenceChunk[];
  invalid: Array<{ id: string; reason: string }>;
}

// 输入候选证据块与校验上下文，逐项执行确定性校验并返回通过/失败列表。
export async function validateEvidence(
  chunks: WhyWeaveIntent.EvidenceChunk[],
  context: EvidenceValidationContext,
  signal?: AbortSignal,
): Promise<EvidenceValidationResult> {
  const valid: WhyWeaveIntent.EvidenceChunk[] = [];
  const invalid: Array<{ id: string; reason: string }> = [];
  for (const chunk of chunks) {
    if (signal?.aborted) break;
    const reason = await validateChunk(chunk, context, signal);
    if (reason) invalid.push({ id: chunk.id, reason });
    else valid.push(chunk);
  }
  return { valid, invalid };
}

// 输入单个证据块与上下文，按类型校验真实来源；通过返回 null，失败返回原因代码。
async function validateChunk(
  chunk: WhyWeaveIntent.EvidenceChunk,
  context: EvidenceValidationContext,
  signal?: AbortSignal,
): Promise<string | null> {
  if (createHash('sha256').update(chunk.content).digest('hex') !== chunk.contentHash) return 'content_hash_mismatch';
  switch (chunk.type) {
    case 'project_doc':
      return validateMaterialChunk(chunk, context.materials);
    case 'user_input':
      return validateUserInputChunk(chunk, context.eventsById);
    case 'author_note':
      return validateAuthorNoteChunk(chunk, context.eventsById);
    case 'comment':
      return validateCommentChunk(chunk, context.scope);
    case 'commit':
      return validateCommitChunk(chunk, context.scope, signal);
    case 'code_diff':
      return validateCodeDiffChunk(chunk, context.scope);
    default:
      return 'unknown_type';
  }
}

// 校验项目资料证据：资料仍存在、原始内容哈希一致、行号范围和摘录内容匹配。
async function validateMaterialChunk(chunk: WhyWeaveIntent.EvidenceChunk, materials: MaterialsStore): Promise<string | null> {
  const materialId = typeof chunk.metadata?.materialId === 'string' ? chunk.metadata.materialId : '';
  if (!materialId) return 'missing_material_id';
  const material = await materials.read(materialId);
  if (!material) return 'material_missing';
  const expectedHash = chunk.metadata?.materialHash;
  if (typeof expectedHash === 'string' && expectedHash !== material.record.contentHash) return 'material_changed';
  const lineCount = material.content.replace(/\r\n?/g, '\n').split('\n').length;
  if (!chunk.lineStart || !chunk.lineEnd || chunk.lineStart < 1 || chunk.lineEnd < chunk.lineStart || chunk.lineEnd > lineCount) {
    return 'line_out_of_range';
  }
  if (!material.content.includes(chunk.content)) return 'excerpt_mismatch';
  return null;
}

// 校验用户输入证据：事件仍在当前关联集合、源哈希一致且摘录出现在原始 prompt 中。
function validateUserInputChunk(
  chunk: WhyWeaveIntent.EvidenceChunk,
  eventsById: Map<string, RawCaptureEvent>,
): string | null {
  const eventId = chunk.eventId || '';
  const event = eventsById.get(eventId);
  if (!event) return 'event_missing';
  if (chunk.metadata?.sourceHash !== event.sourceHash) return 'event_changed';
  if (!event.userPrompt || !event.userPrompt.includes(chunk.content)) return 'excerpt_mismatch';
  if (event.sessionId && chunk.sessionId && event.sessionId !== chunk.sessionId) return 'session_mismatch';
  if (event.turnId && chunk.turnId && event.turnId !== chunk.turnId) return 'turn_mismatch';
  return null;
}

// 校验作者说明证据：所属事件存在且重新解析后的说明文本包含摘录。
function validateAuthorNoteChunk(
  chunk: WhyWeaveIntent.EvidenceChunk,
  eventsById: Map<string, RawCaptureEvent>,
): string | null {
  const eventId = chunk.eventId || '';
  const event = eventsById.get(eventId);
  if (!event) return 'event_missing';
  if (chunk.metadata?.sourceHash !== event.sourceHash) return 'event_changed';
  const note = parseAuthorNote(event.assistantMessage);
  if (!note) return 'author_note_missing';
  if (!formatAuthorNote(note).includes(chunk.content)) return 'excerpt_mismatch';
  return null;
}

// 校验注释证据：仓库根属于当前范围、路径不越界、行号存在且摘录文本仍匹配文件内容。
async function validateCommentChunk(chunk: WhyWeaveIntent.EvidenceChunk, scope: WhyWeaveIntent.BranchScope): Promise<string | null> {
  if (!chunk.repoRoot || !chunk.path) return 'missing_locator';
  const repo = scope.repositories.find((item) => item.root === chunk.repoRoot);
  if (!repo) return 'repo_out_of_scope';
  let absolute: string;
  try {
    absolute = await resolveExistingInsideRoot(repo.root, chunk.path);
  } catch {
    return 'path_out_of_scope';
  }
  if (!isPathInside(repo.root, absolute)) return 'path_out_of_scope';
  try {
    const content = await fs.promises.readFile(absolute, 'utf8');
    const lines = content.replace(/\r\n?/g, '\n').split('\n');
    if (!chunk.lineStart || !chunk.lineEnd || chunk.lineEnd > lines.length || chunk.lineStart < 1) return 'line_out_of_range';
    const excerpt = lines.slice(chunk.lineStart - 1, chunk.lineEnd).map((line) => line.trim()).join('\n');
    const expected = chunk.content.split(/\r?\n/).map((line) => line.trim()).join('\n');
    if (!excerpt.includes(expected) && !content.includes(chunk.content)) return 'excerpt_mismatch';
    return null;
  } catch {
    return 'file_missing';
  }
}

// 校验提交证据：提交 SHA 存在且位于该仓库 mergeBase..HEAD 范围内。
async function validateCommitChunk(
  chunk: WhyWeaveIntent.EvidenceChunk,
  scope: WhyWeaveIntent.BranchScope,
  signal?: AbortSignal,
): Promise<string | null> {
  if (!chunk.repoRoot || !chunk.commit || !/^[0-9a-f]{40}$/i.test(chunk.commit)) return 'missing_locator';
  const repo = scope.repositories.find((item) => item.root === chunk.repoRoot);
  if (!repo || !repo.mergeBase || !repo.headSha) return 'repo_out_of_scope';
  if (chunk.commit === repo.mergeBase) return 'commit_out_of_range';
  const git = new GitClient(repo.root);
  const inRange = await git.exec(['merge-base', '--is-ancestor', chunk.commit, repo.headSha], { allowFailure: true, signal });
  if (inRange.exitCode !== 0) return 'commit_out_of_range';
  const afterBase = await git.exec(['merge-base', '--is-ancestor', repo.mergeBase, chunk.commit], { allowFailure: true, signal });
  if (afterBase.exitCode !== 0) return 'commit_out_of_range';
  return null;
}

// 校验代码 Diff 证据：路径在仓库范围内且行号位于捕获范围内。
function validateCodeDiffChunk(chunk: WhyWeaveIntent.EvidenceChunk, scope: WhyWeaveIntent.BranchScope): string | null {
  if (!chunk.repoRoot || !chunk.path) return 'missing_locator';
  const repo = scope.repositories.find((item) => item.root === chunk.repoRoot);
  if (!repo) return 'repo_out_of_scope';
  try {
    resolveExistingInsideRootSafe(repo.root, chunk.path);
  } catch {
    return 'path_out_of_scope';
  }
  if (chunk.lineStart !== undefined && chunk.lineEnd !== undefined && (chunk.lineStart < 1 || chunk.lineEnd < chunk.lineStart)) {
    return 'line_out_of_range';
  }
  return null;
}

// 输入仓库根与相对路径，使用安全路径解析校验且不要求文件存在。
function resolveExistingInsideRootSafe(root: string, relativePath: string): void {
  const resolved = resolveInsideRoot(root, relativePath);
  if (!isPathInside(root, resolved)) throw new Error('unsafe path');
}
