// 创建时间：2026-12-18
// 创建者：pj
// 作用：测试工作区文件路径与内容搜索的排序、过滤、行号定位和结果数量限制。

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { searchWorkspaceRepositories, normalizeSearchQuery } = require('../../search/dist/main/repo-search');

function makeTempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

test('searchWorkspaceRepositories finds path and content matches across repositories', async () => {
  const root = makeTempDir('whyweave-search-');
  const repoA = path.join(root, 'repo-a');
  const repoB = path.join(root, 'repo-b');
  fs.mkdirSync(path.join(repoA, 'src'), { recursive: true });
  fs.mkdirSync(path.join(repoA, 'node_modules', 'pkg'), { recursive: true });
  fs.mkdirSync(path.join(repoB, 'docs'), { recursive: true });
  fs.writeFileSync(path.join(repoA, 'src', 'discount.js'), 'export function applyDiscount() {\n  return 0.9;\n}\n', 'utf8');
  fs.writeFileSync(path.join(repoA, 'node_modules', 'pkg', 'discount.js'), 'discount ignored\n', 'utf8');
  fs.writeFileSync(path.join(repoB, 'docs', 'discount.md'), '# Discount\n\n会员折扣计算说明。\n', 'utf8');
  fs.writeFileSync(path.join(repoB, 'docs', 'binary.bin'), Buffer.from([0, 1, 2, 3]));

  const result = await searchWorkspaceRepositories({
    repositories: [
      { repositoryIndex: 0, rootPath: repoA },
      { repositoryIndex: 1, rootPath: repoB },
    ],
    query: 'discount',
  });
  assert.equal(result.ok, true);
  assert.equal(result.truncated, false);
  const paths = result.results.map((item) => `${item.repositoryIndex}:${item.path}`);
  assert.ok(paths.includes('0:src/discount.js'));
  assert.ok(paths.includes('1:docs/discount.md'));
  assert.ok(!paths.some((item) => item.includes('node_modules')));
  assert.ok(!paths.some((item) => item.includes('binary.bin')));

  const content = await searchWorkspaceRepositories({
    repositories: [{ repositoryIndex: 0, rootPath: repoA }],
    query: 'applyDiscount',
  });
  const hit = content.results.find((item) => item.matchType === 'content');
  assert.ok(hit);
  assert.equal(hit.path, 'src/discount.js');
  assert.equal(hit.line, 1);
  assert.ok(hit.column >= 1);
  assert.match(hit.snippet, /applyDiscount/);

  const chinese = await searchWorkspaceRepositories({
    repositories: [{ repositoryIndex: 1, rootPath: repoB }],
    query: '会员折扣',
  });
  const chineseHit = chinese.results.find((item) => item.matchType === 'content');
  assert.ok(chineseHit);
  assert.equal(chineseHit.line, 3);
  fs.rmSync(root, { recursive: true, force: true });
});

test('searchWorkspaceRepositories validates query and limits results', async () => {
  const root = makeTempDir('whyweave-search-limit-');
  for (let index = 0; index < 6; index += 1) {
    fs.writeFileSync(path.join(root, `match-${index}.txt`), 'needle\nneedle\nneedle\n', 'utf8');
  }
  const limited = await searchWorkspaceRepositories({
    repositories: [{ repositoryIndex: 0, rootPath: root }],
    query: 'needle',
    maxResults: 3,
  });
  assert.equal(limited.results.length, 3);
  assert.equal(limited.truncated, true);
  assert.deepEqual(normalizeSearchQuery('  hello  '), 'hello');
  assert.equal(normalizeSearchQuery('   '), null);
  assert.equal(normalizeSearchQuery('x'.repeat(201)), null);
  fs.rmSync(root, { recursive: true, force: true });
});
