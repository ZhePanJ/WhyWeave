// 创建时间：2026-12-18
// 创建者：pj
// 作用：按 branch_exact 与 session_linked 规则将原始 Hook 事件关联当前分支范围，丢弃无法关联的事件。

import fs from 'node:fs';
import path from 'node:path';
import { GitClient } from '../git/git-client';
import type { RawCaptureEvent } from './event-reader';

export interface AssociatedEvent {
  event: RawCaptureEvent;
  association: WhyWeaveIntent.Association;
  repoRoot: string;
  matchedRoots: string[];
}

export interface AssociationResult {
  associated: AssociatedEvent[];
  discarded: number;
  unassociated: number;
}

// 输入事件列表与当前分支范围，按精确分支/祖先与同会话 Stop 关联事件，返回证据事件与丢弃统计。
export async function associateEvents(
  events: RawCaptureEvent[],
  scope: WhyWeaveIntent.BranchScope,
): Promise<AssociationResult> {
  const repos = scope.repositories.filter((repo) => repo.root);
  const ancestorCache = new Map<string, boolean>();
  const exactMatches = new Map<string, { repoRoot: string; roots: string[] }>();

  for (const event of events) {
    const matched = await findExactMatch(event, repos, ancestorCache);
    if (matched) exactMatches.set(event.eventId, matched);
  }

  const stopKeys = new Set<string>();
  for (const event of events) {
    if (event.hookEvent !== 'Stop' && !event.assistantMessage) continue;
    if (!exactMatches.has(event.eventId)) continue;
    if (event.sessionId) stopKeys.add(`session:${event.sessionId}`);
    if (event.sessionId && event.turnId) stopKeys.add(`turn:${event.sessionId}:${event.turnId}`);
  }

  const associated: AssociatedEvent[] = [];
  let discarded = 0;
  let unassociated = 0;
  for (const event of events) {
    const exact = exactMatches.get(event.eventId);
    if (exact) {
      associated.push({ event, association: 'branch_exact', repoRoot: exact.repoRoot, matchedRoots: exact.roots });
      continue;
    }
    if (event.repositories.length > 0 && hasMatchingRoot(event, repos)) {
      // 同一仓库但分支/提交无法证明与当前分支相关，按其他分支事件丢弃。
      discarded += 1;
      continue;
    }
    const linkedKey = event.sessionId && event.turnId
      ? (stopKeys.has(`turn:${event.sessionId}:${event.turnId}`) ? `turn:${event.sessionId}:${event.turnId}` : null)
      : (event.sessionId && stopKeys.has(`session:${event.sessionId}`) ? `session:${event.sessionId}` : null);
    if (linkedKey) {
      const stopEvent = events.find((candidate) => {
        if (candidate.eventId === event.eventId) return false;
        if (!exactMatches.has(candidate.eventId)) return false;
        if (candidate.hookEvent !== 'Stop' && !candidate.assistantMessage) return false;
        return candidate.sessionId === event.sessionId
          && (linkedKey.startsWith('turn:') ? candidate.turnId === event.turnId : true);
      });
      const match = stopEvent ? exactMatches.get(stopEvent.eventId) : null;
      if (match) {
        associated.push({ event, association: 'session_linked', repoRoot: match.repoRoot, matchedRoots: match.roots });
        continue;
      }
    }
    if (event.repositories.length > 0) discarded += 1;
    else unassociated += 1;
  }
  return { associated, discarded, unassociated };
}

// 输入事件与当前仓库范围，返回 branch_exact 匹配的仓库根；分支名一致或事件 head_sha 为当前 HEAD 祖先。
async function findExactMatch(
  event: RawCaptureEvent,
  repos: WhyWeaveIntent.ScopeRepository[],
  ancestorCache: Map<string, boolean>,
): Promise<{ repoRoot: string; roots: string[] } | null> {
  const matchedRoots: string[] = [];
  for (const captureRepo of event.repositories) {
    const repo = repos.find((item) => normalizePath(item.root) === normalizePath(captureRepo.root));
    if (!repo || !repo.branch) continue;
    let matched = false;
    if (captureRepo.branch) {
      matched = captureRepo.branch === repo.branch;
    } else if (captureRepo.headSha && repo.headSha) {
      const key = `${repo.root}|${captureRepo.headSha}|${repo.headSha}`;
      let ancestor = ancestorCache.get(key);
      if (ancestor === undefined) {
        ancestor = await isAncestor(repo.root, captureRepo.headSha, repo.headSha);
        ancestorCache.set(key, ancestor);
      }
      matched = ancestor;
    }
    if (matched) matchedRoots.push(repo.root);
  }
  if (matchedRoots.length === 0) return null;
  return { repoRoot: matchedRoots[0] || '', roots: matchedRoots };
}

// 输入事件与当前仓库范围，判断事件是否至少指向当前空间内的仓库。
function hasMatchingRoot(event: RawCaptureEvent, repos: WhyWeaveIntent.ScopeRepository[]): boolean {
  return event.repositories.some((captureRepo) => {
    const root = normalizePath(captureRepo.root);
    return repos.some((repo) => normalizePath(repo.root) === root);
  });
}

// 输入仓库根与提交摘要，执行 git merge-base --is-ancestor 判断祖先关系；失败时返回 false。
async function isAncestor(repoRoot: string, ancestorSha: string, headSha: string): Promise<boolean> {
  if (!/^[0-9a-f]{4,64}$/i.test(ancestorSha) || !/^[0-9a-f]{4,64}$/i.test(headSha)) return false;
  try {
    const result = await new GitClient(repoRoot).exec(['merge-base', '--is-ancestor', ancestorSha, headSha], {
      allowFailure: true,
      timeoutMs: 5000,
    });
    return result.exitCode === 0;
  } catch {
    return false;
  }
}

// 输入路径文本，返回用于比较的规范化路径键。
export function normalizePath(value: string): string {
  let resolved = path.resolve(value.trim());
  try {
    resolved = fs.realpathSync.native(resolved);
  } catch {
    // 路径暂时不可访问时保留规范化结果用于比较。
  }
  const trimmed = resolved.length > 1 ? resolved.replace(/[\\/]+$/, '') : resolved;
  return process.platform === 'win32' ? trimmed.toLowerCase() : trimmed;
}
