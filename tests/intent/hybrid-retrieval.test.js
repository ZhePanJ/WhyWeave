// 创建时间：2026-12-18
// 创建者：pj
// 作用：测试混合检索的路径/符号加权、排除字段、去重、预算裁剪与候选证据校验。

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { makeTempDir, createRepo, writeFile, commitAll } = require('./helpers');
const { EvidenceIndexStore } = require('../../intent/dist/main/index/store');
const { EvidenceIndexer } = require('../../intent/dist/main/index/indexer');
const { buildRetrievalQuery } = require('../../intent/dist/main/retrieval/query-builder');
const { retrieveHybridEvidence } = require('../../intent/dist/main/retrieval/hybrid');
const { validateEvidence } = require('../../intent/dist/main/validation/evidence-validator');
const { MaterialsStore } = require('../../intent/dist/main/materials/store');
const { collectMaterialEvidence } = require('../../intent/dist/main/evidence/source-reader');
const { readCaptureEvents } = require('../../intent/dist/main/capture/event-reader');
const { associateEvents } = require('../../intent/dist/main/capture/association');
const { collectUserInputEvidence } = require('../../intent/dist/main/evidence/user-input');
const { resolveBranchScope } = require('../../intent/dist/main/git/branch-scope');
const { buildBranchDiff } = require('../../intent/dist/main/git/diff-builder');
const { extractChangeUnits } = require('../../intent/dist/main/git/change-units');
const { writeEvent, makeEvent } = require('./helpers');

test('hybrid retrieval boosts changed path, honors exclusions and budgets', async () => {
  const store = new EvidenceIndexStore(path.join(makeTempDir('hybrid-'), 'evidence.sqlite'));
  const chunks = [
    {
      id: 'ev-doc-path',
      type: 'project_doc',
      sourceId: 'material:m1',
      title: '文档 src/calc.js',
      path: 'src/calc.js',
      content: '计算折扣逻辑说明：折扣率由会员等级决定。',
      contentHash: 'h1',
    },
    {
      id: 'ev-doc-other',
      type: 'project_doc',
      sourceId: 'material:m2',
      title: '部署文档',
      path: 'deploy.md',
      content: '部署脚本和回滚流程。',
      contentHash: 'h2',
    },
    {
      id: 'ev-input-1',
      type: 'user_input',
      sourceId: 'event:e1',
      title: '第 1 轮用户输入',
      content: '第一轮：实现折扣计算',
      contentHash: 'h3',
      roundIndex: 1,
      eventId: 'e1',
      metadata: { excludedUserInputId: 'e1' },
    },
    {
      id: 'ev-input-2',
      type: 'user_input',
      sourceId: 'event:e2',
      title: '第 2 轮用户输入',
      content: '第二轮：折扣需要保留一位小数',
      contentHash: 'h4',
      roundIndex: 2,
      eventId: 'e2',
      metadata: { excludedUserInputId: 'e2' },
    },
    {
      id: 'ev-doc-dup',
      type: 'project_doc',
      sourceId: 'material:m3',
      title: '重复文档',
      path: 'src/calc.js',
      content: '计算折扣逻辑说明：折扣率由会员等级决定。',
      contentHash: 'h1',
    },
  ];
  new EvidenceIndexer(store).indexEvidence(chunks);
  const units = [{
    repositoryLabel: 'repo',
    path: 'src/calc.js',
    status: 'M',
    hunks: [{ oldStart: 1, oldLines: 1, newStart: 1, newLines: 5 }],
    symbols: [{ name: 'calculateDiscount', kind: 'function', lineStart: 1, lineEnd: 5 }],
    keywords: ['calculateDiscount', 'discount', 'calc'],
    addedLineCount: 5,
    deletedLineCount: 1,
  }];
  const query = buildRetrievalQuery(units, chunks);
  const result = retrieveHybridEvidence(store, query, units, {
    excludedUserInputIds: ['e1'],
    maxChunks: 3,
    maxChars: 500,
  });
  const ids = result.chunks.map((chunk) => chunk.id);
  assert.equal(ids[0], 'ev-doc-path');
  assert.ok(!ids.includes('ev-doc-dup'), 'duplicate content hash should be deduped');
  assert.ok(!ids.includes('ev-input-1'), 'excluded user input should be filtered');
  assert.ok(result.chunks.length <= 3);
  assert.ok(result.truncated || result.omitted >= 0);
  store.close();
});

