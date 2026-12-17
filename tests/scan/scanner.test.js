// 2026-12-16 pj 创建：单文件事务持久化与全量扫描（代次清理、状态、进度、取消）测试
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { openRepositoryDatabase } = require('../../code-index/store/repository');
const { scanFile, scanRepository } = require('../../code-index/scan/scanner');
const { walkRepository } = require('../../code-index/scan/walker');
const { createIgnoreMatcher } = require('../../code-index/scan/ignore');

function makeFacts(name) {
  return {
    scopes: [
      { kind: 'module', name: null, parentIndex: null, startByte: 0, endByte: 100, startRow: 0, startColumn: 0, endRow: 5, endColumn: 0 },
      { kind: 'function', name, parentIndex: 0, startByte: 4, endByte: 80, startRow: 0, startColumn: 4, endRow: 4, endColumn: 1 },
    ],
    symbols: [
      { name, qualifiedName: name, kind: 'function', scopeIndex: 0, signature: `${name}()`, startByte: 4, endByte: 20, startRow: 0, startColumn: 4, endRow: 0, endColumn: 20 },
    ],
    references: [
      { name: 'helper', role: 'call', scopeIndex: 1, ownerSymbolIndex: 0, detail: null, startByte: 30, endByte: 36, startRow: 1, startColumn: 2, endRow: 1, endColumn: 8 },
    ],
  };
}

function makeParserStub() {
  let calls = 0;
  return {
    get calls() {
      return calls;
    },
    async parse({ relativePath, language, text }) {
      calls += 1;
      if (language === 'unsupported') {
        return { status: 'unsupported' };
      }
      if (text.includes('SYNTAX_ERROR')) {
        return { status: 'parse_error', language, message: 'bad syntax' };
      }
      return { status: 'parsed', language, facts: makeFacts(path.basename(relativePath, path.extname(relativePath))) };
    },
  };
}

function makeTempRepo() {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'whyweave-scan-'));
  const root = path.join(base, 'repo');
  const dbPath = path.join(base, 'index.sqlite');
  fs.mkdirSync(path.join(root, 'src'), { recursive: true });
  return { root, dbPath };
}

