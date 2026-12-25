// 创建时间：2026-12-16
// 创建者：pj
// 作用：按目标平台与架构构建 Hook sidecar，并调用 electron-builder 生成对应平台的 WhyWeave 安装包。

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT_DIR = path.resolve(__dirname, '..');
const HOOK_DIR = path.join(ROOT_DIR, 'hook');
const TARGETS = Object.freeze({
  'mac-arm64': { pkgTarget: 'node22-macos-arm64', hookName: 'whyweave-hook', builderFlag: '--mac' },
  'mac-x64': { pkgTarget: 'node22-macos-x64', hookName: 'whyweave-hook', builderFlag: '--mac' },
  'win-x64': { pkgTarget: 'node22-win-x64', hookName: 'whyweave-hook.exe', builderFlag: '--win' },
  'linux-x64': { pkgTarget: 'node22-linux-x64', hookName: 'whyweave-hook', builderFlag: '--linux' },
});

// 打印脚本用法、支持的平台架构选项与示例命令。
function printHelp() {
  console.log(`用法：node scripts/package-platform.js --platform <mac|win|linux|host> [--arch <x64|arm64|host>] [--dir]

选项：
  --platform, -p  目标平台，host 表示当前系统
  --arch, -a      目标架构，host 表示当前架构
  --dir           只生成未封装的目录，用于快速验证
  --help, -h      显示帮助

示例：
  ./package.sh --platform mac --arch arm64
  package.bat --platform win --arch x64
  npm run package:mac:arm64
  npm run package:mac:x64
  npm run package:win
  npm run package:linux
  npm run package:win -- --dir

输出目录：dist/electron；各平台 Hook 临时产物位于 dist/hook/<platform>-<arch>/。`);
}

// 输入命令行参数数组 argv，返回 { platform, arch, dir, help }；遇到未知参数或缺失值时报错。
function parseArgs(argv) {
  const options = { platform: 'host', arch: 'host', dir: false, help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--dir') {
      options.dir = true;
    } else if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (arg === '--platform' || arg === '-p' || arg === '--arch' || arg === '-a') {
      const value = argv[i + 1];
      if (!value || value.startsWith('-')) throw new Error(`参数 ${arg} 缺少值。`);
      if (arg === '--platform' || arg === '-p') options.platform = value;
      else options.arch = value;
      i += 1;
    } else if (arg.startsWith('--platform=')) {
      options.platform = arg.slice('--platform='.length);
    } else if (arg.startsWith('--arch=')) {
      options.arch = arg.slice('--arch='.length);
    } else {
      throw new Error(`未知参数：${arg}`);
    }
  }
  return options;
}

// 输入解析后的选项，输出受支持的 { platform, arch, key, pkgTarget, hookName, builderFlag }；不支持时抛出错误。
function resolveTarget(options) {
  const platformAliases = {
    mac: 'mac', darwin: 'mac', macos: 'mac',
    win: 'win', win32: 'win', windows: 'win',
    linux: 'linux',
  };
  const archAliases = { x64: 'x64', amd64: 'x64', arm64: 'arm64' };
  const hostPlatform = process.platform === 'darwin'
    ? 'mac'
    : (process.platform === 'win32' ? 'win' : process.platform);
  const platform = options.platform === 'host'
    ? hostPlatform
    : platformAliases[options.platform.toLowerCase()];
  if (!platform) throw new Error(`不支持的平台：${options.platform}`);
  const arch = options.arch === 'host'
    ? process.arch
    : archAliases[options.arch.toLowerCase()];
  if (!archAliases[arch]) throw new Error(`不支持的架构：${options.arch}`);
  const key = `${platform}-${arch}`;
  const target = TARGETS[key];
  if (!target) throw new Error(`暂不支持的目标：${key}`);
  return { platform, arch, key, ...target };
}