test('hybrid retrieval reserves project doc quota across uploaded documents', async () => {
  const store = new EvidenceIndexStore(path.join(makeTempDir('hybrid-doc-'), 'evidence.sqlite'));
  const chunks = [];
  for (let index = 0; index < 12; index += 1) {
    chunks.push({
      id: `ev-comment-${index}`,
      type: 'comment',
      sourceId: `comment:${index}`,
      title: `注释 ${index}`,
      path: 'src/calc.js',
      lineStart: 1,
      lineEnd: 1,
      content: `折扣计算注释 ${index} calculateDiscount`,
      contentHash: `comment-${index}`,
    });
  }
  chunks.push({
    id: 'ev-doc-a',
    type: 'project_doc',
    sourceId: 'material:a',
    title: 'PRD 折扣',
    path: 'PRD.md',
    content: '需求：calculateDiscount 折扣计算需要保留一位小数。',
    contentHash: 'doc-a',
    metadata: { materialId: 'a' },
  });
  chunks.push({
    id: 'ev-doc-b',
    type: 'project_doc',
    sourceId: 'material:b',
    title: '技术方案 折扣',
    path: 'TECH.md',
    content: '折扣计算由 calculateDiscount 实现。',
    contentHash: 'doc-b',
    metadata: { materialId: 'b' },
  });
  new EvidenceIndexer(store).indexEvidence(chunks);
  const units = [{
    repositoryLabel: 'repo',
    path: 'src/calc.js',
    status: 'M',
    hunks: [{ oldStart: 1, oldLines: 1, newStart: 1, newLines: 5 }],
    symbols: [{ name: 'calculateDiscount', kind: 'function', lineStart: 1, lineEnd: 5 }],
    keywords: ['calculateDiscount', 'discount', 'calc'],
    addedLineCount: 5,
    deletedLineCount: 1,
  }];
  const query = buildRetrievalQuery(units, []);
  const result = retrieveHybridEvidence(store, query, units, { maxChunks: 10 });
  const ids = result.chunks.map((chunk) => chunk.id);
  assert.equal(result.chunks.length, 10);
  assert.ok(ids.includes('ev-doc-a'));
  assert.ok(ids.includes('ev-doc-b'));
  store.close();
});

test('evidence validator checks material, user input, comment path and commit range', async () => {
  const userData = makeTempDir('validator-data-');
  const repo = path.join(makeTempDir('validator-repo-'), 'repo');
  createRepo(repo);
  writeFile(repo, 'src/a.js', '// 注释说明\nconst value = 1;\n');
  commitAll(repo, 'base');
  const { git } = require('./helpers');
  git(repo, ['checkout', '-q', '-b', 'feature/v']);
  writeFile(repo, 'src/a.js', '// 注释说明\nconst value = 2;\n');
  const featureSha = commitAll(repo, 'feature change');
  const scope = await resolveBranchScope('space-v', [repo]);
  const diff = await buildBranchDiff(scope);
  const materials = new MaterialsStore(userData, 'space-v');
  const record = await materials.saveContent('requirement.md', '# 需求\n\n验证注释和资料。\n');
  const materialEvidence = await collectMaterialEvidence(materials);
  const eventsDir = path.join(makeTempDir('validator-events-'), 'events');
  writeEvent(eventsDir, makeEvent({
    event_id: 'evt-validate',
    hook_event: 'UserPromptSubmit',
    user_prompt: '需求：修改 value 为 2',
    repositories: [{ root: repo, branch: 'feature/v', head_sha: featureSha }],
  }));
  const events = await readCaptureEvents(eventsDir);
  const association = await associateEvents(events, scope);
  const eventsById = new Map(association.associated.map((item) => [item.event.eventId, item.event]));
  const userChunks = collectUserInputEvidence(association.associated);
  const commentChunks = await require('../../intent/dist/main/evidence/comments').collectCommentEvidence(diff);
  const commitChunks = await require('../../intent/dist/main/evidence/commits').collectCommitEvidence(scope);
  const candidates = [...materialEvidence.chunks, ...userChunks, ...commentChunks, ...commitChunks];
  const result = await validateEvidence(candidates, { materials, eventsById, scope });
  assert.equal(result.invalid.length, 0, JSON.stringify(result.invalid));
  assert.ok(result.valid.some((chunk) => chunk.type === 'project_doc'));
  assert.ok(result.valid.some((chunk) => chunk.type === 'user_input'));
  assert.ok(result.valid.some((chunk) => chunk.type === 'comment'));
  assert.ok(result.valid.some((chunk) => chunk.type === 'commit'));

  await materials.delete(record.id);
  const afterDelete = await validateEvidence(materialEvidence.chunks, { materials, eventsById, scope });
  assert.ok(afterDelete.invalid.some((item) => item.reason === 'material_missing'));

  const tampered = { ...userChunks[0], content: '被篡改的内容', contentHash: require('node:crypto').createHash('sha256').update('被篡改的内容').digest('hex') };
  const tamperedResult = await validateEvidence([tampered], { materials, eventsById, scope });
  assert.equal(tamperedResult.invalid[0].reason, 'excerpt_mismatch');

  const traversal = {
    id: 'ev-comment-evil',
    type: 'comment',
    sourceId: 'comment:evil',
    title: 'evil',
    repoRoot: scope.repositories[0].root,
    path: '../../etc/passwd',
    lineStart: 1,
    lineEnd: 1,
    content: 'x',
    contentHash: require('node:crypto').createHash('sha256').update('x').digest('hex'),
  };
  const traversalResult = await validateEvidence([traversal], { materials, eventsById, scope });
  assert.equal(traversalResult.invalid[0].reason, 'path_out_of_scope');
});
