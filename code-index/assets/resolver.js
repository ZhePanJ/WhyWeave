// 2026-12-16 pj 创建：开发与打包环境下统一解析 Tree-sitter 资源目录并读取 manifest 与 WASM 字节
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { assertManifestAssets, loadManifest } = require('./manifest');

/**
 * 根据 Electron appPath 计算 Tree-sitter 资源目录。
 * 输入：appPath（开发为项目根，打包为 app.asar）；输出：资源目录绝对路径。
 */
function resolveAssetsDir(appPath) {
  if (!appPath) {
    throw new Error('缺少 appPath，无法定位 Tree-sitter 资源');
  }
  return path.join(appPath, 'assets', 'tree-sitter');
}

/**
 * 读取单个资源文件的字节内容，拒绝含路径分隔符的文件名。
 * 输入：资源目录与文件名；输出：文件内容 Buffer。
 */
function readAssetBytes(assetsDir, fileName) {
  if (!fileName || fileName !== path.basename(fileName)) {
    throw new Error(`非法的 Tree-sitter 资源文件名: ${fileName}`);
  }
  const fullPath = path.join(assetsDir, fileName);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`缺少 Tree-sitter 资源: ${fileName}`);
  }
  return fs.readFileSync(fullPath);
}

/**
 * 加载 manifest 并校验声明的资源文件齐全，返回 manifest 与运行时 WASM 字节。
 * 输入：资源目录；输出：{ manifest, runtimeWasm }。
 */
function loadRuntimeAssets(assetsDir) {
  const manifest = loadManifest(assetsDir);
  assertManifestAssets(assetsDir, manifest);
  return {
    manifest,
    runtimeWasm: readAssetBytes(assetsDir, manifest.runtime.wasm),
  };
}

/**
 * 按语言读取对应 grammar WASM 字节，未知语言报错。
 * 输入：资源目录、manifest 与语言 ID；输出：grammar WASM Buffer。
 */
function readGrammarWasm(assetsDir, manifest, language) {
  const grammar = manifest.grammars.find((entry) => entry.language === language);
  if (!grammar) {
    throw new Error(`grammar-manifest 中不存在语言: ${language}`);
  }
  return readAssetBytes(assetsDir, grammar.wasm);
}

module.exports = {
  resolveAssetsDir,
  readAssetBytes,
  loadRuntimeAssets,
  readGrammarWasm,
};
