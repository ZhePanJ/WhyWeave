// 创建时间：2026-12-17
// 创建者：pj
// 作用：管理集成终端伪终端会话，解析默认 shell 与项目空间第一个仓库根目录，并通过 IPC 收发输入输出。

const fs = require('node:fs');
const fsPromises = require('node:fs/promises');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { writeTerminalLog } = require('./logger');

const execFileAsync = promisify(execFile);

const sessions = new Map();
const trackedSenders = new WeakSet();
const TERMINAL_SESSION_ID_PATTERN = /^[A-Za-z0-9-]{8,64}$/;
const DEFAULT_COLS = 80;
const DEFAULT_ROWS = 24;
const MAX_COLS = 500;
const MAX_ROWS = 200;
const MAX_QUICK_COMMAND_NAME_LENGTH = 60;
const MAX_QUICK_COMMAND_SCRIPT_LENGTH = 20000;

let ptyModule = null;

// 校验终端快捷命令载荷，支持 macOS、Linux 与 Windows，非法时返回错误信息。
// 输入：rawQuickCommand 快捷命令对象与 platform 平台标识；输出：{ ok, command } 或错误信息。
function normalizeTerminalQuickCommand(rawQuickCommand, platform = process.platform) {
  if (rawQuickCommand === undefined || rawQuickCommand === null) {
    return { ok: true, command: null };
  }
  if (platform !== 'darwin' && platform !== 'linux' && platform !== 'win32') {
    return { ok: false, message: '当前平台不支持终端快捷命令。' };
  }
  if (typeof rawQuickCommand !== 'object' || Array.isArray(rawQuickCommand)) {
    return { ok: false, message: '快捷命令无效。' };
  }
  const name = typeof rawQuickCommand.name === 'string' ? rawQuickCommand.name.trim() : '';
  if (!name || name.length > MAX_QUICK_COMMAND_NAME_LENGTH) {
    return { ok: false, message: '终端名称无效。' };
  }
  const script = typeof rawQuickCommand.script === 'string' ? rawQuickCommand.script.trim() : '';
  if (!script || script.length > MAX_QUICK_COMMAND_SCRIPT_LENGTH || script.includes('\0')) {
    return { ok: false, message: '脚本无效。' };
  }
  return { ok: true, command: { name, script } };
}

// 返回 POSIX shell 下执行快捷命令脚本的输入文本。
// 输入：无；输出：带回车换行的 eval 命令字符串。
function buildQuickCommandInput() {
  return 'eval "$WHYWEAVE_TERMINAL_SCRIPT"\r';
}

// 生成终端启动配置：Windows 快捷命令通过 PowerShell 启动参数执行，避免依赖提示符时序的交互输入；其余平台保持启动后写入 eval。
// 输入：platform 平台标识、shell 终端 shell 信息、quickCommand 快捷命令或 null；输出：{ file, args, sendQuickCommandByInput }。
function buildTerminalSpawnConfig(platform, shell, quickCommand) {
  if (quickCommand && platform === 'win32') {
    return {
      file: shell.file,
      args: [
        ...shell.args,
        '-NoExit',
        '-Command',
        'Invoke-Expression $env:WHYWEAVE_TERMINAL_SCRIPT',
      ],
      sendQuickCommandByInput: false,
    };
  }
  return {
    file: shell.file,
    args: shell.args,
    sendQuickCommandByInput: Boolean(quickCommand),
  };
}

// 确保 macOS/Linux 下 node-pty 的 spawn-helper 具有执行权限，并返回 node-pty 模块。
// 输入：无；输出：node-pty 模块对象。
function loadNodePty() {
  if (ptyModule) return ptyModule;
  const ptyRoot = path.dirname(require.resolve('node-pty/package.json'))
    .replace('app.asar', 'app.asar.unpacked');
  if (process.platform !== 'win32') {
    const helperDirs = [
      path.join(ptyRoot, 'build', 'Release'),
      path.join(ptyRoot, 'prebuilds', `${process.platform}-${process.arch}`),
    ];
    for (const dir of helperDirs) {
      const helperPath = path.join(dir, 'spawn-helper');
      try {
        fs.chmodSync(helperPath, 0o755);
      } catch {
        // 当前目录没有预编译 helper 时忽略，由 node-pty 自行加载可用构建。
      }
    }
  }
  ptyModule = require('node-pty');
  return ptyModule;
}

