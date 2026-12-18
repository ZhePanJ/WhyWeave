// 创建时间：2026-12-18
// 创建者：pj
// 作用：解析仓库分支、基线 ref、merge-base 与多仓库分支范围状态。

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { GitClient, GitError } from './git-client';

export interface BranchScopeOptions {
  baseRef?: string;
  baseRefByRepository?: Record<string, string>;
  includeUncommitted?: boolean;
  includeUntracked?: boolean;
  signal?: AbortSignal;
}

// 输入仓库路径与范围选项，解析当前分支、基线与 merge-base；返回包含状态、变更文件和基线的仓库范围。
export async function resolveRepositoryScope(
  inputRoot: string,
  options: BranchScopeOptions = {},
): Promise<WhyWeaveIntent.ScopeRepository> {
  const fallback = {
    root: inputRoot,
    name: path.basename(inputRoot) || inputRoot,
    branch: null,
    headSha: null,
    mergeBase: null,
    baseRef: null,
    baseSha: null,
    baselineSource: null,
    state: 'not_git' as const,
    changedFiles: 0,
  };
  let realRoot: string;
  try {
    realRoot = await fs.promises.realpath(inputRoot);
  } catch {
    return { ...fallback, message: '仓库路径不存在或无法访问。' };
  }
  const base = { ...fallback, root: realRoot, name: path.basename(realRoot) || realRoot };
  try {
    const git = new GitClient(realRoot);
    const top = await git.exec(['rev-parse', '--show-toplevel'], { allowFailure: true, timeoutMs: 5000, signal: options.signal });
    if (top.exitCode !== 0 || !top.stdout.trim()) {
      return { ...base, state: 'not_git', message: '该目录不是 Git 仓库。' };
    }
    const repoRoot = await fs.promises.realpath(top.stdout.trim());
    const repoGit = new GitClient(repoRoot);
    const headSha = await repoGit.resolveCommit('HEAD', { signal: options.signal });
    if (!headSha) {
      return { ...base, root: repoRoot, name: path.basename(repoRoot), state: 'no_changes', message: '仓库尚无提交。' };
    }
    const branchResult = await repoGit.exec(['symbolic-ref', '--quiet', '--short', 'HEAD'], {
      allowFailure: true,
      signal: options.signal,
    });
    const branch = branchResult.exitCode === 0 ? branchResult.stdout.trim() || null : null;
    if (!branch) {
      return { ...base, root: repoRoot, name: path.basename(repoRoot), headSha, state: 'detached', message: '当前处于 detached HEAD，无法确定分支范围。' };
    }
    const worktree = await readWorktreeState(repoGit, options.signal);
    const branchBase = { ...base, root: repoRoot, name: path.basename(repoRoot), branch, headSha, ...worktree };
    const baseline = await resolveBaseline(repoGit, pickBaseRef(options, inputRoot, realRoot), options.signal);
    if (!baseline) {
      return { ...branchBase, state: 'no_base', message: '未找到可用基线分支，请选择目标分支。' };
    }
    const cleanBase = stripRemotePrefix(baseline.ref);
    if (cleanBase === branch) {
      return {
        ...branchBase,
        baseRef: baseline.ref,
        baseSha: baseline.sha,
        baselineSource: baseline.source,
        state: 'no_changes',
        message: '当前分支与基线一致。',
      };
    }
    const mergeResult = await repoGit.exec(['merge-base', baseline.sha, headSha], {
      allowFailure: true,
      signal: options.signal,
    });
    const mergeBase = mergeResult.stdout.trim();
    if (mergeResult.exitCode !== 0 || !/^[0-9a-f]{40}$/i.test(mergeBase)) {
      return {
        ...branchBase,
        baseRef: baseline.ref,
        baseSha: baseline.sha,
        baselineSource: baseline.source,
        state: 'no_base',
        message: '基线分支与当前分支没有共同祖先。',
      };
    }
    const changed = await repoGit.exec(['diff', '--name-only', '-z', mergeBase, headSha, '--'], {
      allowFailure: true,
      signal: options.signal,
    });
    const changedFiles = changed.exitCode === 0
      ? changed.stdout.split('\0').filter(Boolean).length
      : 0;
    const unchanged = mergeBase === headSha && !(options.includeUncommitted || options.includeUntracked);
    return {
      ...branchBase,
      mergeBase,
      baseRef: baseline.ref,
      baseSha: baseline.sha,
      baselineSource: baseline.source,
      state: unchanged ? 'no_changes' : 'ready',
      message: unchanged ? '当前分支相对基线没有变更。' : undefined,
      changedFiles,
    };
  } catch (error) {
    if (error instanceof GitError) {
      return {
        ...base,
        state: error.code === 'GIT_NOT_INSTALLED' ? 'error' : 'not_git',
        message: error.message,
      };
    }
    return { ...base, state: 'error', message: error instanceof Error ? error.message : '解析仓库失败。' };
  }
}

