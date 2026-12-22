// 创建时间：2026-12-19
// 创建者：pj
// 作用：校验、读取并原子保存最近打开的项目空间目录顺序，供原生菜单展示和跳转使用。

const fs = require('node:fs/promises');
const path = require('node:path');

const RECENT_SPACES_VERSION = 1;
const RECENT_SPACES_FILE = 'recent-spaces.json';
const MAX_RECENT_SPACES = 10;

// 校验空间目录名仅为单段名称，避免读写状态时接受异常值或目录穿越内容。
// 输入：value 候选目录名；输出：布尔值。
function isSafeSpaceDirectoryName(value) {
  return typeof value === 'string'
    && value.length > 0
    && value !== '.'
    && value !== '..'
    && !/[\\/]/u.test(value);
}

// 返回空的最近空间状态，用于首次启动或状态文件损坏时回退。
// 输入：无；输出：{ version, directoryNames } 状态对象。
function createEmptyRecentSpacesState() {
  return { version: RECENT_SPACES_VERSION, directoryNames: [] };
}

// 规范化目录名列表：过滤非法目录名、去重并限制最大条目数。
// 输入：rawDirectoryNames 原始目录名数组；输出：规范化目录名数组。
function normalizeRecentSpaceDirectoryNames(rawDirectoryNames) {
  if (!Array.isArray(rawDirectoryNames)) return [];
  const directoryNames = [];
  const seen = new Set();
  for (const value of rawDirectoryNames) {
    if (directoryNames.length >= MAX_RECENT_SPACES) break;
    if (!isSafeSpaceDirectoryName(value) || seen.has(value)) continue;
    seen.add(value);
    directoryNames.push(value);
  }
  return directoryNames;
}

// 校验并规范化最近空间状态；结构或版本非法时返回 null。
// 输入：raw 原始状态；输出：规范化状态或 null。
function normalizeRecentSpacesState(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (raw.version !== RECENT_SPACES_VERSION) return null;
  return {
    version: RECENT_SPACES_VERSION,
    directoryNames: normalizeRecentSpaceDirectoryNames(raw.directoryNames),
  };
}

function getRecentSpacesPath(userDataDirectory) {
  return path.join(userDataDirectory, RECENT_SPACES_FILE);
}

// 读取最近空间状态；文件缺失、损坏或 version 不匹配时回退为空列表。
// 输入：userDataDirectory 应用数据目录；输出：规范化状态。
async function readRecentSpacesState(userDataDirectory) {
  try {
    const raw = await fs.readFile(getRecentSpacesPath(userDataDirectory), 'utf8');
    return normalizeRecentSpacesState(JSON.parse(raw)) || createEmptyRecentSpacesState();
  } catch {
    return createEmptyRecentSpacesState();
  }
}

// 将状态原子写入临时文件后重命名，失败时清理临时文件且保留旧文件。
// 输入：userDataDirectory 应用数据目录、rawState 原始状态；输出：{ ok, state } 或错误信息。
async function saveRecentSpacesState(userDataDirectory, rawState) {
  const state = normalizeRecentSpacesState(rawState);
  if (!state) return { ok: false, message: '最近打开状态无效。' };
  const filePath = getRecentSpacesPath(userDataDirectory);
  const temporaryPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  try {
    await fs.mkdir(userDataDirectory, { recursive: true, mode: 0o700 });
    await fs.writeFile(temporaryPath, `${JSON.stringify(state, null, 2)}\n`, {
      encoding: 'utf8',
      mode: 0o600,
    });
    await fs.rename(temporaryPath, filePath);
    return { ok: true, state };
  } catch (error) {
    await fs.rm(temporaryPath, { force: true }).catch(() => {});
    return { ok: false, message: `保存最近打开状态失败：${error.message}` };
  }
}

// 将指定目录名置于最近列表首位并返回新状态；非法目录名返回原列表副本。
// 输入：state 当前状态、directoryName 空间目录名；输出：更新后的状态。
function addRecentSpaceDirectoryName(state, directoryName) {
  const current = normalizeRecentSpaceDirectoryNames(state?.directoryNames);
  if (!isSafeSpaceDirectoryName(directoryName)) {
    return { version: RECENT_SPACES_VERSION, directoryNames: current };
  }
  return {
    version: RECENT_SPACES_VERSION,
    directoryNames: normalizeRecentSpaceDirectoryNames([
      directoryName,
      ...current.filter((item) => item !== directoryName),
    ]),
  };
}

// 从最近列表移除指定目录名并返回新状态。
// 输入：state 当前状态、directoryName 待移除目录名；输出：更新后的状态。
function removeRecentSpaceDirectoryName(state, directoryName) {
  const current = normalizeRecentSpaceDirectoryNames(state?.directoryNames);
  return {
    version: RECENT_SPACES_VERSION,
    directoryNames: current.filter((item) => item !== directoryName),
  };
}

module.exports = {
  RECENT_SPACES_FILE,
  RECENT_SPACES_VERSION,
  MAX_RECENT_SPACES,
  createEmptyRecentSpacesState,
  getRecentSpacesPath,
  normalizeRecentSpacesState,
  readRecentSpacesState,
  saveRecentSpacesState,
  addRecentSpaceDirectoryName,
  removeRecentSpaceDirectoryName,
};
