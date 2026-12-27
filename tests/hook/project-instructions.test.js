// 创建时间：2026-12-25
// 创建者：pj
// 作用：验证项目指令检测、预览计划、幂等写入、CLAUDE.md 导入与项目空间仓库扫描。

const test = require('node:test');
const assert = require('node:assert/strict');
const fsPromises = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const {
  AUTHOR_NOTE_BLOCK,
  AUTHOR_NOTE_BLOCK_EN,
  MANAGED_BLOCK_START,
  MANAGED_BLOCK_END,
  getProjectInstructionTemplate,
  hasAuthorNoteInstruction,
  hasAgentsImport,
  buildProjectInstructionPlan,
  listProjectInstructionRepositories,
  scanProjectInstructions,
  initializeRepositoryInstructions,
} = require('../../project-instructions');

async function createTempRoot(t) {
  const root = await fsPromises.mkdtemp(path.join(os.tmpdir(), 'whyweave-project-instructions-'));
  t.after(async () => {
    await fsPromises.rm(root, { recursive: true, force: true });
  });
  return root;
}

async function fileExists(filePath) {
  try {
    await fsPromises.access(filePath);
    return true;
  } catch {
    return false;
  }
}

test('检测缺失 AGENTS.md 时只生成创建计划，不直接写文件', async (t) => {
  const root = await createTempRoot(t);
  const repository = path.join(root, 'repo-a');
  await fsPromises.mkdir(repository, { recursive: true });

  const plan = await buildProjectInstructionPlan(repository);
  assert.equal(plan.ok, true);
  assert.equal(plan.status, 'missing-file');
  assert.equal(plan.agentsExists, false);
  assert.deepEqual(plan.files.map((file) => file.relativePath), ['AGENTS.md']);
  assert.equal(plan.files[0].action, 'create');
  assert.equal(plan.files[0].previewContent, AUTHOR_NOTE_BLOCK);
  assert.equal(await fileExists(path.join(repository, 'AGENTS.md')), false);
});

test('按语言选择中英文作者说明指令模板', async (t) => {
  const root = await createTempRoot(t);
  const repository = path.join(root, 'repo-en');
  await fsPromises.mkdir(repository, { recursive: true });

  assert.equal(getProjectInstructionTemplate(), AUTHOR_NOTE_BLOCK);
  assert.equal(getProjectInstructionTemplate('zh'), AUTHOR_NOTE_BLOCK);
  assert.equal(getProjectInstructionTemplate('en'), AUTHOR_NOTE_BLOCK_EN);

  const plan = await buildProjectInstructionPlan(repository, 'en');
  assert.equal(plan.files[0].previewContent, AUTHOR_NOTE_BLOCK_EN);
  assert.ok(plan.files[0].previewContent.includes('### WhyWeave Author Note'));
  assert.equal(plan.files[0].previewContent.includes('### WhyWeave 作者说明'), false);

  const result = await initializeRepositoryInstructions(repository, 'en');
  assert.equal(result.ok, true);
  const content = await fsPromises.readFile(path.join(repository, 'AGENTS.md'), 'utf8');
  assert.ok(content.includes('## WhyWeave Author Note'));
  assert.ok(content.includes('not recorded'));
  assert.equal(content.includes('## WhyWeave 作者说明'), false);
  assert.equal(hasAuthorNoteInstruction(content), true);
});

test('初始化会创建 AGENTS.md 且重复执行保持幂等', async (t) => {
  const root = await createTempRoot(t);
  const repository = path.join(root, 'repo-a');
  await fsPromises.mkdir(repository, { recursive: true });

  const first = await initializeRepositoryInstructions(repository);
  assert.equal(first.ok, true);
  assert.equal(first.changed, true);
  assert.deepEqual(first.files, [{ relativePath: 'AGENTS.md', action: 'create' }]);

  const agentsPath = path.join(repository, 'AGENTS.md');
  const content = await fsPromises.readFile(agentsPath, 'utf8');
  assert.ok(content.includes(MANAGED_BLOCK_START));
  assert.ok(content.includes(MANAGED_BLOCK_END));
  assert.ok(content.includes('whyweave_author_note'));

  const plan = await buildProjectInstructionPlan(repository);
  assert.equal(plan.status, 'configured');
  assert.equal(plan.files.length, 0);

  const second = await initializeRepositoryInstructions(repository);
  assert.equal(second.ok, true);
  assert.equal(second.changed, false);
  assert.deepEqual(second.files, []);
  assert.equal(await fsPromises.readFile(agentsPath, 'utf8'), content);
});

