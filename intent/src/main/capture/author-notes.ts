// 创建时间：2026-12-18
// 创建者：pj
// 作用：从助手最终回复中提取 whyweave_author_note 结构化作者说明。

import { createHash } from 'node:crypto';
import type { AssociatedEvent } from './association';

const AUTHOR_NOTE_HEADINGS = ['WhyWeave 作者说明', 'WhyWeave Author Note'];
const JSON_FENCE_PATTERN = /```json\s*\r?\n?([\s\S]*?)```/gi;

export interface ParsedAuthorNote {
  goal: string;
  implementationSummary: string;
  decisions: Array<{ choice: string; reason: string }>;
  raw: unknown;
}

// 输入助手消息文本，提取作者说明 JSON 并归一化字段；找不到有效说明时返回 null。
export function parseAuthorNote(message: string | null): ParsedAuthorNote | null {
  if (typeof message !== 'string' || !message.trim()) return null;
  const note = findAuthorNoteObject(message);
  if (!note) return null;
  const goal = typeof note.goal === 'string' ? note.goal.trim() : '';
  const summary = typeof note.implementation_summary === 'string' ? note.implementation_summary.trim() : '';
  if (!goal && !summary) return null;
  const decisions = Array.isArray(note.decisions)
    ? note.decisions
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .filter((item) => typeof item.choice === 'string' && item.choice.trim().length > 0)
      .slice(0, 8)
      .map((item) => ({
        choice: String(item.choice).trim(),
        reason: typeof item.reason === 'string' ? item.reason.trim() : '',
      }))
    : [];
  return { goal, implementationSummary: summary, decisions, raw: note };
}

// 查找最后一个中英文作者说明标题的位置，没有标题时返回 -1。
function findLastAuthorNoteHeadingIndex(message: string): number {
  let latest = -1;
  for (const heading of AUTHOR_NOTE_HEADINGS) {
    latest = Math.max(latest, message.lastIndexOf(heading));
  }
  return latest;
}

// 输入消息文本，优先解析标题后的 JSON 代码块，否则接受带 whyweave_author_note 标记的代码块。
function findAuthorNoteObject(message: string): Record<string, unknown> | null {
  const headingIndex = findLastAuthorNoteHeadingIndex(message);
  const hasHeading = headingIndex >= 0;
  const scope = hasHeading ? message.slice(headingIndex) : message;
  let fallback: Record<string, unknown> | null = null;
  for (const match of scope.matchAll(JSON_FENCE_PATTERN)) {
    let candidate: unknown;
    try {
      candidate = JSON.parse(match[1] || '');
    } catch {
      continue;
    }
    if (!candidate || typeof candidate !== 'object') continue;
    const note = candidate as Record<string, unknown>;
    if (note.kind === 'whyweave_author_note') return note;
    if (hasHeading && !note.kind && fallback === null) fallback = note;
  }
  return fallback;
}

// 输入解析后的作者说明，输出用于证据块的纯文本内容。
export function formatAuthorNote(note: ParsedAuthorNote): string {
  const lines: string[] = [];
  if (note.goal) lines.push(`目标：${note.goal}`);
  if (note.implementationSummary) lines.push(`实现：${note.implementationSummary}`);
  for (const decision of note.decisions) {
    lines.push(`选择：${decision.choice}${decision.reason ? `；原因：${decision.reason}` : ''}`);
  }
  return lines.join('\n');
}

// 输入已关联事件，提取助手消息中的作者说明并生成 author_note 证据块。
export function collectAuthorNoteEvidence(items: AssociatedEvent[]): WhyWeaveIntent.EvidenceChunk[] {
  const chunks: WhyWeaveIntent.EvidenceChunk[] = [];
  for (const item of items) {
    const note = parseAuthorNote(item.event.assistantMessage);
    if (!note) continue;
    const content = formatAuthorNote(note);
    if (!content) continue;
    const contentHash = createHash('sha256').update(content).digest('hex');
    chunks.push({
      id: `ev-note-${createHash('sha256').update(`${item.event.eventId}|${contentHash}`).digest('hex').slice(0, 16)}`,
      type: 'author_note',
      sourceId: `event:${item.event.eventId}`,
      title: `作者说明 · ${item.event.sessionId || item.event.eventId}`,
      repoRoot: item.repoRoot,
      eventId: item.event.eventId,
      sessionId: item.event.sessionId || undefined,
      turnId: item.event.turnId || undefined,
      association: item.association,
      content,
      contentHash,
      metadata: {
        client: item.event.client,
        capturedAt: item.event.capturedAt,
        sourceHash: item.event.sourceHash,
        excludedRecordId: item.event.eventId,
      },
    });
  }
  return chunks;
}
