// 创建时间：2026-12-19
// 创建者：pj
// 作用：持久化全局与项目空间级终端快捷命令，并通过 IPC 提供读取、保存和删除能力。

const fsPromises = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const TERMINAL_LAUNCHERS_VERSION = 1;
const TERMINAL_LAUNCHERS_FILE = 'terminal-launchers.json';
const MAX_TERMINAL_LAUNCHERS = 50;
const MAX_TERMINAL_LAUNCHER_NAME_LENGTH = 60;
const MAX_TERMINAL_LAUNCHER_SCRIPT_LENGTH = 20000;
const TERMINAL_LAUNCHER_ID_PATTERN = /^[A-Za-z0-9-]{8,64}$/;

// 判断当前平台是否支持终端快捷命令，当前仅支持 macOS 和 Linux。
// 输入：platform 平台标识；输出：布尔值。
function isTerminalLauncherSupported(platform = process.platform) {
  return platform === 'darwin' || platform === 'linux';
}

function createEmptyLaunchersState() {
  return { version: TERMINAL_LAUNCHERS_VERSION, launchers: [] };
}

// 规范化单条快捷命令的输入，校验名称与脚本长度并去除首尾空白。
// 输入：raw 原始对象；输出：{ ok, launcher } 或错误信息。
function normalizeLauncherInput(raw) {
  const name = typeof raw?.name === 'string' ? raw.name.trim() : '';
  if (!name) return { ok: false, message: '请输入终端名称。' };
  if (name.length > MAX_TERMINAL_LAUNCHER_NAME_LENGTH) {
    return { ok: false, message: '终端名称不能超过 60 个字符。' };
  }
  const script = typeof raw?.script === 'string' ? raw.script.trim() : '';
  if (!script) return { ok: false, message: '请输入 Shell 脚本。' };
  if (script.length > MAX_TERMINAL_LAUNCHER_SCRIPT_LENGTH) {
    return { ok: false, message: 'Shell 脚本不能超过 20000 个字符。' };
  }
  if (script.includes('\0')) {
    return { ok: false, message: 'Shell 脚本不能包含空字符。' };
  }
  return { ok: true, launcher: { name, script } };
}

// 校验从磁盘读取的单条快捷命令，结构不合法时返回 null。
// 输入：raw 原始记录；输出：规范化条目或 null。
function normalizeStoredLauncher(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const id = typeof raw.id === 'string' ? raw.id.trim() : '';
  if (!TERMINAL_LAUNCHER_ID_PATTERN.test(id)) return null;
  const input = normalizeLauncherInput(raw);
  if (!input.ok) return null;
  return { id, ...input.launcher };
}

// 规范化快捷命令文件状态，过滤非法、重复标识与重名条目。
// 输入：raw 原始状态；输出：规范化状态或 null。
function normalizeLaunchersState(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (raw.version !== TERMINAL_LAUNCHERS_VERSION) return null;
  const launchers = [];
  const ids = new Set();
  const names = new Set();
  for (const item of Array.isArray(raw.launchers) ? raw.launchers : []) {
    if (launchers.length >= MAX_TERMINAL_LAUNCHERS) break;
    const launcher = normalizeStoredLauncher(item);
    if (!launcher || ids.has(launcher.id)) continue;
    const nameKey = launcher.name.toLowerCase();
    if (names.has(nameKey)) continue;
    ids.add(launcher.id);
    names.add(nameKey);
    launchers.push(launcher);
  }
  return { version: TERMINAL_LAUNCHERS_VERSION, launchers };
}

// 解析快捷命令作用域对应的文件路径，拒绝非法作用域或项目空间名称。
// 输入：dependencies 依赖集合与 payload { scope, spaceDirectoryName }；输出：{ ok, filePath } 或错误信息。
function resolveLauncherFilePath(dependencies, payload) {
  const scope = payload?.scope;
  if (scope === 'global') {
    const userDataDirectory = typeof dependencies.getUserDataDirectory === 'function'
      ? dependencies.getUserDataDirectory()
      : dependencies.userDataDirectory;
    if (typeof userDataDirectory !== 'string' || !userDataDirectory) {
      return { ok: false, message: '无法访问应用数据目录，请重试。' };
    }
    return { ok: true, filePath: path.join(userDataDirectory, TERMINAL_LAUNCHERS_FILE) };
  }
  if (scope === 'space') {
    const spaceDirectoryName = payload?.spaceDirectoryName;
    if (!dependencies.isSafeSpaceDirectoryName(spaceDirectoryName)) {
      return { ok: false, message: '项目空间名称无效。' };
    }
    return {
      ok: true,
      filePath: path.join(dependencies.getSpacesDirectory(), spaceDirectoryName, TERMINAL_LAUNCHERS_FILE),
    };
  }
  return { ok: false, message: '快捷命令作用域无效。' };
}

// 读取快捷命令文件，文件缺失或内容损坏时回退为空列表。
// 输入：filePath 文件路径；输出：规范化状态。
async function readLaunchersState(filePath) {
  try {
    const raw = await fsPromises.readFile(filePath, 'utf8');
    return normalizeLaunchersState(JSON.parse(raw)) || createEmptyLaunchersState();
  } catch {
    return createEmptyLaunchersState();
  }
}

