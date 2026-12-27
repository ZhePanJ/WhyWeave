// 创建时间：2026-12-27
// 创建者：pj
// 作用：验证项目空间仓库项目说明的空值处理、去空白和长度上限校验。

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  MAX_REPOSITORY_DESCRIPTION_LENGTH,
  normalizeRepositoryDescription,
} = require('../../space-repository-metadata');

test('normalizeRepositoryDescription 处理空值、去空白与非法类型', () => {
  assert.deepEqual(normalizeRepositoryDescription(null), { ok: true, description: '' });
  assert.deepEqual(normalizeRepositoryDescription(undefined), { ok: true, description: '' });
  assert.deepEqual(normalizeRepositoryDescription('  前端管理台  '), {
    ok: true,
    description: '前端管理台',
  });
  assert.deepEqual(normalizeRepositoryDescription(42), {
    ok: false,
    message: '项目说明格式无效。',
  });
});

test('normalizeRepositoryDescription 限制最大字符数', () => {
  const max = 'a'.repeat(MAX_REPOSITORY_DESCRIPTION_LENGTH);
  assert.deepEqual(normalizeRepositoryDescription(max), { ok: true, description: max });
  assert.deepEqual(normalizeRepositoryDescription(`${max}b`), {
    ok: false,
    message: `项目说明不能超过 ${MAX_REPOSITORY_DESCRIPTION_LENGTH} 个字符。`,
  });
});
