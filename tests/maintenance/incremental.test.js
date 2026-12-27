// 2026-12-16 pj 创建：单文件增量重解析、跨文件重新绑定、删除清理与重开哈希校验测试
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { openRepositoryDatabase } = require('../../code-index/store/repository');
const { scanRepository } = require('../../code-index/scan/scanner');
const { bindRepository, BINDER_VERSION } = require('../../code-index/binder/binder');
const {
  applyIncrementalChanges,
  reconcileRepository,
} = require('../../code-index/maintenance/incremental');
const { ParserWorkerClient } = require('../../code-index/parser/worker-client');
const { ASSETS_DIR } = require('../../scripts/prepare-grammars');
const { loadManifest } = require('../../code-index/assets/manifest');

function createCountingParser(client) {
  const counts = {};
  return {
    counts,
    async parse(payload) {
      counts[payload.relativePath] = (counts[payload.relativePath] || 0) + 1;
      return client.parse(payload);
    },
  };
}

/**
 * 创建临时仓库并完成初始扫描与绑定，同时注册按顺序释放资源的清理钩子。
 * 输入：测试上下文与相对路径到文件内容的映射；输出：仓库目录、数据库、解析器与 manifest。
 */
async function setupRepository(t, files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'whyweave-incremental-'));
  let db = null;
  let client = null;
  t.after(async () => {
    try {
      if (client) {
        await client.terminate();
      }
    } finally {
      try {
        if (db) {
          db.close();
        }
      } finally {
        fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
      }
    }
  });
  const repo = path.join(dir, 'repo');
  fs.mkdirSync(repo, { recursive: true });
  for (const [relativePath, content] of Object.entries(files)) {
    const absolutePath = path.join(repo, relativePath);
    fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
    fs.writeFileSync(absolutePath, content);
  }
  db = openRepositoryDatabase(path.join(dir, 'index.sqlite'));
  client = new ParserWorkerClient({ assetsDir: ASSETS_DIR, timeoutMs: 15000 });
  const parser = createCountingParser(client);
  const manifest = loadManifest(ASSETS_DIR);
  const initial = await scanRepository({
    db,
    rootDir: repo,
    manifest,
    parserClient: parser,
    parserVersion: '1',
    binderVersion: '1',
    now: 1000,
  });
  assert.equal(initial.status, 'ready');
  bindRepository(db);
  return { dir, repo, db, parser, manifest };
}

function listBindings(db) {
  return db.prepare(`
    SELECT f.relative_path, r.name, r.role, b.status, b.method, b.target_symbol_id, b.target_file_id,
           s.qualified_name AS target_symbol
    FROM reference_sites r
    JOIN files f ON f.file_id = r.file_id
    JOIN reference_bindings b ON b.reference_id = r.reference_id
    LEFT JOIN symbols s ON s.symbol_id = b.target_symbol_id
    ORDER BY f.relative_path, r.start_byte
  `).all().map((row) => ({ ...row }));
}

test('修改文件只重解析该文件，符号变化后同仓库其他文件引用目标更新', async (t) => {
  const setup = await setupRepository(t, {
    'src/base.js': 'export function run() { return 1; }\n',
    'src/service.js': "import { run } from './base.js';\nexport function main() { return run(); }\n",
  });
  const { repo, db, parser, manifest } = setup;
  const before = listBindings(db).find((row) => row.relative_path === 'src/service.js' && row.name === 'run' && row.role === 'call');
  assert.equal(before.status, 'resolved');
  assert.equal(before.target_symbol, 'run');
  const oldSymbolId = Number(before.target_symbol_id);
  assert.equal(parser.counts['src/base.js'], 1);
  assert.equal(parser.counts['src/service.js'], 1);

  fs.writeFileSync(path.join(repo, 'src', 'base.js'), 'export function run() { return 2; }\n');
  const result = await applyIncrementalChanges({
    db,
    rootDir: repo,
    changes: [{ relativePath: 'src/base.js', type: 'modified' }],
    manifest,
    parserClient: parser,
    now: 2000,
  });
  assert.equal(result.status, 'ready');
  assert.equal(result.parsed, 1);
  assert.equal(parser.counts['src/base.js'], 2);
  assert.equal(parser.counts['src/service.js'], 1);
  const after = listBindings(db).find((row) => row.relative_path === 'src/service.js' && row.name === 'run' && row.role === 'call');
  assert.equal(after.status, 'resolved');
  assert.equal(after.method, 'import_path');
  assert.equal(after.target_symbol, 'run');
  assert.notEqual(Number(after.target_symbol_id), oldSymbolId);
  const currentRun = db.prepare(`
    SELECT s.symbol_id FROM symbols s
    JOIN files f ON f.file_id = s.file_id
    WHERE f.relative_path = 'src/base.js' AND s.name = 'run'
  `).get();
  assert.equal(Number(after.target_symbol_id), Number(currentRun.symbol_id));
});

