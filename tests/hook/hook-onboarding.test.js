// 创建时间：2026-12-27
// 创建者：pj
// 作用：验证项目指令 IPC 会按当前界面语言返回模板并写入对应语言的 AGENTS.md。

const test = require('node:test');
const assert = require('node:assert/strict');
const fsPromises = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const Module = require('node:module');
const { AUTHOR_NOTE_BLOCK, AUTHOR_NOTE_BLOCK_EN } = require('../../project-instructions');

async function createTempRoot(t) {
  const root = await fsPromises.mkdtemp(path.join(os.tmpdir(), 'whyweave-hook-onboarding-'));
  t.after(async () => {
    await fsPromises.rm(root, { recursive: true, force: true });
  });
  return root;
}

// 模拟 Electron 模块加载 Hook 引导模块，收集 IPC 处理器并恢复原模块缓存。
// 输入：t 测试上下文、userDataPath 临时用户数据目录；输出：处理器表和注册函数。
function loadOnboardingWithMockElectron(t, userDataPath) {
  const handlers = new Map();
  const originalLoad = Module._load;
  Module._load = function mockLoad(request, parent, isMain) {
    if (request === 'electron') {
      return {
        app: { getPath: () => userDataPath },
        ipcMain: { handle: (channel, handler) => handlers.set(channel, handler) },
      };
    }
    return originalLoad.call(this, request, parent, isMain);
  };
  t.after(() => {
    Module._load = originalLoad;
    delete require.cache[require.resolve('../../hook-onboarding')];
  });
  delete require.cache[require.resolve('../../hook-onboarding')];
  const { registerHookOnboardingIpc } = require('../../hook-onboarding');
  return { handlers, registerHookOnboardingIpc };
}

// 验证英文与中文切换后项目指令扫描模板和写入内容随语言变化。
// 输入：t 测试上下文；输出：无。
test('项目指令 IPC 按当前语言返回模板并写入对应语言', async (t) => {
  const root = await createTempRoot(t);
  const spacesDirectory = path.join(root, 'spaces');
  const repository = path.join(root, 'repo');
  await fsPromises.mkdir(path.join(spacesDirectory, 'space-one'), { recursive: true });
  await fsPromises.mkdir(repository, { recursive: true });
  await fsPromises.writeFile(
    path.join(spacesDirectory, 'space-one', 'space.json'),
    JSON.stringify({ version: 1, name: 'Space One', repositories: [{ path: repository }] }),
    'utf8',
  );
  const { handlers, registerHookOnboardingIpc } = loadOnboardingWithMockElectron(t, root);
  let language = 'en';
  registerHookOnboardingIpc({ getLanguage: () => language });

  const scan = await handlers.get('hooks:project-instructions:scan')();
  assert.equal(scan.template, AUTHOR_NOTE_BLOCK_EN);
  assert.equal(scan.repositories[0].files[0].previewContent, AUTHOR_NOTE_BLOCK_EN);

  const initialized = await handlers.get('hooks:project-instructions:initialize')(null, repository);
  assert.equal(initialized.ok, true);
  const content = await fsPromises.readFile(path.join(repository, 'AGENTS.md'), 'utf8');
  assert.ok(content.includes('## WhyWeave Author Note'));
  assert.equal(content.includes('## WhyWeave 作者说明'), false);

  language = 'zh';
  const chineseScan = await handlers.get('hooks:project-instructions:scan')();
  assert.equal(chineseScan.template, AUTHOR_NOTE_BLOCK);
  assert.equal(chineseScan.repositories[0].status, 'configured');
});
