// 创建时间：2026-12-19
// 创建者：pj
// 作用：验证终端快捷命令的作用域隔离、增删改校验、平台限制与终端启动载荷校验。

const test = require('node:test');
const assert = require('node:assert/strict');
const fsPromises = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const {
  isTerminalLauncherSupported,
  listTerminalLaunchers,
  saveTerminalLauncher,
  deleteTerminalLauncher,
  TERMINAL_LAUNCHERS_FILE,
} = require('../../terminal/launchers');
const { normalizeTerminalQuickCommand } = require('../../terminal/service');

// 创建临时应用数据与项目空间目录，供快捷命令持久化测试使用。
// 输入：tempRoot 临时根目录与 platform 平台标识；输出：依赖集合与目录路径。
async function createDependencies(tempRoot, platform = 'darwin') {
  const userDataDirectory = path.join(tempRoot, 'user-data');
  const spacesDirectory = path.join(tempRoot, 'spaces');
  await fsPromises.mkdir(userDataDirectory, { recursive: true });
  await fsPromises.mkdir(path.join(spacesDirectory, 'space-1'), { recursive: true });
  return {
    platform,
    getUserDataDirectory: () => userDataDirectory,
    getSpacesDirectory: () => spacesDirectory,
    isSafeSpaceDirectoryName: (name) => name === 'space-1',
  };
}

test('isTerminalLauncherSupported 支持 macOS、Linux 与 Windows', () => {
  assert.equal(isTerminalLauncherSupported('darwin'), true);
  assert.equal(isTerminalLauncherSupported('linux'), true);
  assert.equal(isTerminalLauncherSupported('win32'), true);
  assert.equal(isTerminalLauncherSupported('freebsd'), false);
});

test('终端快捷命令全局与项目空间作用域互相隔离', async () => {
  const tempRoot = await fsPromises.mkdtemp(path.join(os.tmpdir(), 'whyweave-launchers-'));
  try {
    const deps = await createDependencies(tempRoot);
    const empty = await listTerminalLaunchers(deps, { scope: 'global' });
    assert.equal(empty.ok, true);
    assert.equal(empty.supported, true);
    assert.deepEqual(empty.launchers, []);

    const globalSaved = await saveTerminalLauncher(deps, {
      scope: 'global',
      launcher: { name: 'Qoder', script: 'qoder' },
    });
    assert.equal(globalSaved.ok, true);
    assert.equal(globalSaved.launcher.name, 'Qoder');
    assert.equal(globalSaved.launchers.length, 1);

    const spaceSaved = await saveTerminalLauncher(deps, {
      scope: 'space',
      spaceDirectoryName: 'space-1',
      launcher: { name: 'Codex', script: 'codex --model gpt-5' },
    });
    assert.equal(spaceSaved.ok, true);
    assert.equal(spaceSaved.launchers.length, 1);

    const globalList = await listTerminalLaunchers(deps, { scope: 'global' });
    const spaceList = await listTerminalLaunchers(deps, {
      scope: 'space',
      spaceDirectoryName: 'space-1',
    });
    assert.deepEqual(globalList.launchers.map((item) => item.name), ['Qoder']);
    assert.deepEqual(spaceList.launchers.map((item) => item.name), ['Codex']);

    const globalFile = await fsPromises.readFile(
      path.join(deps.getUserDataDirectory(), TERMINAL_LAUNCHERS_FILE),
      'utf8',
    );
    const spaceFile = await fsPromises.readFile(
      path.join(deps.getSpacesDirectory(), 'space-1', TERMINAL_LAUNCHERS_FILE),
      'utf8',
    );
    assert.match(globalFile, /Qoder/);
    assert.doesNotMatch(globalFile, /Codex/);
    assert.match(spaceFile, /Codex/);
    assert.doesNotMatch(spaceFile, /Qoder/);
  } finally {
    await fsPromises.rm(tempRoot, { recursive: true, force: true });
  }
});

test('终端快捷命令支持编辑、重名校验与删除', async () => {
  const tempRoot = await fsPromises.mkdtemp(path.join(os.tmpdir(), 'whyweave-launchers-'));
  try {
    const deps = await createDependencies(tempRoot);
    const first = await saveTerminalLauncher(deps, {
      scope: 'global',
      launcher: { name: 'Qoder', script: 'qoder' },
    });
    const id = first.launcher.id;

    const updated = await saveTerminalLauncher(deps, {
      scope: 'global',
      launcher: { id, name: 'Qoder CLI', script: 'cd apps && qoder' },
    });
    assert.equal(updated.ok, true);
    assert.equal(updated.launcher.id, id);
    assert.equal(updated.launcher.name, 'Qoder CLI');
    assert.equal(updated.launcher.script, 'cd apps && qoder');
    assert.equal(updated.launchers.length, 1);

    const duplicate = await saveTerminalLauncher(deps, {
      scope: 'global',
      launcher: { name: 'qoder cli', script: 'echo duplicate' },
    });
    assert.equal(duplicate.ok, false);
    assert.match(duplicate.message, /同名/);

    const missing = await saveTerminalLauncher(deps, {
      scope: 'global',
      launcher: { id: 'missing-id-1234', name: 'Missing', script: 'echo' },
    });
    assert.equal(missing.ok, false);
    assert.match(missing.message, /不存在/);

    const deleted = await deleteTerminalLauncher(deps, { scope: 'global', id });
    assert.equal(deleted.ok, true);
    assert.deepEqual(deleted.launchers, []);
  } finally {
    await fsPromises.rm(tempRoot, { recursive: true, force: true });
  }
});