// 输入命令、参数与可选 cwd/shell，继承终端输出同步执行，无返回值；失败时抛出包含退出状态和命令内容的错误。
function runCommand(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: options.cwd || ROOT_DIR,
    stdio: 'inherit',
    shell: options.shell === true,
    env: process.env,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    const reason = result.signal ? `信号 ${result.signal}` : `退出码 ${result.status}`;
    throw new Error(`命令执行失败（${reason}）：${path.basename(command)} ${args.join(' ')}`);
  }
}

// 从指定目录解析模块路径，缺失时抛出带有安装提示的错误。
function requireResolved(moduleId, fromDir, hint) {
  try {
    return require.resolve(moduleId, { paths: [fromDir] });
  } catch (_error) {
    throw new Error(hint);
  }
}

// 解析 electron-builder 的 CLI 入口；根依赖缺失时提示先安装根依赖。
function resolveBuilderCli() {
  const packagePath = requireResolved(
    'electron-builder/package.json',
    ROOT_DIR,
    '未找到 electron-builder，请先在项目根目录执行 npm install。',
  );
  const bin = require(packagePath).bin;
  return path.resolve(path.dirname(packagePath), typeof bin === 'string' ? bin : bin['electron-builder']);
}

// 检查 Hook 依赖，缺失时在 hook 目录执行 npm install 补齐依赖。
function ensureHookDependencies() {
  try {
    requireResolved('typescript/bin/tsc', HOOK_DIR, 'missing typescript');
    requireResolved('@yao-pkg/pkg/package.json', HOOK_DIR, 'missing pkg');
    return;
  } catch (_error) {
    console.log('Hook 依赖未安装，正在执行 npm install --prefix hook ...');
  }
  const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  runCommand(npmCommand, ['install', '--prefix', HOOK_DIR, '--no-audit', '--no-fund'], {
    shell: process.platform === 'win32',
  });
}

// 检查本机 Electron 二进制；Electron 45 起不再随依赖安装自动下载，缺失时执行包内安装脚本供 electron-builder 使用。
function ensureElectronRuntime() {
  const electronDir = path.join(ROOT_DIR, 'node_modules', 'electron');
  if (fs.existsSync(path.join(electronDir, 'dist'))) return;
  const installScript = path.join(electronDir, 'install.js');
  if (!fs.existsSync(installScript)) {
    throw new Error('未找到 Electron 安装脚本，请先在项目根目录执行 npm install。');
  }
  console.log('Electron 二进制未安装，正在下载...');
  runCommand(process.execPath, [installScript], { cwd: ROOT_DIR });
}

// 判断目标是否与当前宿主平台和架构一致，用于决定是否保留本机 electronDist。
function isHostTarget(target) {
  const hostPlatform = process.platform === 'darwin'
    ? 'mac'
    : (process.platform === 'win32' ? 'win' : process.platform);
  return hostPlatform === target.platform && process.arch === target.arch;
}

// 输入目标信息，编译 TypeScript 并生成 sidecar 到独立临时目录；返回 { stagingDir, hookPath }，避免覆盖 hook/release 中本机 Hook。
function buildHook(target) {
  const tscPath = requireResolved(
    'typescript/bin/tsc',
    HOOK_DIR,
    '缺少 TypeScript 依赖，请先执行 npm install --prefix hook。',
  );
  const pkgPackagePath = requireResolved(
    '@yao-pkg/pkg/package.json',
    HOOK_DIR,
    '缺少 @yao-pkg/pkg 依赖，请先执行 npm install --prefix hook。',
  );
  const pkgBin = require(pkgPackagePath).bin;
  const pkgCli = path.resolve(
    path.dirname(pkgPackagePath),
    typeof pkgBin === 'string' ? pkgBin : pkgBin.pkg,
  );
  console.log(`[1/3] 编译 Hook（${target.pkgTarget}）...`);
  runCommand(process.execPath, [tscPath, '-p', 'tsconfig.json'], { cwd: HOOK_DIR });
  const stagingDir = path.join(ROOT_DIR, 'dist', 'hook', target.key);
  fs.rmSync(stagingDir, { recursive: true, force: true });
  fs.mkdirSync(stagingDir, { recursive: true });
  console.log(`[2/3] 打包 Hook sidecar（${target.pkgTarget}）...`);
  runCommand(
    process.execPath,
    [pkgCli, 'dist/cli.js', '--targets', target.pkgTarget, '--output', path.join(stagingDir, 'whyweave-hook')],
    { cwd: HOOK_DIR },
  );
  const hookPath = path.join(stagingDir, target.hookName);
  if (!fs.existsSync(hookPath)) throw new Error(`Hook 产物未生成：${hookPath}`);
  return { stagingDir, hookPath };
}

