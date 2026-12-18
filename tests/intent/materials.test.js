// 创建时间：2026-12-18
// 创建者：pj
// 作用：测试项目资料 Markdown 存储的上传校验、同名替换、读取、删除与路径安全。

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { makeTempDir } = require('./helpers');
const { MaterialsStore } = require('../../intent/dist/main/materials/store');
const { collectMaterialEvidence } = require('../../intent/dist/main/evidence/source-reader');

test('materials store isolates spaces and uploads only md files', async () => {
  const userData = makeTempDir('materials-');
  const sourceDir = makeTempDir('material-src-');
  const mdPath = path.join(sourceDir, 'PRD.md');
  const txtPath = path.join(sourceDir, 'notes.txt');
  fs.writeFileSync(mdPath, '# 目标\n\n实现分支意图推断。\n', 'utf8');
  fs.writeFileSync(txtPath, 'plain', 'utf8');
  const store = new MaterialsStore(userData, 'space-a');
  const otherStore = new MaterialsStore(userData, 'space-b');
  const uploaded = await store.uploadFiles([mdPath]);
  assert.equal(uploaded.length, 1);
  assert.equal(uploaded[0].name, 'PRD.md');
  assert.equal((await otherStore.list()).length, 0);
  await assert.rejects(() => store.uploadFiles([txtPath]), /仅支持上传 \.md/);

  const evidence = await collectMaterialEvidence(store);
  assert.equal(evidence.documents, 1);
  assert.deepEqual(evidence.materialIds, uploaded.map((item) => item.id));
  assert.ok(evidence.chunks.length >= 1);
  assert.equal(evidence.chunks[0].type, 'project_doc');
  assert.ok(evidence.chunks[0].lineStart >= 1);

  const second = await store.saveContent('TECH.md', '# 技术方案\n\n折扣逻辑说明。\n');
  const filtered = await collectMaterialEvidence(store, [second.id]);
  assert.equal(filtered.documents, 1);
  assert.deepEqual(filtered.materialIds, [second.id]);
  assert.ok(filtered.chunks.every((chunk) => chunk.metadata.materialId === second.id));
  const none = await collectMaterialEvidence(store, []);
  assert.equal(none.documents, 0);
  assert.equal(none.chunks.length, 0);
  await store.delete(second.id);

  const replaced = await store.saveContent('PRD.md', '# 新目标\n\n更新后的需求。\n');
  const list = await store.list();
  assert.equal(list.length, 1);
  assert.equal(list[0].id, replaced.id);
  assert.equal(await store.delete('../../etc/passwd'), false);
  assert.equal(await store.delete(replaced.id), true);
  assert.equal((await store.list()).length, 0);
  assert.equal(await store.read(replaced.id), null);
});
