// 2026-12-16 pj 创建：Worker 池按仓库租约、空闲回收定时器与淘汰前停止行为测试
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { WorkerPool } = require('../../code-index/maintenance/worker-pool');

function makeClientFactory(created) {
  return (repoId) => {
    const client = {
      repoId,
      terminated: 0,
      async terminate() {
        this.terminated += 1;
      },
    };
    created.push(client);
    return client;
  };
}

function waitFor(predicate, timeoutMs = 800) {
  return new Promise((resolve, reject) => {
    const startedAt = Date.now();
    const check = () => {
      if (predicate()) {
        resolve();
        return;
      }
      if (Date.now() - startedAt > timeoutMs) {
        reject(new Error('等待 Worker 回收超时'));
        return;
      }
      setTimeout(check, 5);
    };
    check();
  });
}

test('按空闲阈值回收空闲 Worker，活动租约仓库不受影响', async () => {
  let nowValue = 1000;
  const created = [];
  const recycled = [];
  const pool = new WorkerPool({
    createClient: makeClientFactory(created),
    idleTimeoutMs: 100,
    now: () => nowValue,
    onRecycle: (repoId) => recycled.push(repoId),
  });
  const clientA = await pool.acquire('repo-a');
  const clientB = await pool.acquire('repo-b');
  assert.equal(clientA.repoId, 'repo-a');
  assert.equal(pool.activeCount('repo-a'), 1);
  assert.deepEqual([...pool.activeRepoIds()].sort(), ['repo-a', 'repo-b']);
  assert.equal(pool.release('repo-a'), true);
  nowValue = 1050;
  assert.deepEqual(await pool.terminateIdle(nowValue), []);
  nowValue = 1100;
  assert.deepEqual(await pool.terminateIdle(nowValue), ['repo-a']);
  assert.equal(clientA.terminated, 1);
  assert.equal(pool.hasWorker('repo-a'), false);
  assert.equal(pool.hasWorker('repo-b'), true);
  assert.deepEqual(recycled, ['repo-a']);
  assert.equal(pool.release('repo-b'), true);
  nowValue = 1200;
  assert.deepEqual(await pool.terminateIdle(nowValue), ['repo-b']);
  assert.equal(clientB.terminated, 1);
  assert.equal(created.length, 2);
  await pool.shutdown();
});

test('空闲定时器到期自动终止 Worker，停止接口支持强制与活动保护', async () => {
  const created = [];
  const pool = new WorkerPool({
    createClient: makeClientFactory(created),
    idleTimeoutMs: 25,
  });
  try {
    const client = await pool.acquire('repo-idle');
    assert.equal(pool.release('repo-idle'), true);
    await waitFor(() => client.terminated === 1);
    assert.equal(pool.hasWorker('repo-idle'), false);
    assert.equal(pool.release('repo-idle'), false);

    const blocked = await pool.acquire('repo-active');
    assert.equal(await pool.stopRepository('repo-active', { force: false }), false);
    assert.equal(pool.hasWorker('repo-active'), true);
    assert.equal(blocked.terminated, 0);
    assert.equal(await pool.stopRepository('repo-active'), true);
    assert.equal(blocked.terminated, 1);
    assert.equal(await pool.stopRepository('repo-active'), false);

    const sharedA = pool.acquire('repo-shared');
    const sharedB = pool.acquire('repo-shared');
    const [first, second] = await Promise.all([sharedA, sharedB]);
    assert.equal(first, second);
    assert.equal(created.filter((entry) => entry.repoId === 'repo-shared').length, 1);
    assert.equal(pool.activeCount('repo-shared'), 2);
    pool.release('repo-shared');
    pool.release('repo-shared');
    assert.equal(pool.activeCount('repo-shared'), 0);
    await pool.shutdown();
    assert.equal(first.terminated, 1);
    await assert.rejects(() => pool.acquire('repo-after-close'), /已关闭/);
  } finally {
    await pool.shutdown();
  }
});
