// 2026-12-16 pj 创建：默认排除与 .gitignore 合并规则测试
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { parseGitignore, createIgnoreMatcher, isPathIgnored } = require('../../code-index/scan/ignore');

test('默认排除 .git、依赖与构建目录（含嵌套）', () => {
  const rules = [];
  assert.equal(isPathIgnored('.git/config', false, rules), true);
  assert.equal(isPathIgnored('node_modules/pkg/index.js', false, rules), true);
  assert.equal(isPathIgnored('packages/app/dist/app.js', false, rules), true);
  assert.equal(isPathIgnored('src/index.js', false, rules), false);
});

test('解析 .gitignore 模式、目录规则、锚定路径与否定规则', () => {
  const rules = parseGitignore([
    '# comment',
    '*.log',
    '!keep.log',
    'generated/',
    '/root-only.txt',
    'src/**/tmp',
  ].join('\n'));
  assert.equal(isPathIgnored('debug.log', false, rules), true);
  assert.equal(isPathIgnored('keep.log', false, rules), false);
  assert.equal(isPathIgnored('generated/code.js', false, rules), true);
  assert.equal(isPathIgnored('nested/generated/code.js', false, rules), true);
  assert.equal(isPathIgnored('root-only.txt', false, rules), true);
  assert.equal(isPathIgnored('nested/root-only.txt', false, rules), false);
  assert.equal(isPathIgnored('src/a/b/tmp', false, rules), true);
  assert.equal(isPathIgnored('src/a/b/tmp/file.js', false, rules), true);
});

test('createIgnoreMatcher 读取仓库根 .gitignore，并支持嵌套规则追加', () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'whyweave-ignore-'));
  try {
    fs.writeFileSync(path.join(tempRoot, '.gitignore'), '*.generated.js\n');
    const matcher = createIgnoreMatcher({ rootDir: tempRoot });
    assert.equal(matcher.shouldIgnore('a.generated.js', false), true);
    assert.equal(matcher.shouldIgnore('src/a.js', false), false);
    matcher.addNestedGitignore('docs', 'private.md\n');
    assert.equal(matcher.shouldIgnore('docs/private.md', false), true);
    assert.equal(matcher.shouldIgnore('other/private.md', false), false);
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});
