// 创建时间：2026-12-17
// 创建者：pj
// 作用：验证界面文案翻译、占位符填充和中英文回退行为。

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  normalizeLanguage,
  interpolate,
  translate,
  translateCore,
} = require('../../i18n');

test('normalizeLanguage 仅识别中文与英文语言标记', () => {
  assert.equal(normalizeLanguage('zh-CN'), 'zh');
  assert.equal(normalizeLanguage('EN-us'), 'en');
  assert.equal(normalizeLanguage('fr-FR'), null);
  assert.equal(normalizeLanguage(null), null);
});

test('translateCore 翻译精确文案和带占位符的模板', () => {
  assert.equal(translateCore('界面语言'), 'Interface Language');
  assert.equal(
    translateCore('项目空间“{0}”已创建。元数据保存在：{1}'),
    'Project space "{0}" created. Metadata is stored at: {1}',
  );
  assert.equal(
    translateCore('项目空间“demo”已创建。元数据保存在：/tmp/demo'),
    'Project space "demo" created. Metadata is stored at: /tmp/demo',
  );
  assert.equal(translateCore('未收录的文案'), '未收录的文案');
});

test('translate 在中文下保留插值结果并在英文下翻译，支持数组与对象参数', () => {
  assert.equal(interpolate('当前系统语言：{0}', ['简体中文']), '当前系统语言：简体中文');
  assert.equal(translate('当前系统语言：{0}', 'zh', ['简体中文']), '当前系统语言：简体中文');
  assert.equal(
    translate('当前系统语言：{0}', 'en', ['Simplified Chinese']),
    'Current system language: Simplified Chinese',
  );
  assert.equal(translate('原因：{0}', 'en', ['同名候选']), 'Reason: 同名候选');
  assert.equal(
    translate('项目空间“{0}”已创建。元数据保存在：{1}', 'en', { 0: 'demo', 1: '/tmp/demo' }),
    'Project space "demo" created. Metadata is stored at: /tmp/demo',
  );
  assert.equal(translate('未收录的文案', 'en'), '未收录的文案');
});


test('translate 优先翻译包含中文参数的精确文案，避免残留中文', () => {
  assert.equal(translate('Git 分支：分离 HEAD', 'en'), 'Git branch: Detached HEAD');
  assert.equal(translate('Git 分支：分离 HEAD（abc123）', 'en'), 'Git branch: Detached HEAD (abc123)');
  assert.equal(translate('共 {0} 条记录', 'en', [3]), '3 records');
  assert.equal(translate('当前系统语言：简体中文', 'en'), 'Current system language: Simplified Chinese');
  assert.equal(translate('打开链接失败：{0}', 'en', ['boom']), 'Failed to open link: boom');
  assert.equal(translate('未完成：{0}', 'en', ['Codex']), 'Incomplete: Codex');
  assert.equal(translate('版本 {0}', 'en', ['1.0.1']), 'Version 1.0.1');
  assert.equal(translate('关闭关于窗口', 'en'), 'Close About Window');
});