// 原子写入快捷命令文件，失败时清理临时文件并保留旧文件。
// 输入：filePath 文件路径与 state 状态；输出：{ ok } 或错误信息。
async function writeLaunchersState(filePath, state) {
  const normalized = normalizeLaunchersState(state);
  if (!normalized) return { ok: false, message: '快捷命令数据无效。' };
  const temporaryPath = `${filePath}.${process.pid}.${Date.now()}.${randomUUID().slice(0, 8)}.tmp`;
  try {
    await fsPromises.writeFile(temporaryPath, `${JSON.stringify(normalized, null, 2)}\n`, {
      encoding: 'utf8',
      flag: 'wx',
      mode: 0o600,
    });
    await fsPromises.rename(temporaryPath, filePath);
    return { ok: true };
  } catch {
    await fsPromises.rm(temporaryPath, { force: true }).catch(() => {});
    return { ok: false, message: '保存快捷命令失败，请重试。' };
  }
}

// 读取指定作用域下的快捷命令列表。
// 输入：dependencies 依赖集合与 payload { scope, spaceDirectoryName }；输出：{ ok, supported, launchers } 或错误信息。
async function listTerminalLaunchers(dependencies, payload) {
  const resolved = resolveLauncherFilePath(dependencies, payload);
  if (!resolved.ok) return resolved;
  const state = await readLaunchersState(resolved.filePath);
  return {
    ok: true,
    supported: isTerminalLauncherSupported(dependencies.platform),
    launchers: state.launchers,
  };
}

// 新增或更新一条快捷命令，校验平台、作用域、名称与脚本并检查重名。
// 输入：dependencies 依赖集合与 payload { scope, spaceDirectoryName, launcher }；输出：保存结果。
async function saveTerminalLauncher(dependencies, payload) {
  if (!isTerminalLauncherSupported(dependencies.platform)) {
    return { ok: false, message: '快捷命令暂仅支持 macOS 和 Linux。' };
  }
  const resolved = resolveLauncherFilePath(dependencies, payload);
  if (!resolved.ok) return resolved;
  const input = normalizeLauncherInput(payload?.launcher);
  if (!input.ok) return input;
  const state = await readLaunchersState(resolved.filePath);
  const launchers = [...state.launchers];
  const rawId = payload?.launcher?.id;
  let index = -1;
  let id;
  if (rawId !== undefined && rawId !== null && rawId !== '') {
    if (typeof rawId !== 'string' || !TERMINAL_LAUNCHER_ID_PATTERN.test(rawId)) {
      return { ok: false, message: '快捷命令标识无效。' };
    }
    id = rawId;
    index = launchers.findIndex((item) => item.id === id);
    if (index === -1) {
      return { ok: false, message: '快捷命令不存在，请刷新后重试。' };
    }
  } else {
    if (launchers.length >= MAX_TERMINAL_LAUNCHERS) {
      return { ok: false, message: '快捷命令数量已达上限。' };
    }
    id = randomUUID();
  }
  const nameKey = input.launcher.name.toLowerCase();
  const duplicate = launchers.some((item, itemIndex) => (
    itemIndex !== index && item.name.toLowerCase() === nameKey
  ));
  if (duplicate) {
    return { ok: false, message: '已存在同名快捷命令。' };
  }
  const launcher = { id, ...input.launcher };
  if (index === -1) launchers.push(launcher);
  else launchers[index] = launcher;
  const saved = await writeLaunchersState(resolved.filePath, {
    version: TERMINAL_LAUNCHERS_VERSION,
    launchers,
  });
  if (!saved.ok) return saved;
  return { ok: true, launcher, launchers };
}

// 从指定作用域删除一条快捷命令。
// 输入：dependencies 依赖集合与 payload { scope, spaceDirectoryName, id }；输出：{ ok, launchers } 或错误信息。
async function deleteTerminalLauncher(dependencies, payload) {
  if (!isTerminalLauncherSupported(dependencies.platform)) {
    return { ok: false, message: '快捷命令暂仅支持 macOS 和 Linux。' };
  }
  const resolved = resolveLauncherFilePath(dependencies, payload);
  if (!resolved.ok) return resolved;
  const id = typeof payload?.id === 'string' ? payload.id.trim() : '';
  if (!TERMINAL_LAUNCHER_ID_PATTERN.test(id)) {
    return { ok: false, message: '快捷命令标识无效。' };
  }
  const state = await readLaunchersState(resolved.filePath);
  const launchers = state.launchers.filter((item) => item.id !== id);
  if (launchers.length === state.launchers.length) {
    return { ok: true, launchers };
  }
  const saved = await writeLaunchersState(resolved.filePath, {
    version: TERMINAL_LAUNCHERS_VERSION,
    launchers,
  });
  if (!saved.ok) return saved;
  return { ok: true, launchers };
}

// 注册终端快捷命令相关 IPC：读取、保存和删除。
// 输入：dependencies 依赖集合；输出：无。
function registerTerminalLaunchersIpc(dependencies) {
  const { ipcMain } = dependencies;
  ipcMain.handle('terminal:launchers:list', (_event, payload) => (
    listTerminalLaunchers(dependencies, payload)
  ));
  ipcMain.handle('terminal:launchers:save', (_event, payload) => (
    saveTerminalLauncher(dependencies, payload)
  ));
  ipcMain.handle('terminal:launchers:delete', (_event, payload) => (
    deleteTerminalLauncher(dependencies, payload)
  ));
}

module.exports = {
  TERMINAL_LAUNCHERS_VERSION,
  TERMINAL_LAUNCHERS_FILE,
  MAX_TERMINAL_LAUNCHERS,
  MAX_TERMINAL_LAUNCHER_NAME_LENGTH,
  MAX_TERMINAL_LAUNCHER_SCRIPT_LENGTH,
  isTerminalLauncherSupported,
  createEmptyLaunchersState,
  normalizeLauncherInput,
  normalizeLaunchersState,
  resolveLauncherFilePath,
  readLaunchersState,
  writeLaunchersState,
  listTerminalLaunchers,
  saveTerminalLauncher,
  deleteTerminalLauncher,
  registerTerminalLaunchersIpc,
};
