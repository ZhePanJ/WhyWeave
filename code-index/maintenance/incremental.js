// 2026-12-16 pj 创建：单文件增量重解析、删除清理、全仓重绑定与重新打开仓库哈希校验
'use strict';

const fsPromises = require('node:fs/promises');
const fs = require('node:fs');
const path = require('node:path');
const {
  inTransaction,
  getIndexState,
  updateIndexState,
} = require('../store/repository');
const { createIgnoreMatcher } = require('../scan/ignore');
const {
  DEFAULT_MAX_FILE_BYTES,
  DEFAULT_MAX_FILES,
  walkRepository,
} = require('../scan/walker');
const {
  readRepositoryFile,
  scanFile,
  createCancelCheck,
} = require('../scan/scanner');
const { languageForExtension: manifestLanguageForExtension } = require('../assets/manifest');
const { invalidateBindings, bindRepository, BINDER_VERSION } = require('../binder/binder');

/**
 * 规范化并校验仓库相对路径，拒绝绝对路径、空段和父目录片段。
 * 输入：原始相对路径；输出：POSIX 风格安全相对路径。
 */
function normalizeChangePath(relativePath) {
  if (!relativePath || typeof relativePath !== 'string') {
    throw new Error('缺少增量变化相对路径');
  }
  const normalized = relativePath.replace(/\\/g, '/');
  if (normalized.startsWith('/') || /^[A-Za-z]:/.test(normalized)) {
    throw new Error('变化路径不能是绝对路径');
  }
  const segments = normalized.split('/');
  if (segments.some((segment) => !segment || segment === '.' || segment === '..')) {
    throw new Error('变化路径包含非法片段');
  }
  return segments.join('/');
}

/**
 * 删除单个文件的索引记录，外键级联清理作用域、符号、引用点与候选。
 * 输入：数据库连接与规范化相对路径；输出：被删除的文件行数。
 */
function deleteFileRecord(db, relativePath) {
  return inTransaction(db, () => {
    const result = db.prepare('DELETE FROM files WHERE relative_path = ?').run(relativePath);
    return Number(result.changes || 0);
  });
}

/**
 * 解析增量处理所需的忽略判断、语言识别与 grammar 版本函数，复用扫描器规则。
 * 输入：根路径、manifest 与可覆盖配置；输出：统一的处理上下文。
 */
function buildScanContext({
  rootPath,
  manifest,
  shouldIgnore = null,
  ignoreMatcher = null,
  languageForExtension = null,
  grammarVersionFor = null,
}) {
  const matcher = ignoreMatcher || createIgnoreMatcher({ rootDir: rootPath });
  const ignoreFn = shouldIgnore || matcher.shouldIgnore;
  const resolveLanguage = languageForExtension ||
    ((extension) => (manifest ? manifestLanguageForExtension(manifest, extension) : null));
  const resolveGrammarVersion = grammarVersionFor || ((language) => {
    if (!manifest || language === 'unsupported') {
      return null;
    }
    const entry = (manifest.grammars || []).find((grammar) => grammar.language === language);
    return entry ? entry.version : null;
  });
  return { ignoreFn, resolveLanguage, resolveGrammarVersion };
}

/**
 * 应用一组新增/修改/删除变化：仅重建变化文件的语法事实，删除缺失文件记录，
 * 随后失效旧绑定并在同仓库重新绑定；绑定失败时保持全部绑定为未解析状态。
 * 输入：{ db, rootDir, changes, manifest, parserClient, ... } 与可选 bindFn；
 * 输出：处理摘要（状态、处理数、解析数、删除数、重绑定统计或错误信息）。
 */
