// 创建时间：2026-12-17
// 创建者：pj
// 作用：验证页面位置状态的校验、持久化读写、损坏回退与串行保存行为。

const test = require('node:test');
const assert = require('node:assert/strict');
const fsPromises = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const {
  NAVIGATION_STATE_FILE,
  getNavigationStatePath,
  normalizeNavigationState,
  readNavigationState,
  saveNavigationState,
} = require('../../navigation-state');

function createTempUserData() {
  return fsPromises.mkdtemp(path.join(os.tmpdir(), 'whyweave-navigation-'));
}

test('normalizeNavigationState 保留合法条目并过滤非法字段', () => {
  const normalized = normalizeNavigationState({
    version: 1,
    lastSpaceDirectoryName: 'space-1',
    spaces: {
      'space-1': {
        view: 'reader',
        changeRecordId: null,
        reader: {
          repositoryIndex: 1,
          relativePath: 'src/app.js',
          scrollTop: 120.8,
          scrollLeft: -3,
        },
      },
      'space-2': {
        view: 'unknown-view',
        changeRecordId: 'bad id!',
        reader: { repositoryIndex: 0, relativePath: '/absolute.js' },
      },
      '../escape': {
        view: 'change',
        changeRecordId: null,
        reader: null,
      },
    },
  });
  assert.deepEqual(normalized, {
    version: 1,
    lastSpaceDirectoryName: 'space-1',
    spaces: {
      'space-1': {
        view: 'reader',
        changeRecordId: null,
        reader: {
          repositoryIndex: 1,
          relativePath: 'src/app.js',
          scrollTop: 120,
          scrollLeft: 0,
          tabs: [
            {
              repositoryIndex: 1,
              relativePath: 'src/app.js',
              scrollTop: 120,
              scrollLeft: 0,
            },
          ],
        },
      },
      'space-2': {
        view: 'reader',
        changeRecordId: null,
        reader: null,
      },
    },
  });
  assert.equal(normalizeNavigationState({ version: 2, spaces: {} }), null);
  assert.equal(normalizeNavigationState(null), null);
});

test('readNavigationState 在文件缺失或损坏时返回空状态', async () => {
  const userData = await createTempUserData();
  try {
    const missing = await readNavigationState(userData);
    assert.deepEqual(missing, { version: 1, lastSpaceDirectoryName: null, spaces: {} });

    await fsPromises.writeFile(getNavigationStatePath(userData), '{broken', 'utf8');
    const broken = await readNavigationState(userData);
    assert.deepEqual(broken, { version: 1, lastSpaceDirectoryName: null, spaces: {} });
  } finally {
    await fsPromises.rm(userData, { recursive: true, force: true });
  }
});

test('saveNavigationState 与 readNavigationState 往返保存页面位置并拒绝非法状态', async () => {
  const userData = await createTempUserData();
  try {
    const state = {
      version: 1,
      lastSpaceDirectoryName: 'space-1',
      spaces: {
        'space-1': {
          view: 'reader',
          changeRecordId: null,
          reader: {
            repositoryIndex: 0,
            relativePath: 'README.md',
            scrollTop: 420,
            scrollLeft: 12,
            tabs: [
              {
                repositoryIndex: 0,
                relativePath: 'README.md',
                scrollTop: 420,
                scrollLeft: 12,
              },
            ],
          },
        },
      },
    };
    const saved = await saveNavigationState(userData, state);
    assert.equal(saved.ok, true);
    assert.deepEqual(await readNavigationState(userData), state);
    assert.equal(await fsPromises.readFile(path.join(userData, NAVIGATION_STATE_FILE), 'utf8').then((text) => text.includes('README.md')), true);

    const rejected = await saveNavigationState(userData, { version: 99 });
    assert.equal(rejected.ok, false);
    assert.deepEqual(await readNavigationState(userData), state);
  } finally {
    await fsPromises.rm(userData, { recursive: true, force: true });
  }
});

