const { app, BrowserWindow, Menu, screen, dialog, ipcMain, nativeTheme, shell, clipboard } = require('electron');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs');
const fsPromises = require('node:fs/promises');
const path = require('node:path');
const { registerHookOnboardingIpc } = require('./hook-onboarding');
const { listSpaceChangeRecords, readCapturedChangeCode } = require('./capture-reader');
const { listRecordConfirmations, confirmRecord } = require('./record-confirmations');
const { listRecordViews, markRecordViewed } = require('./record-views');
const { getRepositoryDiffOverview, readRepositoryDiffFile } = require('./project-diff');
const { readNavigationState, saveNavigationState } = require('./navigation-state');
const {
  RECENT_SPACES_VERSION,
  MAX_RECENT_SPACES,
  readRecentSpacesState,
  saveRecentSpacesState,
  addRecentSpaceDirectoryName,
  removeRecentSpaceDirectoryName,
} = require('./recent-spaces');
const { normalizeRepositoryDescription } = require('./space-repository-metadata');
const {
  readLanguageState,
  saveLanguageState,
  normalizeLanguagePreference,
  resolveDefaultLanguage,
  resolveEffectiveLanguage,
} = require('./language');
const {
  readThemeState,
  saveThemeState,
  normalizeThemePreference,
  resolveEffectiveTheme,
} = require('./appearance/dist/main/theme-settings');
const { translate } = require('./i18n');
const {
  getInferenceState,
  generateInferenceState,
  cancelInferenceState,
} = require('./inference/service');
const {
  getInferenceSettingsState,
  saveInferenceConfig,
  selectInferenceProfile,
  deleteInferenceProfile,
  testInferenceConnection,
} = require('./inference/provider');
const { IndexService } = require('./code-index/service');
const { createIndexHandlers } = require('./code-index/ipc');
const { ReaderSpaceWatcher } = require('./reader-watcher');
const {
  registerTerminalIpc,
  disposeAllTerminals,
  hasTerminalSessions,
  hasRunningTerminalProcesses,
} = require('./terminal/service');
const { registerTerminalLaunchersIpc } = require('./terminal/launchers');
const { configureTerminalLogger, writeTerminalLog, getTerminalLogPath } = require('./terminal/logger');
const { startMainEventLoopMonitor } = require('./performance-monitor');
const { createIntentRuntime } = require('./intent/dist/main/bootstrap');
const { LegacyProviderAdapter, loadLegacyProviderModule } = require('./intent/dist/main/provider/legacy-adapter');
const { searchWorkspaceRepositories, normalizeSearchQuery } = require('./search/dist/main/repo-search');
const {
  readShortcutSettings,
  saveShortcutSettings,
  createDefaultShortcutSettings,
} = require('./search/dist/main/shortcut-settings');

app.setName('WhyWeave');

if (process.platform === 'win32') {
  // 避免窗口被 cmd/PowerShell 等遮挡时被判定为不可见而暂停绘制，切回焦点时出现卡顿。
  app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
}

const APP_ICON_PATH = path.join(__dirname, 'assets', 'icon.png');
const APP_DOCK_ICON_PATH = path.join(__dirname, 'assets', 'icon-mac.png');
const APP_VERSION = require('./package.json').version;

let currentLanguage = 'en';
let currentThemePreference = 'system';
let recentSpaceDirectoryNames = [];
let recentSpaceDisplayNames = new Map();
let recentSpacesSaveQueue = Promise.resolve();

function getSystemLocales() {
  const preferred = typeof app.getPreferredSystemLanguages === 'function'
    ? app.getPreferredSystemLanguages()
    : [];
  const locale = typeof app.getLocale === 'function' ? app.getLocale() : null;
  return [...(Array.isArray(preferred) ? preferred : []), locale].filter(Boolean);
}

function mainT(text, params) {
  return translate(text, currentLanguage, params);
}

// 根据系统语言与已保存偏好计算系统语言、规范化偏好和下一次启动的生效语言。
// 输入：preference 语言偏好；输出：{ preference, systemLanguage, nextLanguage }。
function buildLanguageInfo(preference) {
  const locales = getSystemLocales();
  const normalizedPreference = normalizeLanguagePreference(preference) || 'system';
  const systemLanguage = resolveDefaultLanguage(locales);
  const nextLanguage = resolveEffectiveLanguage(normalizedPreference, locales);
  return { preference: normalizedPreference, systemLanguage, nextLanguage };
}

// 启动时加载用户语言偏好并解析默认语言。
// 输入：无；输出：已保存的语言状态对象。
async function loadCurrentLanguage() {
  const state = await readLanguageState(app.getPath('userData'));
  const info = buildLanguageInfo(state.preference);
  currentLanguage = info.nextLanguage;
  return state;
}

// 根据主题偏好与系统外观计算设置面板和启动参数所需的主题信息。
// 输入：preference 主题偏好；输出：{ preference, effectiveTheme }。
function buildThemeInfo(preference) {
  const normalizedPreference = normalizeThemePreference(preference) || 'system';
  const systemTheme = nativeTheme.shouldUseDarkColors ? 'dark' : 'light';
  const effectiveTheme = resolveEffectiveTheme(normalizedPreference, systemTheme);
  return { preference: normalizedPreference, effectiveTheme };
}

// 启动时读取主题偏好并同步系统原生主题来源，供窗口和首屏脚本使用。
// 输入：无；输出：已保存的主题状态对象。
async function loadCurrentTheme() {
  const state = await readThemeState(app.getPath('userData'));
  currentThemePreference = state.preference;
  nativeTheme.themeSource = state.preference;
  return state;
}

// 启动时合并已保存的最近空间顺序与当前可用空间，供原生菜单展示。
// 输入：无；输出：无。
async function loadRecentSpaces() {
  const state = await readRecentSpacesState(app.getPath('userData'));
  const listing = await listProjectSpaces();
  if (!listing?.ok) {
    recentSpaceDirectoryNames = state.directoryNames;
    return;
  }
  const available = listing.spaces
    .map((space) => space.directoryName)
    .filter((directoryName) => typeof directoryName === 'string');
  recentSpaceDisplayNames = new Map(
    listing.spaces.map((space) => [space.directoryName, space.name]),
  );
  const availableSet = new Set(available);
  const recentExisting = state.directoryNames.filter((name) => availableSet.has(name));
  const recentSet = new Set(recentExisting);
  const merged = [
    ...recentExisting,
    ...available.filter((name) => !recentSet.has(name)),
  ].slice(0, MAX_RECENT_SPACES);
  recentSpaceDirectoryNames = merged;
  const changed = merged.length !== state.directoryNames.length
    || merged.some((name, index) => name !== state.directoryNames[index]);
  if (changed) await persistRecentSpaces().catch(() => {});
}

// 按调用顺序串行保存最近空间顺序，避免连续打开时写入互相覆盖。
// 输入：无；输出：保存结果 Promise。
function persistRecentSpaces() {
  const snapshot = {
    version: RECENT_SPACES_VERSION,
    directoryNames: [...recentSpaceDirectoryNames],
  };
  recentSpacesSaveQueue = recentSpacesSaveQueue
    .catch(() => {})
    .then(() => saveRecentSpacesState(app.getPath('userData'), snapshot));
  return recentSpacesSaveQueue;
}

// 记录最近打开的项目空间，变化时同步刷新原生菜单并持久化。
// 输入：directoryName 项目空间目录名；输出：完成后的 Promise。
async function rememberRecentSpace(directoryName) {
  const previous = recentSpaceDirectoryNames;
  const next = addRecentSpaceDirectoryName(
    { version: RECENT_SPACES_VERSION, directoryNames: previous },
    directoryName,
  ).directoryNames;
  const changed = next.length !== previous.length
    || next.some((item, index) => item !== previous[index]);
  if (!changed) return;
  recentSpaceDirectoryNames = next;
  installApplicationMenu();
  await persistRecentSpaces().catch(() => {});
}

// 从最近列表移除指定项目空间，变化时刷新菜单并持久化。
// 输入：directoryName 项目空间目录名；输出：完成后的 Promise。
async function forgetRecentSpace(directoryName) {
  const previous = recentSpaceDirectoryNames;
  const next = removeRecentSpaceDirectoryName(
    { version: RECENT_SPACES_VERSION, directoryNames: previous },
    directoryName,
  ).directoryNames;
  if (next.length === previous.length) return;
  recentSpaceDirectoryNames = next;
  installApplicationMenu();
  await persistRecentSpaces().catch(() => {});
}

const execFileAsync = promisify(execFile);
const SPACE_METADATA_FILE = 'space.json';

function getSpacesDirectory() {
  return path.join(app.getPath('userData'), 'spaces');
}

function validateSpaceName(value) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return { error: '请输入项目空间名称。' };
  }

  const name = value.trim();
  if (name === '.' || name === '..' || /[\u0000-\u001f<>:"/\\|?*]/u.test(name) || /[. ]$/u.test(name)) {
    return { error: '名称不能包含路径分隔符或系统不支持的字符，也不能以空格或句点结尾。' };
  }
  if (Buffer.byteLength(name, 'utf8') > 240) {
    return { error: '项目空间名称过长，请缩短名称后重试。' };
  }

  const reservedName = name.split('.')[0].trimEnd();
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/iu.test(reservedName)) {
    return { error: '这个名称是系统保留名称，请换一个名称。' };
  }

  return { name };
}

