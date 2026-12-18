// 创建时间：2026-12-18
// 创建者：pj
// 作用：直接读取 capture/v1/events 原始 Hook 事件并做基础结构校验、仓库字段兼容与哈希。

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface CaptureRepository {
  root: string;
  branch: string | null;
  headSha: string | null;
  remoteIdentity: string | null;
}

export interface RawCaptureEvent {
  eventId: string;
  capturedAt: string;
  client: string;
  hookEvent: string;
  sessionId: string | null;
  turnId: string | null;
  cwd: string | null;
  repositories: CaptureRepository[];
  userPrompt: string | null;
  assistantMessage: string | null;
  snapshotRefs: string[];
  sourceHash: string;
}

// 输入事件目录，读取并校验所有 .json 事件，忽略损坏文件，返回按捕获时间升序排列的事件列表。
export async function readCaptureEvents(eventsDirectory: string): Promise<RawCaptureEvent[]> {
  let names: string[];
  try {
    names = await fs.promises.readdir(eventsDirectory);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
  const events: RawCaptureEvent[] = [];
  for (const name of names.filter((entry) => entry.endsWith('.json'))) {
    try {
      const raw = await fs.promises.readFile(path.join(eventsDirectory, name), 'utf8');
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const normalized = normalizeEvent(parsed, raw);
      if (normalized) events.push(normalized);
    } catch {
      // 忽略损坏或不可读的事件文件。
    }
  }
  return events.sort((a, b) => {
    const byTime = a.capturedAt.localeCompare(b.capturedAt);
    return byTime !== 0 ? byTime : a.eventId.localeCompare(b.eventId);
  });
}

// 输入原始 JSON 对象与文本，校验必要字段并兼容 schema v1/v2 仓库字段；无效时返回 null。
function normalizeEvent(event: Record<string, unknown>, raw: string): RawCaptureEvent | null {
  if (!event || typeof event !== 'object') return null;
  if (typeof event.event_id !== 'string' || !event.event_id) return null;
  const source = event.source as Record<string, unknown> | undefined;
  if (!source || typeof source.client !== 'string') return null;
  const hookEvent = typeof source.hook_event === 'string' ? source.hook_event : '';
  if (!hookEvent) return null;
  const capturedAt = typeof event.captured_at === 'string' ? event.captured_at : '';
  if (!capturedAt) return null;
  const session = (event.session || {}) as Record<string, unknown>;
  const workspace = (event.workspace || {}) as Record<string, unknown>;
  const payload = (event.payload || {}) as Record<string, unknown>;
  return {
    eventId: event.event_id,
    capturedAt,
    client: source.client,
    hookEvent,
    sessionId: typeof session.session_id === 'string' ? session.session_id : null,
    turnId: typeof session.turn_id === 'string' ? session.turn_id : null,
    cwd: typeof workspace.cwd === 'string' ? workspace.cwd : null,
    repositories: extractRepositories(event, workspace),
    userPrompt: typeof payload.user_prompt === 'string' ? payload.user_prompt : null,
    assistantMessage: typeof payload.last_assistant_message === 'string' ? payload.last_assistant_message : null,
    snapshotRefs: Array.isArray(event.snapshot_refs)
      ? event.snapshot_refs.filter((item): item is string => typeof item === 'string')
      : [],
    sourceHash: createHash('sha256').update(raw).digest('hex'),
  };
}

// 输入事件与 workspace 字段，兼容 schema v2 repositories 数组与 schema v1 单仓库字段。
function extractRepositories(event: Record<string, unknown>, workspace: Record<string, unknown>): CaptureRepository[] {
  if (Array.isArray(workspace.repositories)) {
    return workspace.repositories
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object' && typeof (item as Record<string, unknown>).root === 'string'))
      .map((item) => ({
        root: String(item.root),
        branch: typeof item.branch === 'string' ? item.branch : null,
        headSha: typeof item.head_sha === 'string' ? item.head_sha : null,
        remoteIdentity: typeof item.remote_identity === 'string' ? item.remote_identity : null,
      }));
  }
  const root = typeof workspace.repository_root === 'string'
    ? workspace.repository_root
    : typeof event.repository_root === 'string'
      ? event.repository_root
      : null;
  if (!root) return [];
  return [{
    root,
    branch: typeof event.branch === 'string' ? event.branch : (typeof workspace.branch === 'string' ? workspace.branch : null),
    headSha: typeof event.head_sha === 'string' ? event.head_sha : (typeof workspace.head_sha === 'string' ? workspace.head_sha : null),
    remoteIdentity: typeof event.remote_identity === 'string'
      ? event.remote_identity
      : (typeof workspace.remote_identity === 'string' ? workspace.remote_identity : null),
  }];
}
