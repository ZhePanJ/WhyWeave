// 2026-12-16 pj 创建：仓库文件枚举、语言识别与扫描上限统计
'use strict';

const fsPromises = require('node:fs/promises');
const path = require('node:path');

const DEFAULT_MAX_FILE_BYTES = 1024 * 1024;
const DEFAULT_MAX_FILES = 20000;

/**
 * 判断目录项是否可作为普通文件/目录继续处理，跳过符号链接。
 * 输入：Dirent 对象；输出：是否为真实目录或普通文件。
 */
function isRealEntry(entry) {
  return entry.isDirectory() || entry.isFile();
}

/**
 * 枚举仓库内文件，跳过忽略项、符号链接与超大文件，并记录截断原因。
 * 输入：仓库根目录、忽略判断器、语言识别函数与上限配置；
 * 输出：包含 files、truncated、跳过统计的枚举结果。
 */
async function walkRepository({
  rootDir,
  shouldIgnore,
  languageForExtension = () => null,
  maxFileBytes = DEFAULT_MAX_FILE_BYTES,
  maxFiles = DEFAULT_MAX_FILES,
  isCancelled = null,
} = {}) {
  if (!rootDir) {
    throw new Error('walkRepository 需要 rootDir');
  }
  const rootPath = await fsPromises.realpath(rootDir);
  const files = [];
  let truncated = false;
  let skippedLarge = 0;
  let skippedSymlinks = 0;
  let skippedIgnored = 0;
  let fileLimitHit = false;
  let largeLimitHit = false;

  async function visit(absoluteDir, relativeDir) {
    if (fileLimitHit || (isCancelled && isCancelled())) {
      return;
    }
    const entries = await fsPromises.readdir(absoluteDir, { withFileTypes: true });
    entries.sort((left, right) => left.name.localeCompare(right.name));
    for (const entry of entries) {
      if (fileLimitHit || (isCancelled && isCancelled())) {
        return;
      }
      const relativePath = relativeDir ? `${relativeDir}/${entry.name}` : entry.name;
      if (entry.isSymbolicLink()) {
        skippedSymlinks += 1;
        continue;
      }
      if (!isRealEntry(entry)) {
        continue;
      }
      if (shouldIgnore && shouldIgnore(relativePath, entry.isDirectory())) {
        skippedIgnored += 1;
        continue;
      }
      const absolutePath = path.join(absoluteDir, entry.name);
      const resolvedPath = path.resolve(absolutePath);
      if (resolvedPath !== rootPath && !resolvedPath.startsWith(`${rootPath}${path.sep}`)) {
        skippedSymlinks += 1;
        continue;
      }
      if (entry.isDirectory()) {
        await visit(absolutePath, relativePath);
        if (fileLimitHit) {
          return;
        }
        continue;
      }
      if (files.length >= maxFiles) {
        fileLimitHit = true;
        truncated = true;
        return;
      }
      const stat = await fsPromises.stat(absolutePath);
      if (stat.size > maxFileBytes) {
        skippedLarge += 1;
        largeLimitHit = true;
        truncated = true;
        continue;
      }
      const extension = path.extname(entry.name).toLowerCase();
      const language = languageForExtension(extension) || 'unsupported';
      files.push({
        relativePath,
        absolutePath,
        size: stat.size,
        mtimeMs: Math.trunc(stat.mtimeMs),
        language,
      });
    }
  }

  await visit(rootPath, '');
  return {
    rootPath,
    files,
    truncated,
    fileLimitHit,
    largeLimitHit,
    skippedLarge,
    skippedSymlinks,
    skippedIgnored,
  };
}

module.exports = {
  DEFAULT_MAX_FILE_BYTES,
  DEFAULT_MAX_FILES,
  walkRepository,
};