test('normalizeNavigationState 保留多个阅读器标签、过滤非法项并把激活标签补入标签列表', () => {
  const normalized = normalizeNavigationState({
    version: 1,
    lastSpaceDirectoryName: 'space-multi',
    spaces: {
      'space-multi': {
        view: 'reader',
        changeRecordId: null,
        reader: {
          repositoryIndex: 0,
          relativePath: 'pytest.ini',
          scrollTop: 60,
          scrollLeft: 0,
          tabs: [
            { repositoryIndex: 0, relativePath: 'alembic.ini', scrollTop: 12, scrollLeft: 0 },
            { repositoryIndex: 0, relativePath: '../escape.ini', scrollTop: 5, scrollLeft: 0 },
            { repositoryIndex: 0, relativePath: 'alembic.ini', scrollTop: 99, scrollLeft: 0 },
            { repositoryIndex: 1, relativePath: 'pytest.ini', scrollTop: 60, scrollLeft: 0 },
          ],
        },
      },
      'space-missing-active': {
        view: 'reader',
        changeRecordId: null,
        reader: {
          repositoryIndex: 0,
          relativePath: 'pytest.ini',
          scrollTop: 30,
          scrollLeft: 0,
          tabs: [
            { repositoryIndex: 0, relativePath: 'alembic.ini', scrollTop: 12, scrollLeft: 0 },
          ],
        },
      },
    },
  });
  assert.deepEqual(normalized.spaces['space-multi'].reader.tabs, [
    { repositoryIndex: 0, relativePath: 'alembic.ini', scrollTop: 12, scrollLeft: 0 },
    { repositoryIndex: 1, relativePath: 'pytest.ini', scrollTop: 60, scrollLeft: 0 },
    { repositoryIndex: 0, relativePath: 'pytest.ini', scrollTop: 60, scrollLeft: 0 },
  ]);
  assert.deepEqual(normalized.spaces['space-missing-active'].reader.tabs, [
    { repositoryIndex: 0, relativePath: 'alembic.ini', scrollTop: 12, scrollLeft: 0 },
    { repositoryIndex: 0, relativePath: 'pytest.ini', scrollTop: 30, scrollLeft: 0 },
  ]);
});

test('并发保存按调用顺序串行落盘，最后写入的状态生效', async () => {
  const userData = await createTempUserData();
  try {
    const first = {
      version: 1,
      lastSpaceDirectoryName: 'space-1',
      spaces: {
        'space-1': {
          view: 'reader',
          changeRecordId: null,
          reader: {
            repositoryIndex: 0,
            relativePath: 'a.js',
            scrollTop: 10,
            scrollLeft: 0,
            tabs: [
              { repositoryIndex: 0, relativePath: 'a.js', scrollTop: 10, scrollLeft: 0 },
            ],
          },
        },
      },
    };
    const second = {
      version: 1,
      lastSpaceDirectoryName: 'space-2',
      spaces: {
        'space-2': {
          view: 'change-detail',
          changeRecordId: 'record_123',
          reader: {
            repositoryIndex: 1,
            relativePath: 'b.py',
            scrollTop: 88,
            scrollLeft: 0,
            tabs: [
              { repositoryIndex: 0, relativePath: 'a.js', scrollTop: 10, scrollLeft: 0 },
              { repositoryIndex: 1, relativePath: 'b.py', scrollTop: 88, scrollLeft: 0 },
            ],
          },
        },
      },
    };
    const [firstResult, secondResult] = await Promise.all([
      saveNavigationState(userData, first),
      saveNavigationState(userData, second),
    ]);
    assert.equal(firstResult.ok, true);
    assert.equal(secondResult.ok, true);
    assert.deepEqual(await readNavigationState(userData), second);
  } finally {
    await fsPromises.rm(userData, { recursive: true, force: true });
  }
});
