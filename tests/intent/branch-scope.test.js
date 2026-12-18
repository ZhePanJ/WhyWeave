// 创建时间：2026-12-18
// 创建者：pj
// 作用：测试分支范围解析的基线优先级、merge-base、无变更/detached/非 Git 状态与多仓库范围。

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { makeTempDir, createRepo, writeFile, commitAll, git } = require('./helpers');
const { resolveRepositoryScope, resolveBranchScope } = require('../../intent/dist/main/git/branch-scope');
const { buildBranchDiff, parseNameStatusZ } = require('../../intent/dist/main/git/diff-builder');

async function setupFeatureRepo() {
  const root = path.join(makeTempDir(), 'repo-a');
  createRepo(root);
  writeFile(root, 'src/base.js', 'export const base = 1;\n');
  commitAll(root, 'base commit');
  git(root, ['checkout', '-q', '-b', 'feature/demo']);
  writeFile(root, 'src/feature.js', 'export function feature() {\n  return 42;\n}\n');
  const featureSha = commitAll(root, 'add feature');
  git(root, ['checkout', '-q', 'main']);
  writeFile(root, 'src/main-only.js', 'export const later = true;\n');
  commitAll(root, 'advance main');
  git(root, ['checkout', '-q', 'feature/demo']);
  return { root, featureSha };
}

test('merge-base diff excludes baseline branch later commits', async () => {
  const { root } = await setupFeatureRepo();
  const scope = await resolveRepositoryScope(root);
  assert.equal(scope.state, 'ready');
  assert.equal(scope.baselineSource, 'main');
  assert.equal(scope.baseRef, 'main');
  assert.equal(scope.branch, 'feature/demo');
  assert.equal(scope.changedFiles, 1);
  const diff = await buildBranchDiff(await resolveBranchScope('space-1', [root]));
  assert.deepEqual(diff.included, ['repo-a/src/feature.js']);
  assert.ok(!diff.files[0].diffText.includes('main-only'));
});

test('origin HEAD baseline detection takes priority', async () => {
  const root = path.join(makeTempDir(), 'origin-repo');
  createRepo(root);
  writeFile(root, 'README.md', 'base\n');
  const baseSha = commitAll(root, 'base');
  git(root, ['checkout', '-q', '-b', 'develop']);
  writeFile(root, 'dev.txt', 'dev\n');
  commitAll(root, 'dev');
  git(root, ['update-ref', 'refs/remotes/origin/develop', baseSha]);
  git(root, ['symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/develop']);
  const scope = await resolveRepositoryScope(root);
  assert.equal(scope.baselineSource, 'origin_head');
  assert.equal(scope.baseRef, 'origin/develop');
});

test('detached, no base, no changes and non-git states', async () => {
  const { root } = await setupFeatureRepo();
  git(root, ['checkout', '-q', '--detach', 'HEAD']);
  assert.equal((await resolveRepositoryScope(root)).state, 'detached');

  const noBase = path.join(makeTempDir(), 'no-base');
  createRepo(noBase, 'work');
  writeFile(noBase, 'a.txt', 'a\n');
  commitAll(noBase, 'only work');
  const noBaseScope = await resolveRepositoryScope(noBase);
  assert.equal(noBaseScope.state, 'no_base');
  const withUserBase = await resolveRepositoryScope(noBase, { baseRef: 'HEAD' });
  assert.equal(withUserBase.state, 'no_changes');

  const notGit = makeTempDir('not-git-');
  assert.equal((await resolveRepositoryScope(notGit)).state, 'not_git');
});

test('multi-repository scope id is stable and sorted', async () => {
  const rootA = path.join(makeTempDir(), 'multi-a');
  const rootB = path.join(makeTempDir(), 'multi-b');
  for (const root of [rootA, rootB]) {
    createRepo(root);
    writeFile(root, 'a.txt', 'a\n');
    commitAll(root, 'base');
    git(root, ['checkout', '-q', '-b', 'feature/x']);
    writeFile(root, 'b.txt', 'b\n');
    commitAll(root, 'feature');
  }
  const first = await resolveBranchScope('space-x', [rootB, rootA]);
  const second = await resolveBranchScope('space-x', [rootA, rootB]);
  assert.equal(first.scopeId, second.scopeId);
  assert.equal(first.repositories.length, 2);
});

test('parseNameStatusZ handles rename and modify entries', () => {
  const parsed = parseNameStatusZ('M\0a.js\0R100\0old.js\0new.js\0');
  assert.deepEqual(parsed, [
    { path: 'a.js', status: 'M' },
    { path: 'new.js', oldPath: 'old.js', status: 'R' },
  ]);
});

test('user per-repository baseline overrides auto-detected baseline and reports dirty hints', async () => {
  const { root } = await setupFeatureRepo();
  const scope = await resolveRepositoryScope(root, { baseRefByRepository: { [root]: 'feature/demo' } });
  assert.equal(scope.baselineSource, 'user');
  assert.equal(scope.baseRef, 'feature/demo');
  assert.equal(scope.state, 'no_changes');

  writeFile(root, 'src/feature.js', 'export function feature() {\n  return 43;\n}\n');
  writeFile(root, 'scratch.txt', 'untracked\n');
  const dirty = await resolveRepositoryScope(root);
  assert.equal(dirty.hasUncommittedChanges, true);
  assert.equal(dirty.hasUntrackedFiles, true);
});