async function runGit(workingDirectory, args) {
  try {
    const { stdout } = await execFileAsync('git', ['-C', workingDirectory, ...args], {
      encoding: 'utf8',
      windowsHide: true,
    });
    return stdout.trim();
  } catch (error) {
    if (error.code === 'ENOENT' && error.path === 'git') {
      const gitError = new Error('未找到 Git。请先安装 Git，再添加本地代码仓库。');
      gitError.code = 'GIT_NOT_INSTALLED';
      throw gitError;
    }
    throw error;
  }
}

async function inspectGitRepository(selectedPath) {
  const realSelectedPath = await fsPromises.realpath(selectedPath);
  const selectedStat = await fsPromises.stat(realSelectedPath);
  if (!selectedStat.isDirectory()) {
    const error = new Error('请选择一个 Git 项目目录。');
    error.code = 'NOT_GIT_REPOSITORY';
    throw error;
  }

  let repositoryPath;
  try {
    repositoryPath = await runGit(realSelectedPath, ['rev-parse', '--show-toplevel']);
  } catch (error) {
    if (error.code === 'GIT_NOT_INSTALLED') throw error;
    const repositoryError = new Error('所选目录尚未加入 Git，请选择已初始化 Git 的项目目录。');
    repositoryError.code = 'NOT_GIT_REPOSITORY';
    throw repositoryError;
  }

  if (!repositoryPath) {
    const error = new Error('所选目录尚未加入 Git，请选择已初始化 Git 的项目目录。');
    error.code = 'NOT_GIT_REPOSITORY';
    throw error;
  }

  const realRepositoryPath = await fsPromises.realpath(repositoryPath);
  let branch = null;
  let head = null;
  try {
    branch = await runGit(realRepositoryPath, ['symbolic-ref', '--quiet', '--short', 'HEAD']) || null;
  } catch {
    // Detached HEAD repositories have no current branch name.
  }
  try {
    head = await runGit(realRepositoryPath, ['rev-parse', '--short', 'HEAD']);
  } catch {
    // An initialized repository may not have a commit yet.
  }

  return {
    path: realRepositoryPath,
    branch,
    head,
  };
}

function getRepositoryKey(repositoryPath) {
  const normalizedPath = path.resolve(repositoryPath);
  return process.platform === 'win32' ? normalizedPath.toLowerCase() : normalizedPath;
}

async function showGitValidationMessage(window, selectedPath, error) {
  const gitMissing = error.code === 'GIT_NOT_INSTALLED';
  const options = {
    type: 'warning',
    title: mainT('无法添加代码仓库'),
    message: gitMissing ? mainT('未找到 Git。') : mainT('所选目录不是 Git 项目。'),
    detail: gitMissing
      ? mainT('请先安装 Git，再添加本地代码仓库。')
      : `${translate(error.message, currentLanguage)}\n\n${mainT('请选择已初始化 Git 的项目目录。')}\n${selectedPath}`,
    buttons: [mainT('知道了')],
  };
  if (window) await dialog.showMessageBox(window, options);
  else await dialog.showMessageBox(options);
}

async function pickGitRepository(event) {
  const window = BrowserWindow.fromWebContents(event.sender);
  const options = {
    title: mainT('选择本地 Git 仓库'),
    buttonLabel: mainT('选择仓库'),
    properties: ['openDirectory'],
  };
  const selection = window
    ? await dialog.showOpenDialog(window, options)
    : await dialog.showOpenDialog(options);
  if (selection.canceled || selection.filePaths.length === 0) return { ok: false, canceled: true };

  const selectedPath = selection.filePaths[0];
  try {
    const repository = await inspectGitRepository(selectedPath);
    repository.addedAt = new Date().toISOString();
    return { ok: true, repository };
  } catch (error) {
    await showGitValidationMessage(window, selectedPath, error);
    return {
      ok: false,
      canceled: false,
      message: error.code === 'GIT_NOT_INSTALLED'
        ? mainT('未找到 Git。请先安装 Git，再添加本地代码仓库。')
        : translate(error.message || '无法读取所选目录。', currentLanguage),
    };
  }
}

/**
 * 项目加入项目空间后在后台触发各仓库索引，不阻塞空间创建响应。
 * 输入：项目空间内的仓库数组；输出：无。
 */
function scheduleRepositoryIndexing(repositories) {
  if (!Array.isArray(repositories) || repositories.length === 0) return;
  setImmediate(() => {
    let service;
    try {
      service = getIndexService();
    } catch {
      return;
    }
    for (const repository of repositories) {
      if (!repository || typeof repository.path !== 'string') continue;
      try {
        void service.startIndex(repository.path).catch(() => {});
      } catch {
        // 单个仓库无法启动索引时不影响其他仓库与项目空间使用。
      }
    }
  });
}

// 校验并规范化提交的项目仓库列表，保留已有仓库的添加时间并校验项目说明。
// 输入：selectedRepositories 提交的仓库数组，existingRepositories 现有仓库列表；输出：{ ok, repositories } 或错误信息。
async function resolveSpaceRepositories(selectedRepositories, existingRepositories = []) {
  if (!Array.isArray(selectedRepositories) || selectedRepositories.length === 0) {
    return { ok: false, message: '请至少添加一个本地 Git 仓库。' };
  }

  const existingByKey = new Map();
  for (const existing of existingRepositories) {
    if (typeof existing?.path === 'string') {
      existingByKey.set(getRepositoryKey(existing.path), existing);
    }
  }

  const repositories = [];
  const repositoryKeys = new Set();
  for (const selectedRepository of selectedRepositories) {
    if (typeof selectedRepository?.path !== 'string') {
      return { ok: false, message: '仓库信息无效，请重新添加代码仓库。' };
    }
    try {
      const repository = await inspectGitRepository(selectedRepository.path);
      const repositoryKey = getRepositoryKey(repository.path);
      if (repositoryKeys.has(repositoryKey)) {
        return { ok: false, message: '同一个代码仓库不能重复添加。' };
      }
      const existing = existingByKey.get(repositoryKey);
      const rawDescription = selectedRepository.description === undefined
        ? existing?.description
        : selectedRepository.description;
      const normalizedDescription = normalizeRepositoryDescription(rawDescription);
      if (!normalizedDescription.ok) return normalizedDescription;
      repositoryKeys.add(repositoryKey);
      repositories.push({
        ...repository,
        description: normalizedDescription.description,
        addedAt: typeof existing?.addedAt === 'string'
          ? existing.addedAt
          : (typeof selectedRepository.addedAt === 'string'
            ? selectedRepository.addedAt
            : new Date().toISOString()),
      });
    } catch (error) {
      return {
        ok: false,
        message: `无法验证仓库“${selectedRepository.path}”。请移除后重新添加。${error.message ? ` ${error.message}` : ''}`,
      };
    }
  }
  return { ok: true, repositories };
}

// 原子写入项目空间元数据文件：先写临时文件再重命名，失败时清理临时文件。
// 输入：spaceDirectory 空间目录，metadata 元数据对象；输出：元数据文件路径的 Promise。
async function writeSpaceMetadataFile(spaceDirectory, metadata) {
  const metadataPath = path.join(spaceDirectory, SPACE_METADATA_FILE);
  const temporaryPath = path.join(spaceDirectory, `.${SPACE_METADATA_FILE}.${randomUUID()}.tmp`);
  try {
    await fsPromises.writeFile(temporaryPath, `${JSON.stringify(metadata, null, 2)}\n`, {
      encoding: 'utf8',
      flag: 'wx',
      mode: 0o600,
    });
    await fsPromises.rename(temporaryPath, metadataPath);
    return metadataPath;
  } catch (error) {
    await fsPromises.rm(temporaryPath, { force: true }).catch(() => {});
    throw error;
  }
}

// 检查空间显示名称是否与其他空间的显示名或目录名冲突，忽略指定空间自身。
// 输入：name 待检查名称，directoryNameToIgnore 当前空间目录名；输出：是否可用的 Promise。
async function isSpaceNameAvailable(name, directoryNameToIgnore = null) {
  const spacesDirectory = getSpacesDirectory();
  let entries;
  try {
    entries = await fsPromises.readdir(spacesDirectory, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return true;
    throw error;
  }
  const needle = name.toLowerCase();
  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name === directoryNameToIgnore) continue;
    if (entry.name.toLowerCase() === needle) return false;
    try {
      const metadata = await readSpaceMetadata(path.join(spacesDirectory, entry.name));
      if (metadata.name.toLowerCase() === needle) return false;
    } catch {
      // 单个损坏的空间目录不影响名称可用性判断。
    }
  }
  return true;
}

// 创建项目空间：校验名称与仓库、原子写入元数据并在后台启动仓库索引。
// 输入：payload { name, repositories }；输出：{ ok, space } 或错误信息。
async function createProjectSpace(payload) {
  const validatedName = validateSpaceName(payload?.name);
  if (validatedName.error) return { ok: false, message: validatedName.error };
  const resolvedRepositories = await resolveSpaceRepositories(payload?.repositories);
  if (!resolvedRepositories.ok) return resolvedRepositories;
  const repositories = resolvedRepositories.repositories;

  const spacesDirectory = getSpacesDirectory();
  const spaceDirectory = path.join(spacesDirectory, validatedName.name);
  let createdDirectory = false;
  let metadataPath;

  try {
    await fsPromises.mkdir(spacesDirectory, { recursive: true, mode: 0o700 });
    if (!(await isSpaceNameAvailable(validatedName.name))) {
      return { ok: false, message: '已经存在同名项目空间，请换一个名称。' };
    }

    await fsPromises.mkdir(spaceDirectory, { mode: 0o700 });
    createdDirectory = true;

    const metadata = {
      version: 1,
      name: validatedName.name,
      createdAt: new Date().toISOString(),
      repositories,
    };
    metadataPath = await writeSpaceMetadataFile(spaceDirectory, metadata);
    scheduleRepositoryIndexing(repositories);

    return {
      ok: true,
      space: {
        ...metadata,
        directory: spaceDirectory,
        directoryName: validatedName.name,
        metadataPath,
      },
    };
  } catch (error) {
    if (createdDirectory) await fsPromises.rm(spaceDirectory, { recursive: true, force: true }).catch(() => {});
    if (error.code === 'EEXIST') {
      return { ok: false, message: '已经存在同名项目空间，请换一个名称。' };
    }
    return { ok: false, message: `无法保存项目空间：${error.message}` };
  }
}

