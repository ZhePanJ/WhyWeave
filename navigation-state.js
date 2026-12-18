// 创建时间：2026-12-17
// 创建者：pj
// 作用：持久化当前打开的页面位置，包括最近空间、工作区页面、变更详情记录以及阅读器标签与滚动位置。

const fs = require('node:fs/promises');
const path = require('node:path');

const NAVIGATION_STATE_VERSION = 1;
const NAVIGATION_STATE_FILE = 'navigation-state.json';
const NAVIGATION_VIEWS = new Set(['reader', 'change', 'change-detail', 'project-diff', 'project-materials']);
const RECORD_ID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;
const MAX_SPACES = 200;
const MAX_READER_TABS = 50;
const MAX_RELATIVE_PATH_LENGTH = 4096;
const MAX_SCROLL_OFFSET = 1_000_000_000;

const saveQueues = new Map();

// 校验空间目录名仅为单段名称，避免读写状态文件时接受异常键或目录穿越内容。
// 输入：value 候选目录名；输出：布尔值。
function isSafeSpaceDirectoryName(value) {
  return typeof value === 'string'
    && value.length > 0
    && value !== '.'
    && value !== '..'
    && !/[\\/]/u.test(value);
}

// 规范化单个阅读器位置；缺少仓库索引或合法相对路径时返回 null。
// 输入：reader 原始阅读器位置；输出：规范化对象或 null。
function normalizeReaderLocation(reader) {
  if (!reader || typeof reader !== 'object' || Array.isArray(reader)) return null;
  const repositoryIndex = reader.repositoryIndex;
  if (!Number.isInteger(repositoryIndex) || repositoryIndex < 0) return null;
  const relativePath = typeof reader.relativePath === 'string' ? reader.relativePath.trim() : '';
  if (
    !relativePath
    || relativePath.length > MAX_RELATIVE_PATH_LENGTH
    || relativePath.startsWith('/')
    || relativePath.includes('\0')
    || relativePath.includes('\\')
    || relativePath.split('/').some((segment) => segment === '.' || segment === '..')
  ) {
    return null;
  }
  const normalizeScroll = (value) => {
    if (!Number.isFinite(value) || value < 0) return 0;
    return Math.min(Math.floor(value), MAX_SCROLL_OFFSET);
  };
  return {
    repositoryIndex,
    relativePath,
    scrollTop: normalizeScroll(reader.scrollTop),
    scrollLeft: normalizeScroll(reader.scrollLeft),
  };
}

// 规范化阅读器标签列表，过滤非法条目、去重并限制最大数量。
// 输入：rawTabs 原始标签数组；输出：规范化标签数组。
function normalizeReaderTabs(rawTabs) {
  if (!Array.isArray(rawTabs)) return [];
  const tabs = [];
  const seenKeys = new Set();
  for (const rawTab of rawTabs) {
    if (tabs.length >= MAX_READER_TABS) break;
    const tab = normalizeReaderLocation(rawTab);
    if (!tab) continue;
    const key = `${tab.repositoryIndex}:${tab.relativePath}`;
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    tabs.push(tab);
  }
  return tabs;
}

// 生成空的页面位置状态，用于首次启动或状态文件损坏时回退。
// 输入：无；输出：合法的空状态对象。
function createEmptyNavigationState() {
  return {
    version: NAVIGATION_STATE_VERSION,
    lastSpaceDirectoryName: null,
    spaces: {},
  };
}