// 输入范围选项、输入路径与真实路径，返回该仓库显式指定的基线引用；未指定时回退到全局 baseRef。
function pickBaseRef(options: BranchScopeOptions, inputRoot: string, realRoot: string): string | undefined {
  const map = options.baseRefByRepository;
  if (map) {
    const normalizedInput = path.resolve(inputRoot);
    const value = map[realRoot] ?? map[inputRoot] ?? map[normalizedInput];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return typeof options.baseRef === 'string' && options.baseRef.trim() ? options.baseRef.trim() : undefined;
}

// 输入 Git 客户端，检测工作区已跟踪改动与未跟踪文件；命令失败时返回 false。
async function readWorktreeState(
  git: GitClient,
  signal?: AbortSignal,
): Promise<{ hasUncommittedChanges: boolean; hasUntrackedFiles: boolean }> {
  const result = await git.exec(['status', '--porcelain=v1', '-z', '--untracked-files=normal'], {
    allowFailure: true,
    signal,
  });
  if (result.exitCode !== 0) return { hasUncommittedChanges: false, hasUntrackedFiles: false };
  let hasUncommittedChanges = false;
  let hasUntrackedFiles = false;
  for (const entry of result.stdout.split('\0')) {
    if (!entry) continue;
    if (entry.startsWith('?? ')) {
      hasUntrackedFiles = true;
      continue;
    }
    if (/^.. /.test(entry)) hasUncommittedChanges = true;
  }
  return { hasUncommittedChanges, hasUntrackedFiles };
}

// 输入 Git 客户端与可选用户基线，优先使用用户指定基线，否则按 origin/HEAD、main、master 顺序探测；返回 ref、sha 与来源或 null。
async function resolveBaseline(
  git: GitClient,
  userBaseRef: string | undefined,
  signal?: AbortSignal,
): Promise<{ ref: string; sha: string; source: 'origin_head' | 'main' | 'master' | 'user' } | null> {
  const trimmed = typeof userBaseRef === 'string' ? userBaseRef.trim() : '';
  if (trimmed && !/[\s\0]/.test(trimmed) && !trimmed.startsWith('-')) {
    const sha = await git.resolveCommit(trimmed, { signal });
    if (sha) return { ref: trimmed, sha, source: 'user' };
  }
  const origin = await git.exec(['symbolic-ref', '--quiet', 'refs/remotes/origin/HEAD'], {
    allowFailure: true,
    signal,
  });
  if (origin.exitCode === 0) {
    const full = origin.stdout.trim();
    const prefix = 'refs/remotes/';
    if (full.startsWith(prefix)) {
      const shortRef = full.slice(prefix.length);
      const sha = await git.resolveCommit(full, { signal });
      if (sha) return { ref: shortRef, sha, source: 'origin_head' };
    }
  }
  for (const name of ['main', 'master'] as const) {
    const sha = await git.resolveCommit(`refs/heads/${name}`, { signal });
    if (sha) return { ref: name, sha, source: name };
  }
  return null;
}

// 输入基线 ref，去除远程前缀用于与当前本地分支名比较。
function stripRemotePrefix(ref: string): string {
  return ref.startsWith('origin/') ? ref.slice('origin/'.length) : ref;
}

// 输入项目空间 ID、仓库根列表和选项，返回聚合分支范围与稳定 scopeId。
export async function resolveBranchScope(
  spaceId: string,
  roots: string[],
  options: BranchScopeOptions = {},
): Promise<WhyWeaveIntent.BranchScope> {
  const unique = Array.from(new Set(roots.map((root) => path.resolve(root)))).sort();
  const repositories = await Promise.all(
    unique.map((root) => resolveRepositoryScope(root, options)),
  );
  const scopeId = createHash('sha256')
    .update(`${spaceId}\n${repositories.map((repo) => repo.root).sort().join('\n')}`)
    .digest('hex')
    .slice(0, 32);
  const baseKey = repositories
    .map((repo) => `${repo.root}:${repo.baseSha || ''}:${repo.mergeBase || ''}`)
    .join('|');
  const headKey = repositories
    .map((repo) => `${repo.root}:${repo.branch || ''}:${repo.headSha || ''}`)
    .join('|');
  return {
    spaceId,
    scopeId,
    repositories,
    includeUncommitted: Boolean(options.includeUncommitted),
    includeUntracked: Boolean(options.includeUntracked),
    worktreeFingerprint: '',
    changedFiles: repositories.reduce((sum, repo) => sum + repo.changedFiles, 0),
    headKey,
    baseKey,
  };
}