// 更新项目空间显示名称、仓库列表与项目说明，内部目录名保持不变并原子写回元数据。
// 输入：payload { directoryName, name, repositories }；输出：{ ok, space } 或错误信息。
async function updateProjectSpace(payload) {
  const directoryName = payload?.directoryName;
  if (!isSafeSpaceDirectoryName(directoryName)) {
    return { ok: false, message: '项目空间名称无效。' };
  }
  const spaceDirectory = path.join(getSpacesDirectory(), directoryName);
  let existing;
  try {
    existing = await readSpaceMetadata(spaceDirectory);
  } catch (error) {
    if (error.code === 'ENOENT') return { ok: false, message: '项目空间不存在或已被移除。' };
    return { ok: false, message: `无法读取项目空间：${error.message}` };
  }

  const validatedName = validateSpaceName(payload?.name);
  if (validatedName.error) return { ok: false, message: validatedName.error };
  try {
    if (!(await isSpaceNameAvailable(validatedName.name, directoryName))) {
      return { ok: false, message: '已经存在同名项目空间，请换一个名称。' };
    }
  } catch (error) {
    return { ok: false, message: `无法读取项目空间目录：${error.message}` };
  }

  const resolvedRepositories = await resolveSpaceRepositories(payload?.repositories, existing.repositories);
  if (!resolvedRepositories.ok) return resolvedRepositories;
  const repositories = resolvedRepositories.repositories;
  const existingKeys = new Set(
    existing.repositories
      .filter((repository) => typeof repository?.path === 'string')
      .map((repository) => getRepositoryKey(repository.path)),
  );
  const addedRepositories = repositories.filter(
    (repository) => !existingKeys.has(getRepositoryKey(repository.path)),
  );
  const metadata = {
    version: 1,
    name: validatedName.name,
    createdAt: existing.createdAt,
    repositories,
  };
  let metadataPath;
  try {
    metadataPath = await writeSpaceMetadataFile(spaceDirectory, metadata);
  } catch (error) {
    return { ok: false, message: `无法保存项目空间：${error.message}` };
  }
  recentSpaceDisplayNames.set(directoryName, metadata.name);
  installApplicationMenu();
  scheduleRepositoryIndexing(addedRepositories);
  return {
    ok: true,
    space: {
      ...metadata,
      directory: spaceDirectory,
      directoryName,
      metadataPath,
    },
  };
}

async function readSpaceMetadata(spaceDirectory) {
  const metadataPath = path.join(spaceDirectory, SPACE_METADATA_FILE);
  const raw = await fsPromises.readFile(metadataPath, 'utf8');
  const metadata = JSON.parse(raw);
  if (
    metadata?.version !== 1
    || typeof metadata.name !== 'string'
    || typeof metadata.createdAt !== 'string'
    || !Array.isArray(metadata.repositories)
  ) {
    throw new Error('项目空间元数据格式无效。');
  }
  return { ...metadata, directory: spaceDirectory, metadataPath };
}

// 扫描 spaces 目录，返回可读取的项目空间，按创建时间倒序排列；坏数据目录跳过不影响整体。
async function listProjectSpaces() {
  const spacesDirectory = getSpacesDirectory();
  let entries;
  try {
    entries = await fsPromises.readdir(spacesDirectory, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return { ok: true, spaces: [] };
    return { ok: false, spaces: [], message: `无法读取项目空间目录：${error.message}` };
  }

  const spaces = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    try {
      const space = await readSpaceMetadata(path.join(spacesDirectory, entry.name));
      spaces.push({ ...space, directoryName: entry.name });
    } catch {
      // 单个空间损坏或缺少 space.json 时跳过，避免影响整体列表。
    }
  }

  spaces.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  return { ok: true, spaces };
}

// 目录名必须是单段名称且不含路径分隔符，防止操作穿越到 spaces 目录之外。
function isSafeSpaceDirectoryName(directoryName) {
  return typeof directoryName === 'string'
    && directoryName.length > 0
    && directoryName !== '.'
    && directoryName !== '..'
    && !/[\\/]/u.test(directoryName);
}

// 打开指定目录名对应的项目空间；路径校验由 isSafeSpaceDirectoryName 完成。
async function openProjectSpace(directoryName) {
  if (!isSafeSpaceDirectoryName(directoryName)) {
    return { ok: false, message: '项目空间名称无效。' };
  }

  try {
    const space = await readSpaceMetadata(path.join(getSpacesDirectory(), directoryName));
    if (recentSpaceDisplayNames.get(directoryName) !== space.name) {
      recentSpaceDisplayNames.set(directoryName, space.name);
      installApplicationMenu();
    }
    return { ok: true, space: { ...space, directoryName } };
  } catch (error) {
    return { ok: false, message: `无法打开项目空间：${error.message}` };
  }
}

const READER_MAX_FILE_BYTES = 2 * 1024 * 1024;
const READER_IGNORED_DIRECTORIES = new Set(['.git']);

// 解析空间内指定仓库的相对路径，并用 realpath 阻止路径穿越和符号链接逃逸。
async function resolveReaderTarget(spaceDirectoryName, repositoryIndex, relativePath) {
  if (!isSafeSpaceDirectoryName(spaceDirectoryName)) {
    return { ok: false, message: '项目空间名称无效。' };
  }
  if (!Number.isInteger(repositoryIndex) || repositoryIndex < 0) {
    return { ok: false, message: '代码仓库无效。' };
  }
  if (typeof relativePath !== 'string' || relativePath.includes('\0')) {
    return { ok: false, message: '文件路径无效。' };
  }

  let metadata;
  try {
    metadata = await readSpaceMetadata(path.join(getSpacesDirectory(), spaceDirectoryName));
  } catch (error) {
    return { ok: false, message: `无法读取项目空间：${error.message}` };
  }

  const repository = metadata.repositories[repositoryIndex];
  if (!repository || typeof repository.path !== 'string') {
    return { ok: false, message: '代码仓库无效。' };
  }

  const rootPath = path.resolve(repository.path);
  const targetPath = path.resolve(rootPath, relativePath);
  if (targetPath !== rootPath && !targetPath.startsWith(`${rootPath}${path.sep}`)) {
    return { ok: false, message: '路径不在代码仓库范围内。' };
  }

  try {
    const realRoot = await fsPromises.realpath(rootPath);
    const realTarget = await fsPromises.realpath(targetPath);
    if (realTarget !== realRoot && !realTarget.startsWith(`${realRoot}${path.sep}`)) {
      return { ok: false, message: '路径不在代码仓库范围内。' };
    }
    return {
      ok: true,
      rootPath: realRoot,
      targetPath: realTarget,
      relativePath: path.relative(realRoot, realTarget).split(path.sep).join('/'),
    };
  } catch (error) {
    if (error.code === 'ENOENT') return { ok: false, message: '文件或目录不存在。' };
    return { ok: false, message: `无法访问文件：${error.message}` };
  }
}

// 解析 git status --porcelain=v1 -z 输出，把 XY 状态归类供文件树着色。
function parseGitStatusOutput(output) {
  const statuses = new Map();
  const tokens = String(output || '').split('\0');
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (token.length < 4) continue;
    const code = token.slice(0, 2);
    const filePath = token.slice(3);
    if (code.includes('R') || code.includes('C')) index += 1;
    if (!filePath) continue;
    statuses.set(filePath, classifyGitStatusCode(code));
  }
  return statuses;
}

const GIT_CONFLICT_STATUS_CODES = new Set(['DD', 'AU', 'UD', 'UA', 'DU', 'AA', 'UU']);

// 把双字符 Git 状态码映射为稳定分类：冲突、未跟踪、重命名、删除、新增或修改。
function classifyGitStatusCode(code) {
  if (GIT_CONFLICT_STATUS_CODES.has(code)) return 'conflict';
  if (code === '??') return 'untracked';
  if (code.includes('R') || code.includes('C')) return 'renamed';
  if (code.includes('D')) return 'deleted';
  if (code.includes('A')) return 'added';
  if (code.includes('M') || code.includes('T')) return 'modified';
  return 'modified';
}

const GIT_STATUS_PRIORITY = ['conflict', 'deleted', 'modified', 'added', 'renamed', 'untracked'];

// 合并同一目录下多个文件的状态，按冲突、删除、修改、新增、重命名、未跟踪的优先级保留最显著状态。
function mergeGitStatuses(current, next) {
  if (!current) return next || null;
  if (!next) return current;
  return GIT_STATUS_PRIORITY.indexOf(current) <= GIT_STATUS_PRIORITY.indexOf(next)
    ? current
    : next;
}

