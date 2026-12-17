// 创建时间：2026-12-17
// 创建者：pj
// 作用：验证默认语言解析、语言偏好规范化与持久化读写行为。

const test = require('node:test');
const assert = require('node:assert/strict');
const fsPromises = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const {
  LANGUAGE_STATE_FILE,
  normalizeLanguage,
  normalizeLanguagePreference,
  normalizeLanguageState,
  readLanguageState,
  resolveDefaultLanguage,
  resolveEffectiveLanguage,
  saveLanguageState,
} = require('../../language');

function createTempUserData() {
  return fsPromises.mkdtemp(path.join(os.tmpdir(), 'whyweave-language-'));
}

test('resolveDefaultLanguage 按系统语言决定中文或英文并将其他语言回退为英文', () => {
  assert.equal(resolveDefaultLanguage(['zh-CN', 'en-US']), 'zh');
  assert.equal(resolveDefaultLanguage('zh-Hans-CN'), 'zh');
  assert.equal(resolveDefaultLanguage(['en-US', 'zh-CN']), 'en');
  assert.equal(resolveDefaultLanguage(['ja-JP']), 'en');
  assert.equal(resolveDefaultLanguage([]), 'en');
  assert.equal(resolveDefaultLanguage(null), 'en');
});

test('语言偏好与语言值规范化拒绝非法输入', () => {
  assert.equal(normalizeLanguage('zh-Hans'), 'zh');
  assert.equal(normalizeLanguage('en-US'), 'en');
  assert.equal(normalizeLanguage('fr-FR'), null);
  assert.equal(normalizeLanguagePreference('system'), 'system');
  assert.equal(normalizeLanguagePreference('ZH'), 'zh');
  assert.equal(normalizeLanguagePreference('english'), null);
  assert.equal(normalizeLanguageState({ version: 1, preference: 'bad' }), null);
  assert.equal(normalizeLanguageState({ version: 2, preference: 'zh' }), null);
  assert.equal(resolveEffectiveLanguage('zh', ['en-US']), 'zh');
  assert.equal(resolveEffectiveLanguage('system', ['zh-TW']), 'zh');
  assert.equal(resolveEffectiveLanguage('system', ['de-DE']), 'en');
});

test('readLanguageState 缺失或损坏时返回跟随系统，saveLanguageState 校验并持久化', async () => {
  const userData = await createTempUserData();
  try {
    assert.deepEqual(await readLanguageState(userData), { version: 1, preference: 'system' });
    await fsPromises.writeFile(path.join(userData, LANGUAGE_STATE_FILE), '{broken', 'utf8');
    assert.deepEqual(await readLanguageState(userData), { version: 1, preference: 'system' });

    const saved = await saveLanguageState(userData, { version: 1, preference: 'en' });
    assert.equal(saved.ok, true);
    assert.deepEqual(await readLanguageState(userData), { version: 1, preference: 'en' });

    const rejected = await saveLanguageState(userData, { version: 1, preference: 'fr' });
    assert.equal(rejected.ok, false);
    assert.deepEqual(await readLanguageState(userData), { version: 1, preference: 'en' });
  } finally {
    await fsPromises.rm(userData, { recursive: true, force: true });
  }
});