// 输入目标信息与 sidecar 临时目录，输出 { configPath, outputDir }；基于根 package.json 的 build 配置替换 extraResources，并在跨平台/架构构建时移除本机 electronDist。
function createBuilderConfig(target, stagingDir) {
  const rootPackage = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8'));
  const config = JSON.parse(JSON.stringify(rootPackage.build || {}));
  const relativeStaging = path.relative(ROOT_DIR, stagingDir).split(path.sep).join('/');
  config.extraResources = [{
    from: relativeStaging,
    to: 'whyweave-hook',
    filter: [target.hookName],
  }];
  if (!isHostTarget(target)) delete config.electronDist;
  const configDir = path.join(ROOT_DIR, 'dist');
  fs.mkdirSync(configDir, { recursive: true });
  const configPath = path.join(configDir, `.whyweave-builder-${target.key}.json`);
  fs.writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`, 'utf8');
  const outputDir = path.resolve(ROOT_DIR, config.directories?.output || 'dist');
  return { configPath, outputDir };
}

// 输入 electron-builder CLI 路径、目标信息、选项与临时配置路径，构建安装包或未封装目录并禁用隐式发布，无返回值；Linux 默认生成 AppImage。
function runElectronBuilder(builderCli, target, options, configPath) {
  const args = [builderCli, '--config', configPath, target.builderFlag];
  if (!options.dir && target.platform === 'linux') args.push('AppImage');
  args.push('--publish', 'never', `--${target.arch}`);
  if (options.dir) args.push('--dir');
  console.log(`[3/3] 生成 ${target.platform}-${target.arch} 应用${options.dir ? '目录' : '安装包'}...`);
  runCommand(process.execPath, args, { cwd: ROOT_DIR });
}

// 编译 intent/、search/ 与 appearance/ TypeScript 产物，确保打包使用最新编译结果。
function buildIntent() {
  console.log('编译 TypeScript...');
  const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  runCommand(npmCommand, ['run', 'intent:build'], {
    shell: process.platform === 'win32',
  });
  runCommand(npmCommand, ['run', 'search:build'], {
    shell: process.platform === 'win32',
  });
  runCommand(npmCommand, ['run', 'appearance:build'], {
    shell: process.platform === 'win32',
  });
}

// 入口：解析目标、校验工具链、编译 intent、准备宿主机 Electron 运行时、构建 Hook sidecar、生成临时配置并执行 electron-builder，结束后清理临时配置。
function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }
  const target = resolveTarget(options);
  const builderCli = resolveBuilderCli();
  console.log('准备 Tree-sitter 资源...');
  runCommand(process.execPath, [path.join(ROOT_DIR, 'scripts', 'prepare-grammars.js')]);
  buildIntent();
  if (isHostTarget(target)) ensureElectronRuntime();
  ensureHookDependencies();
  const { stagingDir, hookPath } = buildHook(target);
  const { configPath, outputDir } = createBuilderConfig(target, stagingDir);
  try {
    runElectronBuilder(builderCli, target, options, configPath);
  } finally {
    fs.rmSync(configPath, { force: true });
  }
  console.log(`完成：${target.platform}-${target.arch}，Hook sidecar：${path.relative(ROOT_DIR, hookPath)}`);
  console.log(`产物目录：${path.relative(ROOT_DIR, outputDir) || '.'}`);
}

try {
  main();
} catch (error) {
  console.error(`打包失败：${error.message}`);
  process.exitCode = 1;
}
