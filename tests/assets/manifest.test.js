// 2026-12-16 pj 创建：Tree-sitter manifest 读取、校验与语言映射单元测试
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const {
  MANIFEST_FILE_NAME,
  MANIFEST_SCHEMA_VERSION,
  assertManifestAssets,
  fileSha256,
  languageForExtension,
  loadManifest,
  validateManifestShape,
} = require('../../code-index/assets/manifest');
const { ASSETS_DIR } = require('../../scripts/prepare-grammars');

function createTempAssetsDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'whyweave-assets-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function writeFakeManifest(dir, manifest, files = ['runtime.wasm', 'java.wasm']) {
  for (const file of files) {
    fs.writeFileSync(path.join(dir, file), `fake-${file}`);
  }
  fs.writeFileSync(path.join(dir, MANIFEST_FILE_NAME), JSON.stringify(manifest));
}

function sampleManifest(dir) {
  return {
    schemaVersion: MANIFEST_SCHEMA_VERSION,
    runtime: {
      package: 'web-tree-sitter',
      version: '1.0.0',
      wasm: 'runtime.wasm',
      sha256: fileSha256(path.join(dir, 'runtime.wasm')),
    },
    grammars: [
      {
        language: 'java',
        extensions: ['.java'],
        wasm: 'java.wasm',
        package: 'tree-sitter-java',
        version: '1.0.0',
        sha256: fileSha256(path.join(dir, 'java.wasm')),
        source: 'npm:tree-sitter-java',
        license: 'MIT',
      },
    ],
  };
}

test('loadManifest 读取并校验结构合法的 manifest', (t) => {
  const dir = createTempAssetsDir(t);
  const manifest = {
    schemaVersion: MANIFEST_SCHEMA_VERSION,
    runtime: {
      package: 'web-tree-sitter',
      version: '1.0.0',
      wasm: 'runtime.wasm',
      sha256: 'a'.repeat(64),
    },
    grammars: [
      {
        language: 'java',
        extensions: ['.java'],
        wasm: 'java.wasm',
        package: 'tree-sitter-java',
        version: '1.0.0',
        sha256: 'b'.repeat(64),
        source: 'npm:tree-sitter-java',
        license: 'MIT',
      },
    ],
  };
  writeFakeManifest(dir, manifest, []);
  assert.deepEqual(loadManifest(dir), manifest);
});

test('validateManifestShape 拒绝缺失字段、重复语言与非法哈希', () => {
  assert.throws(() => validateManifestShape(null), /必须是对象/);
  assert.throws(() => validateManifestShape({ schemaVersion: 2 }), /schemaVersion/);
  const base = {
    schemaVersion: MANIFEST_SCHEMA_VERSION,
    runtime: { package: 'web-tree-sitter', version: '1.0.0', wasm: 'runtime.wasm', sha256: 'a'.repeat(64) },
    grammars: [
      {
        language: 'java',
        extensions: ['.java'],
        wasm: 'java.wasm',
        package: 'tree-sitter-java',
        version: '1.0.0',
        sha256: 'b'.repeat(64),
        source: 'npm:tree-sitter-java',
        license: 'MIT',
      },
    ],
  };
  validateManifestShape(base);
  const duplicate = {
    ...base,
    grammars: [base.grammars[0], { ...base.grammars[0], wasm: 'other.wasm' }],
  };
  assert.throws(() => validateManifestShape(duplicate), /语言重复/);
  const badHash = { ...base, grammars: [{ ...base.grammars[0], sha256: 'xyz' }] };
  assert.throws(() => validateManifestShape(badHash), /sha256 格式无效/);
  const badExt = { ...base, grammars: [{ ...base.grammars[0], extensions: ['java'] }] };
  assert.throws(() => validateManifestShape(badExt), /扩展名无效/);
});

test('assertManifestAssets 检查文件齐全与哈希匹配', (t) => {
  const dir = createTempAssetsDir(t);
  writeFakeManifest(dir, {}, ['runtime.wasm', 'java.wasm']);
  const manifest = sampleManifest(dir);
  assert.doesNotThrow(() => assertManifestAssets(dir, manifest, { verifyHashes: true }));
  fs.writeFileSync(path.join(dir, 'java.wasm'), 'tampered');
  assert.throws(() => assertManifestAssets(dir, manifest, { verifyHashes: true }), /哈希不匹配/);
  fs.rmSync(path.join(dir, 'java.wasm'));
  assert.throws(() => assertManifestAssets(dir, manifest), /缺少 Tree-sitter 资源/);
});

test('languageForExtension 按扩展名映射语言且未知扩展名返回 null', () => {
  const manifest = {
    grammars: [
      { language: 'java', extensions: ['.java'] },
      { language: 'javascript', extensions: ['.js', '.jsx'] },
    ],
  };
  assert.equal(languageForExtension(manifest, '.JS'), 'javascript');
  assert.equal(languageForExtension(manifest, '.java'), 'java');
  assert.equal(languageForExtension(manifest, '.ts'), null);
  assert.equal(languageForExtension(manifest, 'java'), null);
});

test('生成的 assets/tree-sitter 资源包含运行时与三种语言且校验通过', () => {
  const manifest = loadManifest(ASSETS_DIR);
  assert.equal(manifest.runtime.package, 'web-tree-sitter');
  assert.deepEqual(
    manifest.grammars.map((grammar) => grammar.language).sort(),
    ['java', 'javascript', 'python']
  );
  assert.equal(languageForExtension(manifest, '.java'), 'java');
  assert.equal(languageForExtension(manifest, '.js'), 'javascript');
  assert.equal(languageForExtension(manifest, '.py'), 'python');
  for (const grammar of manifest.grammars) {
    assert.ok(grammar.version);
    assert.ok(grammar.license);
    assert.ok(grammar.source);
  }
  assert.doesNotThrow(() => assertManifestAssets(ASSETS_DIR, manifest, { verifyHashes: true }));
});
