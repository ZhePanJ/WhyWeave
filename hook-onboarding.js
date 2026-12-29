// 创建时间：2026-12-13
// 创建者：pj
// 作用：检测本机 Qoder/Codex 安装状态，检查并安装用户级全局 WhyWeave Hook 配置。

const { app, ipcMain } = require('electron');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const fs = require('node:fs');
const fsPromises = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const {
  getProjectInstructionTemplate,
  listProjectInstructionRepositories,
  scanProjectInstructions,
  initializeRepositoryInstructions,
} = require('./project-instructions');

const execFileAsync = promisify(execFile);
const HOOK_MANAGED_MARKER = '--whyweave-managed-by=whyweave-hook-v1';
const INSTALL_TIMEOUT_MS = 30_000;
const ONBOARDING_STATE_VERSION = 1;
const COMMON_BIN_DIRECTORIES = ['/opt/homebrew/bin', '/usr/local/bin', '/usr/bin'];
const INSTALL_ERROR_MESSAGES = {
  configuration_json_invalid: '现有配置文件不是有效 JSON，请先修复后重试',
  configuration_root_not_object: '现有配置文件格式不受支持',
  hooks_configuration_not_object: '现有配置中的 hooks 字段格式不正确',
  install_requires_capture_dir: '缺少 Hook 收集目录',
};

function commonCommandPaths(home, commandNames) {
  return [
    ...commandNames.map((name) => path.join(home, '.local', 'bin', name)),
    ...COMMON_BIN_DIRECTORIES.flatMap((directory) => (
      commandNames.map((name) => path.join(directory, name))
    )),
  ];
}

const TOOL_DEFINITIONS = [
  {
    id: 'qoder',
    name: 'Qoder',
    cliNames: ['qoder', 'qodercli'],
    cliPaths: (home) => [
      path.join(home, '.qoder', 'entry', 'qoder'),
      path.join(home, '.qoder', 'bin', 'qodercli', 'qodercli'),
      ...commonCommandPaths(home, ['qoder', 'qodercli']),
    ],
    appNames: ['Qoder IDE', 'Qoder'],
    configPath: (home) => path.join(home, '.qoder', 'settings.json'),
  },
  {
    id: 'codex',
    name: 'Codex',
    cliNames: ['codex'],
    cliPaths: (home) => commonCommandPaths(home, ['codex']),
    appNames: ['Codex'],
    configPath: (home) => {
      const configuredHome = process.env.CODEX_HOME?.trim();
      return path.join(configuredHome || path.join(home, '.codex'), 'hooks.json');
    },
  },
];

function getHomeDirectory() {
  return os.homedir();
}