// 根据所有变更文件路径生成各级祖先目录的状态映射，供目录名着色。
function buildDirectoryGitStatusMap(statuses) {
  const directoryStatuses = new Map();
  for (const [filePath, status] of statuses) {
    const segments = filePath.split('/');
    for (let depth = 1; depth < segments.length; depth += 1) {
      const directoryPath = segments.slice(0, depth).join('/');
      directoryStatuses.set(
        directoryPath,
        mergeGitStatuses(directoryStatuses.get(directoryPath), status),
      );
    }
  }
  return directoryStatuses;
}

// 读取仓库工作区的 Git 状态映射，Git 不可用或非仓库时返回空映射以免影响文件浏览。
async function readRepositoryGitStatus(rootPath) {
  try {
    const { stdout } = await execFileAsync('git', [
      '-C',
      rootPath,
      'status',
      '--porcelain=v1',
      '-z',
      '--untracked-files=all',
    ], {
      encoding: 'utf8',
      windowsHide: true,
      maxBuffer: 16 * 1024 * 1024,
    });
    return parseGitStatusOutput(stdout);
  } catch {
    return new Map();
  }
}

// 列出仓库内某个目录的直接子项，目录优先并按名称排序；隐藏 .git，并为文件附带 Git 状态分类。
async function listReaderDirectory(payload) {
  const resolved = await resolveReaderTarget(
    payload?.spaceDirectoryName,
    payload?.repositoryIndex,
    payload?.relativePath ?? '',
  );
  if (!resolved.ok) return resolved;

  try {
    const stat = await fsPromises.stat(resolved.targetPath);
    if (!stat.isDirectory()) return { ok: false, message: '该路径不是目录。' };

    const entries = await fsPromises.readdir(resolved.targetPath, { withFileTypes: true });
    const statuses = await readRepositoryGitStatus(resolved.rootPath);
    const directoryStatuses = buildDirectoryGitStatusMap(statuses);
    const items = [];
    for (const entry of entries) {
      if (entry.isDirectory() && READER_IGNORED_DIRECTORIES.has(entry.name)) continue;
      let type = entry.isDirectory() ? 'directory' : entry.isFile() ? 'file' : null;
      if (entry.isSymbolicLink()) {
        try {
          const linkStat = await fsPromises.stat(path.join(resolved.targetPath, entry.name));
          type = linkStat.isDirectory() ? 'directory' : linkStat.isFile() ? 'file' : null;
        } catch {
          type = null;
        }
      }
      if (!type) continue;
      const relativePath = resolved.relativePath ? `${resolved.relativePath}/${entry.name}` : entry.name;
      items.push({
        name: entry.name,
        path: relativePath,
        type,
        gitStatus: type === 'file'
          ? (statuses.get(relativePath) || null)
          : (directoryStatuses.get(relativePath) || null),
      });
    }

    items.sort((left, right) => {
      if (left.type !== right.type) return left.type === 'directory' ? -1 : 1;
      return left.name.localeCompare(right.name, 'zh-CN');
    });
    return { ok: true, entries: items, relativePath: resolved.relativePath };
  } catch (error) {
    return { ok: false, message: `无法读取目录：${error.message}` };
  }
}

// 读取仓库内的文本文件供只读查看；拒绝目录、二进制和超过上限的文件。
async function readReaderFile(payload) {
  const resolved = await resolveReaderTarget(
    payload?.spaceDirectoryName,
    payload?.repositoryIndex,
    payload?.relativePath,
  );
  if (!resolved.ok) return resolved;
  if (!resolved.relativePath) return { ok: false, message: '请选择一个文件。' };

  try {
    const stat = await fsPromises.stat(resolved.targetPath);
    if (!stat.isFile()) return { ok: false, message: '该路径不是文件。' };
    if (stat.size > READER_MAX_FILE_BYTES) {
      return { ok: false, message: '文件过大，暂不支持在阅读器中打开。' };
    }

    const buffer = await fsPromises.readFile(resolved.targetPath);
    if (buffer.includes(0)) {
      return { ok: false, message: '二进制文件无法在阅读器中打开。' };
    }
    return {
      ok: true,
      content: buffer.toString('utf8'),
      size: stat.size,
      relativePath: resolved.relativePath,
    };
  } catch (error) {
    return { ok: false, message: `无法读取文件：${error.message}` };
  }
}

// 在系统文件管理器中打开文件所在文件夹或目录本身；文件使用定位高亮展示。
// 输入：payload { spaceDirectoryName, repositoryIndex, relativePath }；输出：{ ok } 或错误信息。
async function openReaderTargetInFolder(payload) {
  const resolved = await resolveReaderTarget(
    payload?.spaceDirectoryName,
    payload?.repositoryIndex,
    payload?.relativePath ?? '',
  );
  if (!resolved.ok) return resolved;
  try {
    const stat = await fsPromises.stat(resolved.targetPath);
    if (stat.isDirectory()) {
      const error = await shell.openPath(resolved.targetPath);
      if (error) return { ok: false, message: `无法打开文件夹：${error}` };
      return { ok: true };
    }
    if (!stat.isFile()) return { ok: false, message: '该路径不是文件或目录。' };
    shell.showItemInFolder(resolved.targetPath);
    return { ok: true };
  } catch (error) {
    return { ok: false, message: `无法打开文件夹：${error.message}` };
  }
}

// 移除项目空间：先弹出原生确认框，确认后删除 spaces 下的空间目录；不触碰其中的代码仓库。
async function removeProjectSpace(event, directoryName, name) {
  if (!isSafeSpaceDirectoryName(directoryName)) {
    return { ok: false, message: '项目空间名称无效。' };
  }

  const spaceDirectory = path.join(getSpacesDirectory(), directoryName);
  try {
    const metadata = await fsPromises.lstat(spaceDirectory);
    if (!metadata.isDirectory()) {
      return { ok: false, message: '项目空间不存在或已被移除。' };
    }
  } catch (error) {
    if (error.code === 'ENOENT') return { ok: false, message: '项目空间不存在或已被移除。' };
    return { ok: false, message: `无法读取项目空间：${error.message}` };
  }

  const displayName = typeof name === 'string' && name.trim() ? name.trim() : directoryName;
  const options = {
    type: 'warning',
    title: mainT('移除项目空间'),
    message: mainT('移除项目空间“{0}”？', [displayName]),
    detail: mainT('只会删除 WhyWeave 在本机保存的空间信息，不会删除代码仓库中的任何文件。'),
    buttons: [mainT('移除'), mainT('取消')],
    defaultId: 1,
    cancelId: 1,
  };
  const window = BrowserWindow.fromWebContents(event.sender);
  const { response } = window
    ? await dialog.showMessageBox(window, options)
    : await dialog.showMessageBox(options);
  if (response !== 0) return { ok: false, canceled: true };

  try {
    await fsPromises.rm(spaceDirectory, { recursive: true, force: false });
    recentSpaceDisplayNames.delete(directoryName);
    await forgetRecentSpace(directoryName).catch(() => {});
    return { ok: true };
  } catch (error) {
    return { ok: false, message: `无法移除项目空间：${error.message}` };
  }
}

// 给记录附加本机确认与查看状态；未捕获作者说明的记录始终保持未确认。
function attachRecordStates(records, confirmations, views) {
  return records.map((record) => {
    const confirmation = record.status === 'author' ? confirmations.get(record.id) : null;
    const view = views.get(record.id) || null;
    return {
      ...record,
      confirmed: Boolean(confirmation),
      confirmedAt: confirmation?.confirmed_at || null,
      viewed: Boolean(view),
      viewedAt: view?.viewed_at || null,
    };
  });
}

// 读取指定项目空间在 Hook 采集目录中的编码记录，只返回与空间仓库匹配的事件，并附加确认与查看状态。
async function listSpaceChanges(directoryName) {
  if (!isSafeSpaceDirectoryName(directoryName)) {
    return { ok: false, message: '项目空间名称无效。' };
  }
  let space;
  try {
    space = await readSpaceMetadata(path.join(getSpacesDirectory(), directoryName));
  } catch (error) {
    return { ok: false, message: `无法读取项目空间：${error.message}` };
  }
  const captureDirectory = path.join(app.getPath('userData'), 'capture', 'v1');
  try {
    const listing = await listSpaceChangeRecords(captureDirectory, space);
    if (!listing?.ok) return listing;
    const [confirmations, views] = await Promise.all([
      listRecordConfirmations(app.getPath('userData')),
      listRecordViews(app.getPath('userData')),
    ]);
    return {
      ...listing,
      records: attachRecordStates(listing.records || [], confirmations, views),
    };
  } catch (error) {
    return { ok: false, message: `读取编码记录时发生错误：${error.message}` };
  }
}

// 确认指定记录的作者说明：校验记录属于当前空间且存在作者说明后写入本机确认状态。
async function confirmSpaceChangeNote(directoryName, recordId) {
  const resolved = await resolveInferenceSpace(directoryName);
  if (!resolved.ok) return resolved;
  try {
    const listing = await listSpaceChangeRecords(resolved.captureV1Directory, resolved.space);
    if (!listing?.ok) return { ok: false, message: listing?.message || '无法读取编码记录。' };
    const record = (listing.records || []).find((item) => item.id === recordId);
    if (!record) return { ok: false, message: '在当前项目空间中没有找到这条记录。' };
    if (record.status !== 'author') {
      return { ok: false, message: '这条记录没有作者自述，无法确认说明。' };
    }
    const result = await confirmRecord(app.getPath('userData'), record.id);
    if (!result.ok) return result;
    const confirmedAt = result.confirmation.confirmed_at;
    return {
      ok: true,
      confirmedAt,
      record: { ...record, confirmed: true, confirmedAt },
    };
  } catch (error) {
    return { ok: false, message: `确认说明时发生错误：${error.message}` };
  }
}