async function applyIncrementalChanges({
  db,
  rootDir,
  changes,
  manifest,
  parserClient,
  shouldIgnore = null,
  ignoreMatcher = null,
  languageForExtension = null,
  grammarVersionFor = null,
  maxFileBytes = DEFAULT_MAX_FILE_BYTES,
  onProgress = null,
  isCancelled = null,
  signal = null,
  now = Date.now(),
  force = false,
  bindFn = bindRepository,
} = {}) {
  if (!db || !rootDir || !parserClient || !Array.isArray(changes)) {
    throw new Error('applyIncrementalChanges 需要 db、rootDir、parserClient 与 changes');
  }
  const cancelled = createCancelCheck(isCancelled, signal);
  const rootPath = await fsPromises.realpath(rootDir);
  const { ignoreFn, resolveLanguage, resolveGrammarVersion } = buildScanContext({
    rootPath,
    manifest,
    shouldIgnore,
    ignoreMatcher,
    languageForExtension,
    grammarVersionFor,
  });
  const report = (progress) => {
    if (onProgress) {
      onProgress(progress);
    }
  };
  const normalizedChanges = new Map();
  for (const change of changes) {
    if (!change || typeof change !== 'object') {
      continue;
    }
    const relativePath = normalizeChangePath(change.relativePath);
    normalizedChanges.set(relativePath, change.type || 'modified');
  }
  const entries = [...normalizedChanges.entries()];
  const total = entries.length;
  if (total === 0) {
    return { status: 'unchanged', changed: 0, processed: 0, parsed: 0, removed: 0 };
  }
  report({ phase: 'incremental', processed: 0, total });
  let processed = 0;
  let parsed = 0;
  let removed = 0;
  try {
    for (const [relativePath, changeType] of entries) {
      if (cancelled()) {
        invalidateBindings(db);
        updateIndexState(db, {
          syntaxStatus: 'partial',
          progressJson: { phase: 'cancelled', processed, total },
          errorMessage: '增量索引已取消',
        });
        return { status: 'cancelled', changed: total, processed, parsed, removed };
      }
      if (ignoreFn(relativePath, false)) {
        processed += 1;
        continue;
      }
      const absolutePath = path.resolve(rootPath, relativePath);
      if (absolutePath !== rootPath && !absolutePath.startsWith(`${rootPath}${path.sep}`)) {
        const error = new Error(`变化路径超出仓库范围: ${relativePath}`);
        error.code = 'INVALID_PATH';
        throw error;
      }
      let stat = null;
      try {
        stat = fs.statSync(absolutePath);
      } catch {
        stat = null;
      }
      const isDelete = changeType === 'deleted' || changeType === 'delete' || changeType === 'removed';
      if (isDelete || !stat) {
        removed += deleteFileRecord(db, relativePath);
        processed += 1;
        report({ phase: 'incremental', processed, total, relativePath });
        continue;
      }
      if (!stat.isFile() || stat.size > maxFileBytes) {
        processed += 1;
        continue;
      }
      const extension = path.extname(relativePath).toLowerCase();
      const language = resolveLanguage(extension) || 'unsupported';
      const outcome = await scanFile({
        db,
        rootPath,
        file: {
          relativePath,
          size: stat.size,
          mtimeMs: Math.trunc(stat.mtimeMs),
          language,
        },
        parserClient,
        grammarVersion: resolveGrammarVersion(language),
        versionsChanged: false,
        force,
        now,
        maxFileBytes,
      });
      processed += 1;
      if (outcome.parsed) {
        parsed += 1;
      }
      report({ phase: 'incremental', processed, total, relativePath });
      await new Promise((resolve) => setImmediate(resolve));
    }
  } catch (error) {
    invalidateBindings(db);
    updateIndexState(db, {
      syntaxStatus: 'partial',
      progressJson: null,
      errorMessage: `增量解析失败: ${error.message}`,
    });
    return { status: 'error', error: error.message, changed: total, processed, parsed, removed };
  }
  invalidateBindings(db);
  let bindingStats;
  try {
    bindingStats = bindFn(db);
  } catch (error) {
    invalidateBindings(db);
    updateIndexState(db, {
      bindingStatus: 'error',
      errorMessage: `重新绑定失败: ${error.message}`,
    });
    return {
      status: 'error',
      error: error.message,
      changed: total,
      processed,
      parsed,
      removed,
    };
  }
  const previousState = getIndexState(db);
  const nextSyntaxStatus = previousState.syntax_status === 'empty' ? 'ready' : previousState.syntax_status;
  const truncated = Boolean(previousState.truncated);
  updateIndexState(db, {
    syntaxStatus: nextSyntaxStatus,
    scanGeneration: Number(previousState.scan_generation || 0) + 1,
    lastSuccessAt: now,
    truncated: truncated ? 1 : 0,
    progressJson: { phase: 'done', processed, total, incremental: true },
    errorMessage: truncated ? previousState.error_message : null,
  });
  report({ phase: 'done', processed, total, incremental: true });
  return {
    status: nextSyntaxStatus,
    changed: total,
    processed,
    parsed,
    removed,
    binding: bindingStats,
  };
}

/**
 * 重新打开仓库时枚举并校验文件哈希（mtime/size 预筛），发现监听遗漏的新增/修改/删除，
 * 完整校验成功后经增量流程补齐并更新扫描代次；文件无变化但绑定器版本不一致时仅重新绑定；
 * 中断/失败/截断保留旧索引并标记状态。
 * 输入：{ db, rootDir, manifest, parserClient, binderVersion, ... } 与可选 bindFn；
 * 输出：校验摘要（状态、变化列表、处理/解析/删除数与变化计数）。
 */
