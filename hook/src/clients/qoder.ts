// 创建时间：2026-12-16
// 创建者：pj
// 作用：实现 Qoder 客户端的 Hook 事件标准化、静默输出协议和项目级配置安装规则。

import path from 'node:path';
import type { NormalizedInput } from '../types';
import {
  firstText,
  firstTextArray,
  KNOWN_HOOK_EVENTS,
  MANAGED_MARKER,
  managedCommandArguments,
} from './common';
import type { ClientAdapter, JsonObject } from './types';

// 从 Qoder 原始事件读取事件名称，兼容多种事件名称字段并回落到 Unknown。
function qoderEventName(raw: JsonObject): string {
  const value = firstText(raw, ['hook_event_name', 'event_name', 'eventName']);
  return value?.trim() || 'Unknown';
}

// 将 Qoder 原始事件转换为标准化输入，只保留白名单字段并按事件裁剪负载。
function normalizeQoderEvent(raw: JsonObject): NormalizedInput {
  const hookEvent = qoderEventName(raw);
  const prompt = firstText(raw, ['prompt', 'user_prompt']);
  const reply = firstText(raw, ['last_assistant_message', 'lastAssistantMessage']);
  return {
    client: 'qoder',
    hookEvent,
    sessionId: firstText(raw, ['session_id', 'sessionId']),
    turnId: firstText(raw, ['turn_id', 'request_id', 'turnId']),
    cwd: firstText(raw, ['cwd', 'working_directory']),
    workspaceDirectories: firstTextArray(raw, ['workspace_dirs', 'workspaceDirs']),
    sessionStartReason: hookEvent === 'SessionStart'
      ? firstText(raw, ['source', 'reason', 'session_start_reason'])
      : null,
    userPrompt: hookEvent === 'UserPromptSubmit' ? prompt : null,
    lastAssistantMessage: hookEvent === 'Stop' ? reply : null,
    clientVersion: firstText(raw, ['client_version', 'qoder_version']),
  };
}

export const qoderAdapter: ClientAdapter = {
  id: 'qoder',
  displayName: 'Qoder',
  configEvents: KNOWN_HOOK_EVENTS,
  normalize: normalizeQoderEvent,
  getNoopResponse: () => '',
  defaultConfigPath: (projectDirectory) => path.join(projectDirectory, '.qoder', 'settings.local.json'),
  createHookEntry: (hookPath, captureDirectory) => ({
    type: 'command',
    command: hookPath,
    args: managedCommandArguments('qoder', captureDirectory),
    timeout: 60,
  }),
  isManagedHookEntry: (value) => (
    value !== null
    && typeof value === 'object'
    && !Array.isArray(value)
    && (value as JsonObject).type === 'command'
    && Array.isArray((value as JsonObject).args)
    && ((value as JsonObject).args as unknown[]).includes(MANAGED_MARKER)
  ),
};
