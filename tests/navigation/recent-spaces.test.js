// 创建时间：2026-12-19
// 创建者：pj
// 作用：验证最近打开项目空间状态的安全校验、读写持久化与重排去重逻辑。

const test = require('node:test');
const assert = require('node:assert/strict');
const fsPromises = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const {
  RECENT_SPACES_FILE,
  MAX_RECENT_SPACES,
  addRecentSpaceDirectoryName,
  createEmptyRecentSpacesState,
  normalizeRecentSpacesState,
  readRecentSpacesState,
  removeRecentSpaceDirectoryName,
  saveRecentSpacesState,
} = require('../../recent-spaces');

function createTempUserData() {
  return fsPromises.mkdtemp(path.join(os.tmpdir(), 'whyweave-recent-'));
}

test('最近空间状态过滤非法目录名、重复项并限制数量', () => {
  const raw = {
    version: 1,
    directoryNames: ['alpha', 'alpha', '../bad', 'a/b', '', null, 'beta'],
  };
  assert.deepEqual(normalizeRecentSpacesState(raw), {
    version: 1,
    directoryNames: ['alpha', 'beta'],
  });
  assert.equal(normalizeRecentSpacesState({ version: 2, directoryNames: ['alpha'] }), null);
  assert.equal(normalizeRecentSpacesState(null), null);
  const many = Array.from({ length: MAX_RECENT_SPACES + 3 }, (_value, index) => `space-${index}`);
  assert.equal(normalizeRecentSpacesState({ version: 1, directoryNames: many }).directoryNames.length, MAX_RECENT_SPACES);
});

test('add 将目录名移到首位并去重，remove 移除指定目录名', () => {
  const initial = { version: 1, directoryNames: ['alpha', 'beta'] };
  assert.deepEqual(addRecentSpaceDirectoryName(initial, 'gamma').directoryNames, ['gamma', 'alpha', 'beta']);
  assert.deepEqual(addRecentSpaceDirectoryName(initial, 'beta').directoryNames, ['beta', 'alpha']);
  assert.deepEqual(addRecentSpaceDirectoryName(initial, '../bad').directoryNames, ['alpha', 'beta']);
  assert.deepEqual(removeRecentSpaceDirectoryName(initial, 'alpha').directoryNames, ['beta']);
});

test('read 缺失或损坏时回退空状态，save 校验后持久化', async () => {
  const userData = await createTempUserData();
  try {
    assert.deepEqual(await readRecentSpacesState(userData), createEmptyRecentSpacesState());
    await fsPromises.writeFile(path.join(userData, RECENT_SPACES_FILE), '{broken', 'utf8');
    assert.deepEqual(await readRecentSpacesState(userData), createEmptyRecentSpacesState());

    const saved = await saveRecentSpacesState(userData, { version: 1, directoryNames: ['alpha', 'beta'] });
    assert.equal(saved.ok, true);
    assert.deepEqual(await readRecentSpacesState(userData), { version: 1, directoryNames: ['alpha', 'beta'] });

    const rejected = await saveRecentSpacesState(userData, { version: 1, directoryNames: ['../bad'] });
    assert.equal(rejected.ok, true);
    assert.deepEqual(await readRecentSpacesState(userData), { version: 1, directoryNames: [] });
    assert.equal((await saveRecentSpacesState(userData, { version: 2, directoryNames: [] })).ok, false);
  } finally {
    await fsPromises.rm(userData, { recursive: true, force: true });
  }
});