// 标记指定记录为已查看：校验记录属于当前空间后写入本机查看状态。
async function markSpaceChangeViewed(directoryName, recordId) {
  const resolved = await resolveInferenceSpace(directoryName);
  if (!resolved.ok) return resolved;
  try {
    const listing = await listSpaceChangeRecords(resolved.captureV1Directory, resolved.space);
    if (!listing?.ok) return { ok: false, message: listing?.message || '无法读取编码记录。' };
    const record = (listing.records || []).find((item) => item.id === recordId);
    if (!record) return { ok: false, message: '在当前项目空间中没有找到这条记录。' };
    const result = await markRecordViewed(app.getPath('userData'), record.id);
    if (!result.ok) return result;
    return { ok: true, recordId: record.id, viewedAt: result.view.viewed_at };
  } catch (error) {
    return { ok: false, message: `标记已查看时发生错误：${error.message}` };
  }
}

// 读取编码记录关联快照中的变更代码；限制路径长度、快照数量与行号，避免无效请求。
async function readChangeCode(request) {
  const filePath = typeof request?.path === 'string' ? request.path.trim() : '';
  if (!filePath || filePath.length > 1024) {
    return { ok: false, message: '代码路径无效。' };
  }
  const snapshotRefs = Array.isArray(request?.snapshotRefs)
    ? request.snapshotRefs.slice(0, 10)
    : [];
  const repositoryRoots = Array.isArray(request?.repositoryRoots)
    ? request.repositoryRoots.filter((root) => typeof root === 'string')
    : [];
  const lineStart = Number.isInteger(request?.lineStart) && request.lineStart > 0
    ? request.lineStart
    : null;
  const lineEnd = Number.isInteger(request?.lineEnd) && request.lineEnd > 0
    ? request.lineEnd
    : null;
  const captureDirectory = path.join(app.getPath('userData'), 'capture', 'v1');
  try {
    return await readCapturedChangeCode(
      captureDirectory,
      snapshotRefs,
      filePath,
      lineStart,
      lineEnd,
      repositoryRoots,
    );
  } catch (error) {
    return { ok: false, message: `读取变更代码时发生错误：${error.message}` };
  }
}

// 解析推断请求对应的项目空间与采集目录；目录名非法或空间元数据不可读时返回错误。
async function resolveInferenceSpace(directoryName) {
  if (!isSafeSpaceDirectoryName(directoryName)) {
    return { ok: false, message: '项目空间名称无效。' };
  }
  try {
    const space = await readSpaceMetadata(path.join(getSpacesDirectory(), directoryName));
    return {
      ok: true,
      space,
      captureV1Directory: path.join(app.getPath('userData'), 'capture', 'v1'),
    };
  } catch (error) {
    return { ok: false, message: `无法读取项目空间：${error.message}` };
  }
}

// 解析项目空间内指定仓库的路径，供项目级分支差异接口使用。
async function resolveProjectDiffRepository(directoryName, repositoryIndex) {
  if (!isSafeSpaceDirectoryName(directoryName)) {
    return { ok: false, message: '项目空间名称无效。' };
  }
  if (!Number.isInteger(repositoryIndex) || repositoryIndex < 0) {
    return { ok: false, message: '代码仓库无效。' };
  }
  let space;
  try {
    space = await readSpaceMetadata(path.join(getSpacesDirectory(), directoryName));
  } catch (error) {
    return { ok: false, message: `无法读取项目空间：${error.message}` };
  }
  const repository = space.repositories[repositoryIndex];
  if (!repository || typeof repository.path !== 'string' || !repository.path.trim()) {
    return { ok: false, message: '代码仓库无效。' };
  }
  return { ok: true, repositoryPath: repository.path };
}

// 获取项目空间仓库当前分支与目标本地分支的差异文件列表。
async function getSpaceProjectDiff(payload) {
  const resolved = await resolveProjectDiffRepository(
    payload?.spaceDirectoryName,
    payload?.repositoryIndex,
  );
  if (!resolved.ok) return resolved;
  try {
    return await getRepositoryDiffOverview(resolved.repositoryPath, payload?.targetBranch ?? null);
  } catch (error) {
    return { ok: false, message: `读取分支差异时发生错误：${error.message}` };
  }
}

// 读取差异文件的当前分支与目标分支内容，供左右对比展示。
async function getSpaceProjectDiffFile(payload) {
  const resolved = await resolveProjectDiffRepository(
    payload?.spaceDirectoryName,
    payload?.repositoryIndex,
  );
  if (!resolved.ok) return resolved;
  try {
    return await readRepositoryDiffFile(
      resolved.repositoryPath,
      payload?.targetBranch,
      payload?.filePath,
    );
  } catch (error) {
    return { ok: false, message: `读取文件差异时发生错误：${error.message}` };
  }
}

function notifyInferenceUpdate(update) {
  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.isDestroyed()) window.webContents.send('inferences:updated', update);
  }
}

ipcMain.handle('inferences:get', async (_event, payload) => {
  const resolved = await resolveInferenceSpace(payload?.directoryName);
  if (!resolved.ok) return resolved;
  return getInferenceState({
    captureV1Directory: resolved.captureV1Directory,
    space: resolved.space,
    recordId: payload?.recordId,
    userDataDirectory: app.getPath('userData'),
  });
});

ipcMain.handle('inferences:generate', async (_event, payload) => {
  const resolved = await resolveInferenceSpace(payload?.directoryName);
  if (!resolved.ok) return resolved;
  return generateInferenceState({
    captureV1Directory: resolved.captureV1Directory,
    space: resolved.space,
    recordId: payload?.recordId,
    userDataDirectory: app.getPath('userData'),
    force: payload?.force === true,
    notify: notifyInferenceUpdate,
  });
});

ipcMain.handle('inferences:cancel', (_event, payload) => (
  cancelInferenceState(payload?.recordId)
));

ipcMain.handle('inferences:config:get', async () => {
  const state = await getInferenceSettingsState(app.getPath('userData'));
  return { ok: true, ...state };
});

ipcMain.handle('inferences:config:save', async (_event, payload) => (
  saveInferenceConfig(app.getPath('userData'), payload || {})
));

ipcMain.handle('inferences:config:select', async (_event, payload) => (
  selectInferenceProfile(app.getPath('userData'), payload?.profileId)
));

ipcMain.handle('inferences:config:delete', async (_event, payload) => (
  deleteInferenceProfile(app.getPath('userData'), payload?.profileId)
));

ipcMain.handle('inferences:config:test', async (_event, payload) => (
  testInferenceConnection(app.getPath('userData'), payload || {})
));

let indexServiceInstance = null;
let indexEvictionTimer = null;
const INDEX_EVICTION_INTERVAL_MS = 10 * 60 * 1000;

function getIndexService() {
  if (!indexServiceInstance) {
    const appPath = app.getAppPath();
    const unpackedRoot = appPath.includes('app.asar')
      ? appPath.replace(/app\.asar(?=$|[\\/])/, 'app.asar.unpacked')
      : appPath;
    indexServiceInstance = new IndexService({
      baseDir: path.join(app.getPath('userData'), 'code-index', 'v1'),
      appPath,
      workerPath: path.join(unpackedRoot, 'code-index', 'parser', 'worker.js'),
    });
    if (!indexEvictionTimer) {
      indexEvictionTimer = setInterval(() => {
        if (indexServiceInstance && !indexServiceInstance.shuttingDown) {
          void indexServiceInstance.runEviction().catch(() => {});
        }
      }, INDEX_EVICTION_INTERVAL_MS);
      if (typeof indexEvictionTimer.unref === 'function') {
        indexEvictionTimer.unref();
      }
    }
  }
  return indexServiceInstance;
}

async function resolveSpaceRepositoryRoot(directoryName, repositoryIndex) {
  if (!isSafeSpaceDirectoryName(directoryName)) return null;
  const metadata = await readSpaceMetadata(path.join(getSpacesDirectory(), directoryName));
  const repository = metadata.repositories[repositoryIndex];
  return repository && typeof repository.path === 'string' ? repository.path : null;
}

async function resolveSpaceRoots(directoryName) {
  if (!isSafeSpaceDirectoryName(directoryName)) return null;
  try {
    const metadata = await readSpaceMetadata(path.join(getSpacesDirectory(), directoryName));
    return metadata.repositories
      .map((repository) => (repository && typeof repository.path === 'string' ? repository.path : null))
      .filter(Boolean);
  } catch {
    return null;
  }
}

let intentRuntimeInstance = null;

// 向所有窗口广播分支意图推断状态更新，供渲染进程刷新运行/完成/失败/取消状态。
function notifyIntentUpdate(update) {
  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.isDestroyed()) window.webContents.send('intent:inference:updated', update);
  }
}

// 弹出文件选择对话框，仅允许用户选择 Markdown 项目资料；取消时返回 null。
async function pickMarkdownFiles() {
  const selection = await dialog.showOpenDialog({
    title: mainT('选择 Markdown 项目资料'),
    buttonLabel: mainT('上传'),
    filters: [{ name: mainT('Markdown 文件'), extensions: ['md'] }],
    properties: ['openFile', 'multiSelections'],
  });
  if (selection.canceled) return null;
  return selection.filePaths || [];
}