async function reconcileRepository({
  db,
  rootDir,
  manifest,
  parserClient,
  shouldIgnore = null,
  ignoreMatcher = null,
  languageForExtension = null,
  grammarVersionFor = null,
  maxFileBytes = DEFAULT_MAX_FILE_BYTES,
  maxFiles = DEFAULT_MAX_FILES,
  onProgress = null,
  isCancelled = null,
  signal = null,
  now = Date.now(),
  force = false,
  binderVersion = BINDER_VERSION,
  bindFn = bindRepository,
} = {}) {
  if (!db || !rootDir || !parserClient) {
    throw new Error('reconcileRepository 需要 db、rootDir 与 parserClient');
  }
  const cancelled = createCancelCheck(isCancelled, signal);
  const rootPath = await fsPromises.realpath(rootDir);
  const { ignoreFn, resolveLanguage, resolveGrammarVersion } = buildScanContext({
    rootPath,
    manifest,
    shouldIgnore,
    ignoreMatcher,
    languageForExtension,
    grammarVersionFor,
  });
  const report = (progress) => {
    if (onProgress) {
      onProgress(progress);
    }
  };
  report({ phase: 'validating', processed: 0, total: 0 });
  let walkResult;
  try {
    walkResult = await walkRepository({
      rootDir: rootPath,
      shouldIgnore: ignoreFn,
      languageForExtension: resolveLanguage,
      maxFileBytes,
      maxFiles,
      isCancelled: cancelled,
    });
  } catch (error) {
    updateIndexState(db, {
      errorMessage: `重新校验仓库失败: ${error.message}`,
      progressJson: null,
    });
    return { status: 'error', error: error.message, changes: [] };
  }
  if (cancelled()) {
    updateIndexState(db, {
      progressJson: { phase: 'cancelled' },
      errorMessage: '重新校验仓库已取消',
    });
    return { status: 'cancelled', changes: [] };
  }
  if (walkResult.truncated) {
    updateIndexState(db, {
      syntaxStatus: 'truncated',
      truncated: 1,
      errorMessage: '扫描超过文件上限或存在超大文件，索引可能不完整',
      progressJson: null,
    });
    return { status: 'truncated', changes: [], truncated: true };
  }
  const existingRows = db.prepare(`
    SELECT relative_path, language, sha256, size, mtime_ms, grammar_version
    FROM files
  `).all();
  const existingByPath = new Map();
  for (const row of existingRows) {
    existingByPath.set(row.relative_path, row);
  }
  const walkedPaths = new Set();
  const changes = [];
  const total = walkResult.files.length;
  let checked = 0;
  for (const file of walkResult.files) {
    if (cancelled()) {
      updateIndexState(db, {
        progressJson: { phase: 'cancelled' },
        errorMessage: '重新校验仓库已取消',
      });
      return { status: 'cancelled', changes: [] };
    }
    const relativePath = normalizeChangePath(file.relativePath);
    walkedPaths.add(relativePath);
    const language = file.language || 'unsupported';
    const grammarVersion = resolveGrammarVersion(language);
    const existing = existingByPath.get(relativePath);
    if (!existing) {
      changes.push({ relativePath, type: 'added' });
    } else {
      const grammarChanged = existing.language !== language ||
        (existing.grammar_version || null) !== (grammarVersion || null);
      const metaUnchanged = !force &&
        existing.language === language &&
        Number(existing.size) === Number(file.size) &&
        Number(existing.mtime_ms) === Number(file.mtimeMs) &&
        existing.sha256;
      if (!metaUnchanged || grammarChanged) {
        try {
          const { sha256 } = await readRepositoryFile(rootPath, relativePath, maxFileBytes);
          if (grammarChanged || existing.sha256 !== sha256) {
            changes.push({ relativePath, type: 'modified' });
          }
        } catch (error) {
          if (error && error.code === 'ENOENT') {
            changes.push({ relativePath, type: 'deleted' });
          } else {
            throw error;
          }
        }
      }
    }
    checked += 1;
    report({ phase: 'validating', processed: checked, total, relativePath });
    if (checked % 20 === 0) {
      await new Promise((resolve) => setImmediate(resolve));
    }
  }
  for (const row of existingRows) {
    if (!walkedPaths.has(row.relative_path)) {
      changes.push({ relativePath: row.relative_path, type: 'deleted' });
    }
  }
  if (changes.length === 0) {
    const previousState = getIndexState(db);
    if (previousState.binder_version !== binderVersion) {
      try {
        bindFn(db);
      } catch (error) {
        invalidateBindings(db);
        updateIndexState(db, {
          bindingStatus: 'error',
          errorMessage: `重新绑定失败: ${error.message}`,
        });
        return { status: 'error', error: error.message, changes: [] };
      }
    }
    updateIndexState(db, {
      syntaxStatus: 'ready',
      scanGeneration: Number(previousState.scan_generation || 0) + 1,
      lastSuccessAt: now,
      truncated: 0,
      progressJson: { phase: 'done', processed: total, total, incremental: true },
      errorMessage: null,
    });
    report({ phase: 'done', processed: total, total, incremental: true });
    return { status: 'ready', changes: [], changed: 0, processed: total, parsed: 0, removed: 0 };
  }
  const result = await applyIncrementalChanges({
    db,
    rootDir: rootPath,
    changes,
    manifest,
    parserClient,
    shouldIgnore: ignoreFn,
    languageForExtension: resolveLanguage,
    grammarVersionFor: resolveGrammarVersion,
    maxFileBytes,
    onProgress,
    isCancelled,
    signal,
    now,
    force,
    bindFn,
  });
  if (result.status === 'error' || result.status === 'cancelled') {
    return { ...result, changes };
  }
  updateIndexState(db, {
    syntaxStatus: 'ready',
    truncated: 0,
    errorMessage: null,
  });
  return { ...result, status: 'ready', changes };
}

module.exports = {
  normalizeChangePath,
  deleteFileRecord,
  applyIncrementalChanges,
  reconcileRepository,
};