test('已有 AGENTS.md 缺少指令时追加受管区块并保留原内容', async (t) => {
  const root = await createTempRoot(t);
  const repository = path.join(root, 'repo-b');
  await fsPromises.mkdir(repository, { recursive: true });
  const agentsPath = path.join(repository, 'AGENTS.md');
  const existing = '# Project\n\nKeep me.\n';
  await fsPromises.writeFile(agentsPath, existing, 'utf8');

  const plan = await buildProjectInstructionPlan(repository);
  assert.equal(plan.status, 'missing-instruction');
  assert.equal(plan.files.length, 1);
  assert.equal(plan.files[0].action, 'append');

  const result = await initializeRepositoryInstructions(repository);
  assert.equal(result.ok, true);
  assert.deepEqual(result.files, [{ relativePath: 'AGENTS.md', action: 'append' }]);
  const content = await fsPromises.readFile(agentsPath, 'utf8');
  assert.ok(content.startsWith('# Project\n\nKeep me.'));
  assert.equal(content.split(MANAGED_BLOCK_START).length - 1, 1);
  assert.equal(content.split(MANAGED_BLOCK_END).length - 1, 1);

  const again = await initializeRepositoryInstructions(repository);
  assert.equal(again.changed, false);
  assert.equal(await fsPromises.readFile(agentsPath, 'utf8'), content);
});

test('追加到 CRLF 文件时保持原有换行风格', async (t) => {
  const root = await createTempRoot(t);
  const repository = path.join(root, 'repo-crlf');
  await fsPromises.mkdir(repository, { recursive: true });
  const agentsPath = path.join(repository, 'AGENTS.md');
  const existing = '# Project\r\n\r\nKeep me.\r\n';
  await fsPromises.writeFile(agentsPath, existing, 'utf8');

  const result = await initializeRepositoryInstructions(repository);
  assert.equal(result.ok, true);
  const content = await fsPromises.readFile(agentsPath, 'utf8');
  assert.ok(content.startsWith('# Project\r\n\r\nKeep me.'));
  assert.ok(content.includes(`${MANAGED_BLOCK_START}\r\n`));
  assert.equal(content.replace(/\r\n/gu, '').includes('\n'), false);
});

test('识别已有作者说明标题与结构化标记，不重复追加', async (t) => {
  const root = await createTempRoot(t);
  const repository = path.join(root, 'repo-c');
  await fsPromises.mkdir(repository, { recursive: true });
  const agentsPath = path.join(repository, 'AGENTS.md');
  const existing = [
    '# Project',
    '',
    '### WhyWeave 作者说明',
    '```json',
    '{"schema_version": 1, "kind": "whyweave_author_note"}',
    '```',
    '',
  ].join('\n');
  await fsPromises.writeFile(agentsPath, existing, 'utf8');

  assert.equal(hasAuthorNoteInstruction(existing), true);
  assert.equal(hasAuthorNoteInstruction([
    '### WhyWeave Author Note',
    '```json',
    '{"schema_version": 1, "kind": "whyweave_author_note"}',
    '```',
  ].join('\n')), true);
  const plan = await buildProjectInstructionPlan(repository);
  assert.equal(plan.status, 'configured');
  assert.equal(plan.files.length, 0);

  const result = await initializeRepositoryInstructions(repository);
  assert.equal(result.changed, false);
  assert.equal(await fsPromises.readFile(agentsPath, 'utf8'), existing);
});

test('CLAUDE.md 存在时追加 @AGENTS.md 导入并保持幂等', async (t) => {
  const root = await createTempRoot(t);
  const repository = path.join(root, 'repo-d');
  await fsPromises.mkdir(repository, { recursive: true });
  const claudePath = path.join(repository, 'CLAUDE.md');
  const existingClaude = '# Claude\n\nKeep this too.\n';
  await fsPromises.writeFile(claudePath, existingClaude, 'utf8');

  const plan = await buildProjectInstructionPlan(repository);
  assert.equal(plan.status, 'missing-file');
  assert.deepEqual(plan.files.map((file) => [file.relativePath, file.action]), [
    ['AGENTS.md', 'create'],
    ['CLAUDE.md', 'append-import'],
  ]);

  const result = await initializeRepositoryInstructions(repository);
  assert.equal(result.ok, true);
  assert.deepEqual(result.files.map((file) => [file.relativePath, file.action]), [
    ['AGENTS.md', 'create'],
    ['CLAUDE.md', 'append-import'],
  ]);
  const claudeContent = await fsPromises.readFile(claudePath, 'utf8');
  assert.ok(claudeContent.startsWith('# Claude\n\nKeep this too.'));
  assert.equal(claudeContent.split('@AGENTS.md').length - 1, 1);
  assert.equal(hasAgentsImport(claudeContent), true);

  const after = await buildProjectInstructionPlan(repository);
  assert.equal(after.status, 'configured');
  assert.equal(after.files.length, 0);
  const again = await initializeRepositoryInstructions(repository);
  assert.equal(again.changed, false);
  assert.equal(await fsPromises.readFile(claudePath, 'utf8'), claudeContent);
});