test('删除文件清理记录并使相关绑定失效，不保留指向已删除符号的已解析绑定', async (t) => {
  const setup = await setupRepository(t, {
    'src/base.js': 'export function run() { return 1; }\n',
    'src/service.js': "import { run } from './base.js';\nexport function main() { return run(); }\n",
  });
  const { repo, db, parser, manifest } = setup;
  fs.unlinkSync(path.join(repo, 'src', 'base.js'));
  const result = await applyIncrementalChanges({
    db,
    rootDir: repo,
    changes: [{ relativePath: 'src/base.js', type: 'deleted' }],
    manifest,
    parserClient: parser,
    now: 3000,
  });
  assert.equal(result.status, 'ready');
  assert.equal(result.removed, 1);
  const remainingFile = db.prepare("SELECT COUNT(*) AS count FROM files WHERE relative_path = 'src/base.js'").get();
  assert.equal(remainingFile.count, 0);
  const serviceCall = listBindings(db).find((row) => row.relative_path === 'src/service.js' && row.name === 'run' && row.role === 'call');
  assert.ok(serviceCall);
  assert.equal(serviceCall.status, 'unresolved');
  const staleResolved = db.prepare(`
    SELECT COUNT(*) AS count FROM reference_bindings
    WHERE status = 'resolved' AND target_symbol_id IS NULL
  `).get().count;
  assert.equal(staleResolved, 0);
  const dangling = db.prepare(`
    SELECT COUNT(*) AS count FROM reference_bindings b
    LEFT JOIN symbols s ON s.symbol_id = b.target_symbol_id
    WHERE b.target_symbol_id IS NOT NULL AND s.symbol_id IS NULL
  `).get().count;
  assert.equal(dangling, 0);
});

test('重新绑定失败时失效全部已解析绑定并标记错误状态', async (t) => {
  const setup = await setupRepository(t, {
    'src/base.js': 'export function run() { return 1; }\n',
    'src/service.js': "import { run } from './base.js';\nexport function main() { return run(); }\n",
  });
  const { repo, db, parser, manifest } = setup;
  fs.unlinkSync(path.join(repo, 'src', 'base.js'));
  const result = await applyIncrementalChanges({
    db,
    rootDir: repo,
    changes: [{ relativePath: 'src/base.js', type: 'deleted' }],
    manifest,
    parserClient: parser,
    now: 4000,
    bindFn() {
      throw new Error('模拟绑定器失败');
    },
  });
  assert.equal(result.status, 'error');
  assert.match(result.error, /模拟绑定器失败/);
  const state = db.prepare('SELECT * FROM index_state WHERE id = 1').get();
  assert.equal(state.binding_status, 'error');
  assert.match(state.error_message, /重新绑定失败/);
  const resolved = db.prepare("SELECT COUNT(*) AS count FROM reference_bindings WHERE status = 'resolved'").get().count;
  assert.equal(resolved, 0);
});

