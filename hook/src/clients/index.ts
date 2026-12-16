// 创建时间：2026-12-16
// 创建者：pj
// 作用：维护客户端适配器注册表，供 CLI、安装器和事件标准化层按客户端标识查找对应实现。

import type { Client } from '../types';
import { codexAdapter } from './codex';
import { qoderAdapter } from './qoder';
import type { ClientAdapter } from './types';

const adapters: Record<Client, ClientAdapter> = {
  codex: codexAdapter,
  qoder: qoderAdapter,
};

// 返回当前注册的全部客户端标识，供 CLI 帮助与参数解析使用。
export function listClientIds(): Client[] {
  return Object.keys(adapters) as Client[];
}

// 判断字符串是否为已注册客户端标识，输入为命令行传入的客户端名称。
export function isClientId(value: string): value is Client {
  return Object.prototype.hasOwnProperty.call(adapters, value);
}

// 按客户端标识获取对应适配器，输入为已校验的客户端标识。
export function getClientAdapter(client: Client): ClientAdapter {
  return adapters[client];
}
