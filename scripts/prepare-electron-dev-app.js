const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const APP_NAME = 'WhyWeave';
const PLIST_BUDDY = '/usr/libexec/PlistBuddy';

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
  ensureExecutablePath(electronPackage, distDirectory);
}
