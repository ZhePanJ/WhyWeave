const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

if (process.platform === 'darwin') {
  const electronPackage = path.dirname(require.resolve('electron/package.json'));
  const infoPlist = path.join(electronPackage, 'dist', 'Electron.app', 'Contents', 'Info.plist');
  const plistBuddy = '/usr/libexec/PlistBuddy';

  if (!fs.existsSync(infoPlist)) {
    throw new Error(`Electron macOS app metadata not found: ${infoPlist}`);
  }

  for (const key of ['CFBundleName', 'CFBundleDisplayName']) {
    const currentName = execFileSync(plistBuddy, ['-c', `Print :${key}`, infoPlist], {
      encoding: 'utf8',
    }).trim();
    if (currentName !== 'WhyWeave') {
      execFileSync(plistBuddy, ['-c', `Set :${key} WhyWeave`, infoPlist]);
    }
  }
}
