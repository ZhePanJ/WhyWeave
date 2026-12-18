// 创建时间：2026-12-18
// 创建者：pj
// 作用：注册 intent:* 与项目资料 IPC 通道并做运行时参数校验，避免 renderer 传入非法路径或类型。

import type { IntentService } from './service';

interface IpcMainLike {
  handle(channel: string, listener: (event: unknown, payload: unknown) => unknown): void;
}

export interface IntentIpcOptions {
  pickFiles?: () => Promise<string[] | null>;
}

// 输入 ipcMain、服务实例与可选文件选择器，注册分支推断和项目资料相关 invoke 通道。
export function registerIntentIpc(ipcMain: IpcMainLike, service: IntentService, options: IntentIpcOptions = {}): void {
  ipcMain.handle('intent:scope:preview', (_event, payload) => service.preview(parsePreviewRequest(payload)));
  ipcMain.handle('intent:inference:get', (_event, payload) => service.getState(parsePreviewRequest(payload)));
  ipcMain.handle('intent:inference:generate', (_event, payload) => service.generate(parseGenerateRequest(payload)));
  ipcMain.handle('intent:inference:cancel', (_event, payload) => service.cancel(readSpaceId(payload)));
  ipcMain.handle('intent:inference:history', (_event, payload) => service.listHistory(parseHistoryRequest(payload)));
  ipcMain.handle('intent:materials:list', async (_event, payload) => service.listMaterials(readSpaceId(payload)));
  ipcMain.handle('intent:materials:upload', async (_event, payload) => {
    const raw = asRecord(payload);
    const spaceId = readSpaceId(payload);
    if (!spaceId) return { ok: false, message: '项目空间标识无效。' };
    let filePaths = Array.isArray(raw.filePaths)
      ? raw.filePaths.filter((item): item is string => typeof item === 'string')
      : null;
    if (!filePaths || filePaths.length === 0) {
      if (!options.pickFiles) return { ok: false, message: '未配置文件选择器。' };
      const picked = await options.pickFiles();
      if (!picked || picked.length === 0) {
        const listed = await service.listMaterials(spaceId);
        return { ok: listed.ok, materials: listed.materials, message: listed.ok ? undefined : listed.message };
      }
      filePaths = picked;
    }
    const overwrite = readBoolean(raw.overwrite);
    return service.uploadMaterials(spaceId, filePaths, { overwrite });
  });
  ipcMain.handle('intent:materials:delete', async (_event, payload) => {
    const raw = asRecord(payload);
    const spaceId = readSpaceId(payload);
    if (!spaceId) return { ok: false, message: '项目空间标识无效。' };
    const id = typeof raw.id === 'string' ? raw.id : '';
    return service.deleteMaterial(spaceId, id);
  });
}

// 输入原始 IPC payload，解析出经过类型校验的预览/状态请求；非法字段回退为安全默认值。
export function parsePreviewRequest(payload: unknown): WhyWeaveIntent.IntentPreviewRequest {
  const raw = asRecord(payload);
  const nested = asRecord(raw.options);
  const spaceId = readSpaceId(payload);
  const baseRefRaw = raw.baseRef ?? nested.baseRef;
  return {
    spaceId,
    baseRef: typeof baseRefRaw === 'string' && baseRefRaw.trim() && !/[\s\0]/.test(baseRefRaw.trim())
      ? baseRefRaw.trim().slice(0, 240)
      : undefined,
    includeUncommitted: readBoolean(raw.includeUncommitted ?? nested.includeUncommitted),
    includeUntracked: readBoolean(raw.includeUntracked ?? nested.includeUntracked),
    baseRefByRepository: readBaseRefMap(raw.baseRefByRepository ?? nested.baseRefByRepository),
    excludedUserInputIds: readStringArray(raw.excludedUserInputIds ?? nested.excludedUserInputIds),
    excludedRecordIds: readStringArray(raw.excludedRecordIds ?? nested.excludedRecordIds),
    selectedMaterialIds: readMaterialSelection(raw.selectedMaterialIds ?? nested.selectedMaterialIds),
  };
}

// 输入原始 IPC payload，解析出带确认令牌的生成请求；缺少令牌时返回空字符串交由服务拒绝。
export function parseGenerateRequest(payload: unknown): WhyWeaveIntent.IntentGenerateRequest {
  const base = parsePreviewRequest(payload);
  const raw = asRecord(payload);
  const nested = asRecord(raw.options);
  const token = raw.confirmationToken ?? nested.confirmationToken;
  return {
    ...base,
    confirmationToken: typeof token === 'string' ? token.trim().slice(0, 200) : '',
  };
}

// 输入原始 IPC payload，解析历史推断分页请求；非法分页字段交由服务归一化默认值。
export function parseHistoryRequest(payload: unknown): WhyWeaveIntent.IntentHistoryRequest {
  const raw = asRecord(payload);
  return {
    spaceId: readSpaceId(payload),
    offset: typeof raw.offset === 'number' ? raw.offset : undefined,
    limit: typeof raw.limit === 'number' ? raw.limit : undefined,
  };
}

// 输入未知值，解析并校验按仓库根指定的基线引用映射；忽略非法键值并限制条目数量。
function readBaseRefMap(value: unknown): Record<string, string> | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const entries: Array<[string, string]> = [];
  for (const [key, rawRef] of Object.entries(value as Record<string, unknown>)) {
    if (entries.length >= 50) break;
    if (typeof key !== 'string' || !key.trim() || key.length > 4096) continue;
    if (typeof rawRef !== 'string') continue;
    const ref = rawRef.trim();
    if (!ref || ref.length > 240 || ref.startsWith('-') || /[\s\0]/.test(ref)) continue;
    entries.push([key, ref]);
  }
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

// 输入 payload，读取 spaceId 或 directoryName 并返回字符串，无法读取时返回空字符串。
function readSpaceId(payload: unknown): string {
  const raw = asRecord(payload);
  const value = raw.spaceId ?? raw.directoryName;
  return typeof value === 'string' ? value : '';
}

// 输入未知值，转换为普通记录对象；非对象返回空对象。
function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

// 输入未知值，仅接受布尔值，否则返回 false。
function readBoolean(value: unknown): boolean {
  return value === true;
}

// 输入未知值，返回去重且截断的字符串数组，限制最多 200 项。
function readStringArray(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const result = value
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim().slice(0, 200));
  return result.length > 0 ? Array.from(new Set(result)).slice(0, 200) : undefined;
}

// 输入未知值，解析资料 ID 多选列表；显式空数组表示不选择任何资料，非法值返回 undefined。
function readMaterialSelection(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const result = value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter((item) => /^[0-9a-f]{20}$/.test(item));
  return Array.from(new Set(result)).slice(0, 200);
}
