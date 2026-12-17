// 2026-12-16 pj 创建：索引 IPC 参数校验、空状态路由与 preload 暴露检查测试
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createIndexHandlers, registerIndexIpc } = require('../../code-index/ipc');

function makeStubService() {
  const calls = [];
  return {
    calls,
    getStatus(rootPath) {
      calls.push(['getStatus', rootPath]);
      return { syntaxStatus: 'empty', indexed: false, fileCount: 0, symbolCount: 0 };
    },
    openRepository(rootPath) {
      calls.push(['openRepository', rootPath]);
      return { syntaxStatus: 'empty', indexed: false };
    },
    async startIndex(rootPath, options) {
      calls.push(['startIndex', rootPath, options]);
      return { status: 'ready', parsed: 1 };
    },
    async refreshIndex(rootPath, options) {
      calls.push(['refreshIndex', rootPath, options]);
      return { status: 'ready' };
    },
    cancelIndex(rootPath) {
      calls.push(['cancelIndex', rootPath]);
      return true;
    },
    getFileDeclarations(rootPath, relativePath) {
      calls.push(['getFileDeclarations', rootPath, relativePath]);
      return { status: 'ready', relativePath, declarations: [] };
    },
    getSymbolReferences(rootPath, symbolId) {
      calls.push(['getSymbolReferences', rootPath, symbolId]);
      return { status: 'ready', symbol: null, resolved: [], candidates: [], unresolved: [], unsupported: [] };
    },
    getCallHierarchy(rootPath, symbolId, direction) {
      calls.push(['getCallHierarchy', rootPath, symbolId, direction]);
      return { status: 'ready', symbol: null, callers: [], callees: [] };
    },
    getTypeDependencies(rootPath, symbolId) {
      calls.push(['getTypeDependencies', rootPath, symbolId]);
      return { status: 'ready', symbol: null, edges: [] };
    },
    findSymbols(rootPath, query) {
      calls.push(['findSymbols', rootPath, query]);
      return [];
    },
    aggregateSpaceStatus(roots) {
      calls.push(['aggregateSpaceStatus', roots]);
      return { repositories: roots.map((rootPath) => ({ rootPath, syntaxStatus: 'empty' })), summary: { total: roots.length } };
    },
  };
}

test('IPC 处理器路由空状态、拒绝非法参数与仓库外路径', async () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'whyweave-ipc-'));
  const repo = path.join(base, 'repo');
  fs.mkdirSync(repo);
  const service = makeStubService();
  const handlers = createIndexHandlers({
    service,
    resolveSpaceRepository: async (directoryName, index) => (directoryName === 'space' && index === 0 ? repo : null),
    resolveSpaceRoots: async (directoryName) => (directoryName === 'space' ? [repo] : null),
  });
  try {
    const emptyStatus = await handlers['index:status']({ rootPath: repo });
    assert.equal(emptyStatus.ok, true);
    assert.equal(emptyStatus.status.syntaxStatus, 'empty');
    assert.equal(service.calls.at(-1)[0], 'getStatus');

    const spaceStatus = await handlers['index:status']({ spaceDirectoryName: 'space', repositoryIndex: 0 });
    assert.equal(spaceStatus.ok, true);
    assert.equal(service.calls.at(-1)[0], 'getStatus');

    const missing = await handlers['index:status']({ spaceDirectoryName: 'space', repositoryIndex: 3 });
    assert.equal(missing.ok, false);
    assert.equal(missing.code, 'REPOSITORY_NOT_FOUND');

    const badPayload = await handlers['index:status']({});
    assert.equal(badPayload.ok, false);
    assert.equal(badPayload.code, 'INVALID_ARGUMENT');

    const badPath = await handlers['index:declarations']({ rootPath: repo, relativePath: '../secret.js' });
    assert.equal(badPath.ok, false);
    assert.equal(badPath.code, 'INVALID_PATH');

    const absPath = await handlers['index:declarations']({ rootPath: repo, relativePath: '/etc/passwd' });
    assert.equal(absPath.ok, false);
    assert.equal(absPath.code, 'INVALID_PATH');

    const badSymbol = await handlers['index:references']({ rootPath: repo, symbolId: '1' });
    assert.equal(badSymbol.ok, false);
    assert.equal(badSymbol.code, 'INVALID_ARGUMENT');

    const badDirection = await handlers['index:call-hierarchy']({ rootPath: repo, symbolId: 1, direction: 'sideways' });
    assert.equal(badDirection.ok, false);
    assert.equal(badDirection.code, 'INVALID_ARGUMENT');

    const candidates = await handlers['index:candidates']({ rootPath: repo, symbolId: 1 });
    assert.equal(candidates.ok, true);
    assert.deepEqual(candidates.candidates, []);
    assert.equal(service.calls.at(-1)[0], 'getSymbolReferences');

    const hierarchy = await handlers['index:call-hierarchy']({ rootPath: repo, symbolId: 1 });
    assert.equal(hierarchy.ok, true);
    assert.equal(service.calls.at(-1)[0], 'getCallHierarchy');
    assert.equal(service.calls.at(-1)[3], 'both');

    const dependencies = await handlers['index:dependencies']({ rootPath: repo, symbolId: 1 });
    assert.equal(dependencies.ok, true);
    assert.deepEqual(dependencies.edges, []);
    assert.equal(service.calls.at(-1)[0], 'getTypeDependencies');

    const badCandidateSymbol = await handlers['index:candidates']({ rootPath: repo, symbolId: 0 });
    assert.equal(badCandidateSymbol.ok, false);
    assert.equal(badCandidateSymbol.code, 'INVALID_ARGUMENT');

    const start = await handlers['index:start']({ spaceDirectoryName: 'space', repositoryIndex: 0, force: true });
    assert.equal(start.ok, true);
    assert.equal(start.status, 'ready');
    const startCall = service.calls.find((entry) => entry[0] === 'startIndex');
    assert.equal(startCall[2].force, true);

    const spaceAggregate = await handlers['index:space-status']({ spaceDirectoryName: 'space' });
    assert.equal(spaceAggregate.ok, true);
    assert.equal(spaceAggregate.summary.total, 1);

    const symbols = await handlers['index:symbols']({ rootPath: repo, query: 'Foo' });
    assert.equal(symbols.ok, true);
    assert.deepEqual(symbols.symbols, []);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test('registerIndexIpc 注册全部通道且 preload 暴露对应方法', () => {
  const registered = new Map();
  const ipcMain = {
    handle(channel, handler) {
      registered.set(channel, handler);
    },
  };
  const service = makeStubService();
  registerIndexIpc(ipcMain, { service });
  for (const channel of [
    'index:status', 'index:space-status', 'index:open', 'index:start', 'index:refresh', 'index:cancel',
    'index:declarations', 'index:references', 'index:candidates', 'index:call-hierarchy', 'index:dependencies', 'index:symbols',
  ]) {
    assert.ok(registered.has(channel), `缺少通道 ${channel}`);
  }
  const preloadSource = fs.readFileSync(path.join(__dirname, '..', '..', 'preload.js'), 'utf8');
  for (const method of [
    'getIndexStatus', 'getSpaceIndexStatus', 'openIndexRepository', 'startIndexing', 'refreshIndexing', 'cancelIndexing',
    'getIndexDeclarations', 'getIndexReferences', 'getIndexCandidates', 'getIndexCallHierarchy', 'getIndexDependencies', 'findIndexSymbols',
  ]) {
    assert.ok(preloadSource.includes(`${method}:`), `preload 缺少 ${method}`);
  }
});