// 延迟创建分支意图推断服务运行时，复用既有项目空间解析、采集目录和第三方模型配置适配器。
function getIntentRuntime() {
  if (intentRuntimeInstance) return intentRuntimeInstance;
  const userDataDirectory = app.getPath('userData');
  intentRuntimeInstance = createIntentRuntime({
    userDataDirectory,
    captureV1Directory: path.join(userDataDirectory, 'capture', 'v1'),
    resolveSpaceRoots,
    provider: new LegacyProviderAdapter(loadLegacyProviderModule(), userDataDirectory),
    notify: notifyIntentUpdate,
    ipcOptions: { pickFiles: pickMarkdownFiles },
  });
  intentRuntimeInstance.register(ipcMain);
  return intentRuntimeInstance;
}

const indexHandlers = createIndexHandlers({
  service: getIndexService,
  resolveSpaceRepository: resolveSpaceRepositoryRoot,
  resolveSpaceRoots,
});
for (const [channel, handler] of Object.entries(indexHandlers)) {
  ipcMain.handle(channel, (_event, payload) => handler(payload));
}

registerTerminalIpc({
  ipcMain,
  getSpacesDirectory,
  readSpaceMetadata,
  isSafeSpaceDirectoryName,
});

registerTerminalLaunchersIpc({
  ipcMain,
  platform: process.platform,
  getUserDataDirectory: () => app.getPath('userData'),
  getSpacesDirectory,
  isSafeSpaceDirectoryName,
});

ipcMain.handle('spaces:pick-repository', pickGitRepository);
ipcMain.handle('spaces:create', (_event, payload) => createProjectSpace(payload));
ipcMain.handle('spaces:update', (_event, payload) => updateProjectSpace(payload));
ipcMain.handle('spaces:list', async () => {
  const result = await listProjectSpaces();
  if (!result.ok) return result;
  const available = new Set(result.spaces.map((space) => space.directoryName));
  const recentDirectoryNames = recentSpaceDirectoryNames
    .filter((directoryName) => available.has(directoryName));
  return { ...result, recentDirectoryNames };
});
ipcMain.handle('spaces:open', async (_event, directoryName) => {
  const result = await openProjectSpace(directoryName);
  if (result.ok) await rememberRecentSpace(directoryName).catch(() => {});
  return result;
});
ipcMain.handle('navigation:get', async () => ({
  ok: true,
  state: await readNavigationState(app.getPath('userData')),
}));
ipcMain.on('navigation:save', (_event, payload) => {
  void saveNavigationState(app.getPath('userData'), payload).catch(() => {});
});

ipcMain.handle('settings:shortcuts:get', async () => ({
  ok: true,
  shortcuts: await readShortcutSettings(app.getPath('userData')),
  defaults: createDefaultShortcutSettings(),
}));
ipcMain.handle('settings:shortcuts:set', async (_event, payload) => {
  const current = await readShortcutSettings(app.getPath('userData'));
  const patch = payload && typeof payload === 'object' ? payload : {};
  const next = { search: Object.prototype.hasOwnProperty.call(patch, 'search') ? patch.search : current.search };
  const saved = await saveShortcutSettings(app.getPath('userData'), next);
  if (!saved.ok) return { ok: false, message: mainT(saved.message) };
  return { ok: true, shortcuts: saved.shortcuts };
});
ipcMain.handle('search:workspace', async (_event, payload) => {
  const directoryName = payload?.spaceDirectoryName;
  if (!isSafeSpaceDirectoryName(directoryName)) {
    return { ok: false, message: mainT('项目空间名称无效。') };
  }
  const query = normalizeSearchQuery(payload?.query);
  if (!query) return { ok: false, message: mainT('请输入搜索关键词。') };
  try {
    const metadata = await readSpaceMetadata(path.join(getSpacesDirectory(), directoryName));
    const repositories = metadata.repositories
      .map((repository, repositoryIndex) => ({
        repositoryIndex,
        rootPath: typeof repository?.path === 'string' ? repository.path : '',
      }))
      .filter((repository) => repository.rootPath);
    return await searchWorkspaceRepositories({ repositories, query });
  } catch (error) {
    return { ok: false, message: mainT('搜索项目空间失败：{0}', [error.message]) };
  }
});

ipcMain.handle('app:open-external', async (_event, rawUrl) => {
  if (typeof rawUrl !== 'string' || rawUrl.length > 4096) {
    return { ok: false, message: mainT('链接地址无效。') };
  }
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, message: mainT('链接地址无效。') };
  }
  if (!['http:', 'https:', 'mailto:'].includes(parsed.protocol)) {
    return { ok: false, message: mainT('不支持打开该类型的链接。') };
  }
  try {
    await shell.openExternal(parsed.toString());
    return { ok: true };
  } catch (error) {
    return { ok: false, message: mainT('打开链接失败：{0}', [error.message]) };
  }
});

ipcMain.handle('settings:theme:get', async () => {
  const state = await readThemeState(app.getPath('userData'));
  currentThemePreference = state.preference;
  return { ok: true, ...buildThemeInfo(state.preference) };
});
ipcMain.handle('settings:theme:set', async (_event, preference) => {
  const normalized = normalizeThemePreference(preference);
  if (!normalized) return { ok: false, message: mainT('主题设置无效。') };
  const saved = await saveThemeState(app.getPath('userData'), {
    version: 1,
    preference: normalized,
  });
  if (!saved.ok) return { ok: false, message: mainT('保存主题设置失败，请重试。') };
  currentThemePreference = saved.state.preference;
  nativeTheme.themeSource = saved.state.preference;
  return { ok: true, ...buildThemeInfo(saved.state.preference) };
});
ipcMain.handle('settings:language:get', async () => {
  const state = await readLanguageState(app.getPath('userData'));
  return {
    ok: true,
    currentLanguage,
    ...buildLanguageInfo(state.preference),
  };
});
ipcMain.handle('settings:language:set', async (_event, preference) => {
  const normalized = typeof preference === 'string' ? preference.trim().toLowerCase() : '';
  if (!['system', 'zh', 'en'].includes(normalized)) {
    return { ok: false, message: mainT('语言设置无效。') };
  }
  const saved = await saveLanguageState(app.getPath('userData'), { version: 1, preference: normalized });
  if (!saved.ok) return { ok: false, message: mainT('保存语言设置失败，请重试。') };
  const info = buildLanguageInfo(saved.state.preference);
  return {
    ok: true,
    currentLanguage,
    ...info,
    restartRequired: info.nextLanguage !== currentLanguage,
  };
});
ipcMain.on('app:relaunch', () => {
  app.relaunch();
  app.quit();
});
ipcMain.handle('spaces:remove', (event, payload) => (
  removeProjectSpace(event, payload?.directoryName, payload?.name)
));
let readerSpaceWatcher = null;
let readerWatchRequestToken = 0;

// 延迟创建阅读器文件监听器，把变更批量广播给所有窗口用于自动刷新文件树。
// 输入：无；输出：ReaderSpaceWatcher 实例。
function getReaderSpaceWatcher() {
  if (!readerSpaceWatcher) {
    readerSpaceWatcher = new ReaderSpaceWatcher({
      onChange: (payload) => {
        for (const window of BrowserWindow.getAllWindows()) {
          if (!window.isDestroyed()) window.webContents.send('reader:files-changed', payload);
        }
      },
    });
  }
  return readerSpaceWatcher;
}

// 校验项目空间并启动其仓库文件监听；异步读取期间若已切换空间或取消监听则放弃启动。
// 输入：payload.spaceDirectoryName 项目空间目录名；输出：Promise<{ ok, message? }>。
async function watchReaderSpace(payload) {
  const token = ++readerWatchRequestToken;
  const spaceDirectoryName = payload?.spaceDirectoryName;
  if (!isSafeSpaceDirectoryName(spaceDirectoryName)) {
    return { ok: false, message: '项目空间名称无效。' };
  }
  let metadata;
  try {
    metadata = await readSpaceMetadata(path.join(getSpacesDirectory(), spaceDirectoryName));
  } catch (error) {
    return { ok: false, message: `无法读取项目空间：${error.message}` };
  }
  if (token !== readerWatchRequestToken) return { ok: true, canceled: true };
  getReaderSpaceWatcher().start(spaceDirectoryName, metadata.repositories);
  return { ok: true };
}

// 停止阅读器文件监听并递增请求令牌，使进行中的异步启动失效。
// 输入：无；输出：{ ok: true }。
function unwatchReaderSpace() {
  readerWatchRequestToken += 1;
  getReaderSpaceWatcher().stop();
  return { ok: true };
}

