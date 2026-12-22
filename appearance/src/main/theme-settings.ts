// 创建时间：2026-12-19
// 创建者：pj
// 作用：校验、持久化并读取界面主题偏好，支持浅色、深色与跟随系统三种模式。

import fsPromises from 'node:fs/promises';
import path from 'node:path';

export type ThemePreference = 'light' | 'dark' | 'system';
export type EffectiveTheme = 'light' | 'dark';

export interface ThemeState {
  version: 1;
  preference: ThemePreference;
}

export const THEME_STATE_VERSION = 1;
export const THEME_STATE_FILE = 'theme.json';
export const THEME_PREFERENCES: readonly ThemePreference[] = ['light', 'dark', 'system'];
export const DEFAULT_THEME_PREFERENCE: ThemePreference = 'system';

// 返回主题配置文件的完整路径。
// 输入：userDataDirectory 用户数据目录；输出：主题配置文件路径。
export function getThemeStatePath(userDataDirectory: string): string {
  return path.join(userDataDirectory, THEME_STATE_FILE);
}

// 规范化主题偏好值，仅接受 light、dark、system。
// 输入：value 原始偏好值；输出：规范化后的主题偏好或 null。
export function normalizeThemePreference(value: unknown): ThemePreference | null {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toLowerCase();
  return THEME_PREFERENCES.includes(normalized as ThemePreference)
    ? normalized as ThemePreference
    : null;
}

// 返回默认的主题状态副本，避免调用方修改共享对象。
// 输入：无；输出：默认主题状态。
export function createDefaultThemeState(): ThemeState {
  return { version: THEME_STATE_VERSION, preference: DEFAULT_THEME_PREFERENCE };
}

// 根据主题偏好与系统当前外观解析实际生效的浅色或深色主题。
// 输入：preference 主题偏好、systemTheme 系统当前外观；输出：'light' 或 'dark'。
export function resolveEffectiveTheme(preference: unknown, systemTheme: unknown): EffectiveTheme {
  const normalized = normalizeThemePreference(preference);
  if (normalized === 'light' || normalized === 'dark') return normalized;
  return systemTheme === 'dark' ? 'dark' : 'light';
}

// 校验主题状态对象；版本不匹配、字段缺失或偏好非法时返回 null。
// 输入：raw 原始状态值；输出：规范化主题状态或 null。
export function normalizeThemeState(raw: unknown): ThemeState | null {
  if (!raw || typeof raw !== 'object') return null;
  const record = raw as Record<string, unknown>;
  if (record.version !== THEME_STATE_VERSION) return null;
  const preference = normalizeThemePreference(record.preference);
  if (!preference) return null;
  return { version: THEME_STATE_VERSION, preference };
}

// 读取主题配置；文件缺失、损坏或字段非法时回退到跟随系统。
// 输入：userDataDirectory 用户数据目录；输出：规范化主题状态。
export async function readThemeState(userDataDirectory: string): Promise<ThemeState> {
  try {
    const text = await fsPromises.readFile(getThemeStatePath(userDataDirectory), 'utf8');
    return normalizeThemeState(JSON.parse(text)) || createDefaultThemeState();
  } catch {
    return createDefaultThemeState();
  }
}

// 校验并原子保存主题配置；写入失败时清理临时文件且不覆盖已有配置。
// 输入：userDataDirectory 用户数据目录、payload 主题状态；输出：{ ok, state } 或 { ok: false, message }。
export async function saveThemeState(
  userDataDirectory: string,
  payload: unknown,
): Promise<{ ok: true; state: ThemeState } | { ok: false; message: string }> {
  const normalized = normalizeThemeState(payload);
  if (!normalized) {
    return { ok: false, message: '主题设置无效。' };
  }
  const statePath = getThemeStatePath(userDataDirectory);
  const temporaryPath = `${statePath}.${process.pid}.${Date.now()}.tmp`;
  try {
    await fsPromises.mkdir(path.dirname(statePath), { recursive: true });
    await fsPromises.writeFile(temporaryPath, `${JSON.stringify(normalized, null, 2)}\n`, {
      encoding: 'utf8',
      mode: 0o600,
    });
    await fsPromises.rename(temporaryPath, statePath);
    return { ok: true, state: normalized };
  } catch (error) {
    try {
      await fsPromises.rm(temporaryPath, { force: true });
    } catch {
      // 清理临时文件失败不影响返回保存错误。
    }
    return { ok: false, message: `保存主题设置失败：${(error as Error).message}` };
  }
}
