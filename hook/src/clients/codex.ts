// 创建时间：2026-12-16
// 创建者：pj
// 作用：实现 Codex 客户端的 Hook 事件标准化、会话工作区根目录读取、JSON 输出协议和项目配置安装规则。

import { open } from 'node:fs/promises';
import path from 'node:path';
import type { NormalizedInput } from '../types';
import {
  firstText,
  firstTextArray,
  isJsonObject,
  isKnownEvent,
  KNOWN_HOOK_EVENTS,
  MANAGED_MARKER,
  managedCommandArguments,
  shellQuote,
} from './common';
import type { ClientAdapter, JsonObject } from './types';

const MAX_TRANSCRIPT_METADATA_BYTES = 1024 * 1024;
const TRANSCRIPT_READ_CHUNK_BYTES = 64 * 1024;
const MAX_TRANSCRIPT_PATH_LENGTH = 4096;

// 读取 Codex 会话 JSONL 的首行 session_meta，输入为 transcript_path，
// 限制读取字节数并在文件缺失、格式异常或非 session_meta 时返回 null。
async function readTranscriptMetadata(transcriptPath: string | null): Promise<JsonObject | null> {
  if (!transcriptPath || transcriptPath.length > MAX_TRANSCRIPT_PATH_LENGTH) return null;
  let handle: Awaited<ReturnType<typeof open>> | null = null;
  try {
    handle = await open(path.resolve(transcriptPath), 'r');
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    while (totalBytes < MAX_TRANSCRIPT_METADATA_BYTES) {
      const remaining = MAX_TRANSCRIPT_METADATA_BYTES - totalBytes;
      const buffer = Buffer.alloc(Math.min(TRANSCRIPT_READ_CHUNK_BYTES, remaining));
      const { bytesRead } = await handle.read(buffer, 0, buffer.length, null);
      if (bytesRead === 0) break;
      const data = buffer.subarray(0, bytesRead);
      const newlineIndex = data.indexOf(0x0a);
      if (newlineIndex >= 0) {
        chunks.push(data.subarray(0, newlineIndex));
        totalBytes += newlineIndex;
        break;
      }
      chunks.push(data);
      totalBytes += bytesRead;
      if (bytesRead < buffer.length) break;
    }
    if (totalBytes === 0) return null;
    const line = Buffer.concat(chunks).toString('utf8').replace(/^\uFEFF/, '').trim();
    if (!line) return null;
    const parsed: unknown = JSON.parse(line);
    if (!isJsonObject(parsed) || parsed.type !== 'session_meta') return null;
    return isJsonObject(parsed.payload) ? parsed.payload : null;
  } catch {
    return null;
  } finally {
    if (handle) await handle.close().catch(() => undefined);
  }
}

// 从 Codex 会话元数据读取 runtime_workspace_roots，输入为 transcript_path，
// 返回去重后的工作区根目录列表；读取失败时返回空数组以回落到主 cwd。
async function readTranscriptWorkspaceRoots(transcriptPath: string | null): Promise<string[]> {
  const metadata = await readTranscriptMetadata(transcriptPath);
  if (!metadata) return [];
  return [...new Set(firstTextArray(metadata, ['runtime_workspace_roots']))];
}

// 从 Codex 原始事件读取事件名称，兼容事件名称字段并回落到 Unknown。
function codexEventName(raw: JsonObject): string {
  const value = firstText(raw, ['hook_event_name', 'event_name']);
  return value?.trim() || 'Unknown';
}

// 将 Codex 原始事件转换为标准化输入，按事件读取会话元数据中的附加工作区并裁剪负载字段。
async function normalizeCodexEvent(raw: JsonObject): Promise<NormalizedInput> {
  const hookEvent = codexEventName(raw);
  const prompt = firstText(raw, ['prompt', 'user_prompt']);
  const reply = firstText(raw, ['last_assistant_message', 'lastAssistantMessage']);
  const workspaceDirectories = isKnownEvent(hookEvent)
    ? await readTranscriptWorkspaceRoots(firstText(raw, ['transcript_path']))
    : [];
  return {
    client: 'codex',
    hookEvent,
    sessionId: firstText(raw, ['session_id']),
    turnId: firstText(raw, ['turn_id', 'request_id', 'turnId']),
    cwd: firstText(raw, ['cwd']),
    workspaceDirectories,
    sessionStartReason: hookEvent === 'SessionStart'
      ? firstText(raw, ['source', 'session_start_reason'])
      : null,
    userPrompt: hookEvent === 'UserPromptSubmit' ? prompt : null,
    lastAssistantMessage: hookEvent === 'Stop' ? reply : null,
    clientVersion: firstText(raw, ['client_version', 'codex_version']),
  };
}

export const codexAdapter: ClientAdapter = {
  id: 'codex',
  displayName: 'Codex',
  configEvents: KNOWN_HOOK_EVENTS,
  normalize: normalizeCodexEvent,
  getNoopResponse: () => '{}\n',
  defaultConfigPath: (projectDirectory) => path.join(projectDirectory, '.codex', 'hooks.json'),
  createHookEntry: (hookPath, captureDirectory) => {
    const command = [hookPath, ...managedCommandArguments('codex', captureDirectory)]
      .map(shellQuote)
      .join(' ');
    return { type: 'command', command, timeout: 60 };
  },
  isManagedHookEntry: (value) => (
    value !== null
    && typeof value === 'object'
    && !Array.isArray(value)
    && (value as JsonObject).type === 'command'
    && typeof (value as JsonObject).command === 'string'
    && ((value as JsonObject).command as string).includes(MANAGED_MARKER)
  ),
};
