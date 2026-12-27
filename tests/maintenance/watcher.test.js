// 2026-12-16 pj 创建：仓库监听去抖、忽略规则、新增修改删除分类与周期轮询测试
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { RepositoryWatcher } = require('../../code-index/maintenance/watcher');

/**
 * 创建监听测试临时仓库，并返回目录清理函数供测试在停止监听后释放目录。
 * 输入：无；输出：仓库根路径与清理函数。
 */
function createWorkspace() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'whyweave-watcher-'));
  const repo = path.join(dir, 'repo');
  fs.mkdirSync(path.join(repo, 'src'), { recursive: true });
  fs.mkdirSync(path.join(repo, 'ignored'), { recursive: true });
  fs.mkdirSync(path.join(repo, 'node_modules', 'pkg'), { recursive: true });
  fs.writeFileSync(path.join(repo, '.gitignore'), 'ignored/\n');
  fs.writeFileSync(path.join(repo, 'src', 'a.js'), 'function a() { return 1; }\n');
  fs.writeFileSync(path.join(repo, 'src', 'gone.js'), 'function gone() { return 2; }\n');
  fs.writeFileSync(path.join(repo, 'ignored', 'x.js'), 'function x() { return 3; }\n');
  fs.writeFileSync(path.join(repo, 'node_modules', 'pkg', 'index.js'), 'function pkg() {}\n');
  return {
    repo,
    cleanup() {
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
    },
  };
}

function createRecorder() {
  const calls = [];
  return {
    calls,
    async onChange(changes) {
      calls.push(changes);
    },
  };
}

function waitFor(predicate, timeoutMs = 1500) {
  return new Promise((resolve, reject) => {
    const startedAt = Date.now();
    const check = () => {
      if (predicate()) {
        resolve();
        return;
      }
      if (Date.now() - startedAt > timeoutMs) {
        reject(new Error('等待监听变化超时'));
        return;
      }
      setTimeout(check, 10);
    };
    check();
  });
}

test('监听器去抖合并变化并按已知索引分类新增、修改与删除，忽略路径不入队', async (t) => {
  const { repo, cleanup } = createWorkspace();
  const recorder = createRecorder();
  const watcher = new RepositoryWatcher({
    rootDir: repo,
    debounceMs: 20,
    recursive: false,
    listIndexedFiles: async () => ['src/a.js', 'src/gone.js'],
    onChange: recorder.onChange,
  });
  t.after(() => {
    try {
      watcher.stop();
    } finally {
      cleanup();
    }
  });
  await watcher.start();
  assert.equal(watcher.mode, 'polling');
  assert.equal(watcher.isActive(), true);

  fs.writeFileSync(path.join(repo, 'src', 'a.js'), 'function a() { return 10; }\n');
  fs.writeFileSync(path.join(repo, 'src', 'new.js'), 'function added() {}\n');
  fs.unlinkSync(path.join(repo, 'src', 'gone.js'));
  fs.writeFileSync(path.join(repo, 'ignored', 'x.js'), 'function x() { return 4; }\n');
  fs.writeFileSync(path.join(repo, 'src', 'ignored.js'), 'function ignored() {}\n');

  assert.equal(watcher.recordPath('ignored/x.js'), false);
  assert.equal(watcher.recordPath('node_modules/pkg/index.js'), false);
  assert.equal(watcher.recordPath('src/a.js'), true);
  assert.equal(watcher.recordPath('src/a.js'), true);
  assert.equal(watcher.recordPath('src/new.js'), true);
  assert.equal(watcher.recordPath('src/gone.js'), true);
  assert.equal(watcher.recordPath('src/ignored.js'), true);
  fs.unlinkSync(path.join(repo, 'src', 'ignored.js'));

  await waitFor(() => recorder.calls.length >= 1);
  const changes = recorder.calls[0];
  const byPath = new Map(changes.map((change) => [change.relativePath, change.type]));
  assert.equal(changes.length, 4);
  assert.equal(byPath.get('src/a.js'), 'modified');
  assert.equal(byPath.get('src/new.js'), 'added');
  assert.equal(byPath.get('src/gone.js'), 'deleted');
  assert.equal(byPath.get('src/ignored.js'), 'deleted');
  assert.equal(byPath.has('ignored/x.js'), false);
  assert.equal(byPath.has('node_modules/pkg/index.js'), false);
});

test('非递归平台使用周期快照校验发现变化，停止后释放轮询与队列', async (t) => {
  const { repo, cleanup } = createWorkspace();
  const recorder = createRecorder();
  const watcher = new RepositoryWatcher({
    rootDir: repo,
    debounceMs: 5,
    pollIntervalMs: 20,
    recursive: false,
    listIndexedFiles: async () => ['src/a.js', 'src/gone.js'],
    onChange: recorder.onChange,
  });
  t.after(() => {
    try {
      watcher.stop();
    } finally {
      cleanup();
    }
  });
  await watcher.start();

  fs.writeFileSync(path.join(repo, 'src', 'a.js'), 'function a() { return 20; }\n');
  fs.writeFileSync(path.join(repo, 'src', 'polled.js'), 'function polled() {}\n');
  fs.unlinkSync(path.join(repo, 'src', 'gone.js'));
  fs.writeFileSync(path.join(repo, 'ignored', 'x.js'), '// ignored change\n');

  await waitFor(() => recorder.calls.some((changes) => changes.some((change) => change.relativePath === 'src/polled.js')));
  const merged = new Map();
  for (const batch of recorder.calls) {
    for (const change of batch) {
      merged.set(change.relativePath, change.type);
    }
  }
  assert.equal(merged.get('src/a.js'), 'modified');
  assert.equal(merged.get('src/polled.js'), 'added');
  assert.equal(merged.get('src/gone.js'), 'deleted');
  assert.equal(merged.has('ignored/x.js'), false);

  watcher.stop();
  assert.equal(watcher.isActive(), false);
  assert.equal(watcher.mode, 'idle');
  const callCount = recorder.calls.length;
  fs.writeFileSync(path.join(repo, 'src', 'after-stop.js'), 'function stopped() {}\n');
  await new Promise((resolve) => setTimeout(resolve, 60));
  assert.equal(recorder.calls.length, callCount);
});