// 校验并规范化页面位置状态；结构或版本非法时返回 null。
// 输入：raw 待校验状态；输出：规范化状态对象或 null。
function normalizeNavigationState(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (raw.version !== NAVIGATION_STATE_VERSION) return null;
  const rawSpaces = raw.spaces && typeof raw.spaces === 'object' && !Array.isArray(raw.spaces)
    ? raw.spaces
    : {};
  const spaces = {};
  let count = 0;
  for (const [directoryName, entry] of Object.entries(rawSpaces)) {
    if (count >= MAX_SPACES) break;
    if (!isSafeSpaceDirectoryName(directoryName)) continue;
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const view = NAVIGATION_VIEWS.has(entry.view) ? entry.view : 'reader';
    const changeRecordId = typeof entry.changeRecordId === 'string'
      && RECORD_ID_PATTERN.test(entry.changeRecordId)
      ? entry.changeRecordId
      : null;
    const activeReader = normalizeReaderLocation(entry.reader);
    let reader = null;
    if (activeReader) {
      const tabs = normalizeReaderTabs(entry.reader.tabs);
      const activeKey = `${activeReader.repositoryIndex}:${activeReader.relativePath}`;
      if (!tabs.some((tab) => `${tab.repositoryIndex}:${tab.relativePath}` === activeKey)) {
        if (tabs.length >= MAX_READER_TABS) tabs.pop();
        tabs.push(activeReader);
      }
      reader = { ...activeReader, tabs };
    }
    spaces[directoryName] = {
      view,
      changeRecordId,
      reader,
    };
    count += 1;
  }
  return {
    version: NAVIGATION_STATE_VERSION,
    lastSpaceDirectoryName: isSafeSpaceDirectoryName(raw.lastSpaceDirectoryName)
      ? raw.lastSpaceDirectoryName
      : null,
    spaces,
  };
}

function getNavigationStatePath(userDataDirectory) {
  return path.join(userDataDirectory, NAVIGATION_STATE_FILE);
}

// 读取页面位置状态；文件缺失、损坏或版本不匹配时返回空状态。
// 输入：userDataDirectory 应用数据目录；输出：规范化状态对象。
async function readNavigationState(userDataDirectory) {
  try {
    const raw = await fs.readFile(getNavigationStatePath(userDataDirectory), 'utf8');
    return normalizeNavigationState(JSON.parse(raw)) || createEmptyNavigationState();
  } catch {
    return createEmptyNavigationState();
  }
}

// 将状态以原子方式写入临时文件后重命名，避免写入中断留下半截文件。
// 输入：userDataDirectory 应用数据目录与已规范化的 state；输出：{ ok, state } 或错误信息。
async function writeNavigationStateFile(userDataDirectory, state) {
  const filePath = getNavigationStatePath(userDataDirectory);
  const temporaryPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  try {
    await fs.mkdir(userDataDirectory, { recursive: true, mode: 0o700 });
    await fs.writeFile(temporaryPath, `${JSON.stringify(state, null, 2)}\n`, { mode: 0o600 });
    await fs.rename(temporaryPath, filePath);
    return { ok: true, state };
  } catch (error) {
    await fs.rm(temporaryPath, { force: true }).catch(() => {});
    return { ok: false, message: `保存页面位置失败：${error.message}` };
  }
}

// 校验并按调用顺序串行保存页面位置状态，避免连续滚动或退出时的保存互相覆盖。
// 输入：userDataDirectory 应用数据目录与 rawState 原始状态；输出：保存结果 Promise。
function saveNavigationState(userDataDirectory, rawState) {
  const state = normalizeNavigationState(rawState);
  if (!state) {
    return Promise.resolve({ ok: false, message: '页面位置状态无效。' });
  }
  const key = path.resolve(userDataDirectory);
  const previous = saveQueues.get(key) || Promise.resolve();
  const next = previous
    .catch(() => {})
    .then(() => writeNavigationStateFile(userDataDirectory, state));
  saveQueues.set(key, next);
  return next.finally(() => {
    if (saveQueues.get(key) === next) saveQueues.delete(key);
  });
}

module.exports = {
  NAVIGATION_STATE_FILE,
  NAVIGATION_STATE_VERSION,
  createEmptyNavigationState,
  getNavigationStatePath,
  normalizeNavigationState,
  readNavigationState,
  saveNavigationState,
};