test('scanFile 内容哈希相同且版本一致时不重新解析；mtime/size 相同但内容变化仍重建', async () => {
  const { root, dbPath } = makeTempRepo();
  const db = openRepositoryDatabase(dbPath);
  try {
    const filePath = path.join(root, 'src', 'a.js');
    fs.writeFileSync(filePath, 'function a() { helper(); }\n');
    const parser = makeParserStub();
    const rootPath = fs.realpathSync(root);
    const first = await walkRepository({
      rootDir: rootPath,
      shouldIgnore: createIgnoreMatcher({ rootDir: rootPath }).shouldIgnore,
      languageForExtension: (ext) => (ext === '.js' ? 'javascript' : null),
    });
    const file = first.files.find((entry) => entry.relativePath === 'src/a.js');
    const firstOutcome = await scanFile({ db, rootPath, file, parserClient: parser, grammarVersion: '0.25.0' });
    assert.equal(firstOutcome.parsed, true);
    assert.equal(parser.calls, 1);
    const secondOutcome = await scanFile({ db, rootPath, file, parserClient: parser, grammarVersion: '0.25.0' });
    assert.equal(secondOutcome.parsed, false);
    assert.equal(parser.calls, 1);
    const stat = fs.statSync(filePath);
    fs.writeFileSync(filePath, 'function b() { helper(); }\n');
    fs.utimesSync(filePath, stat.atime, stat.mtime);
    await scanFile({
      db,
      rootPath,
      file: { ...file, size: fs.statSync(filePath).size, mtimeMs: Math.trunc(stat.mtimeMs) },
      parserClient: parser,
      grammarVersion: '0.25.0',
    });
    assert.equal(parser.calls, 2);
    const row = db.prepare('SELECT relative_path, parse_status, sha256, size, mtime_ms, grammar_version FROM files').get();
    assert.equal(row.parse_status, 'parsed');
    assert.equal(row.grammar_version, '0.25.0');
    assert.ok(row.sha256.length === 64);
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM scopes').get().count, 2);
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM symbols').get().count, 1);
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM reference_sites').get().count, 1);
  } finally {
    db.close();
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('scanFile 重建失败时事务回滚并保留旧事实', async () => {
  const { root, dbPath } = makeTempRepo();
  const db = openRepositoryDatabase(dbPath);
  try {
    const filePath = path.join(root, 'src', 'a.js');
    fs.writeFileSync(filePath, 'function a() { helper(); }\n');
    const parser = makeParserStub();
    const rootPath = fs.realpathSync(root);
    const first = await walkRepository({
      rootDir: rootPath,
      shouldIgnore: createIgnoreMatcher({ rootDir: rootPath }).shouldIgnore,
      languageForExtension: (ext) => (ext === '.js' ? 'javascript' : null),
    });
    const file = first.files.find((entry) => entry.relativePath === 'src/a.js');
    await scanFile({ db, rootPath, file, parserClient: parser, grammarVersion: '0.25.0' });
    db.exec("CREATE TRIGGER fail_symbol BEFORE INSERT ON symbols BEGIN SELECT RAISE(ABORT, 'boom'); END");
    fs.writeFileSync(filePath, 'function changed() { helper(); }\n');
    await assert.rejects(() => scanFile({ db, rootPath, file, parserClient: parser, grammarVersion: '0.25.0', force: true }), /boom/);
    assert.equal(db.prepare('SELECT name FROM symbols').get().name, 'a');
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM scopes').get().count, 2);
  } finally {
    db.close();
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('scanRepository 完整成功后清理已消失文件并记录状态与版本', async () => {
  const { root, dbPath } = makeTempRepo();
  const db = openRepositoryDatabase(dbPath);
  try {
    fs.writeFileSync(path.join(root, 'src', 'a.js'), 'a\n');
    fs.writeFileSync(path.join(root, 'src', 'b.js'), 'b\n');
    const manifest = {
      runtime: { version: '0.27.3' },
      grammars: [{ language: 'javascript', extensions: ['.js'], version: '0.25.0' }],
    };
    const parser = makeParserStub();
    const options = {
      db,
      rootDir: root,
      manifest,
      parserClient: parser,
      parserVersion: '1',
      binderVersion: '1',
      now: 12345,
    };
    const first = await scanRepository(options);
    assert.equal(first.status, 'ready');
    assert.equal(first.processed, 2);
    assert.equal(parser.calls, 2);
    fs.rmSync(path.join(root, 'src', 'b.js'));
    const second = await scanRepository({ ...options, now: 23456 });
    assert.equal(second.removed, 1);
    assert.equal(second.parsed, 0);
    assert.equal(parser.calls, 2);
    const paths = db.prepare('SELECT relative_path FROM files ORDER BY relative_path').all().map((row) => row.relative_path);
    assert.deepEqual(paths, ['src/a.js']);
    const state = db.prepare('SELECT * FROM index_state WHERE id = 1').get();
    assert.equal(state.syntax_status, 'ready');
    assert.equal(state.scan_generation, 2);
    assert.equal(state.last_success_at, 23456);
    assert.equal(state.truncated, 0);
    assert.equal(state.parser_version, '1');
    assert.equal(state.binder_version, '1');
    assert.ok(state.runtime_versions_hash.length === 64);
  } finally {
    db.close();
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('scanRepository 截断扫描保留旧文件记录并标记 truncated', async () => {
  const { root, dbPath } = makeTempRepo();
  const db = openRepositoryDatabase(dbPath);
  try {
    fs.writeFileSync(path.join(root, 'src', 'a.js'), 'a\n');
    fs.writeFileSync(path.join(root, 'src', 'b.js'), 'b\n');
    const parser = makeParserStub();
    const manifest = {
      runtime: { version: '0.27.3' },
      grammars: [{ language: 'javascript', extensions: ['.js'], version: '0.25.0' }],
    };
    await scanRepository({ db, rootDir: root, manifest, parserClient: parser });
    const truncated = await scanRepository({ db, rootDir: root, manifest, parserClient: parser, maxFiles: 1 });
    assert.equal(truncated.truncated, true);
    assert.equal(truncated.status, 'truncated');
    assert.equal(truncated.removed, 0);
    const count = db.prepare('SELECT COUNT(*) AS count FROM files').get().count;
    assert.equal(count, 2);
    const state = db.prepare('SELECT * FROM index_state WHERE id = 1').get();
    assert.equal(state.syntax_status, 'truncated');
    assert.equal(state.truncated, 1);
  } finally {
    db.close();
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('scanRepository 取消后保持旧记录并上报进度', async () => {
  const { root, dbPath } = makeTempRepo();
  const db = openRepositoryDatabase(dbPath);
  try {
    fs.writeFileSync(path.join(root, 'src', 'a.js'), 'a\n');
    fs.writeFileSync(path.join(root, 'src', 'b.js'), 'b\n');
    const parser = makeParserStub();
    const manifest = {
      runtime: { version: '0.27.3' },
      grammars: [{ language: 'javascript', extensions: ['.js'], version: '0.25.0' }],
    };
    await scanRepository({ db, rootDir: root, manifest, parserClient: parser });
    const progressEvents = [];
    let cancelled = false;
    const result = await scanRepository({
      db,
      rootDir: root,
      manifest,
      parserClient: parser,
      onProgress(event) {
        progressEvents.push(event);
        if (event.phase === 'parsing' && event.processed >= 1) {
          cancelled = true;
        }
      },
      isCancelled: () => cancelled,
    });
    assert.equal(result.status, 'cancelled');
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM files').get().count, 2);
    const state = db.prepare('SELECT * FROM index_state WHERE id = 1').get();
    assert.equal(state.syntax_status, 'partial');
    assert.ok(progressEvents.some((event) => event.phase === 'walking'));
    assert.ok(progressEvents.some((event) => event.phase === 'parsing' && event.total === 2));
  } finally {
    db.close();
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('scanRepository 记录不支持语言与语法错误文件状态', async () => {
  const { root, dbPath } = makeTempRepo();
  const db = openRepositoryDatabase(dbPath);
  try {
    fs.writeFileSync(path.join(root, 'src', 'bad.js'), 'SYNTAX_ERROR\n');
    fs.writeFileSync(path.join(root, 'src', 'note.txt'), 'text\n');
    const parser = makeParserStub();
    const manifest = {
      runtime: { version: '0.27.3' },
      grammars: [{ language: 'javascript', extensions: ['.js'], version: '0.25.0' }],
    };
    await scanRepository({ db, rootDir: root, manifest, parserClient: parser });
    const rows = db.prepare('SELECT relative_path, parse_status, language FROM files ORDER BY relative_path').all()
      .map((row) => ({ relative_path: row.relative_path, parse_status: row.parse_status, language: row.language }));
    assert.deepEqual(rows, [
      { relative_path: 'src/bad.js', parse_status: 'parse_error', language: 'javascript' },
      { relative_path: 'src/note.txt', parse_status: 'unsupported', language: 'unsupported' },
    ]);
  } finally {
    db.close();
    fs.rmSync(root, { recursive: true, force: true });
  }
});