function isExecutableFile(filePath) {
  try {
    const metadata = fs.statSync(filePath);
    if (!metadata.isFile()) return false;
    if (process.platform !== 'win32') fs.accessSync(filePath, fs.constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

// 在 PATH 中查找指定命令，兼容 Windows 的 PATHEXT；找不到返回 null。
function findExecutableOnPath(commandNames) {
  const directories = (process.env.PATH || '').split(path.delimiter).filter(Boolean);
  const extensions = process.platform === 'win32'
    ? (process.env.PATHEXT || '.EXE;.CMD;.BAT;.COM').split(';').filter(Boolean)
    : [''];

  for (const directory of directories) {
    for (const commandName of commandNames) {
      for (const extension of extensions) {
        const names = extension === extension.toLowerCase()
          ? [`${commandName}${extension}`]
          : [`${commandName}${extension}`, `${commandName}${extension.toLowerCase()}`];
        for (const name of names) {
          const candidate = path.join(directory, name);
          if (isExecutableFile(candidate)) return candidate;
        }
      }
    }
  }
  return null;
}

// 返回工具可能的 IDE 安装位置；存在即视为检测到 IDE。
function getAppCandidates(tool, home) {
  if (process.platform === 'darwin') {
    return tool.appNames.flatMap((name) => [
      path.join('/Applications', `${name}.app`),
      path.join(home, 'Applications', `${name}.app`),
    ]);
  }
  if (process.platform === 'win32') {
    const localAppData = process.env.LOCALAPPDATA;
    if (!localAppData) return [];
    return tool.appNames.map((name) => path.join(localAppData, 'Programs', name, `${name}.exe`));
  }
  return tool.appNames.flatMap((name) => [
    path.join('/opt', name),
    path.join('/usr', 'share', 'applications', `${name.toLowerCase()}.desktop`),
  ]);
}

function getDisplayPath(filePath) {
  const home = getHomeDirectory();
  if (filePath === home) return '~';
  if (filePath.startsWith(`${home}${path.sep}`)) return `~${filePath.slice(home.length)}`;
  return filePath;
}

async function readJsonFile(filePath) {
  try {
    return JSON.parse(await fsPromises.readFile(filePath, 'utf8'));
  } catch {
    return null;
  }
}

// 检查用户级配置中是否已有 WhyWeave 管理的 Hook 条目。
async function isHookConfigured(tool) {
  const config = await readJsonFile(tool.configPath(getHomeDirectory()));
  if (!config || typeof config !== 'object' || !config.hooks) return false;
  return JSON.stringify(config.hooks).includes(HOOK_MANAGED_MARKER);
}

// 汇总单个工具的安装证据、全局配置路径和配置状态。
async function detectTool(tool) {
  const home = getHomeDirectory();
  const cliPath = findExecutableOnPath(tool.cliNames)
    || tool.cliPaths(home).find((candidate) => isExecutableFile(candidate))
    || null;
  const appPath = getAppCandidates(tool, home).find((candidate) => fs.existsSync(candidate)) || null;
  if (!cliPath && !appPath) return null;

  const kinds = [];
  if (appPath) kinds.push('ide');
  if (cliPath) kinds.push('cli');
  const configPath = tool.configPath(home);

  return {
    id: tool.id,
    name: tool.name,
    kinds,
    installPath: appPath || cliPath,
    configured: await isHookConfigured(tool),
    configPath,
    configDisplayPath: getDisplayPath(configPath),
  };
}

function getOnboardingStatePath() {
  return path.join(app.getPath('userData'), 'hook-onboarding.json');
}

async function readOnboardingState() {
  try {
    const state = JSON.parse(await fsPromises.readFile(getOnboardingStatePath(), 'utf8'));
    if (state?.version !== ONBOARDING_STATE_VERSION) return { dismissedAt: null };
    return { dismissedAt: typeof state.dismissedAt === 'string' ? state.dismissedAt : null };
  } catch {
    return { dismissedAt: null };
  }
}

async function writeOnboardingState(state) {
  const statePath = getOnboardingStatePath();
  const temporaryPath = `${statePath}.${process.pid}.tmp`;
  await fsPromises.mkdir(path.dirname(statePath), { recursive: true });
  await fsPromises.writeFile(temporaryPath, `${JSON.stringify(state, null, 2)}\n`, {
    encoding: 'utf8',
    flag: 'w',
    mode: 0o600,
  });
  await fsPromises.rename(temporaryPath, statePath);
}

async function dismissHookOnboarding() {
  const dismissedAt = new Date().toISOString();
  try {
    await writeOnboardingState({ version: ONBOARDING_STATE_VERSION, dismissedAt });
    return { ok: true, dismissedAt };
  } catch (error) {
    return { ok: false, message: error.message || '无法保存提示状态。' };
  }
}

// 返回检测结果，并说明是否还应展示首次启动提示；用户关闭提示后不再自动出现。
async function detectHookTools() {
  const tools = [];
  for (const tool of TOOL_DEFINITIONS) {
    const detected = await detectTool(tool);
    if (detected) tools.push(detected);
  }
  const onboardingState = await readOnboardingState();
  return {
    ok: true,
    tools,
    shouldPrompt: !onboardingState.dismissedAt && tools.some((tool) => !tool.configured),
  };
}

// 打包后从 resources 读取 sidecar；开发态使用 hook/release 中的构建产物。
function getHookExecutablePath() {
  const executableName = process.platform === 'win32' ? 'whyweave-hook.exe' : 'whyweave-hook';
  const candidates = [path.join(__dirname, 'hook', 'release', executableName)];
  if (app.isPackaged) {
    candidates.unshift(path.join(process.resourcesPath, 'whyweave-hook', executableName));
  }
  return candidates.find((candidate) => isExecutableFile(candidate)) || null;
}

function getInstallErrorMessage(error) {
  const stderr = typeof error?.stderr === 'string' ? error.stderr.trim() : '';
  const stdout = typeof error?.stdout === 'string' ? error.stdout.trim() : '';
  const code = stderr.replace(/^whyweave-hook:\s*/u, '');
  return INSTALL_ERROR_MESSAGES[code] || code || stdout || error?.message || '未知错误';
}

// 通过内置 whyweave-hook 把所选工具写入用户级全局配置，返回逐项结果与最新检测状态。
// 安装器会原位替换已有受管条目，因此重新安装复用同一命令，仅在结果中标记原配置状态。
async function installHooksForTools(clientIds) {
  const requestedIds = Array.isArray(clientIds) ? [...new Set(clientIds)] : [];
  const selectedTools = TOOL_DEFINITIONS.filter((tool) => requestedIds.includes(tool.id));
  if (selectedTools.length === 0) {
    return { ok: false, message: '请至少选择一个 AI 编码工具。', results: [], tools: [] };
  }

  const executablePath = getHookExecutablePath();
  if (!executablePath) {
    return {
      ok: false,
      message: '未找到内置 whyweave-hook 程序，请重新安装 WhyWeave 或先运行 npm run hook:package。',
      results: [],
      tools: (await detectHookTools()).tools,
    };
  }

  const captureDirectory = path.join(app.getPath('userData'), 'capture');
  const results = [];
  for (const tool of selectedTools) {
    const previouslyConfigured = await isHookConfigured(tool);
    try {
      await execFileAsync(executablePath, [
        'install',
        '--client',
        tool.id,
        '--capture-dir',
        captureDirectory,
        '--config-path',
        tool.configPath(getHomeDirectory()),
        '--hook-path',
        executablePath,
      ], {
        encoding: 'utf8',
        timeout: INSTALL_TIMEOUT_MS,
        windowsHide: true,
      });
      results.push({ id: tool.id, name: tool.name, ok: true, previouslyConfigured });
    } catch (error) {
      results.push({
        id: tool.id,
        name: tool.name,
        ok: false,
        previouslyConfigured,
        message: getInstallErrorMessage(error),
      });
    }
  }

  const tools = (await detectHookTools()).tools;
  return { ok: results.every((result) => result.ok), results, tools };
}

function getSpacesDirectory() {
  return path.join(app.getPath('userData'), 'spaces');
}

function normalizeRepositoryPathKey(repositoryPath) {
  const resolved = path.resolve(repositoryPath);
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
}

// 扫描当前用户项目空间中的仓库，返回每个仓库的 AGENTS.md / CLAUDE.md 状态和指定语言的可复制模板。
// 输入：language 指令语言，默认中文；输出：包含 repositories、template 和错误信息的扫描结果。
async function scanProjectInstructionRepositories(language = 'zh') {
  const result = await scanProjectInstructions({ spacesDirectory: getSpacesDirectory(), language });
  return { ...result, template: getProjectInstructionTemplate(language) };
}

// 校验目标仓库属于已知项目空间后再写入缺失指令，避免渲染进程写入任意路径。
// 输入：repositoryPath 仓库根目录、language 指令语言，默认中文；输出：写入结果或错误信息。
async function initializeProjectInstruction(repositoryPath, language = 'zh') {
  if (typeof repositoryPath !== 'string' || !repositoryPath.trim()) {
    return { ok: false, message: '仓库路径无效。', files: [] };
  }
  const listed = await listProjectInstructionRepositories(getSpacesDirectory());
  if (!listed.ok) return { ok: false, message: listed.message, files: [] };
  const requestedKey = normalizeRepositoryPathKey(repositoryPath);
  const target = listed.repositories.find((repository) => (
    normalizeRepositoryPathKey(repository.path) === requestedKey
  ));
  if (!target) {
    return { ok: false, message: '只能初始化项目空间中的仓库。', files: [] };
  }
  try {
    return await initializeRepositoryInstructions(target.path, language);
  } catch (error) {
    return { ok: false, message: error.message || '写入项目指令失败。', files: [] };
  }
}

// 注册 Hook 与项目指令 IPC，并在扫描和写入时读取调用方提供的当前界面语言。
// 输入：options.getLanguage 返回当前语言标识的可选函数；输出：无。
function registerHookOnboardingIpc(options = {}) {
  const getLanguage = typeof options.getLanguage === 'function' ? options.getLanguage : () => 'zh';
  const resolveInstructionLanguage = () => (getLanguage() === 'en' ? 'en' : 'zh');
  ipcMain.handle('hooks:detect', () => detectHookTools());
  ipcMain.handle('hooks:install', (_event, clientIds) => installHooksForTools(clientIds));
  ipcMain.handle('hooks:reinstall', (_event, clientIds) => installHooksForTools(clientIds));
  ipcMain.handle('hooks:dismiss-onboarding', () => dismissHookOnboarding());
  ipcMain.handle('hooks:project-instructions:scan', () => (
    scanProjectInstructionRepositories(resolveInstructionLanguage())
  ));
  ipcMain.handle(
    'hooks:project-instructions:initialize',
    (_event, repositoryPath) => (
      initializeProjectInstruction(repositoryPath, resolveInstructionLanguage())
    ),
  );
}

module.exports = { registerHookOnboardingIpc };