ipcMain.handle('reader:list-directory', (_event, payload) => listReaderDirectory(payload));
ipcMain.handle('reader:read-file', (_event, payload) => readReaderFile(payload));
ipcMain.handle('reader:open-in-folder', (_event, payload) => openReaderTargetInFolder(payload));
ipcMain.handle('reader:watch-space', (_event, payload) => watchReaderSpace(payload));
ipcMain.handle('reader:unwatch-space', () => unwatchReaderSpace());
ipcMain.handle('app:copy-text', async (_event, text) => {
  if (typeof text !== 'string') {
    return { ok: false, message: '复制内容无效。' };
  }
  try {
    await clipboard.writeText(text);
    return { ok: true };
  } catch (error) {
    return { ok: false, message: `复制失败：${error.message}` };
  }
});
ipcMain.handle('app:info', () => ({ version: APP_VERSION }));
ipcMain.handle('app:read-clipboard-text', async () => {
  try {
    const text = await clipboard.readText();
    return { ok: true, text };
  } catch (error) {
    return { ok: false, message: `读取剪贴板失败：${error.message}` };
  }
});
ipcMain.handle('changes:list', (_event, directoryName) => listSpaceChanges(directoryName));
ipcMain.handle('changes:code', (_event, request) => readChangeCode(request));
ipcMain.handle('changes:confirm-note', (_event, payload) => (
  confirmSpaceChangeNote(payload?.directoryName, payload?.recordId)
));
ipcMain.handle('changes:mark-viewed', (_event, payload) => (
  markSpaceChangeViewed(payload?.directoryName, payload?.recordId)
));
ipcMain.handle('project-diff:overview', (_event, payload) => getSpaceProjectDiff(payload));
ipcMain.handle('project-diff:file', (_event, payload) => getSpaceProjectDiffFile(payload));

const WINDOW_STATE_VERSION = 1;
const DEFAULT_WINDOW_SIZE = { width: 1280, height: 820 };
const MIN_WINDOW_SIZE = { width: 960, height: 640 };
const WINDOW_MARGIN = 48;

let windowStateSaveTimer = null;

// 向目标窗口发送打开项目空间请求；页面仍在加载时延后到加载完成再发送。
// 输入：window 目标窗口、directoryName 项目空间目录名；输出：无。
function sendOpenSpaceRequest(window, directoryName) {
  if (window.isDestroyed()) return;
  const send = () => {
    if (!window.isDestroyed()) {
      window.webContents.send('space:open', { directoryName });
    }
  };
  if (window.webContents.isLoadingMainFrame()) {
    window.webContents.once('did-finish-load', send);
  } else {
    send();
  }
}

// 在聚焦窗口打开最近项目空间；没有窗口时新建窗口并在加载后打开。
// 输入：directoryName 项目空间目录名；输出：无。
function openSpaceInWindow(directoryName) {
  const windows = BrowserWindow.getAllWindows().filter((window) => !window.isDestroyed());
  const target = BrowserWindow.getFocusedWindow() || windows[0];
  if (target) {
    focusDockWindow(target);
    sendOpenSpaceRequest(target, directoryName);
    return;
  }
  const created = createWindow({ openWelcome: true });
  created.webContents.once('did-finish-load', () => {
    if (!created.isDestroyed()) {
      created.webContents.send('space:open', { directoryName });
    }
  });
}

// 生成“最近打开”子菜单项；没有记录时返回禁用占位项。
// 输入：无；输出：菜单项数组。
function buildRecentSpaceMenuItems() {
  if (recentSpaceDirectoryNames.length === 0) {
    return [{ label: mainT('暂无最近打开'), enabled: false }];
  }
  return recentSpaceDirectoryNames.map((directoryName) => ({
    label: recentSpaceDisplayNames.get(directoryName) || directoryName,
    click: () => openSpaceInWindow(directoryName),
  }));
}

