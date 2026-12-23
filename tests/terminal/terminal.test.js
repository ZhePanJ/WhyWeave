// 创建时间：2026-12-17
// 创建者：pj
// 作用：验证集成终端的默认 shell 解析与项目空间首个仓库根目录解析逻辑。

const test = require('node:test');
const assert = require('node:assert/strict');
const fsPromises = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const {
  resolveTerminalShell,
  resolveTerminalWorkingDirectory,
  buildQuickCommandInput,
  buildTerminalSpawnConfig,
} = require('../../terminal/service');

test('resolveTerminalShell 在 Windows 返回 PowerShell', () => {
  const shell = resolveTerminalShell('win32', { SystemRoot: 'C:\\Windows' });
  assert.equal(shell.label, 'PowerShell');
  assert.deepEqual(shell.args, ['-NoLogo']);
  assert.match(shell.file, /powershell\.exe$/i);
});

test('buildQuickCommandInput 返回 POSIX 快捷命令执行文本', () => {
  assert.equal(buildQuickCommandInput(), 'eval "$WHYWEAVE_TERMINAL_SCRIPT"\r');
});

test('buildTerminalSpawnConfig 在 Windows 快捷命令通过启动参数执行，其余平台启动后写入', () => {
  const quickCommand = { name: 'Qoder', script: 'qoder' };
  const windowsShell = { file: 'powershell.exe', args: ['-NoLogo'], label: 'PowerShell' };
  const windows = buildTerminalSpawnConfig('win32', windowsShell, quickCommand);
  assert.deepEqual(windows.file, 'powershell.exe');
  assert.deepEqual(windows.args, [
    '-NoLogo',
    '-NoExit',
    '-Command',
    'Invoke-Expression $env:WHYWEAVE_TERMINAL_SCRIPT',
  ]);
  assert.equal(windows.sendQuickCommandByInput, false);

  const windowsPlain = buildTerminalSpawnConfig('win32', windowsShell, null);
  assert.deepEqual(windowsPlain.args, ['-NoLogo']);
  assert.equal(windowsPlain.sendQuickCommandByInput, false);

  const macShell = { file: '/bin/zsh', args: ['-l'], label: 'zsh' };
  const mac = buildTerminalSpawnConfig('darwin', macShell, quickCommand);
  assert.deepEqual(mac.args, ['-l']);
  assert.equal(mac.sendQuickCommandByInput, true);
});

test('resolveTerminalShell 在 macOS 与 Linux 使用用户默认 shell 或平台回退', () => {
  const custom = resolveTerminalShell('darwin', { SHELL: '/opt/bin/fish' });
  assert.deepEqual(custom, { file: '/opt/bin/fish', args: ['-l'], label: 'fish' });
  const macFallback = resolveTerminalShell('darwin', {});
  assert.deepEqual(macFallback, { file: '/bin/zsh', args: ['-l'], label: 'zsh' });
  const linuxFallback = resolveTerminalShell('linux', { SHELL: '' });
  assert.deepEqual(linuxFallback, { file: '/bin/bash', args: ['-l'], label: 'bash' });
});

test('resolveTerminalWorkingDirectory 使用项目空间第一个仓库根目录', async () => {
  const tempRoot = await fsPromises.mkdtemp(path.join(os.tmpdir(), 'whyweave-terminal-'));
  const firstRepo = path.join(tempRoot, 'first-repo');
  const secondRepo = path.join(tempRoot, 'second-repo');
  await fsPromises.mkdir(firstRepo);
  await fsPromises.mkdir(secondRepo);
  try {
    const result = await resolveTerminalWorkingDirectory('space-1', 0, {
      getSpacesDirectory: () => path.join(tempRoot, 'spaces'),
      isSafeSpaceDirectoryName: (name) => name === 'space-1',
      readSpaceMetadata: async () => ({
        version: 1,
        name: '测试空间',
        createdAt: new Date().toISOString(),
        repositories: [
          { name: 'first', path: firstRepo },
          { name: 'second', path: secondRepo },
        ],
      }),
    });
    assert.equal(result.ok, true);
    assert.equal(result.cwd, path.resolve(firstRepo));
    assert.equal(result.repositoryName, 'first');
    assert.equal(result.repositoryIndex, 0);
  } finally {
    await fsPromises.rm(tempRoot, { recursive: true, force: true });
  }
});

