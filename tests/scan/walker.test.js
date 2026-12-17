// 2026-12-16 pj 创建：仓库文件枚举、忽略、符号链接与上限截断测试
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createIgnoreMatcher } = require('../../code-index/scan/ignore');
const { walkRepository } = require('../../code-index/scan/walker');

function makeRepo() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'whyweave-walk-'));
  fs.mkdirSync(path.join(root, 'src'), { recursive: true });
  fs.mkdirSync(path.join(root, 'node_modules', 'pkg'), { recursive: true });
  fs.mkdirSync(path.join(root, 'generated'), { recursive: true });
  fs.writeFileSync(path.join(root, 'src', 'a.js'), 'const a = 1;\n');
  fs.writeFileSync(path.join(root, 'src', 'b.py'), 'b = 2\n');
  fs.writeFileSync(path.join(root, 'src', 'notes.txt'), 'notes\n');
  fs.writeFileSync(path.join(root, 'node_modules', 'pkg', 'index.js'), 'ignored\n');
  fs.writeFileSync(path.join(root, 'generated', 'g.js'), 'ignored\n');
  fs.writeFileSync(path.join(root, '.gitignore'), 'generated/\n');
  return root;
}

test('walkRepository 跳过忽略目录并返回相对路径、大小、mtime 与语言', async () => {
  const root = makeRepo();
  try {
    const matcher = createIgnoreMatcher({ rootDir: root });
    const result = await walkRepository({
      rootDir: root,
      shouldIgnore: matcher.shouldIgnore,
      languageForExtension: (ext) => ({ '.js': 'javascript', '.py': 'python' })[ext] || null,
    });
    assert.equal(result.truncated, false);
    assert.deepEqual(result.files.map((file) => [file.relativePath, file.language]), [
      ['.gitignore', 'unsupported'],
      ['src/a.js', 'javascript'],
      ['src/b.py', 'python'],
      ['src/notes.txt', 'unsupported'],
    ]);
    for (const file of result.files) {
      assert.ok(file.size > 0);
      assert.equal(typeof file.mtimeMs, 'number');
      assert.ok(file.mtimeMs > 0);
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('walkRepository 跳过符号链接与超大文件并设置截断标志', async () => {
  const root = makeRepo();
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'whyweave-outside-'));
  try {
    fs.writeFileSync(path.join(outside, 'secret.js'), 'secret\n');
    fs.symlinkSync(outside, path.join(root, 'linked'));
    fs.writeFileSync(path.join(root, 'src', 'big.js'), 'x'.repeat(200));
    const matcher = createIgnoreMatcher({ rootDir: root });
    const result = await walkRepository({
      rootDir: root,
      shouldIgnore: matcher.shouldIgnore,
      languageForExtension: (ext) => (ext === '.js' ? 'javascript' : null),
      maxFileBytes: 100,
    });
    assert.equal(result.files.some((file) => file.relativePath === 'linked/secret.js'), false);
    assert.equal(result.skippedSymlinks, 1);
    assert.equal(result.skippedLarge, 1);
    assert.equal(result.truncated, true);
    assert.equal(result.files.some((file) => file.relativePath === 'src/big.js'), false);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(outside, { recursive: true, force: true });
  }
});

test('walkRepository 超过文件数上限时截断', async () => {
  const root = makeRepo();
  try {
    const matcher = createIgnoreMatcher({ rootDir: root });
    const result = await walkRepository({
      rootDir: root,
      shouldIgnore: matcher.shouldIgnore,
      languageForExtension: () => null,
      maxFiles: 1,
    });
    assert.equal(result.files.length, 1);
    assert.equal(result.fileLimitHit, true);
    assert.equal(result.truncated, true);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