test('AGENTS.md 已配置但 CLAUDE.md 未导入时只提示同步导入', async (t) => {
  const root = await createTempRoot(t);
  const repository = path.join(root, 'repo-e');
  await fsPromises.mkdir(repository, { recursive: true });
  await fsPromises.writeFile(path.join(repository, 'AGENTS.md'), AUTHOR_NOTE_BLOCK, 'utf8');
  await fsPromises.writeFile(path.join(repository, 'CLAUDE.md'), '# Claude\n', 'utf8');

  const plan = await buildProjectInstructionPlan(repository);
  assert.equal(plan.status, 'claude-import-only');
  assert.deepEqual(plan.files.map((file) => [file.relativePath, file.action]), [
    ['CLAUDE.md', 'append-import'],
  ]);

  const result = await initializeRepositoryInstructions(repository);
  assert.deepEqual(result.files, [{ relativePath: 'CLAUDE.md', action: 'append-import' }]);
  const configured = await buildProjectInstructionPlan(repository);
  assert.equal(configured.status, 'configured');
  assert.equal(configured.files.length, 0);
});

test('CLAUDE.md 已有作者说明或已有导入时不再追加', async (t) => {
  const root = await createTempRoot(t);
  const repository = path.join(root, 'repo-f');
  await fsPromises.mkdir(repository, { recursive: true });
  await fsPromises.writeFile(path.join(repository, 'AGENTS.md'), AUTHOR_NOTE_BLOCK, 'utf8');
  await fsPromises.writeFile(
    path.join(repository, 'CLAUDE.md'),
    '# Claude\n\n@AGENTS.md\n',
    'utf8',
  );

  assert.equal(hasAgentsImport('@AGENTS.md\n'), true);
  assert.equal(hasAgentsImport('see email@AGENTS.md\n'), false);
  const plan = await buildProjectInstructionPlan(repository);
  assert.equal(plan.status, 'configured');
  assert.equal(plan.files.length, 0);
});

test('扫描项目空间会去重仓库、合并空间名并隔离缺失仓库错误', async (t) => {
  const root = await createTempRoot(t);
  const spacesDirectory = path.join(root, 'spaces');
  const repoA = path.join(root, 'repo-a');
  const repoB = path.join(root, 'repo-b');
  const missingRepo = path.join(root, 'missing-repo');
  await fsPromises.mkdir(repoA, { recursive: true });
  await fsPromises.mkdir(repoB, { recursive: true });
  await fsPromises.mkdir(path.join(spacesDirectory, 'space-one'), { recursive: true });
  await fsPromises.mkdir(path.join(spacesDirectory, 'space-two'), { recursive: true });
  await fsPromises.mkdir(path.join(spacesDirectory, 'broken-space'), { recursive: true });
  await fsPromises.writeFile(
    path.join(spacesDirectory, 'space-one', 'space.json'),
    JSON.stringify({
      version: 1,
      name: 'Space One',
      repositories: [{ path: repoA }, { path: repoB }],
    }),
    'utf8',
  );
  await fsPromises.writeFile(
    path.join(spacesDirectory, 'space-two', 'space.json'),
    JSON.stringify({
      version: 1,
      name: 'Space Two',
      repositories: [{ path: repoA }, { path: missingRepo }],
    }),
    'utf8',
  );
  await fsPromises.writeFile(
    path.join(spacesDirectory, 'broken-space', 'space.json'),
    '{not json',
    'utf8',
  );

  const listed = await listProjectInstructionRepositories(spacesDirectory);
  assert.equal(listed.ok, true);
  assert.equal(listed.repositories.length, 3);
  const trackedA = listed.repositories.find((repository) => repository.path === path.resolve(repoA));
  assert.deepEqual(trackedA.spaceNames.sort(), ['Space One', 'Space Two']);

  const scan = await scanProjectInstructions({ spacesDirectory });
  assert.equal(scan.ok, true);
  assert.equal(scan.repositories.length, 3);
  const resultA = scan.repositories.find((repository) => repository.path === path.resolve(repoA));
  assert.equal(resultA.ok, true);
  assert.equal(resultA.status, 'missing-file');
  const resultMissing = scan.repositories.find((repository) => repository.path === path.resolve(missingRepo));
  assert.equal(resultMissing.ok, false);
  assert.equal(resultMissing.status, 'error');
  assert.deepEqual(resultMissing.files, []);

  const englishScan = await scanProjectInstructions({ spacesDirectory, language: 'en' });
  const englishResultA = englishScan.repositories.find((repository) => repository.path === path.resolve(repoA));
  assert.equal(englishResultA.files[0].previewContent, AUTHOR_NOTE_BLOCK_EN);
});

test('项目空间目录不存在时扫描返回空列表', async (t) => {
  const root = await createTempRoot(t);
  const scan = await scanProjectInstructions({
    spacesDirectory: path.join(root, 'not-created-yet'),
  });
  assert.deepEqual(scan, { ok: true, repositories: [] });
});
