// 创建时间：2026-12-16
// 创建者：pj
// 作用：定义 Hook 客户端适配器接口，统一各 AI 编程工具的标准化、协议响应和配置安装行为。

import type { Client, KnownHookEvent, NormalizedInput } from '../types';

export type JsonObject = Record<string, unknown>;

export interface ClientAdapter {
  readonly id: Client;
  readonly displayName: string;
  readonly configEvents: readonly KnownHookEvent[];
  normalize(raw: JsonObject): Promise<NormalizedInput> | NormalizedInput;
  getNoopResponse(): string;
  defaultConfigPath(projectDirectory: string): string;
  createHookEntry(hookPath: string, captureDirectory: string): JsonObject;
  isManagedHookEntry(value: unknown): boolean;
}