// 构建并设置应用菜单；macOS 使用系统应用菜单样式，Windows/Linux 提供含“设置…”入口的常规菜单。
// 输入：无；输出：无（通过 Menu.setApplicationMenu 生效）。
function installApplicationMenu() {
  const openSettings = () => {
    const target = BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows()[0];
    target?.webContents.send('settings:open', {});
  };
  const openAbout = () => {
    const target = BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows()[0];
    target?.webContents.send('app:open-about', {});
  };
  const isMac = process.platform === 'darwin';
  const settingsItem = {
    label: mainT('设置…'),
    accelerator: 'CmdOrCtrl+,',
    click: () => openSettings(),
  };
  const newWindowItem = {
    label: mainT('新建窗口'),
    accelerator: 'CmdOrCtrl+N',
    click: () => createWindow({ openWelcome: true }),
  };
  const recentItem = {
    label: mainT('最近打开'),
    submenu: buildRecentSpaceMenuItems(),
  };
  const editMenu = {
    label: mainT('编辑'),
    submenu: [
      { role: 'undo', label: mainT('撤销') },
      { role: 'redo', label: mainT('重做') },
      { type: 'separator' },
      { role: 'cut', label: mainT('剪切') },
      { role: 'copy', label: mainT('复制') },
      { role: 'paste', label: mainT('粘贴') },
      { role: 'selectAll', label: mainT('全选') },
    ],
  };
  const viewMenu = {
    label: mainT('视图'),
    submenu: [
      { role: 'reload', label: mainT('重新加载') },
      { role: 'forceReload', label: mainT('强制重新加载') },
      { role: 'toggleDevTools', label: mainT('开发者工具') },
      { type: 'separator' },
      { role: 'resetZoom', label: mainT('重置缩放') },
      { role: 'zoomIn', label: mainT('放大') },
      { role: 'zoomOut', label: mainT('缩小') },
      { type: 'separator' },
      { role: 'togglefullscreen', label: mainT('切换全屏') },
    ],
  };
  const template = isMac
    ? [
      {
        label: 'WhyWeave',
        submenu: [
          { label: mainT('关于 WhyWeave'), click: () => openAbout() },
          { type: 'separator' },
          settingsItem,
          { type: 'separator' },
          { role: 'services', label: mainT('服务'), submenu: [] },
          { type: 'separator' },
          { role: 'hide', label: mainT('隐藏 WhyWeave') },
          { role: 'hideOthers', label: mainT('隐藏其他') },
          { role: 'unhide', label: mainT('全部显示') },
          { type: 'separator' },
          { role: 'quit', label: mainT('退出 WhyWeave') },
        ],
      },
      {
        label: mainT('文件'),
        submenu: [
          newWindowItem,
          recentItem,
          { type: 'separator' },
          { role: 'close', label: mainT('关闭窗口') },
        ],
      },
      editMenu,
      viewMenu,
      {
        label: mainT('窗口'),
        submenu: [
          { role: 'minimize', label: mainT('最小化') },
          { role: 'zoom', label: mainT('缩放') },
          { type: 'separator' },
          { role: 'front', label: mainT('前置全部窗口') },
        ],
      },
    ]
    : [
      {
        label: mainT('文件'),
        submenu: [
          newWindowItem,
          recentItem,
          { type: 'separator' },
          settingsItem,
          { type: 'separator' },
          { role: 'close', label: mainT('关闭窗口') },
          { role: 'quit', label: mainT('退出 WhyWeave') },
        ],
      },
      editMenu,
      viewMenu,
      {
        label: mainT('窗口'),
        submenu: [
          { role: 'minimize', label: mainT('最小化') },
          { role: 'close', label: mainT('关闭窗口') },
        ],
      },
    ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function getWindowStatePath() {
  return path.join(app.getPath('userData'), 'window-state.json');
}

function readWindowState() {
  try {
    const state = JSON.parse(fs.readFileSync(getWindowStatePath(), 'utf8'));
    const bounds = state?.bounds;
    if (
      state?.version !== WINDOW_STATE_VERSION
      || !bounds
      || !Number.isFinite(bounds.x)
      || !Number.isFinite(bounds.y)
      || !Number.isFinite(bounds.width)
      || !Number.isFinite(bounds.height)
      || bounds.width < 320
      || bounds.height < 240
    ) {
      return null;
    }
    return { bounds, maximized: state.maximized === true };
  } catch {
    return null;
  }
}

function overlapsWorkArea(bounds, workArea) {
  const visibleWidth = Math.max(
    0,
    Math.min(bounds.x + bounds.width, workArea.x + workArea.width) - Math.max(bounds.x, workArea.x),
  );
  const visibleHeight = Math.max(
    0,
    Math.min(bounds.y + bounds.height, workArea.y + workArea.height) - Math.max(bounds.y, workArea.y),
  );
  return visibleWidth >= Math.min(120, bounds.width) && visibleHeight >= Math.min(80, bounds.height);
}

function clampBoundsToDisplay(bounds, workArea) {
  const availableWidth = Math.max(320, workArea.width - WINDOW_MARGIN);
  const availableHeight = Math.max(240, workArea.height - WINDOW_MARGIN);
  const minWidth = Math.min(MIN_WINDOW_SIZE.width, availableWidth);
  const minHeight = Math.min(MIN_WINDOW_SIZE.height, availableHeight);
  const width = Math.min(availableWidth, Math.max(minWidth, bounds.width));
  const height = Math.min(availableHeight, Math.max(minHeight, bounds.height));
  const maxX = workArea.x + workArea.width - width;
  const maxY = workArea.y + workArea.height - height;

  return {
    x: Math.round(Math.min(maxX, Math.max(workArea.x, bounds.x))),
    y: Math.round(Math.min(maxY, Math.max(workArea.y, bounds.y))),
    width: Math.round(width),
    height: Math.round(height),
  };
}

function getInitialWindowState() {
  const savedState = readWindowState();
  if (savedState) {
    const display = screen.getAllDisplays().find((item) => overlapsWorkArea(savedState.bounds, item.workArea));
    if (display) {
      return {
        bounds: clampBoundsToDisplay(savedState.bounds, display.workArea),
        maximized: savedState.maximized,
        center: false,
      };
    }
  }

  const workArea = screen.getPrimaryDisplay().workArea;
  const availableWidth = Math.max(320, workArea.width - WINDOW_MARGIN);
  const availableHeight = Math.max(240, workArea.height - WINDOW_MARGIN);
  const width = Math.min(DEFAULT_WINDOW_SIZE.width, availableWidth);
  const height = Math.min(DEFAULT_WINDOW_SIZE.height, availableHeight);

  return {
    bounds: { width, height },
    maximized: false,
    center: true,
  };
}

function saveWindowState(window) {
  if (window.isDestroyed()) return;

  const bounds = window.isMaximized() ? window.getNormalBounds() : window.getBounds();
  const state = {
    version: WINDOW_STATE_VERSION,
    bounds,
    maximized: window.isMaximized(),
  };
  const statePath = getWindowStatePath();
  const temporaryPath = `${statePath}.tmp`;

  try {
    fs.mkdirSync(path.dirname(statePath), { recursive: true });
    fs.writeFileSync(temporaryPath, `${JSON.stringify(state, null, 2)}\n`, { mode: 0o600 });
    fs.renameSync(temporaryPath, statePath);
  } catch {
    try {
      fs.rmSync(temporaryPath, { force: true });
    } catch {
      // Window state is optional; persistence failures should not prevent closing.
    }
  }
}

function scheduleWindowStateSave(window) {
  if (windowStateSaveTimer) clearTimeout(windowStateSaveTimer);
  windowStateSaveTimer = setTimeout(() => {
    windowStateSaveTimer = null;
    saveWindowState(window);
  }, 250);
  windowStateSaveTimer.unref?.();
}

// 读取程序坞菜单中窗口条目的标题，缺少标题时回退为应用名或本地化窗口序号。
// 输入：window 窗口对象与 index 窗口序号；输出：菜单标签文本。
function getDockWindowLabel(window, index) {
  if (window.isDestroyed()) return '';
  const title = window.getTitle().trim();
  if (title) return title;
  return index === 0 ? 'WhyWeave' : mainT('WhyWeave 窗口 {0}', [index + 1]);
}

// 将指定窗口恢复显示并置于前台，兼容最小化窗口。
// 输入：window 目标窗口；输出：无。
function focusDockWindow(window) {
  if (window.isDestroyed()) return;
  if (window.isMinimized()) window.restore();
  window.show();
  window.focus();
}

// 重建 macOS 程序坞右键菜单，列出当前所有打开的窗口并支持点击切换。
// 输入：无；输出：无。
function updateDockMenu() {
  if (process.platform !== 'darwin' || !app.dock) return;
  const windows = BrowserWindow.getAllWindows().filter((window) => !window.isDestroyed());
  const template = [
    {
      label: mainT('新建窗口'),
      click: () => createWindow({ openWelcome: true }),
    },
  ];
  if (windows.length > 0) {
    template.push({ type: 'separator' });
    windows.forEach((window, index) => {
      template.push({
        label: getDockWindowLabel(window, index),
        click: () => focusDockWindow(window),
      });
    });
  }
  app.dock.setMenu(Menu.buildFromTemplate(template));
}

// 关闭窗口或退出应用前检测运行中的终端进程，存在时弹出确认框并返回用户是否继续。
// 输入：window 关联窗口或 null，target { title, detail } 提示文本；输出：Promise<boolean>。
async function confirmCloseRunningTerminals(window, target) {
  const sender = window && !window.isDestroyed() ? window.webContents : null;
  if (!(await hasRunningTerminalProcesses(sender))) return true;
  const options = {
    type: 'warning',
    title: target.title,
    message: mainT('终端中仍有进程正在运行。'),
    detail: target.detail,
    buttons: [mainT('仍要关闭'), mainT('取消')],
    defaultId: 1,
    cancelId: 1,
  };
  const { response } = window
    ? await dialog.showMessageBox(window, options)
    : await dialog.showMessageBox(options);
  return response === 0;
}

let quitApproved = false;
let quitPromptOpen = false;

// 创建主窗口并恢复上次窗口位置与尺寸；openWelcome 为 true 时进入启动页而非恢复上次页面。
// 输入：options.openWelcome 是否默认打开启动页；输出：新建的 BrowserWindow。
function createWindow(options = {}) {
  const openWelcome = options.openWelcome === true;
  const initialState = getInitialWindowState();
  const themeInfo = buildThemeInfo(currentThemePreference);
  const backgroundColor = themeInfo.effectiveTheme === 'dark' ? '#0e1319' : '#f7f8fa';
  const windowOptions = {
    ...initialState.bounds,
    title: '',
    icon: APP_ICON_PATH,
    backgroundColor,
    minWidth: Math.min(MIN_WINDOW_SIZE.width, initialState.bounds.width),
    minHeight: Math.min(MIN_WINDOW_SIZE.height, initialState.bounds.height),
    center: initialState.center,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.js'),
    },
  };

  let window;
  let shouldMaximize = initialState.maximized;
  try {
    window = new BrowserWindow(windowOptions);
  } catch {
    shouldMaximize = false;
    const workArea = screen.getPrimaryDisplay().workArea;
    const width = Math.min(800, Math.max(320, workArea.width - WINDOW_MARGIN));
    const height = Math.min(600, Math.max(240, workArea.height - WINDOW_MARGIN));
    window = new BrowserWindow({
      width,
      height,
      minWidth: Math.min(640, width),
      minHeight: Math.min(480, height),
      center: true,
      backgroundColor,
      webPreferences: windowOptions.webPreferences,
    });
  }

  if (shouldMaximize) window.maximize();
  let forceCloseWindow = false;
  let closePromptOpen = false;
  const saveWindowStateOnClose = () => {
    if (windowStateSaveTimer) clearTimeout(windowStateSaveTimer);
    windowStateSaveTimer = null;
    saveWindowState(window);
  };
  window.on('resize', () => scheduleWindowStateSave(window));
  window.on('move', () => scheduleWindowStateSave(window));
  window.on('maximize', () => scheduleWindowStateSave(window));
  window.on('unmaximize', () => scheduleWindowStateSave(window));
  window.on('close', (event) => {
    if (forceCloseWindow || quitApproved || !hasTerminalSessions(window.webContents)) {
      saveWindowStateOnClose();
      return;
    }
    event.preventDefault();
    if (closePromptOpen) return;
    closePromptOpen = true;
    void confirmCloseRunningTerminals(window, {
      title: mainT('关闭窗口'),
      detail: mainT('关闭窗口后，该窗口中的终端及其运行中的进程都将终止。'),
    })
      .then((confirmed) => {
        closePromptOpen = false;
        if (!confirmed || window.isDestroyed()) return;
        forceCloseWindow = true;
        window.close();
      })
      .catch(() => {
        closePromptOpen = false;
      });
  });
  window.on('page-title-updated', () => updateDockMenu());
  window.on('closed', () => updateDockMenu());

  const query = {
    lang: currentLanguage,
    theme: buildThemeInfo(currentThemePreference).effectiveTheme,
    themePreference: currentThemePreference,
  };
  if (openWelcome) query.startup = 'welcome';
  void window.loadFile(path.join(__dirname, 'index.html'), { query });
  updateDockMenu();
  return window;
}

app.whenReady().then(async () => {
  configureTerminalLogger(app.getPath('userData'));
  writeTerminalLog('main', 'app-start', {
    platform: process.platform,
    arch: process.arch,
    electron: process.versions.electron,
    appVersion: app.getVersion(),
    logPath: getTerminalLogPath(),
  });
  const eventLoopMonitor = startMainEventLoopMonitor({ writeLog: writeTerminalLog });
  app.once('before-quit', () => eventLoopMonitor.stop());
  registerHookOnboardingIpc({ getLanguage: () => currentLanguage });
  getIntentRuntime();
  await loadCurrentLanguage();
  await loadCurrentTheme();
  await loadRecentSpaces();
  const dockIconPath = process.platform === 'darwin' && fs.existsSync(APP_DOCK_ICON_PATH)
    ? APP_DOCK_ICON_PATH
    : APP_ICON_PATH;
  if (process.platform === 'darwin' && app.dock && fs.existsSync(dockIconPath)) {
    app.dock.setIcon(dockIconPath);
  }
  installApplicationMenu();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  app.quit();
});

let indexShutdownPromise = null;
app.on('before-quit', (event) => {
  if (!quitApproved) {
    if (hasTerminalSessions()) {
      event.preventDefault();
      if (quitPromptOpen) return;
      quitPromptOpen = true;
      void confirmCloseRunningTerminals(null, {
        title: mainT('退出 WhyWeave'),
        detail: mainT('退出后，所有终端及其运行中的进程都将终止。'),
      })
        .then((confirmed) => {
          quitPromptOpen = false;
          if (!confirmed) return;
          quitApproved = true;
          app.quit();
        })
        .catch(() => {
          quitPromptOpen = false;
        });
      return;
    }
    quitApproved = true;
  }
  disposeAllTerminals();
  if (readerSpaceWatcher) {
    readerSpaceWatcher.stop();
    readerSpaceWatcher = null;
  }
  if (intentRuntimeInstance) {
    intentRuntimeInstance.dispose();
    intentRuntimeInstance = null;
  }
  if (indexEvictionTimer) {
    clearInterval(indexEvictionTimer);
    indexEvictionTimer = null;
  }
  if (!indexServiceInstance) return;
  if (!indexShutdownPromise) {
    event.preventDefault();
    const service = indexServiceInstance;
    indexShutdownPromise = service.shutdown()
      .catch(() => {})
      .finally(() => {
        indexServiceInstance = null;
        app.quit();
      });
  }
});
