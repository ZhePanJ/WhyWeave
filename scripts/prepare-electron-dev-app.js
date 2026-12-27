const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const APP_NAME = 'WhyWeave';
const PLIST_BUDDY = '/usr/libexec/PlistBuddy';

// 用应用图标覆盖开发包内默认的 Electron 图标，避免退出阶段 Dock 回退显示默认图标。
// 输入：WhyWeave.app 包路径；输出：无，源图标存在且需要更新时覆盖包内 electron.icns。
function ensureBundleIcon(namedBundle) {
  const source = path.join(__dirname, '..', 'build', 'icon.icns');
  const target = path.join(namedBundle, 'Contents', 'Resources', 'electron.icns');
  if (!fs.existsSync(source) || !fs.existsSync(path.dirname(target))) return;
  const sourceStat = fs.statSync(source);
  const targetStat = fs.existsSync(target) ? fs.statSync(target) : null;
  if (!targetStat || targetStat.size !== sourceStat.size || targetStat.mtimeMs < sourceStat.mtimeMs) {
    fs.copyFileSync(source, target);
  }
}

// 创建或复用指向 Electron.app 克隆的 WhyWeave.app 开发包，返回包内 Info.plist 路径。
function ensureNamedBundle(distDirectory) {
  const sourceBundle = path.join(distDirectory, 'Electron.app');
  const namedBundle = path.join(distDirectory, '..', 'whyweave-dev', `${APP_NAME}.app`);
  if (!fs.existsSync(namedBundle)) {
    if (!fs.existsSync(sourceBundle)) {
      throw new Error(`Electron macOS app bundle not found: ${sourceBundle}`);
    }
    fs.mkdirSync(path.dirname(namedBundle), { recursive: true });
    try {
      execFileSync('cp', ['-cR', sourceBundle, namedBundle]);
    } catch (_error) {
      fs.rmSync(namedBundle, { recursive: true, force: true });
      execFileSync('cp', ['-R', sourceBundle, namedBundle]);
    }
  }
  ensureBundleIcon(namedBundle);
  return path.join(namedBundle, 'Contents', 'Info.plist');
}

// 将 Info.plist 中的包名与显示名称改为 WhyWeave，缺失时抛出错误。
function ensureBundleName(infoPlist) {
  if (!fs.existsSync(infoPlist)) {
    throw new Error(`Electron macOS app metadata not found: ${infoPlist}`);
  }
  for (const key of ['CFBundleName', 'CFBundleDisplayName']) {
    const currentName = execFileSync(PLIST_BUDDY, ['-c', `Print :${key}`, infoPlist], {
      encoding: 'utf8',
    }).trim();
    if (currentName !== APP_NAME) {
      execFileSync(PLIST_BUDDY, ['-c', `Set :${key} ${APP_NAME}`, infoPlist]);
    }
  }
}

// 将开发包 Info.plist 的版本号同步为根 package.json 的 version，避免系统界面显示 Electron 版本。
// 输入：Info.plist 路径；输出：无，版本字段缺失时抛出 PlistBuddy 错误。
function ensureBundleVersion(infoPlist) {
  const packagePath = path.join(__dirname, '..', 'package.json');
  const version = JSON.parse(fs.readFileSync(packagePath, 'utf8')).version;
  if (typeof version !== 'string' || !version.trim()) return;
  for (const key of ['CFBundleShortVersionString', 'CFBundleVersion']) {
    const currentVersion = execFileSync(PLIST_BUDDY, ['-c', `Print :${key}`, infoPlist], {
      encoding: 'utf8',
    }).trim();
    if (currentVersion !== version) {
      execFileSync(PLIST_BUDDY, ['-c', `Set :${key} ${version}`, infoPlist]);
    }
  }
}

// 将 electron/path.txt 指向 WhyWeave.app 内的可执行文件，确保开发启动时 Dock 名称正确。
function ensureExecutablePath(electronPackage, distDirectory) {
  const namedBundle = path.join(distDirectory, '..', 'whyweave-dev', `${APP_NAME}.app`);
  const executablePath = path.posix.join(
    '..',
    'whyweave-dev',
    `${APP_NAME}.app`,
    'Contents',
    'MacOS',
    'Electron',
  );
  if (!fs.existsSync(path.join(namedBundle, 'Contents', 'MacOS', 'Electron'))) {
    throw new Error(`Electron executable not found in ${namedBundle}`);
  }
  const pathFile = path.join(electronPackage, 'path.txt');
  if (!fs.existsSync(pathFile) || fs.readFileSync(pathFile, 'utf8').trim() !== executablePath) {
    fs.writeFileSync(pathFile, executablePath);
  }
}

if (process.platform === 'darwin') {
  const electronPackage = path.dirname(require.resolve('electron/package.json'));
  const distDirectory = path.join(electronPackage, 'dist');
  const infoPlist = ensureNamedBundle(distDirectory);
  ensureBundleName(infoPlist);
  ensureBundleVersion(infoPlist);
  ensureExecutablePath(electronPackage, distDirectory);
}
