// 2026-12-29 pj 创建：在开发态准备 Hook 可执行入口，优先使用已打包二进制，否则编译 TypeScript 并生成稳定包装脚本。

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT_DIR = path.resolve(__dirname, '..');
const HOOK_DIR = path.join(ROOT_DIR, 'hook');
const RELEASE_DIR = path.join(HOOK_DIR, 'release');
const DEV_WRAPPER_MARKER = 'whyweave-hook-dev-wrapper';

// 判断路径是否为当前用户可执行文件，兼容 Windows 不检查执行位。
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

// 读取文件开头判断是否为本脚本生成的开发态包装脚本，避免覆盖打包得到的独立二进制。
function isDevWrapper(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8').includes(DEV_WRAPPER_MARKER);
  } catch {
    return false;
  }
}

// 输入命令、参数与工作目录，同步执行并继承输出；失败时抛出包含退出状态的错误。
function runCommand(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, stdio: 'inherit', env: process.env });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    const reason = result.signal ? `信号 ${result.signal}` : `退出码 ${result.status}`;
    throw new Error(`命令执行失败（${reason}）：${path.basename(command)} ${args.join(' ')}`);
  }
}

// 检查 Hook 编译依赖，缺失时在 hook 目录安装依赖，返回根目录下的 TypeScript 入口路径。
function ensureHookBuildDependencies() {
  try {
    return require.resolve('typescript/bin/tsc', { paths: [HOOK_DIR] });
  } catch (_error) {
    console.log('Hook 依赖未安装，正在执行 npm install --prefix hook ...');
  }
  const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  runCommand(npmCommand, ['install', '--prefix', HOOK_DIR, '--no-audit', '--no-fund'], ROOT_DIR);
  return require.resolve('typescript/bin/tsc', { paths: [HOOK_DIR] });
}

// 编译 Hook TypeScript 源码，确保 hook/dist/cli.js 可用于开发态包装入口。
function buildHook() {
  const tscPath = ensureHookBuildDependencies();
  console.log('编译 Hook TypeScript...');
  runCommand(process.execPath, [tscPath, '-p', 'tsconfig.json'], HOOK_DIR);
}

// 在 hook/release 生成指向 hook/dist/cli.js 的 POSIX 包装脚本，并赋予可执行权限。
function writeDevWrapper(releasePath) {
  const content = [
    '#!/bin/sh',
    `# ${DEV_WRAPPER_MARKER}`,
    'HOOK_DIR=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)',
    'exec node "$HOOK_DIR/dist/cli.js" "$@"',
    '',
  ].join('\n');
  fs.mkdirSync(path.dirname(releasePath), { recursive: true });
  fs.writeFileSync(releasePath, content, { mode: 0o755 });
  fs.chmodSync(releasePath, 0o755);
}

// 入口：非 Windows 开发态缺少可用 Hook 入口时编译并生成包装脚本，打包二进制存在时保持不动。
function main() {
  if (process.platform === 'win32') return;
  const executableName = 'whyweave-hook';
  const releasePath = path.join(RELEASE_DIR, executableName);
  if (isExecutableFile(releasePath) && !isDevWrapper(releasePath)) return;
  buildHook();
  writeDevWrapper(releasePath);
}

try {
  main();
} catch (error) {
  console.error(`Hook 开发入口准备失败：${error.message}`);
  process.exitCode = 1;
}
