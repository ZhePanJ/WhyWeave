// 创建时间：2026-12-16
// 创建者：pj
// 作用：提供各客户端适配器共享的事件字段读取、标准事件判断和受管 Hook 命令参数工具。

import type { Client, KnownHookEvent } from '../types';
import type { JsonObject } from './types';

export const MANAGED_MARKER = '--whyweave-managed-by=whyweave-hook-v1';
export const KNOWN_HOOK_EVENTS: readonly KnownHookEvent[] = [
  'SessionStart',
  'UserPromptSubmit',
  'Stop',
];

// 判断值是否为普通 JSON 对象，排除 null 与数组。
export function isJsonObject(value: unknown): value is JsonObject {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

// 读取字符串字段；非字符串值会被忽略并返回 null。
export function text(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

// 按候选字段顺序读取第一个字符串值，输入为原始事件对象与候选键列表。
export function firstText(object: JsonObject, keys: string[]): string | null {
  for (const key of keys) {
    const value = text(object[key]);
    if (value !== null) return value;
  }
  return null;
}

// 按候选字段顺序读取第一个非空字符串数组，自动 trim 并过滤空白项，输入为原始事件对象与候选键列表。
export function firstTextArray(object: JsonObject, keys: string[]): string[] {
  for (const key of keys) {
    const value = object[key];
    if (!Array.isArray(value)) continue;
    const items = value
      .filter((item): item is string => typeof item === 'string')
      .map((item) => item.trim())
      .filter(Boolean);
    if (items.length > 0) return items;
  }
  return [];
}

// 判断事件是否属于已定义的标准生命周期事件。
export function isKnownEvent(event: string): event is KnownHookEvent {
  return event === 'SessionStart' || event === 'UserPromptSubmit' || event === 'Stop';
}

// 判断事件是否需要采集工作区快照。
export function isSnapshotEvent(event: string): event is 'SessionStart' | 'Stop' {
  return event === 'SessionStart' || event === 'Stop';
}

// 生成受管 Hook 调用的公共参数列表，供各客户端按自己的命令格式拼接。
export function managedCommandArguments(client: Client, captureDirectory: string): string[] {
  return ['--client', client, '--capture-dir', captureDirectory, MANAGED_MARKER];
}

// 对 shell 命令中的单个参数做跨平台引号转义，输入为原始参数文本并返回可安全拼接的片段。
export function shellQuote(value: string): string {
  if (process.platform === 'win32') {
    return `"${value.replaceAll('"', '\\"')}"`;
  }
  return `'${value.replaceAll("'", "'\\''")}'`;
}