test('终端快捷命令校验名称、脚本、作用域与平台限制', async () => {
  const tempRoot = await fsPromises.mkdtemp(path.join(os.tmpdir(), 'whyweave-launchers-'));
  try {
    const deps = await createDependencies(tempRoot);
    const emptyName = await saveTerminalLauncher(deps, {
      scope: 'global',
      launcher: { name: '   ', script: 'qoder' },
    });
    assert.equal(emptyName.ok, false);
    assert.match(emptyName.message, /终端名称/);

    const longName = await saveTerminalLauncher(deps, {
      scope: 'global',
      launcher: { name: 'a'.repeat(61), script: 'qoder' },
    });
    assert.equal(longName.ok, false);

    const emptyScript = await saveTerminalLauncher(deps, {
      scope: 'global',
      launcher: { name: 'Qoder', script: '  ' },
    });
    assert.equal(emptyScript.ok, false);
    assert.match(emptyScript.message, /请输入脚本/);

    const longScript = await saveTerminalLauncher(deps, {
      scope: 'global',
      launcher: { name: 'Qoder', script: 'a'.repeat(20001) },
    });
    assert.equal(longScript.ok, false);

    const nulScript = await saveTerminalLauncher(deps, {
      scope: 'global',
      launcher: { name: 'Qoder', script: 'echo a\0b' },
    });
    assert.equal(nulScript.ok, false);

    const invalidScope = await listTerminalLaunchers(deps, { scope: 'workspace' });
    assert.equal(invalidScope.ok, false);

    const invalidSpace = await listTerminalLaunchers(deps, {
      scope: 'space',
      spaceDirectoryName: '../escape',
    });
    assert.equal(invalidSpace.ok, false);

    const windowsDeps = await createDependencies(tempRoot, 'win32');
    const windowsList = await listTerminalLaunchers(windowsDeps, { scope: 'global' });
    assert.equal(windowsList.ok, true);
    assert.equal(windowsList.supported, true);
    const windowsSave = await saveTerminalLauncher(windowsDeps, {
      scope: 'global',
      launcher: { name: 'Qoder', script: 'qoder' },
    });
    assert.equal(windowsSave.ok, true);

    const unsupportedDeps = await createDependencies(tempRoot, 'freebsd');
    const unsupportedList = await listTerminalLaunchers(unsupportedDeps, { scope: 'global' });
    assert.equal(unsupportedList.ok, true);
    assert.equal(unsupportedList.supported, false);
    const unsupportedSave = await saveTerminalLauncher(unsupportedDeps, {
      scope: 'global',
      launcher: { name: 'Qoder', script: 'qoder' },
    });
    assert.equal(unsupportedSave.ok, false);
    assert.match(unsupportedSave.message, /不支持/);
  } finally {
    await fsPromises.rm(tempRoot, { recursive: true, force: true });
  }
});

test('损坏的快捷命令文件回退为空列表', async () => {
  const tempRoot = await fsPromises.mkdtemp(path.join(os.tmpdir(), 'whyweave-launchers-'));
  try {
    const deps = await createDependencies(tempRoot);
    await fsPromises.writeFile(
      path.join(deps.getUserDataDirectory(), TERMINAL_LAUNCHERS_FILE),
      '{broken json',
      'utf8',
    );
    const result = await listTerminalLaunchers(deps, { scope: 'global' });
    assert.equal(result.ok, true);
    assert.deepEqual(result.launchers, []);
  } finally {
    await fsPromises.rm(tempRoot, { recursive: true, force: true });
  }
});

test('normalizeTerminalQuickCommand 校验平台与快捷命令载荷', () => {
  assert.deepEqual(normalizeTerminalQuickCommand(undefined, 'darwin'), { ok: true, command: null });
  assert.deepEqual(
    normalizeTerminalQuickCommand({ name: ' Qoder ', script: ' qoder ', }, 'linux'),
    { ok: true, command: { name: 'Qoder', script: 'qoder' } },
  );
  assert.deepEqual(
    normalizeTerminalQuickCommand({ name: 'Qoder', script: 'qoder' }, 'win32'),
    { ok: true, command: { name: 'Qoder', script: 'qoder' } },
  );
  assert.equal(normalizeTerminalQuickCommand({ name: 'Qoder', script: 'qoder' }, 'freebsd').ok, false);
  assert.equal(normalizeTerminalQuickCommand({ name: '', script: 'qoder' }, 'darwin').ok, false);
  assert.equal(normalizeTerminalQuickCommand({ name: 'Qoder', script: '' }, 'darwin').ok, false);
  assert.equal(normalizeTerminalQuickCommand({ name: 'Qoder', script: 'a\0b' }, 'darwin').ok, false);
  assert.equal(normalizeTerminalQuickCommand('qoder', 'darwin').ok, false);
});
