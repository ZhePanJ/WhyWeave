// 创建时间：2026-12-19
// 创建者：pj
// 作用：验证主题偏好规范化、生效主题解析以及主题配置的读取、保存和损坏回退。

const test = require('node:test');
const assert = require('node:assert/strict');
const fsPromises = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const {
  THEME_STATE_FILE,
  createDefaultThemeState,
  normalizeThemePreference,
  normalizeThemeState,
  readThemeState,
  resolveEffectiveTheme,
  saveThemeState,
} = require('../../appearance/dist/main/theme-settings');

function createTempUserData() {
  return fsPromises.mkdtemp(path.join(os.tmpdir(), 'whyweave-theme-'));
}

test('主题偏好规范化仅接受 light、dark 与 system', () => {
  assert.equal(normalizeThemePreference('light'), 'light');
  assert.equal(normalizeThemePreference(' DARK '), 'dark');
  assert.equal(normalizeThemePreference('system'), 'system');
  assert.equal(normalizeThemePreference('auto'), null);
  assert.equal(normalizeThemePreference(1), null);
  assert.deepEqual(createDefaultThemeState(), { version: 1, preference: 'system' });
});

test('resolveEffectiveTheme 显式主题优先，否则跟随系统外观', () => {
  assert.equal(resolveEffectiveTheme('light', 'dark'), 'light');
  assert.equal(resolveEffectiveTheme('dark', 'light'), 'dark');
  assert.equal(resolveEffectiveTheme('system', 'dark'), 'dark');
  assert.equal(resolveEffectiveTheme('system', 'light'), 'light');
  assert.equal(resolveEffectiveTheme('invalid', 'dark'), 'dark');
  assert.equal(resolveEffectiveTheme('system', 'unknown'), 'light');
});

test('主题状态校验拒绝版本不匹配与非法偏好', () => {
  assert.deepEqual(normalizeThemeState({ version: 1, preference: 'dark' }), { version: 1, preference: 'dark' });
  assert.equal(normalizeThemeState({ version: 2, preference: 'dark' }), null);
  assert.equal(normalizeThemeState({ version: 1, preference: 'blue' }), null);
  assert.equal(normalizeThemeState(null), null);
});

test('readThemeState 缺失或损坏时回退默认，saveThemeState 校验并持久化', async () => {
  const userData = await createTempUserData();
  try {
    assert.deepEqual(await readThemeState(userData), { version: 1, preference: 'system' });
    await fsPromises.writeFile(path.join(userData, THEME_STATE_FILE), '{broken', 'utf8');
    assert.deepEqual(await readThemeState(userData), { version: 1, preference: 'system' });

    const saved = await saveThemeState(userData, { version: 1, preference: 'dark' });
    assert.equal(saved.ok, true);
    assert.deepEqual(await readThemeState(userData), { version: 1, preference: 'dark' });

    const rejected = await saveThemeState(userData, { version: 1, preference: 'blue' });
    assert.equal(rejected.ok, false);
    assert.deepEqual(await readThemeState(userData), { version: 1, preference: 'dark' });
  } finally {
    await fsPromises.rm(userData, { recursive: true, force: true });
  }
});
