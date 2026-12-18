// 创建时间：2026-12-18
// 创建者：pj
// 作用：测试 Diff 忽略规则、变更单元提取、注释与提交证据采集。

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { makeTempDir, createRepo, writeFile, commitAll, git } = require('./helpers');
const { resolveBranchScope } = require('../../intent/dist/main/git/branch-scope');
const { buildBranchDiff, parseUnifiedDiff, isIgnoredPath } = require('../../intent/dist/main/git/diff-builder');
const { extractChangeUnits } = require('../../intent/dist/main/git/change-units');
const { collectCommentEvidence } = require('../../intent/dist/main/evidence/comments');
const { collectCommitEvidence } = require('../../intent/dist/main/evidence/commits');

test('diff builder ignores lockfiles, extracts units, comments and commits', async () => {
  const repo = path.join(makeTempDir(), 'diff-repo');
  createRepo(repo);
  writeFile(repo, 'package-lock.json', '{"lockfileVersion":1}\n');
  writeFile(repo, 'src/calc.js', '// 旧的计算函数\nexport function oldCalc() {\n  return 1;\n}\n');
  commitAll(repo, 'base');
  git(repo, ['checkout', '-q', '-b', 'feature/calc']);
  writeFile(repo, 'src/calc.js', [
    '// 计算折扣比例，需求来自分支改造',
    'export function calculateDiscount(price, rate) {',
    '  return price * rate;',
    '}',
  ].join('\n') + '\n');
  writeFile(repo, 'package-lock.json', '{"lockfileVersion":2}\n');
  commitAll(repo, 'add discount calculator\n\n支持批量折扣计算。');
  const scope = await resolveBranchScope('space-diff', [repo]);
  const diff = await buildBranchDiff(scope);
  assert.deepEqual(diff.included, ['diff-repo/src/calc.js']);
  assert.ok(diff.excluded.some((item) => item.path.includes('package-lock.json')));
  const units = await extractChangeUnits(diff);
  assert.equal(units.length, 1);
  assert.ok(units[0].symbols.some((symbol) => symbol.name === 'calculateDiscount'));
  assert.ok(units[0].keywords.includes('discount'));
  const comments = await collectCommentEvidence(diff);
  assert.ok(comments.length >= 1);
  assert.ok(comments[0].content.includes('计算折扣比例'));
  assert.equal(comments[0].path, 'src/calc.js');
  const commits = await collectCommitEvidence(scope);
  assert.equal(commits.length, 1);
  assert.ok(commits[0].content.includes('支持批量折扣计算'));
  assert.equal(parseUnifiedDiff('@@ -1,2 +1,3 @@\n a\n-b\n+c\n+d\n').addedLines, 2);
  assert.equal(isIgnoredPath('dist/app.js'), true);
  assert.equal(isIgnoredPath('src/app.js'), false);
});

test('comment collector skips markdown docs and ignore files', async () => {
  const repo = path.join(makeTempDir(), 'comment-filter-repo');
  createRepo(repo);
  writeFile(repo, 'src/app.js', '// 旧注释\nconst value = 1;\n');
  writeFile(repo, 'README.md', '# 旧文档\n');
  writeFile(repo, '.gitignore', '# 旧忽略\n');
  commitAll(repo, 'base');
  git(repo, ['checkout', '-q', '-b', 'feature/comment-filter']);
  writeFile(repo, 'src/app.js', '// 新的计算注释说明\nconst value = 2;\n');
  writeFile(repo, 'README.md', '# 新文档\n');
  writeFile(repo, '.gitignore', '# 新忽略\n');
  commitAll(repo, 'update');
  const scope = await resolveBranchScope('space-comment-filter', [repo]);
  const diff = await buildBranchDiff(scope);
  const comments = await collectCommentEvidence(diff);
  assert.ok(comments.some((chunk) => chunk.path === 'src/app.js'));
  assert.ok(!comments.some((chunk) => chunk.path === 'README.md'));
  assert.ok(!comments.some((chunk) => chunk.path === '.gitignore'));
});

test('untracked files included only when requested', async () => {
  const repo = path.join(makeTempDir(), 'untracked-repo');
  createRepo(repo);
  writeFile(repo, 'a.txt', 'a\n');
  commitAll(repo, 'base');
  git(repo, ['checkout', '-q', '-b', 'feature/u']);
  writeFile(repo, 'new-note.txt', '新增未跟踪说明\n');
  const scope = await resolveBranchScope('space-u', [repo], { includeUntracked: true });
  assert.equal(scope.repositories[0].state, 'ready');
  const without = await buildBranchDiff(scope, { includeUntracked: false });
  assert.equal(without.files.length, 0);
  const withUntracked = await buildBranchDiff(scope, { includeUntracked: true });
  assert.deepEqual(withUntracked.included, ['untracked-repo/new-note.txt']);
  assert.ok(withUntracked.worktreeFingerprint.length === 64);
});
