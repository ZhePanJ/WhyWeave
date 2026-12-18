// 创建时间：2026-12-18
// 创建者：pj
// 作用：测试快捷键规范化和快捷键配置文件的读取、保存与非法值回退。

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {
  DEFAULT_SHORTCUTS,
  normalizeAccelerator,
  readShortcutSettings,
  saveShortcutSettings,
} = require('../../search/dist/main/shortcut-settings');

function makeTempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

test('normalizeAccelerator accepts canonical shortcuts and rejects invalid ones', () => {
  assert.equal(normalizeAccelerator('shift+mod+f'), 'Mod+Shift+F');
  assert.equal(normalizeAccelerator('Alt+F2'), 'Alt+F2');
  assert.equal(normalizeAccelerator('Ctrl+K'), 'Ctrl+K');
  assert.equal(normalizeAccelerator('F'), null);
  assert.equal(normalizeAccelerator('Shift+F'), null);
  assert.equal(normalizeAccelerator('Mod+Shift+Escape'), null);
  assert.equal(normalizeAccelerator('Mod+Mod+F'), null);
  assert.equal(normalizeAccelerator(''), null);
  assert.equal(DEFAULT_SHORTCUTS.search, 'Mod+Shift+F');
});

test('shortcut settings persist to disk and fall back to defaults when corrupt', async () => {
  const userData = makeTempDir('whyweave-shortcuts-');
  const initial = await readShortcutSettings(userData);
  assert.equal(initial.search, 'Mod+Shift+F');
  const saved = await saveShortcutSettings(userData, { search: 'Alt+Shift+S' });
  assert.equal(saved.ok, true);
  assert.equal(saved.shortcuts.search, 'Alt+Shift+S');
  const loaded = await readShortcutSettings(userData);
  assert.equal(loaded.search, 'Alt+Shift+S');
  const invalid = await saveShortcutSettings(userData, { search: 'Shift+S' });
  assert.equal(invalid.ok, false);
  fs.writeFileSync(path.join(userData, 'shortcuts.json'), '{bad json', 'utf8');
  const fallback = await readShortcutSettings(userData);
  assert.equal(fallback.search, 'Mod+Shift+F');
  fs.rmSync(userData, { recursive: true, force: true });
});