test('resolveTerminalWorkingDirectory 按索引打开后续项目仓库根目录', async () => {
  const tempRoot = await fsPromises.mkdtemp(path.join(os.tmpdir(), 'whyweave-terminal-'));
  const firstRepo = path.join(tempRoot, 'first-repo');
  const secondRepo = path.join(tempRoot, 'second-repo');
  const thirdRepo = path.join(tempRoot, 'third-repo');
  await fsPromises.mkdir(firstRepo);
  await fsPromises.mkdir(secondRepo);
  await fsPromises.mkdir(thirdRepo);
  try {
    const result = await resolveTerminalWorkingDirectory('space-1', 2, {
      getSpacesDirectory: () => path.join(tempRoot, 'spaces'),
      isSafeSpaceDirectoryName: (name) => name === 'space-1',
      readSpaceMetadata: async () => ({
        repositories: [
          { name: 'A', path: firstRepo },
          { name: 'B', path: secondRepo },
          { name: 'C', path: thirdRepo },
        ],
      }),
    });
    assert.equal(result.ok, true);
    assert.equal(result.cwd, path.resolve(thirdRepo));
    assert.equal(result.repositoryName, 'C');
    assert.equal(result.repositoryIndex, 2);
  } finally {
    await fsPromises.rm(tempRoot, { recursive: true, force: true });
  }
});

test('resolveTerminalWorkingDirectory 在空间无效、缺少仓库或目录不存在时返回错误', async () => {
  const tempRoot = await fsPromises.mkdtemp(path.join(os.tmpdir(), 'whyweave-terminal-'));
  const missingRepo = path.join(tempRoot, 'missing');
  try {
    const invalidName = await resolveTerminalWorkingDirectory('../escape', 0, {
      getSpacesDirectory: () => tempRoot,
      isSafeSpaceDirectoryName: () => false,
      readSpaceMetadata: async () => { throw new Error('should not read'); },
    });
    assert.equal(invalidName.ok, false);

    const noRepo = await resolveTerminalWorkingDirectory('space-1', 0, {
      getSpacesDirectory: () => tempRoot,
      isSafeSpaceDirectoryName: () => true,
      readSpaceMetadata: async () => ({ repositories: [] }),
    });
    assert.equal(noRepo.ok, false);

    const missingIndex = await resolveTerminalWorkingDirectory('space-1', 2, {
      getSpacesDirectory: () => tempRoot,
      isSafeSpaceDirectoryName: () => true,
      readSpaceMetadata: async () => ({ repositories: [{ path: missingRepo }] }),
    });
    assert.equal(missingIndex.ok, false);

    const invalidIndex = await resolveTerminalWorkingDirectory('space-1', -1, {
      getSpacesDirectory: () => tempRoot,
      isSafeSpaceDirectoryName: () => true,
      readSpaceMetadata: async () => ({ repositories: [{ path: missingRepo }] }),
    });
    assert.equal(invalidIndex.ok, false);

    const missing = await resolveTerminalWorkingDirectory('space-1', 0, {
      getSpacesDirectory: () => tempRoot,
      isSafeSpaceDirectoryName: () => true,
      readSpaceMetadata: async () => ({ repositories: [{ path: missingRepo }] }),
    });
    assert.equal(missing.ok, false);
    assert.match(missing.message, /不存在/);
  } finally {
    await fsPromises.rm(tempRoot, { recursive: true, force: true });
  }
});
