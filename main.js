const { app, BrowserWindow, Menu, screen, dialog, ipcMain } = require('electron');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs');
const fsPromises = require('node:fs/promises');
const path = require('node:path');

app.setName('WhyWeave');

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
    title: '无法添加代码仓库',
    message: gitMissing ? '未找到 Git。' : '所选目录不是 Git 项目。',
    detail: gitMissing
      ? '请先安装 Git，再添加本地代码仓库。'
      : `${error.message}\n\n请选择已初始化 Git 的项目目录。\n${selectedPath}`,
    buttons: ['知道了'],
  };
  if (window) await dialog.showMessageBox(window, options);
  else await dialog.showMessageBox(options);
}

async function pickGitRepository(event) {
  const window = BrowserWindow.fromWebContents(event.sender);
  const options = {
    title: '选择本地 Git 仓库',
    buttonLabel: '选择仓库',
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
        ? '未找到 Git。请先安装 Git，再添加本地代码仓库。'
        : error.message || '无法读取所选目录。',
    };
  }
}

async function createProjectSpace(payload) {
  const validatedName = validateSpaceName(payload?.name);
  if (validatedName.error) return { ok: false, message: validatedName.error };
  if (!Array.isArray(payload?.repositories) || payload.repositories.length === 0) {
    return { ok: false, message: '请至少添加一个本地 Git 仓库。' };
  }

  const repositories = [];
  const repositoryKeys = new Set();
  for (const selectedRepository of payload.repositories) {
    if (typeof selectedRepository?.path !== 'string') {
      return { ok: false, message: '仓库信息无效，请重新添加代码仓库。' };
    }
    try {
      const repository = await inspectGitRepository(selectedRepository.path);
      const repositoryKey = getRepositoryKey(repository.path);
      if (repositoryKeys.has(repositoryKey)) {
        return { ok: false, message: '同一个代码仓库不能重复添加。' };
      }
      repositoryKeys.add(repositoryKey);
      repositories.push({
        ...repository,
        addedAt: typeof selectedRepository.addedAt === 'string'
          ? selectedRepository.addedAt
          : new Date().toISOString(),
      });
    } catch (error) {
      return {
        ok: false,
        message: `无法验证仓库“${selectedRepository.path}”。请移除后重新添加。${error.message ? ` ${error.message}` : ''}`,
      };
    }
  }

  const spacesDirectory = getSpacesDirectory();
  const spaceDirectory = path.join(spacesDirectory, validatedName.name);
  const metadataPath = path.join(spaceDirectory, SPACE_METADATA_FILE);
  let createdDirectory = false;
  let temporaryPath;

  try {
    await fsPromises.mkdir(spacesDirectory, { recursive: true, mode: 0o700 });
    const existingEntries = await fsPromises.readdir(spacesDirectory);
    if (existingEntries.some((entry) => entry.toLowerCase() === validatedName.name.toLowerCase())) {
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
    temporaryPath = path.join(spaceDirectory, `.${SPACE_METADATA_FILE}.${randomUUID()}.tmp`);
    await fsPromises.writeFile(temporaryPath, `${JSON.stringify(metadata, null, 2)}\n`, {
      encoding: 'utf8',
      flag: 'wx',
      mode: 0o600,
    });
    await fsPromises.rename(temporaryPath, metadataPath);

    return {
      ok: true,
      space: {
        ...metadata,
        directory: spaceDirectory,
        metadataPath,
      },
    };
  } catch (error) {
    if (temporaryPath) await fsPromises.rm(temporaryPath, { force: true }).catch(() => {});
    if (createdDirectory) await fsPromises.rmdir(spaceDirectory).catch(() => {});
    if (error.code === 'EEXIST') {
      return { ok: false, message: '已经存在同名项目空间，请换一个名称。' };
    }
    return { ok: false, message: `无法保存项目空间：${error.message}` };
  }
}

ipcMain.handle('spaces:pick-repository', pickGitRepository);
ipcMain.handle('spaces:create', (_event, payload) => createProjectSpace(payload));

const WINDOW_STATE_VERSION = 1;
const DEFAULT_WINDOW_SIZE = { width: 1280, height: 820 };
const MIN_WINDOW_SIZE = { width: 960, height: 640 };
const WINDOW_MARGIN = 48;

let windowStateSaveTimer = null;

function installApplicationMenu() {
  if (process.platform !== 'darwin') return;

  const template = [
    {
      label: 'WhyWeave',
      submenu: [
        { role: 'about', label: 'About WhyWeave' },
        { type: 'separator' },
        { label: '设置' },
        { type: 'separator' },
        { role: 'services', submenu: [] },
        { type: 'separator' },
        { role: 'hide', label: 'Hide WhyWeave' },
        { role: 'hideOthers' },
        { role: 'unhide' },
        { type: 'separator' },
        { role: 'quit', label: 'Quit WhyWeave' },
      ],
    },
    {
      label: 'File',
      submenu: [
        {
          label: '新建窗口',
          accelerator: 'CmdOrCtrl+N',
          click: () => createWindow(),
        },
        { label: '打开…', accelerator: 'CmdOrCtrl+O' },
        {
          label: '最近打开',
          submenu: [{ label: '暂无最近打开', enabled: false }],
        },
        { type: 'separator' },
        { role: 'close' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Window',
      submenu: [
        { role: 'minimize' },
        { role: 'zoom' },
        { type: 'separator' },
        { role: 'front' },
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

function createWindow() {
  const initialState = getInitialWindowState();
  const windowOptions = {
    ...initialState.bounds,
    title: '',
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
      webPreferences: windowOptions.webPreferences,
    });
  }

  if (shouldMaximize) window.maximize();
  window.on('resize', () => scheduleWindowStateSave(window));
  window.on('move', () => scheduleWindowStateSave(window));
  window.on('maximize', () => scheduleWindowStateSave(window));
  window.on('unmaximize', () => scheduleWindowStateSave(window));
  window.on('close', () => {
    if (windowStateSaveTimer) clearTimeout(windowStateSaveTimer);
    windowStateSaveTimer = null;
    saveWindowState(window);
  });

  window.loadFile(path.join(__dirname, 'index.html'));
  return window;
}

app.whenReady().then(() => {
  installApplicationMenu();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