test('重新打开仓库校验发现监听遗漏的新增修改删除并仅解析变化文件', async (t) => {
  const setup = await setupRepository(t, {
    'src/keep.js': 'export function keep() { return 1; }\n',
    'src/change.js': 'export function change() { return 1; }\n',
    'src/remove.js': 'export function remove() { return 1; }\n',
  });
  const { repo, db, parser, manifest } = setup;
  fs.writeFileSync(path.join(repo, 'src', 'change.js'), 'export function change() { return 2; }\n');
  fs.writeFileSync(path.join(repo, 'src', 'new.js'), 'export function created() { return 3; }\n');
  fs.unlinkSync(path.join(repo, 'src', 'remove.js'));

  const result = await reconcileRepository({
    db,
    rootDir: repo,
    manifest,
    parserClient: parser,
    now: 5000,
  });
  assert.equal(result.status, 'ready');
  const changedPaths = new Map(result.changes.map((change) => [change.relativePath, change.type]));
  assert.equal(changedPaths.get('src/change.js'), 'modified');
  assert.equal(changedPaths.get('src/new.js'), 'added');
  assert.equal(changedPaths.get('src/remove.js'), 'deleted');
  assert.equal(result.parsed, 2);
  assert.equal(result.removed, 1);
  assert.equal(parser.counts['src/keep.js'], 1);
  assert.equal(parser.counts['src/change.js'], 2);
  assert.equal(parser.counts['src/new.js'], 1);
  assert.equal(parser.counts['src/remove.js'], 1);
  const paths = db.prepare('SELECT relative_path FROM files ORDER BY relative_path').all().map((row) => row.relative_path);
  assert.deepEqual(paths, ['src/change.js', 'src/keep.js', 'src/new.js']);
  const stateAfter = db.prepare('SELECT * FROM index_state WHERE id = 1').get();
  assert.equal(stateAfter.syntax_status, 'ready');
  assert.equal(stateAfter.binding_status, 'ready');
  assert.equal(stateAfter.scan_generation, 2);
  assert.equal(stateAfter.last_success_at, 5000);
  assert.equal(stateAfter.error_message, null);

  const again = await reconcileRepository({
    db,
    rootDir: repo,
    manifest,
    parserClient: parser,
    now: 6000,
  });
  assert.equal(again.status, 'ready');
  assert.equal(again.changes.length, 0);
  assert.equal(again.parsed, 0);
  assert.equal(parser.counts['src/keep.js'], 1);
  const stateAgain = db.prepare('SELECT * FROM index_state WHERE id = 1').get();
  assert.equal(stateAgain.scan_generation, 3);
  assert.equal(stateAgain.last_success_at, 6000);
});

test('重新打开校验发现绑定器版本变化时文件无变化也重新绑定', async (t) => {
  const setup = await setupRepository(t, {
    'src/base.js': 'export function run() { return 1; }\n',
    'src/service.js': "import { run } from './base.js';\nexport function main() { return run(); }\n",
  });
  const { repo, db, parser, manifest } = setup;
  db.prepare("UPDATE reference_bindings SET status = 'unresolved', target_symbol_id = NULL, target_file_id = NULL, method = NULL, confidence = NULL").run();
  db.prepare("UPDATE index_state SET binder_version = '1', binding_status = 'pending' WHERE id = 1").run();
  const result = await reconcileRepository({
    db,
    rootDir: repo,
    manifest,
    parserClient: parser,
    now: 6500,
  });
  assert.equal(result.status, 'ready');
  assert.equal(result.changes.length, 0);
  assert.equal(result.parsed, 0);
  assert.equal(parser.counts['src/base.js'], 1);
  assert.equal(parser.counts['src/service.js'], 1);
  const row = listBindings(db).find((entry) => entry.relative_path === 'src/service.js' && entry.name === 'run' && entry.role === 'call');
  assert.equal(row.status, 'resolved');
  assert.equal(row.method, 'import_path');
  const state = db.prepare('SELECT * FROM index_state WHERE id = 1').get();
  assert.equal(state.binder_version, BINDER_VERSION);
  assert.equal(state.binding_status, 'ready');
});

test('重新校验取消或失败保留旧文件记录并标记状态', async (t) => {
  const setup = await setupRepository(t, {
    'src/keep.js': 'export function keep() { return 1; }\n',
  });
  const { repo, db, parser, manifest } = setup;
  fs.writeFileSync(path.join(repo, 'src', 'extra.js'), 'export function extra() { return 2; }\n');
  const cancelled = await reconcileRepository({
    db,
    rootDir: repo,
    manifest,
    parserClient: parser,
    isCancelled: () => true,
    now: 7000,
  });
  assert.equal(cancelled.status, 'cancelled');
  const filesAfterCancel = db.prepare('SELECT relative_path FROM files').all().map((row) => row.relative_path);
  assert.deepEqual(filesAfterCancel, ['src/keep.js']);
  const stateAfterCancel = db.prepare('SELECT * FROM index_state WHERE id = 1').get();
  assert.equal(stateAfterCancel.syntax_status, 'ready');
  assert.match(stateAfterCancel.error_message, /取消/);

  const fileAsRoot = path.join(repo, 'src', 'keep.js');
  const failed = await reconcileRepository({
    db,
    rootDir: fileAsRoot,
    manifest,
    parserClient: parser,
    now: 8000,
  });
  assert.equal(failed.status, 'error');
  const filesAfterFail = db.prepare('SELECT relative_path FROM files').all().map((row) => row.relative_path);
  assert.deepEqual(filesAfterFail, ['src/keep.js']);
  const stateAfterFail = db.prepare('SELECT * FROM index_state WHERE id = 1').get();
  assert.equal(stateAfterFail.syntax_status, 'ready');
  assert.match(stateAfterFail.error_message, /重新校验仓库失败/);
});
