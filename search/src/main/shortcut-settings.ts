// 创建时间：2026-12-18
// 创建者：pj
// 作用：校验、持久化并读取应用内快捷键配置，供设置界面和工作区搜索使用。

import fsPromises from 'node:fs/promises';
import path from 'node:path';

const SHORTCUT_STATE_VERSION = 1;
const SHORTCUT_STATE_FILE = 'shortcuts.json';
const DEFAULT_SHORTCUTS = Object.freeze({ search: 'Mod+Shift+F' });
const MODIFIER_ORDER = ['Mod', 'Ctrl', 'Alt', 'Shift'] as const;

export interface ShortcutSettings {
  search: string;
}

export interface ShortcutState {
  version: number;
  shortcuts: ShortcutSettings;
}

type ModifierToken = (typeof MODIFIER_ORDER)[number];

// 返回快捷键配置文件的完整路径。
// 输入：userDataDirectory 用户数据目录；输出：配置文件路径。
export function getShortcutSettingsPath(userDataDirectory: string): string {
  return path.join(userDataDirectory, SHORTCUT_STATE_FILE);
}

// 校验并规范化快捷键字符串：仅允许 Mod/Ctrl/Alt/Shift 加字母、数字或 F1-F12，且必须包含组合修饰键。
// 输入：value 原始快捷键字符串；输出：规范化字符串或 null。
export function normalizeAccelerator(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const tokens = value.split('+').map((token) => token.trim()).filter(Boolean);
  if (tokens.length < 2 || tokens.length > 5) return null;
  const modifiers = new Set<ModifierToken>();
  let key: string | null = null;
  for (const token of tokens) {
    const lower = token.toLowerCase();
    const matched = MODIFIER_ORDER.find((item) => item.toLowerCase() === lower);
    if (matched) {
      if (modifiers.has(matched)) return null;
      modifiers.add(matched);
      continue;
    }
    if (key !== null) return null;
    const upperKey = token.toUpperCase();
    if (!/^[A-Z0-9]$/u.test(upperKey) && !/^F([1-9]|1[0-2])$/u.test(upperKey)) return null;
    key = upperKey;
  }
  if (!key) return null;
  if (!modifiers.has('Mod') && !modifiers.has('Ctrl') && !modifiers.has('Alt')) return null;
  const orderedModifiers = MODIFIER_ORDER.filter((item) => modifiers.has(item));
  return [...orderedModifiers, key].join('+');
}

// 返回默认快捷键配置的副本，避免调用方修改常量。
// 输入：无；输出：默认快捷键对象。
export function createDefaultShortcutSettings(): ShortcutSettings {
  return { ...DEFAULT_SHORTCUTS };
}

function normalizeShortcutSettings(raw: unknown): ShortcutSettings | null {
  if (!raw || typeof raw !== 'object') return null;
  const record = raw as Record<string, unknown>;
  const search = normalizeAccelerator(record.search);
  if (!search) return null;
  return { search };
}

// 读取快捷键配置；文件缺失、损坏或字段非法时回退到默认快捷键。
// 输入：userDataDirectory 用户数据目录；输出：规范化后的快捷键配置。
export async function readShortcutSettings(userDataDirectory: string): Promise<ShortcutSettings> {
  try {
    const text = await fsPromises.readFile(getShortcutSettingsPath(userDataDirectory), 'utf8');
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object') return createDefaultShortcutSettings();
    const record = parsed as Record<string, unknown>;
    if (record.version !== SHORTCUT_STATE_VERSION) return createDefaultShortcutSettings();
    return normalizeShortcutSettings(record.shortcuts) || createDefaultShortcutSettings();
  } catch {
    return createDefaultShortcutSettings();
  }
}

// 校验并原子保存快捷键配置，失败时清理临时文件并返回错误消息。
// 输入：userDataDirectory 用户数据目录、shortcuts 快捷键配置；输出：{ ok, shortcuts } 或 { ok: false, message }。
export async function saveShortcutSettings(
  userDataDirectory: string,
  shortcuts: unknown,
): Promise<{ ok: true; shortcuts: ShortcutSettings } | { ok: false; message: string }> {
  const normalized = normalizeShortcutSettings(shortcuts);
  if (!normalized) {
    return { ok: false, message: '快捷键格式无效。' };
  }
  const state: ShortcutState = { version: SHORTCUT_STATE_VERSION, shortcuts: normalized };
  const statePath = getShortcutSettingsPath(userDataDirectory);
  const temporaryPath = `${statePath}.${process.pid}.${Date.now()}.tmp`;
  try {
    await fsPromises.mkdir(path.dirname(statePath), { recursive: true });
    await fsPromises.writeFile(temporaryPath, `${JSON.stringify(state, null, 2)}\n`, {
      encoding: 'utf8',
      mode: 0o600,
    });
    await fsPromises.rename(temporaryPath, statePath);
    return { ok: true, shortcuts: normalized };
  } catch (error) {
    try {
      await fsPromises.rm(temporaryPath, { force: true });
    } catch {
      // 清理临时文件失败不影响返回保存错误。
    }
    return { ok: false, message: `保存快捷键设置失败：${(error as Error).message}` };
  }
}

export { DEFAULT_SHORTCUTS, SHORTCUT_STATE_FILE, SHORTCUT_STATE_VERSION };
