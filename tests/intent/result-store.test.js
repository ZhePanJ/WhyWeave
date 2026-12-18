// 创建时间：2026-12-18
// 创建者：pj
// 作用：测试分支意图结果存储的历史快照保留、旧 latest 迁移、倒序排序与历史标识回填。

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { ResultStore } = require('../../intent/dist/main/storage/result-store');

const SCOPE_ID = 'a'.repeat(32);
const CACHE_KEY = 'b'.repeat(32);

function makeResult(overrides = {}) {
  return {
    resultVersion: 2,
    scopeId: SCOPE_ID,
    cacheKey: CACHE_KEY,
    status: 'ready',
    staleReasons: [],
    generatedAt: '2026-12-18T10:00:00.000Z',
    provider: 'fake',
    model: 'fake-model',
    promptVersion: 'branch-infer-v4',
    validatorVersion: 'v1',
    evidenceHash: 'evidence',
    scope: {
      spaceId: 'space',
      scopeId: SCOPE_ID,
      repositories: [],
      includeUncommitted: false,
      includeUntracked: false,
      worktreeFingerprint: '',
      changedFiles: 0,
      headKey: '',
      baseKey: '',
    },
    goal: '目标',
    summary: '摘要',
    decisions: [],
    uncertainties: [],
    stats: {
      documents: 0,
      userInputs: 0,
      authorNotes: 0,
      comments: 0,
      commits: 0,
      codeFiles: 0,
      discardedEvents: 0,
      unassociatedEvents: 0,
      truncated: false,
      omittedCandidates: 0,
      totalCharacters: 0,
    },
    excludedUserInputIds: [],
    excludedRecordIds: [],
    ...overrides,
  };
}

function makeStore() {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'whyweave-result-store-'));
  return { directory, store: new ResultStore(directory) };
}

test('result store keeps every generation with same cache key sorted newest first', async () => {
  const { store } = makeStore();
  const older = makeResult({
    historyId: '000000000000000000000001',
    generatedAt: '2026-12-18T10:00:00.000Z',
    goal: 'older',
  });
  const newer = makeResult({
    historyId: '000000000000000000000002',
    generatedAt: '2026-12-18T11:00:00.000Z',
    goal: 'newer',
  });
  await store.write(older);
  await store.write(newer);

  const history = await store.list(SCOPE_ID);
  assert.equal(history.length, 2);
  assert.deepEqual(history.map((item) => item.goal), ['newer', 'older']);
  assert.equal((await store.readLatest(SCOPE_ID)).goal, 'newer');
  assert.equal((await store.read(SCOPE_ID, CACHE_KEY)).goal, 'newer');
});

test('result store preserves legacy latest result and fills historyId on read', async () => {
  const { directory, store } = makeStore();
  const legacy = makeResult({ generatedAt: '2026-12-18T09:00:00.000Z', goal: 'legacy' });
  delete legacy.historyId;
  const latestDir = path.join(directory, 'intent-inferences', 'v1', 'latest');
  fs.mkdirSync(latestDir, { recursive: true });
  fs.writeFileSync(path.join(latestDir, `${SCOPE_ID}.json`), JSON.stringify(legacy), 'utf8');

  const latest = await store.readLatest(SCOPE_ID);
  assert.match(latest.historyId, /^[0-9a-f]{24}$/);

  const current = makeResult({
    historyId: '0000000000000000000000aa',
    generatedAt: '2026-12-18T12:00:00.000Z',
    goal: 'current',
  });
  await store.write(current);

  const history = await store.list(SCOPE_ID);
  assert.deepEqual(history.map((item) => item.goal), ['current', 'legacy']);
  assert.equal(history[1].historyId, latest.historyId);
});
