// 2026-12-16 pj 创建：更新锁定版本的 Tree-sitter 运行时或语言 grammar，并重新生成 manifest 输出版本变化
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { loadManifest } = require('../code-index/assets/manifest');
const { ASSETS_DIR, LANGUAGE_SPECS, RUNTIME_PACKAGE, prepareAssets } = require('./prepare-grammars');

const REPO_ROOT = path.resolve(__dirname, '..');
const KNOWN_LANGUAGE_PACKAGES = new Map(LANGUAGE_SPECS.map((spec) => [spec.language, spec.packageName]));
const KNOWN_PACKAGES = new Set([RUNTIME_PACKAGE, ...LANGUAGE_SPECS.map((spec) => spec.packageName)]);

/**
 * 解析更新参数：支持 --language、--package、--runtime 与 @version，至少提供一项。
 * 输入：命令行参数数组；输出：npm 安装 spec 列表。
 */
function parseArguments(argv) {
  const specs = [];
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index];
    const value = argv[index + 1];
    if (flag === '--runtime') {
      assertVersionValue(flag, value);
      specs.push(`${RUNTIME_PACKAGE}@${value}`);
      index += 1;
      continue;
    }
    if (flag === '--language' || flag === '--package') {
      assertVersionValue(flag, value);
      const separator = value.lastIndexOf('@');
      const target = value.slice(0, separator);
      const version = value.slice(separator + 1);
      const packageName = flag === '--language' ? KNOWN_LANGUAGE_PACKAGES.get(target) : target;
      if (!packageName || !KNOWN_PACKAGES.has(packageName)) {
        throw new Error(`不支持的更新目标: ${target}`);
      }
      specs.push(`${packageName}@${version}`);
      index += 1;
      continue;
    }
    throw new Error(`未知参数: ${flag}`);
  }
  if (specs.length === 0) {
    throw new Error('用法: npm run grammars:update -- --language java@0.24.0 或 --package <name>@<version> 或 --runtime <version>');
  }
  return specs;
}

/**
 * 校验参数值必须为 <名称>@<版本> 或非空版本号。
 * 输入：参数名与参数值；输出：无，无效时抛出异常。
 */
function assertVersionValue(flag, value) {
  if (!value || value.startsWith('-')) {
    throw new Error(`${flag} 缺少版本值`);
  }
  if (flag !== '--runtime' && (!value.includes('@') || !value.slice(value.lastIndexOf('@') + 1))) {
    throw new Error(`${flag} 值需要形如 name@version: ${value}`);
  }
}

/**
 * 读取更新前的 manifest 版本映射，缺失时返回空映射。
 * 输入：无；输出：包名到版本的 Map。
 */
function readPreviousVersions() {
  const versions = new Map();
  try {
    const manifest = loadManifest(ASSETS_DIR);
    versions.set(manifest.runtime.package, manifest.runtime.version);
    for (const grammar of manifest.grammars) {
      versions.set(grammar.package, grammar.version);
    }
  } catch (error) {
    if (fs.existsSync(path.join(ASSETS_DIR, 'grammar-manifest.json'))) {
      throw error;
    }
  }
  return versions;
}

/**
 * 以精确版本安装指定依赖，失败时抛出包含 stderr 的错误。
 * 输入：npm spec 列表；输出：无。
 */
function installExactPackages(specs) {
  const npmBinary = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const result = spawnSync(npmBinary, ['install', '--save-exact', ...specs], {
    cwd: REPO_ROOT,
    stdio: 'inherit',
  });
  if (result.status !== 0) {
    throw new Error(`npm install 失败，退出码 ${result.status}`);
  }
}

/**
 * 对比更新前后版本并打印变化行。
 * 输入：旧版本 Map 与新 manifest；输出：无。
 */
function printVersionChanges(previous, manifest) {
  const entries = [
    { packageName: manifest.runtime.package, version: manifest.runtime.version },
    ...manifest.grammars.map((grammar) => ({ packageName: grammar.package, version: grammar.version })),
  ];
  for (const entry of entries) {
    const before = previous.get(entry.packageName) || '未记录';
    const changed = before !== entry.version;
    console.log(`${entry.packageName}: ${before} -> ${entry.version}${changed ? '' : ' (未变化)'}`);
  }
}

async function main() {
  const specs = parseArguments(process.argv.slice(2));
  const previous = readPreviousVersions();
  installExactPackages(specs);
  const manifest = await prepareAssets();
  printVersionChanges(previous, manifest);
}

if (require.main === module) {
  main().catch((error) => {
    console.error(`更新 grammar 失败: ${error.message}`);
    process.exitCode = 1;
  });
}
