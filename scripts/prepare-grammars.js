// 2026-12-16 pj 创建：构建期提取 Tree-sitter 运行时与语言 grammar WASM，生成并校验 manifest
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { MANIFEST_FILE_NAME, MANIFEST_SCHEMA_VERSION, assertManifestAssets, fileSha256 } = require('../code-index/assets/manifest');

const REPO_ROOT = path.resolve(__dirname, '..');
const NODE_MODULES_DIR = path.join(REPO_ROOT, 'node_modules');
const ASSETS_DIR = path.join(REPO_ROOT, 'assets', 'tree-sitter');
const RUNTIME_PACKAGE = 'web-tree-sitter';
const LANGUAGE_SPECS = [
  {
    language: 'java',
    packageName: 'tree-sitter-java',
    wasmFileName: 'tree-sitter-java.wasm',
    extensions: ['.java'],
    sample: 'class Sample { int value() { return 1; } }',
  },
  {
    language: 'javascript',
    packageName: 'tree-sitter-javascript',
    wasmFileName: 'tree-sitter-javascript.wasm',
    extensions: ['.js', '.jsx', '.mjs', '.cjs'],
    sample: 'function sample() { return 1; }',
  },
  {
    language: 'python',
    packageName: 'tree-sitter-python',
    wasmFileName: 'tree-sitter-python.wasm',
    extensions: ['.py'],
    sample: 'def sample():\n    return 1\n',
  },
];

/**
 * 读取已安装包元数据：版本、许可证与仓库地址，缺失必要字段时报错。
 * 输入：npm 包名；输出：包含 version、license、repository 的对象。
 */
function readPackageMeta(packageName) {
  const packageDir = path.join(NODE_MODULES_DIR, packageName);
  const metaPath = path.join(packageDir, 'package.json');
  if (!fs.existsSync(metaPath)) {
    throw new Error(`未安装依赖包 ${packageName}，请先执行 npm install`);
  }
  const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
  if (!meta.version || !meta.license) {
    throw new Error(`依赖包 ${packageName} 缺少版本或许可证信息`);
  }
  const repository = typeof meta.repository === 'string' ? meta.repository : meta.repository && meta.repository.url;
  const source = repository || `npm:${packageName}`;
  if (!fs.existsSync(path.join(packageDir, 'LICENSE')) && !fs.existsSync(path.join(packageDir, 'LICENSE.md'))) {
    throw new Error(`依赖包 ${packageName} 缺少许可证文件`);
  }
  return { version: meta.version, license: meta.license, source };
}

/**
 * 定位包内 WASM 文件，缺失时报错而不是静默回退。
 * 输入：包目录与 WASM 文件名；输出：WASM 绝对路径。
 */
function locateWasm(packageDir, wasmFileName) {
  const wasmPath = path.join(packageDir, wasmFileName);
  if (!fs.existsSync(wasmPath)) {
    throw new Error(`依赖包中缺少 WASM 文件: ${wasmFileName}`);
  }
  return wasmPath;
}

/**
 * 复制 WASM 到资源目录并返回目标路径。
 * 输入：源 WASM 路径与目标目录；输出：复制后的绝对路径。
 */
function copyWasm(sourcePath, targetDir) {
  const targetPath = path.join(targetDir, path.basename(sourcePath));
  fs.copyFileSync(sourcePath, targetPath);
  return targetPath;
}

/**
 * 构建 manifest 对象：运行时与三个语言 grammar 的版本、哈希、来源与许可证。
 * 输入：资源目录（已复制 WASM）；输出：manifest 对象。
 */
function buildManifest(assetsDir) {
  const runtimeDir = path.join(NODE_MODULES_DIR, RUNTIME_PACKAGE);
  const runtimeMeta = readPackageMeta(RUNTIME_PACKAGE);
  const runtimeWasm = locateWasm(runtimeDir, 'web-tree-sitter.wasm');
  const runtimeTarget = copyWasm(runtimeWasm, assetsDir);
  const grammars = LANGUAGE_SPECS.map((spec) => {
    const packageDir = path.join(NODE_MODULES_DIR, spec.packageName);
    const meta = readPackageMeta(spec.packageName);
    const wasmTarget = copyWasm(locateWasm(packageDir, spec.wasmFileName), assetsDir);
    return {
      language: spec.language,
      extensions: spec.extensions,
      wasm: path.basename(wasmTarget),
      package: spec.packageName,
      version: meta.version,
      sha256: fileSha256(wasmTarget),
      source: meta.source,
      license: meta.license,
    };
  });
  return {
    schemaVersion: MANIFEST_SCHEMA_VERSION,
    runtime: {
      package: RUNTIME_PACKAGE,
      version: runtimeMeta.version,
      wasm: path.basename(runtimeTarget),
      sha256: fileSha256(runtimeTarget),
      source: runtimeMeta.source,
      license: runtimeMeta.license,
    },
    grammars,
  };
}

/**
 * 用 web-tree-sitter 加载每个 grammar 并解析样本文本，验证与运行时兼容。
 * 输入：资源目录与 manifest；输出：无，不兼容或解析失败时抛出异常。
 */
async function smokeLoadGrammars(assetsDir, manifest) {
  const { Parser, Language } = require(RUNTIME_PACKAGE);
  const runtimeWasm = path.join(assetsDir, manifest.runtime.wasm);
  await Parser.init({ locateFile: () => runtimeWasm });
  for (const spec of LANGUAGE_SPECS) {
    const language = await Language.load(path.join(assetsDir, spec.wasmFileName));
    const parser = new Parser();
    parser.setLanguage(language);
    const tree = parser.parse(spec.sample);
    if (!tree || !tree.rootNode) {
      throw new Error(`${spec.language} grammar 冒烟解析失败`);
    }
    tree.delete();
  }
}

/**
 * 准备资源目录：复制 WASM、写入 manifest、校验哈希并冒烟加载。
 * 输入：无（使用仓库路径常量）；输出：manifest 对象。
 */
async function prepareAssets() {
  fs.mkdirSync(ASSETS_DIR, { recursive: true });
  const manifest = buildManifest(ASSETS_DIR);
  const manifestPath = path.join(ASSETS_DIR, MANIFEST_FILE_NAME);
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  assertManifestAssets(ASSETS_DIR, manifest, { verifyHashes: true });
  await smokeLoadGrammars(ASSETS_DIR, manifest);
  return manifest;
}

/**
 * 以简短行输出 manifest 中运行时与各 grammar 的版本、哈希和许可证。
 * 输入：manifest 对象；输出：无。
 */
function printManifestSummary(manifest) {
  console.log(`runtime ${manifest.runtime.package}@${manifest.runtime.version} sha256=${manifest.runtime.sha256.slice(0, 12)}`);
  for (const grammar of manifest.grammars) {
    console.log(
      `${grammar.language}: ${grammar.package}@${grammar.version} sha256=${grammar.sha256.slice(0, 12)} license=${grammar.license}`
    );
  }
}

if (require.main === module) {
  prepareAssets()
    .then((manifest) => {
      console.log(`Tree-sitter 资源已准备到 ${path.relative(REPO_ROOT, ASSETS_DIR)}`);
      printManifestSummary(manifest);
    })
    .catch((error) => {
      console.error(`准备 Tree-sitter 资源失败: ${error.message}`);
      process.exitCode = 1;
    });
}

module.exports = {
  ASSETS_DIR,
  LANGUAGE_SPECS,
  RUNTIME_PACKAGE,
  prepareAssets,
};
