// 2026-12-16 pj 创建：读取与校验 Tree-sitter 资源清单（语法清单结构、文件齐全与哈希校验）
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const MANIFEST_FILE_NAME = 'grammar-manifest.json';
const MANIFEST_SCHEMA_VERSION = 1;
const SHA256_PATTERN = /^[a-f0-9]{64}$/;

/**
 * 校验清单对象结构，不满足时抛出带字段路径的错误。
 * 输入：解析后的 manifest 对象；输出：无，校验失败抛出异常。
 */
function validateManifestShape(manifest) {
  if (!manifest || typeof manifest !== 'object') {
    throw new Error('grammar-manifest 必须是对象');
  }
  if (manifest.schemaVersion !== MANIFEST_SCHEMA_VERSION) {
    throw new Error(`grammar-manifest schemaVersion 不受支持: ${manifest.schemaVersion}`);
  }
  assertRuntimeEntry(manifest.runtime);
  if (!Array.isArray(manifest.grammars) || manifest.grammars.length === 0) {
    throw new Error('grammar-manifest 缺少 grammars 列表');
  }
  const languages = new Set();
  const wasmFiles = new Set([manifest.runtime.wasm]);
  for (const grammar of manifest.grammars) {
    assertGrammarEntry(grammar);
    if (languages.has(grammar.language)) {
      throw new Error(`grammar-manifest 语言重复: ${grammar.language}`);
    }
    if (wasmFiles.has(grammar.wasm)) {
      throw new Error(`grammar-manifest WASM 文件重复: ${grammar.wasm}`);
    }
    languages.add(grammar.language);
    wasmFiles.add(grammar.wasm);
  }
}

/**
 * 校验运行时条目字段齐全且哈希格式合法。
 * 输入：runtime 对象；输出：无，失败抛出异常。
 */
function assertRuntimeEntry(runtime) {
  if (!runtime || typeof runtime !== 'object') {
    throw new Error('grammar-manifest 缺少 runtime');
  }
  for (const field of ['package', 'version', 'wasm', 'sha256']) {
    if (typeof runtime[field] !== 'string' || !runtime[field]) {
      throw new Error(`grammar-manifest runtime.${field} 缺失`);
    }
  }
  if (!SHA256_PATTERN.test(runtime.sha256)) {
    throw new Error('grammar-manifest runtime.sha256 格式无效');
  }
}

/**
 * 校验单个语言 grammar 条目字段、扩展名与哈希格式。
 * 输入：grammar 对象；输出：无，失败抛出异常。
 */
function assertGrammarEntry(grammar) {
  if (!grammar || typeof grammar !== 'object') {
    throw new Error('grammar-manifest 包含无效 grammar 条目');
  }
  for (const field of ['language', 'wasm', 'package', 'version', 'sha256', 'source', 'license']) {
    if (typeof grammar[field] !== 'string' || !grammar[field]) {
      throw new Error(`grammar-manifest grammar.${field} 缺失`);
    }
  }
  if (!SHA256_PATTERN.test(grammar.sha256)) {
    throw new Error(`grammar-manifest ${grammar.language}.sha256 格式无效`);
  }
  if (!Array.isArray(grammar.extensions) || grammar.extensions.length === 0) {
    throw new Error(`grammar-manifest ${grammar.language}.extensions 缺失`);
  }
  for (const extension of grammar.extensions) {
    if (typeof extension !== 'string' || !/^\.[a-z0-9]+$/i.test(extension)) {
      throw new Error(`grammar-manifest ${grammar.language} 扩展名无效: ${extension}`);
    }
  }
}

/**
 * 读取并校验 grammar-manifest.json 的结构。
 * 输入：资源目录 assetsDir；输出：manifest 对象。
 */
function loadManifest(assetsDir) {
  const manifestPath = path.join(assetsDir, MANIFEST_FILE_NAME);
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  } catch (error) {
    throw new Error(`无法读取 ${MANIFEST_FILE_NAME}: ${error.message}`);
  }
  validateManifestShape(parsed);
  return parsed;
}

/**
 * 检查清单声明的 WASM 文件是否存在，可选校验 SHA-256。
 * 输入：资源目录、manifest、verifyHashes 开关；输出：无，失败抛出异常。
 */
function assertManifestAssets(assetsDir, manifest, options = {}) {
  const verifyHashes = Boolean(options.verifyHashes);
  const entries = [manifest.runtime, ...manifest.grammars];
  for (const entry of entries) {
    const filePath = path.join(assetsDir, entry.wasm);
    if (!fs.existsSync(filePath)) {
      throw new Error(`缺少 Tree-sitter 资源: ${entry.wasm}`);
    }
    if (verifyHashes) {
      const actual = fileSha256(filePath);
      if (actual !== entry.sha256) {
        throw new Error(`Tree-sitter 资源哈希不匹配: ${entry.wasm}`);
      }
    }
  }
}

/**
 * 计算文件 SHA-256 十六进制摘要。
 * 输入：文件绝对路径；输出：64 位十六进制字符串。
 */
function fileSha256(filePath) {
  const hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex');
}

/**
 * 按扩展名查找对应语言，未知扩展名返回 null。
 * 输入：manifest 与带点扩展名；输出：语言 ID 或 null。
 */
function languageForExtension(manifest, extension) {
  const normalized = String(extension || '').toLowerCase();
  if (!normalized.startsWith('.')) {
    return null;
  }
  for (const grammar of manifest.grammars) {
    if (grammar.extensions.includes(normalized)) {
      return grammar.language;
    }
  }
  return null;
}

module.exports = {
  MANIFEST_FILE_NAME,
  MANIFEST_SCHEMA_VERSION,
  validateManifestShape,
  loadManifest,
  assertManifestAssets,
  fileSha256,
  languageForExtension,
};
