// 2026-12-16 pj 创建：资源解析器与打包清单配置测试
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const {
  loadRuntimeAssets,
  readAssetBytes,
  readGrammarWasm,
  resolveAssetsDir,
} = require('../../code-index/assets/resolver');
const { ASSETS_DIR } = require('../../scripts/prepare-grammars');

function createTempAssets(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'whyweave-resolver-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const assetsDir = resolveAssetsDir(root);
  fs.mkdirSync(assetsDir, { recursive: true });
  return { root, assetsDir };
}

function writeSampleAssets(assetsDir) {
  fs.writeFileSync(path.join(assetsDir, 'runtime.wasm'), Buffer.from([1, 2, 3]));
  fs.writeFileSync(path.join(assetsDir, 'java.wasm'), Buffer.from([4, 5]));
  const manifest = {
    schemaVersion: 1,
    runtime: {
      package: 'web-tree-sitter',
      version: '0.0.1',
      wasm: 'runtime.wasm',
      sha256: 'a'.repeat(64),
    },
    grammars: [
      {
        language: 'java',
        extensions: ['.java'],
        wasm: 'java.wasm',
        package: 'tree-sitter-java',
        version: '0.0.1',
        sha256: 'b'.repeat(64),
        source: 'npm:tree-sitter-java',
        license: 'MIT',
      },
    ],
  };
  fs.writeFileSync(path.join(assetsDir, 'grammar-manifest.json'), JSON.stringify(manifest));
  return manifest;
}

test('resolveAssetsDir 基于 appPath 解析统一资源目录', () => {
  assert.equal(resolveAssetsDir('/tmp/app'), path.join('/tmp/app', 'assets', 'tree-sitter'));
  assert.throws(() => resolveAssetsDir(''), /appPath/);
});

test('readAssetBytes 返回字节并在缺失或非法文件名时报错', (t) => {
  const { assetsDir } = createTempAssets(t);
  writeSampleAssets(assetsDir);
  assert.deepEqual([...readAssetBytes(assetsDir, 'runtime.wasm')], [1, 2, 3]);
  assert.throws(() => readAssetBytes(assetsDir, 'missing.wasm'), /缺少 Tree-sitter 资源: missing\.wasm/);
  assert.throws(() => readAssetBytes(assetsDir, '../escape.wasm'), /非法/);
});

test('loadRuntimeAssets 与 readGrammarWasm 读取对应 WASM 并校验齐全', (t) => {
  const { assetsDir } = createTempAssets(t);
  writeSampleAssets(assetsDir);
  const { manifest, runtimeWasm } = loadRuntimeAssets(assetsDir);
  assert.deepEqual([...runtimeWasm], [1, 2, 3]);
  assert.deepEqual([...readGrammarWasm(assetsDir, manifest, 'java')], [4, 5]);
  assert.throws(() => readGrammarWasm(assetsDir, manifest, 'rust'), /不存在语言: rust/);
  fs.rmSync(path.join(assetsDir, 'java.wasm'));
  assert.throws(() => loadRuntimeAssets(assetsDir), /缺少 Tree-sitter 资源: java\.wasm/);
});

test('打包配置包含 code-index 与 assets，测试与规格目录不进入安装包', () => {
  const rootPackage = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'package.json'), 'utf8'));
  const files = rootPackage.build.files;
  assert.ok(files.includes('assets/**'));
  assert.ok(files.includes('code-index/**'));
  assert.ok(files.some((pattern) => pattern.startsWith('!tests')));
  assert.ok(files.some((pattern) => pattern.startsWith('!spec')));
  assert.ok(files.some((pattern) => pattern.startsWith('!tasks')));
});

test('真实资源目录可通过 resolver 读取运行时与 grammar 字节', () => {
  const { manifest, runtimeWasm } = loadRuntimeAssets(ASSETS_DIR);
  assert.ok(runtimeWasm.length > 0);
  for (const grammar of manifest.grammars) {
    assert.ok(readGrammarWasm(ASSETS_DIR, manifest, grammar.language).length > 0);
  }
});
