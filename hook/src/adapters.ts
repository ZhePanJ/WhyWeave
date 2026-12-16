// 创建时间：2026-12-13
// 创建者：pj
// 作用：作为事件标准化入口，将客户端原始事件交给注册表中的对应适配器处理。

import { getClientAdapter } from './clients';
import { isJsonObject } from './clients/common';
import type { Client, NormalizedInput } from './types';

export { isKnownEvent, isSnapshotEvent } from './clients/common';

// 校验输入为 JSON 对象后调用对应客户端适配器的标准化方法，输入为客户端标识与原始事件值。
export async function normalizeEvent(client: Client, value: unknown): Promise<NormalizedInput> {
  if (!isJsonObject(value)) throw new Error('input_not_object');
  return getClientAdapter(client).normalize(value);
}
