// 2026-12-16 pj 创建：语言适配器注册表，按语言 ID 提供适配器
'use strict';

const javaAdapter = require('./java');
const javascriptAdapter = require('./javascript');
const pythonAdapter = require('./python');
const { getLanguageCapabilities } = require('./capabilities');

const ADAPTERS = new Map([
  [javascriptAdapter.language, javascriptAdapter],
  [javaAdapter.language, javaAdapter],
  [pythonAdapter.language, pythonAdapter],
]);

/**
 * 按语言 ID 获取适配器，不支持时返回 null。
 * 输入：语言 ID；输出：适配器对象或 null。
 */
function getAdapter(language) {
  return ADAPTERS.get(language) || null;
}

/**
 * 列出当前已接入的语言 ID。
 * 输入：无；输出：语言 ID 数组。
 */
function supportedLanguages() {
  return [...ADAPTERS.keys()];
}

/**
 * 读取语言能力表，所有适配器共享统一入口。
 * 输入：语言 ID；输出：能力表对象。
 */
function getAdapterCapabilities(language) {
  return ADAPTERS.has(language) ? getLanguageCapabilities(language) : getLanguageCapabilities(null);
}

module.exports = {
  getAdapter,
  supportedLanguages,
  getAdapterCapabilities,
};
