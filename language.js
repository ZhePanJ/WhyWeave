// 创建时间：2026-12-17
// 创建者：pj
// 作用：解析默认语言规则并持久化用户的界面语言偏好，供主进程在启动时决定界面语言。

const fsPromises = require('node:fs/promises');
const path = require('node:path');

const LANGUAGE_STATE_VERSION = 1;
const LANGUAGE_STATE_FILE = 'language.json';
const SUPPORTED_LANGUAGES = ['zh', 'en'];
const LANGUAGE_PREFERENCES = ['system', 'zh', 'en'];
const DEFAULT_LANGUAGE = 'en';

function createEmptyLanguageState() {
  return { version: LANGUAGE_STATE_VERSION, preference: 'system' };
}

function getLanguageStatePath(userDataDirectory) {
  return path.join(userDataDirectory, LANGUAGE_STATE_FILE);
}

function normalizeLanguage(value) {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toLowerCase();
  if (normalized.startsWith('zh')) return 'zh';
  if (normalized === 'en' || normalized.startsWith('en-') || normalized.startsWith('en_')) return 'en';
  return null;
}

function normalizeLanguagePreference(value) {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toLowerCase();
  if (LANGUAGE_PREFERENCES.includes(normalized)) return normalized;
  return normalizeLanguage(normalized);
}

// 根据操作系统语言列表解析默认语言：首个有效语言以 zh 开头时使用中文，其余情况默认英文。
// 输入：locales 语言字符串或语言数组；输出：'zh' 或 'en'。
function resolveDefaultLanguage(locales) {
  const list = Array.isArray(locales) ? locales : [locales];
  for (const locale of list) {
    if (typeof locale !== 'string') continue;
    const normalized = locale.trim().toLowerCase();
    if (!normalized) continue;
    return normalized.startsWith('zh') ? 'zh' : DEFAULT_LANGUAGE;
  }
  return DEFAULT_LANGUAGE;
}

// 计算实际生效语言：显式选择优先，否则回退到系统语言解析结果。
// 输入：preference 偏好值、locales 系统语言列表；输出：'zh' 或 'en'。
function resolveEffectiveLanguage(preference, locales) {
  const explicit = normalizeLanguage(preference);
  if (explicit) return explicit;
  return resolveDefaultLanguage(locales);
}

function normalizeLanguageState(raw) {
  if (!raw || typeof raw !== 'object' || raw.version !== LANGUAGE_STATE_VERSION) return null;
  const preference = normalizeLanguagePreference(raw.preference);
  if (!preference) return null;
  return { version: LANGUAGE_STATE_VERSION, preference };
}

// 读取语言偏好文件；文件缺失、损坏或字段非法时返回默认“跟随系统”状态。
// 输入：userDataDirectory 用户数据目录；输出：规范化语言状态对象。
async function readLanguageState(userDataDirectory) {
  try {
    const text = await fsPromises.readFile(getLanguageStatePath(userDataDirectory), 'utf8');
    return normalizeLanguageState(JSON.parse(text)) || createEmptyLanguageState();
  } catch {
    return createEmptyLanguageState();
  }
}

// 校验并原子保存语言偏好；拒绝不支持的偏好值且不覆盖已有文件。
// 输入：userDataDirectory 用户数据目录、payload 语言状态；输出：{ ok, state } 或 { ok: false, message }。
async function saveLanguageState(userDataDirectory, payload) {
  const normalized = normalizeLanguageState(payload);
  if (!normalized) {
    return { ok: false, message: '语言设置无效。' };
  }
  const statePath = getLanguageStatePath(userDataDirectory);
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
    return { ok: false, message: `保存语言设置失败：${error.message}` };
  }
}

module.exports = {
  LANGUAGE_STATE_VERSION,
  LANGUAGE_STATE_FILE,
  SUPPORTED_LANGUAGES,
  LANGUAGE_PREFERENCES,
  DEFAULT_LANGUAGE,
  createEmptyLanguageState,
  getLanguageStatePath,
  normalizeLanguage,
  normalizeLanguagePreference,
  resolveDefaultLanguage,
  resolveEffectiveLanguage,
  normalizeLanguageState,
  readLanguageState,
  saveLanguageState,
};
