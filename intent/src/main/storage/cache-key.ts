// 创建时间：2026-12-18
// 创建者：pj
// 作用：计算作用域证据哈希、Diff 哈希与分支结果缓存键，确保任一证据/分支/版本变化触发失效。

import { createHash } from 'node:crypto';

export const INTENT_STORAGE_VERSION = 'v1';
export const INTENT_INDEX_VERSION = '1';

export interface CacheKeyInput {
  scope: WhyWeaveIntent.BranchScope;
  evidenceHash: string;
  diffHash: string;
  worktreeFingerprint: string;
  promptVersion: string;
  validatorVersion: string;
  indexVersion?: string;
  provider: string;
  model: string;
  excludedUserInputIds?: string[];
  excludedRecordIds?: string[];
  selectedMaterialIds?: string[];
}

// 输入证据块列表，基于块 ID 与内容哈希计算稳定证据集合哈希。
export function hashEvidence(chunks: WhyWeaveIntent.EvidenceChunk[]): string {
  const hash = createHash('sha256');
  for (const chunk of chunks.slice().sort((a, b) => a.id.localeCompare(b.id))) {
    hash.update(`${chunk.id}:${chunk.type}:${chunk.contentHash}\n`);
  }
  return hash.digest('hex');
}

// 输入 Diff 构建结果，基于仓库、路径、状态与 Diff 文本哈希计算 Diff 集合哈希。
export function hashDiff(diff: {
  files: Array<{ repoRoot: string; path: string; status: string; diffText: string }>;
}): string {
  const hash = createHash('sha256');
  for (const file of diff.files.slice().sort((a, b) => `${a.repoRoot}:${a.path}`.localeCompare(`${b.repoRoot}:${b.path}`))) {
    hash.update(`${file.repoRoot}:${file.path}:${file.status}:${createHash('sha256').update(file.diffText).digest('hex')}\n`);
  }
  return hash.digest('hex');
}

// 输入范围、证据/Diff 哈希、版本、模型与排除项，返回不含 API Key 的稳定缓存键。
export function computeCacheKey(input: CacheKeyInput): string {
  const payload = {
    storageVersion: INTENT_STORAGE_VERSION,
    indexVersion: input.indexVersion || INTENT_INDEX_VERSION,
    spaceId: input.scope.spaceId,
    scopeId: input.scope.scopeId,
    repositories: input.scope.repositories.map((repo) => ({
      root: repo.root,
      branch: repo.branch,
      headSha: repo.headSha,
      baseRef: repo.baseRef,
      baseSha: repo.baseSha,
      mergeBase: repo.mergeBase,
    })),
    includeUncommitted: input.scope.includeUncommitted,
    includeUntracked: input.scope.includeUntracked,
    worktreeFingerprint: input.worktreeFingerprint,
    evidenceHash: input.evidenceHash,
    diffHash: input.diffHash,
    promptVersion: input.promptVersion,
    validatorVersion: input.validatorVersion,
    provider: input.provider,
    model: input.model,
    excludedUserInputIds: Array.from(new Set(input.excludedUserInputIds || [])).sort(),
    excludedRecordIds: Array.from(new Set(input.excludedRecordIds || [])).sort(),
    selectedMaterialIds: Array.from(new Set(input.selectedMaterialIds || [])).sort(),
  };
  return createHash('sha256').update(JSON.stringify(payload)).digest('hex');
}

// 输入预览缓存键、载荷与排除项，计算确认预览哈希，用于绑定确认令牌与当前发送内容。
export function computePreviewHash(cacheKey: string, payloadText: string, excludedUserInputIds: string[] = [], excludedRecordIds: string[] = []): string {
  return createHash('sha256')
    .update(`${cacheKey}\n${payloadText}\n${[...excludedUserInputIds].sort().join(',')}\n${[...excludedRecordIds].sort().join(',')}`)
    .digest('hex');
}
