// 创建时间：2026-12-18
// 创建者：pj
// 作用：测试证据索引增量更新、删除清理、中英文分词与 BM25 检索。

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { makeTempDir } = require('./helpers');
const { analyzeText, tokenizeQuery } = require('../../intent/dist/main/index/tokenizer');
const { EvidenceIndexStore } = require('../../intent/dist/main/index/store');
const { EvidenceIndexer } = require('../../intent/dist/main/index/indexer');

function chunk(overrides) {
  return {
    id: overrides.id,
    type: overrides.type || 'project_doc',
    sourceId: overrides.sourceId || 'material:one',
    title: overrides.title || '文档',
    content: overrides.content || '',
    contentHash: overrides.contentHash || `hash-${overrides.id}`,
    ...overrides,
  };
}

test('tokenizer handles Chinese bigrams and code identifiers', () => {
  const tokens = tokenizeQuery('calculateDiscount 分支意图 需求变化');
  assert.ok(tokens.includes('calculatediscount'));
  assert.ok(tokens.includes('calculate'));
  assert.ok(tokens.includes('discount'));
  assert.ok(tokens.includes('分支'));
  assert.ok(tokens.includes('需求'));
  assert.equal(analyzeText('需求变化 需求').get('需求'), 2);
});

test('index syncs incrementally, removes stale sources and ranks with BM25', () => {
  const dbPath = path.join(makeTempDir('index-'), 'evidence.sqlite');
  const store = new EvidenceIndexStore(dbPath);
  const indexer = new EvidenceIndexer(store);
  const first = chunk({
    id: 'ev-doc-1',
    title: 'PRD',
    content: '分支意图推断需要逐轮保留用户输入作为需求变化证据',
  });
  const second = chunk({
    id: 'ev-comment-1',
    type: 'comment',
    sourceId: 'comment:repo:src/a.js:1',
    title: '注释 a.js',
    content: '折扣计算函数',
  });
  const firstResult = indexer.indexEvidence([first, second]);
  assert.equal(firstResult.indexed, 2);
  const skipped = indexer.indexEvidence([first, second]);
  assert.equal(skipped.skipped, 2);
  assert.equal(skipped.removed, 0);

  const hits = store.searchBm25(tokenizeQuery('逐轮用户输入 需求变化'), 10);
  assert.equal(hits[0].chunkId, 'ev-doc-1');
  assert.ok(hits[0].score > 0);

  const updated = chunk({
    id: 'ev-doc-1-v2',
    title: 'PRD',
    content: '新的文档只讨论部署流程',
  });
  const updatedResult = indexer.indexEvidence([updated]);
  assert.equal(updatedResult.indexed, 1);
  assert.equal(updatedResult.removed, 2);
  assert.equal(store.getChunk('ev-doc-1'), null);
  assert.equal(store.getChunk('ev-doc-1-v2')?.content.includes('部署流程'), true);
  assert.equal(store.allChunks().length, 1);
  store.close();
});
