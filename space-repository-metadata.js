// 创建时间：2026-12-27
// 创建者：pj
// 作用：规范化项目空间仓库的项目说明字段，供空间创建与更新共享校验规则。

'use strict';

const MAX_REPOSITORY_DESCRIPTION_LENGTH = 500;

// 规范化项目说明：空值回退空字符串，去除首尾空白并校验字符数上限。
// 输入：value 原始说明；输出：{ ok: true, description } 或 { ok: false, message }。
function normalizeRepositoryDescription(value) {
  if (value === null || value === undefined) {
    return { ok: true, description: '' };
  }
  if (typeof value !== 'string') {
    return { ok: false, message: '项目说明格式无效。' };
  }
  const description = value.trim();
  if (description.length > MAX_REPOSITORY_DESCRIPTION_LENGTH) {
    return {
      ok: false,
      message: `项目说明不能超过 ${MAX_REPOSITORY_DESCRIPTION_LENGTH} 个字符。`,
    };
  }
  return { ok: true, description };
}

module.exports = {
  MAX_REPOSITORY_DESCRIPTION_LENGTH,
  normalizeRepositoryDescription,
};
