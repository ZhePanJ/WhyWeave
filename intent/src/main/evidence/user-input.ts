// 创建时间：2026-12-18
// 创建者：pj
// 作用：基于原始 Hook 事件与分支关联结果，为每个 UserPromptSubmit 生成独立用户输入证据块。

import { createHash } from 'node:crypto';
import { chunkText } from '../evidence/text-chunker';
import type { RawCaptureEvent } from '../capture/event-reader';
import type { AssociatedEvent } from '../capture/association';

// 输入已关联事件，筛选 UserPromptSubmit，按会话时间排序计算轮次并为每轮生成分段证据块。
export function collectUserInputEvidence(items: AssociatedEvent[]): WhyWeaveIntent.EvidenceChunk[] {
  const prompts = items.filter((item) => item.event.hookEvent === 'UserPromptSubmit' && (item.event.userPrompt || '').trim());
  const bySession = new Map<string, AssociatedEvent[]>();
  for (const item of prompts) {
    const key = item.event.sessionId || `event:${item.event.eventId}`;
    const list = bySession.get(key) || [];
    list.push(item);
    bySession.set(key, list);
  }
  const chunks: WhyWeaveIntent.EvidenceChunk[] = [];
  for (const [sessionKey, list] of bySession) {
    list.sort((a, b) => {
      const byTime = a.event.capturedAt.localeCompare(b.event.capturedAt);
      return byTime !== 0 ? byTime : a.event.eventId.localeCompare(b.event.eventId);
    });
    list.forEach((item, index) => {
      const roundIndex = index + 1;
      const segments = chunkText(item.event.userPrompt || '', 1800);
      segments.forEach((segment) => {
        chunks.push(buildUserInputChunk(item, sessionKey, roundIndex, segment, segments.length));
      });
    });
  }
  return chunks.sort((a, b) => {
    const byRound = (a.roundIndex || 0) - (b.roundIndex || 0);
    return byRound !== 0 ? byRound : a.id.localeCompare(b.id);
  });
}

// 输入关联事件、会话键、轮次和文本分段，构造带事件/会话/轮次定位的独立证据块。
function buildUserInputChunk(
  item: AssociatedEvent,
  sessionKey: string,
  roundIndex: number,
  segment: ReturnType<typeof chunkText>[number],
  segmentCount: number,
): WhyWeaveIntent.EvidenceChunk {
  const id = `ev-input-${createHash('sha256')
    .update(`${item.event.eventId}|${segment.index}|${segment.contentHash}`)
    .digest('hex')
    .slice(0, 16)}`;
  return {
    id,
    type: 'user_input',
    sourceId: `event:${item.event.eventId}`,
    title: `第 ${roundIndex} 轮用户输入`,
    headingPath: undefined,
    repoRoot: item.repoRoot,
    eventId: item.event.eventId,
    sessionId: item.event.sessionId || sessionKey,
    turnId: item.event.turnId || undefined,
    roundIndex,
    association: item.association,
    content: segment.content,
    contentHash: segment.contentHash,
    metadata: {
      client: item.event.client,
      capturedAt: item.event.capturedAt,
      sourceHash: item.event.sourceHash,
      segmentIndex: segment.index,
      segmentCount,
      originalLength: (item.event.userPrompt || '').length,
      excludedUserInputId: item.event.eventId,
    },
  };
}

// 输入原始事件与轮次信息，构造函数签名占位（未使用，保留给类型检查）。
export function isUserPromptEvent(event: RawCaptureEvent): boolean {
  return event.hookEvent === 'UserPromptSubmit' && Boolean((event.userPrompt || '').trim());
}