// 解析当前平台默认终端 shell 与参数：Windows 使用 PowerShell，macOS/Linux 使用用户默认 shell。
// 输入：platform 平台标识与 env 环境变量；输出：{ file, args, label }。
function resolveTerminalShell(platform = process.platform, env = process.env) {
  if (platform === 'win32') {
    const systemRoot = env.SystemRoot || env.SYSTEMROOT || 'C:\\Windows';
    const builtIn = path.win32.join(
      systemRoot,
      'System32',
      'WindowsPowerShell',
      'v1.0',
      'powershell.exe',
    );
    const file = fs.existsSync(builtIn) ? builtIn : 'powershell.exe';
    return { file, args: ['-NoLogo'], label: 'PowerShell' };
  }
  const fallback = platform === 'darwin' ? '/bin/zsh' : '/bin/bash';
  const file = typeof env.SHELL === 'string' && env.SHELL.trim()
    ? env.SHELL.trim()
    : fallback;
  return { file, args: ['-l'], label: path.basename(file) || 'shell' };
}

// 从项目空间元数据中解析指定仓库根目录（默认第一个项目），并校验该目录存在且为文件夹。
// 输入：空间目录名、仓库索引与主进程提供的空间读取回调；输出：{ ok, cwd, repositoryName, repositoryIndex } 或错误信息。
async function resolveTerminalWorkingDirectory(spaceDirectoryName, repositoryIndex, dependencies) {
  const {
    getSpacesDirectory,
    readSpaceMetadata,
    isSafeSpaceDirectoryName,
  } = dependencies;
  if (!isSafeSpaceDirectoryName(spaceDirectoryName)) {
    return { ok: false, message: '项目空间名称无效。' };
  }
  if (!Number.isInteger(repositoryIndex) || repositoryIndex < 0) {
    return { ok: false, message: '项目仓库无效。' };
  }
  let metadata;
  try {
    metadata = await readSpaceMetadata(path.join(getSpacesDirectory(), spaceDirectoryName));
  } catch (error) {
    return { ok: false, message: `无法读取项目空间：${error.message}` };
  }
  const repository = Array.isArray(metadata.repositories) ? metadata.repositories[repositoryIndex] : null;
  if (!repository || typeof repository.path !== 'string' || !repository.path.trim()) {
    return { ok: false, message: '当前项目空间没有对应的项目仓库，无法打开终端。' };
  }
  const cwd = path.resolve(repository.path);
  try {
    const stat = await fsPromises.stat(cwd);
    if (!stat.isDirectory()) {
      return { ok: false, message: `项目仓库不是目录：${cwd}` };
    }
  } catch (error) {
    if (error.code === 'ENOENT') {
      return { ok: false, message: `项目仓库目录不存在：${cwd}` };
    }
    return { ok: false, message: `无法访问项目仓库目录：${error.message}` };
  }
  return {
    ok: true,
    cwd,
    repositoryIndex,
    repositoryName: typeof repository.name === 'string' ? repository.name : path.basename(cwd),
  };
}

// 将列数或行数限制在可用范围内，非法值回退到默认值。
// 输入：value 原始值、min/max 边界与 fallback 默认值；输出：整数尺寸。
function normalizeDimension(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isInteger(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

// 向渲染进程发送终端事件，渲染进程已销毁时忽略。
// 输入：sender 为 webContents，channel 事件名，payload 数据；输出：无。
function sendToRenderer(sender, channel, payload) {
  if (!sender || (typeof sender.isDestroyed === 'function' && sender.isDestroyed())) return;
  sender.send(channel, payload);
}

// 校验会话标识格式是否合法，防止任意字符串进入会话表。
// 输入：id 会话标识；输出：布尔值。
function isValidSessionId(id) {
  return typeof id === 'string' && TERMINAL_SESSION_ID_PATTERN.test(id);
}

// 仅返回属于指定渲染进程的会话，避免其他窗口读写或关闭不属于自己的终端。
// 输入：sender 为 webContents，id 会话标识；输出：会话对象或 null。
function getOwnedSession(sender, id) {
  if (!isValidSessionId(id)) return null;
  const session = sessions.get(id);
  return session && session.sender === sender ? session : null;
}

// 终止并移除单个终端会话，不存在时返回 false。
// 输入：id 会话标识；输出：布尔值表示是否找到会话。
function disposeTerminalSession(id) {
  const session = sessions.get(id);
  if (!session) return false;
  sessions.delete(id);
  if (session.quickCommandTimer) clearTimeout(session.quickCommandTimer);
  if (session.dataWatchdog) clearTimeout(session.dataWatchdog);
  writeTerminalLog('main', 'terminal-dispose', { sessionId: id, pid: session.pty?.pid ?? null });
  try {
    session.pty.kill();
  } catch {
    // 进程可能已自行退出，忽略终止错误。
  }
  return true;
}

// 当渲染进程销毁时终止其创建的全部终端会话。
// 输入：sender 对应 webContents；输出：无。
function disposeSessionsForSender(sender) {
  for (const [id, session] of sessions) {
    if (session.sender === sender) disposeTerminalSession(id);
  }
}

// 记录渲染进程并在其销毁时清理终端，避免重复挂载监听器。
// 输入：sender 对应 webContents；输出：无。
function trackSender(sender) {
  if (!sender || trackedSenders.has(sender)) return;
  trackedSenders.add(sender);
  sender.once('destroyed', () => disposeSessionsForSender(sender));
}

// 组装终端进程环境变量，补充常见终端变量并移除可能影响 shell 启动的 Electron 标记。
// 输入：extraEnv 可选附加环境变量；输出：字符串键值环境变量对象。
function buildTerminalEnv(extraEnv = {}) {
  const env = {
    ...process.env,
    ...extraEnv,
    TERM: 'xterm-256color',
    COLORTERM: 'truecolor',
    TERM_PROGRAM: 'WhyWeave',
  };
  delete env.ELECTRON_RUN_AS_NODE;
  return env;
}

// 创建终端会话并绑定数据/退出事件，可选执行快捷命令；创建失败时返回错误信息而不抛出。
// 输入：sender、payload { sessionId, spaceDirectoryName, repositoryIndex, cols, rows, quickCommand } 与空间读取依赖；输出：创建结果。
async function createTerminalSession(sender, payload, dependencies) {
  const sessionId = typeof payload?.sessionId === 'string' ? payload.sessionId.trim() : '';
  const platform = dependencies?.platform || process.platform;
  const rawQuickCommand = payload?.quickCommand;
  const quickCommandName = typeof rawQuickCommand?.name === 'string'
    ? rawQuickCommand.name.slice(0, MAX_QUICK_COMMAND_NAME_LENGTH)
    : null;
  const quickCommandScriptLength = typeof rawQuickCommand?.script === 'string'
    ? rawQuickCommand.script.length
    : 0;
  if (!isValidSessionId(sessionId)) {
    writeTerminalLog('main', 'terminal-create-invalid-session', { sessionId });
    return { ok: false, message: '终端会话标识无效。' };
  }
  if (sessions.has(sessionId)) {
    writeTerminalLog('main', 'terminal-create-duplicate', { sessionId });
    return { ok: false, message: '终端会话已存在，请重试。' };
  }
  const repositoryIndex = payload?.repositoryIndex === undefined ? 0 : payload.repositoryIndex;
  writeTerminalLog('main', 'terminal-create-start', {
    sessionId,
    platform,
    repositoryIndex,
    quickCommandName,
    quickCommandScriptLength,
    cols: payload?.cols ?? null,
    rows: payload?.rows ?? null,
  });
  const resolved = await resolveTerminalWorkingDirectory(
    payload?.spaceDirectoryName,
    repositoryIndex,
    dependencies,
  );
  if (!resolved.ok) {
    writeTerminalLog('main', 'terminal-create-failed', {
      sessionId,
      stage: 'resolve-directory',
      message: resolved.message,
    });
    return resolved;
  }

  const quickCommandResult = normalizeTerminalQuickCommand(
    payload?.quickCommand,
    platform,
  );
  if (!quickCommandResult.ok) {
    writeTerminalLog('main', 'terminal-create-failed', {
      sessionId,
      stage: 'normalize-quick-command',
      message: quickCommandResult.message,
    });
    return quickCommandResult;
  }
  const quickCommand = quickCommandResult.command;

  const shell = resolveTerminalShell(platform);
  const spawnConfig = buildTerminalSpawnConfig(platform, shell, quickCommand);
  const cols = normalizeDimension(payload?.cols, 2, MAX_COLS, DEFAULT_COLS);
  const rows = normalizeDimension(payload?.rows, 1, MAX_ROWS, DEFAULT_ROWS);
  const extraEnv = quickCommand ? { WHYWEAVE_TERMINAL_SCRIPT: quickCommand.script } : {};
  const startedAt = Date.now();
  let ptyProcess;
  try {
    const pty = loadNodePty();
    ptyProcess = pty.spawn(spawnConfig.file, spawnConfig.args, {
      name: 'xterm-256color',
      cols,
      rows,
      cwd: resolved.cwd,
      env: buildTerminalEnv(extraEnv),
    });
  } catch (error) {
    writeTerminalLog('main', 'terminal-spawn-failed', {
      sessionId,
      file: spawnConfig.file,
      args: spawnConfig.args,
      message: error.message,
    });
    return { ok: false, message: `无法启动终端：${error.message}` };
  }

  trackSender(sender);
  const session = {
    id: sessionId,
    pty: ptyProcess,
    sender,
    cwd: resolved.cwd,
    cols,
    rows,
    quickCommandTimer: null,
    dataWatchdog: null,
  };
  sessions.set(sessionId, session);
  writeTerminalLog('main', 'terminal-spawned', {
    sessionId,
    pid: ptyProcess.pid,
    file: spawnConfig.file,
    args: spawnConfig.args,
    cwd: resolved.cwd,
    cols,
    rows,
    quickCommandMode: quickCommand
      ? (spawnConfig.sendQuickCommandByInput ? 'pty-input' : 'startup-args')
      : 'none',
  });
  let quickCommandSent = !spawnConfig.sendQuickCommandByInput;
  let quickCommandDataSeen = false;
  let firstDataLogged = false;
  const clearQuickCommandTimer = () => {
    if (session.quickCommandTimer !== null) {
      clearTimeout(session.quickCommandTimer);
      session.quickCommandTimer = null;
    }
  };
  const sendQuickCommand = () => {
    clearQuickCommandTimer();
    if (!quickCommand || quickCommandSent || sessions.get(sessionId) !== session) return;
    quickCommandSent = true;
    writeTerminalLog('main', 'quick-command-sent', { sessionId });
    try {
      ptyProcess.write(buildQuickCommandInput());
    } catch (error) {
      writeTerminalLog('main', 'quick-command-write-failed', {
        sessionId,
        message: error.message,
      });
      // shell 已退出时忽略写入错误，由退出事件通知界面。
    }
  };
  const scheduleQuickCommand = (delay, trigger) => {
    if (!quickCommand || quickCommandSent || sessions.get(sessionId) !== session) return;
    clearQuickCommandTimer();
    writeTerminalLog('main', 'quick-command-scheduled', { sessionId, delayMs: delay, trigger });
    session.quickCommandTimer = setTimeout(sendQuickCommand, delay);
    session.quickCommandTimer.unref?.();
  };
  session.dataWatchdog = setTimeout(() => {
    if (sessions.get(sessionId) !== session || firstDataLogged) return;
    writeTerminalLog('main', 'terminal-no-data-watchdog', {
      sessionId,
      pid: ptyProcess.pid,
      elapsedMs: Date.now() - startedAt,
      quickCommandSent,
    });
  }, 5000);
  session.dataWatchdog.unref?.();
  ptyProcess.onData((data) => {
    if (sessions.get(sessionId) !== session) return;
    if (!firstDataLogged) {
      firstDataLogged = true;
      clearTimeout(session.dataWatchdog);
      session.dataWatchdog = null;
      writeTerminalLog('main', 'terminal-first-data', {
        sessionId,
        elapsedMs: Date.now() - startedAt,
        bytes: data.length,
      });
    }
    sendToRenderer(sender, 'terminal:data', { id: sessionId, data });
    if (quickCommand && !quickCommandSent && !quickCommandDataSeen) {
      quickCommandDataSeen = true;
      scheduleQuickCommand(80, 'first-data');
    }
  });
  ptyProcess.onExit(({ exitCode, signal }) => {
    clearQuickCommandTimer();
    clearTimeout(session.dataWatchdog);
    session.dataWatchdog = null;
    writeTerminalLog('main', 'terminal-exit', {
      sessionId,
      pid: ptyProcess.pid,
      exitCode,
      signal,
      elapsedMs: Date.now() - startedAt,
      firstDataLogged,
      quickCommandSent,
    });
    if (sessions.get(sessionId) === session) sessions.delete(sessionId);
    sendToRenderer(sender, 'terminal:exit', { id: sessionId, exitCode, signal });
  });
  if (quickCommand) scheduleQuickCommand(800, 'timeout');
  return {
    ok: true,
    id: sessionId,
    cwd: resolved.cwd,
    shell: shell.label,
    repositoryName: resolved.repositoryName,
    repositoryIndex: resolved.repositoryIndex,
    quickCommandName: quickCommand?.name || null,
  };
}

// 解析 ps 的 pid/ppid/stat 输出，判断指定根进程下是否存在非僵尸后代进程。
// 输入：output 为 ps 输出文本，rootPid 根进程号；输出：布尔值表示是否有存活子进程。
function hasLiveDescendantProcess(output, rootPid) {
  const childrenByParent = new Map();
  for (const line of String(output || '').split('\n')) {
    const match = line.trim().match(/^(\d+)\s+(\d+)\s+(\S+)/);
    if (!match) continue;
    const pid = Number(match[1]);
    const ppid = Number(match[2]);
    if (!Number.isInteger(pid) || !Number.isInteger(ppid)) continue;
    if (!childrenByParent.has(ppid)) childrenByParent.set(ppid, []);
    childrenByParent.get(ppid).push({ pid, stat: match[3] });
  }
  const queue = [...(childrenByParent.get(rootPid) || [])];
  const visited = new Set();
  while (queue.length > 0) {
    const current = queue.shift();
    if (visited.has(current.pid)) continue;
    visited.add(current.pid);
    if (!current.stat.startsWith('Z')) return true;
    queue.push(...(childrenByParent.get(current.pid) || []));
  }
  return false;
}

// 检测终端会话的 shell 是否仍有运行中的子进程；不支持或检测失败时按运行中处理以提示用户。
// 输入：session 终端会话对象与 platform 平台标识；输出：{ running, supported }。
async function detectSessionRunningProcess(session, platform = process.platform) {
  if (platform !== 'darwin' && platform !== 'linux') {
    return { running: true, supported: false };
  }
  const rootPid = Number(session?.pty?.pid);
  if (!Number.isInteger(rootPid) || rootPid <= 0) {
    return { running: false, supported: true };
  }
  try {
    const { stdout } = await execFileAsync('ps', ['-A', '-o', 'pid=,ppid=,stat='], {
      timeout: 2000,
    });
    return { running: hasLiveDescendantProcess(stdout, rootPid), supported: true };
  } catch {
    return { running: true, supported: false };
  }
}

// 判断终端会话所属渲染进程是否仍存活，避免已销毁窗口的残留会话触发关闭确认。
// 输入：session 终端会话对象；输出：布尔值。
function isSessionSenderAlive(session) {
  const sender = session?.sender;
  if (!sender) return false;
  return typeof sender.isDestroyed !== 'function' || !sender.isDestroyed();
}

// 判断当前是否存在指定渲染进程创建的存活终端会话，供窗口关闭前快速判断是否需要检测。
// 输入：sender 可选的 webContents；输出：布尔值。
function hasTerminalSessions(sender = null) {
  for (const session of sessions.values()) {
    if (!isSessionSenderAlive(session)) continue;
    if (!sender || session.sender === sender) return true;
  }
  return false;
}

// 检查指定范围（默认全部存活会话）终端会话中是否至少有一个正在运行的子进程，供关闭或退出确认使用。
// 输入：sender 可选的 webContents；输出：Promise<boolean>。
async function hasRunningTerminalProcesses(sender = null) {
  const candidates = [...sessions.values()].filter(
    (session) => isSessionSenderAlive(session) && (!sender || session.sender === sender),
  );
  if (candidates.length === 0) return false;
  const results = await Promise.all(
    candidates.map((session) => detectSessionRunningProcess(session)),
  );
  return results.some((result) => result.running);
}

// 注册终端相关 IPC：创建会话、检测运行状态、写入输入、调整尺寸和释放会话。
// 输入：ipcMain 与项目空间读取依赖；输出：无。
function registerTerminalIpc(dependencies) {
  const { ipcMain } = dependencies;

  ipcMain.handle('terminal:create', (event, payload) => (
    createTerminalSession(event.sender, payload, dependencies)
  ));

  ipcMain.handle('terminal:is-running', async (event, payload) => {
    const session = getOwnedSession(event.sender, payload?.id);
    if (!session) return { ok: true, running: false, supported: true };
    const startedAt = Date.now();
    const result = await detectSessionRunningProcess(session);
    writeTerminalLog('main', 'terminal-is-running-check', {
      sessionId: session.id,
      running: result.running,
      supported: result.supported,
      elapsedMs: Date.now() - startedAt,
    });
    return { ok: true, ...result };
  });

  ipcMain.on('terminal:write', (event, payload) => {
    const session = getOwnedSession(event.sender, payload?.id);
    if (!session || typeof payload?.data !== 'string') {
      writeTerminalLog('main', 'terminal-write-ignored', {
        sessionId: typeof payload?.id === 'string' ? payload.id : null,
        bytes: typeof payload?.data === 'string' ? payload.data.length : 0,
      });
      return;
    }
    try {
      session.pty.write(payload.data);
    } catch (error) {
      writeTerminalLog('main', 'terminal-write-failed', {
        sessionId: session.id,
        message: error.message,
      });
      // 进程退出瞬间的写入失败忽略，由退出事件通知界面。
    }
  });

  ipcMain.on('terminal:resize', (event, payload) => {
    const session = getOwnedSession(event.sender, payload?.id);
    if (!session) {
      writeTerminalLog('main', 'terminal-resize-ignored', {
        sessionId: typeof payload?.id === 'string' ? payload.id : null,
      });
      return;
    }
    const cols = normalizeDimension(payload?.cols, 2, MAX_COLS, DEFAULT_COLS);
    const rows = normalizeDimension(payload?.rows, 1, MAX_ROWS, DEFAULT_ROWS);
    const changed = session.cols !== cols || session.rows !== rows;
    try {
      session.pty.resize(cols, rows);
      session.cols = cols;
      session.rows = rows;
      if (changed) {
        writeTerminalLog('main', 'terminal-resize', { sessionId: session.id, cols, rows });
      }
    } catch (error) {
      writeTerminalLog('main', 'terminal-resize-failed', {
        sessionId: session.id,
        cols,
        rows,
        message: error.message,
      });
      // 进程已退出时忽略尺寸调整错误。
    }
  });

  ipcMain.on('terminal:dispose', (event, payload) => {
    const session = getOwnedSession(event.sender, payload?.id);
    if (session) disposeTerminalSession(session.id);
  });

  ipcMain.on('terminal:log', (_event, payload) => {
    const event = typeof payload?.event === 'string' ? payload.event.slice(0, 120) : '';
    if (!event) return;
    const details = payload?.details && typeof payload.details === 'object' && !Array.isArray(payload.details)
      ? payload.details
      : {};
    writeTerminalLog('renderer', event, details);
  });
}

// 终止所有终端会话，供应用退出或窗口全关时清理子进程。
// 输入：无；输出：无。
function disposeAllTerminals() {
  for (const id of [...sessions.keys()]) disposeTerminalSession(id);
}

module.exports = {
  registerTerminalIpc,
  disposeAllTerminals,
  resolveTerminalShell,
  resolveTerminalWorkingDirectory,
  normalizeTerminalQuickCommand,
  buildQuickCommandInput,
  buildTerminalSpawnConfig,
  hasLiveDescendantProcess,
  hasTerminalSessions,
  hasRunningTerminalProcesses,
};
