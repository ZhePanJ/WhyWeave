// 2026-12-16 pj 创建：单仓库扫描编排、单文件事务持久化、代次清理、进度与取消
'use strict';

const crypto = require('node:crypto');
const fsPromises = require('node:fs/promises');
const path = require('node:path');
const { inTransaction, getIndexState, updateIndexState } = require('../store/repository');
const { createIgnoreMatcher } = require('./ignore');
const {
  DEFAULT_MAX_FILE_BYTES,
  DEFAULT_MAX_FILES,
  walkRepository,
} = require('./walker');
const { languageForExtension: manifestLanguageForExtension } = require('../assets/manifest');

/**
 * 读取仓库内文件并计算内容 SHA-256，拒绝越界相对路径。
 * 输入：仓库根目录、相对路径与文件读取上限；输出：{ buffer, sha256, text }。
 */
async function readRepositoryFile(rootPath, relativePath, maxBytes = DEFAULT_MAX_FILE_BYTES) {
  const targetPath = path.resolve(rootPath, relativePath);
  const resolvedRoot = path.resolve(rootPath);
  if (targetPath !== resolvedRoot && !targetPath.startsWith(`${resolvedRoot}${path.sep}`)) {
    throw new Error(`请求路径超出仓库范围: ${relativePath}`);
  }
  const stat = await fsPromises.stat(targetPath);
  if (stat.size > maxBytes) {
    throw new Error(`文件超过扫描上限: ${relativePath}`);
  }
  const buffer = await fsPromises.readFile(targetPath);
  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');
  return { buffer, sha256, text: buffer.toString('utf8') };
}

/**
 * 将语法事实写入单文件行：重建作用域、符号与引用点并记录文件元数据。
 * 输入：数据库连接、文件元数据与新语法事实；输出：写入后的 file_id。
 */
function replaceFileFacts(db, fileMeta, facts) {
  return inTransaction(db, () => {
    const existing = db.prepare('SELECT file_id FROM files WHERE relative_path = ?').get(fileMeta.relativePath);
    let fileId;
    if (existing) {
      fileId = Number(existing.file_id);
      db.prepare(`
        UPDATE files
        SET language = ?, sha256 = ?, size = ?, mtime_ms = ?, grammar_version = ?, parse_status = ?
        WHERE file_id = ?
      `).run(
        fileMeta.language,
        fileMeta.sha256,
        fileMeta.size,
        fileMeta.mtimeMs,
        fileMeta.grammarVersion,
        fileMeta.parseStatus,
        fileId
      );
      db.prepare('DELETE FROM reference_sites WHERE file_id = ?').run(fileId);
      db.prepare('DELETE FROM symbols WHERE file_id = ?').run(fileId);
      db.prepare('DELETE FROM scopes WHERE file_id = ?').run(fileId);
    } else {
      const result = db.prepare(`
        INSERT INTO files (relative_path, language, sha256, size, mtime_ms, grammar_version, parse_status)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        fileMeta.relativePath,
        fileMeta.language,
        fileMeta.sha256,
        fileMeta.size,
        fileMeta.mtimeMs,
        fileMeta.grammarVersion,
        fileMeta.parseStatus
      );
      fileId = Number(result.lastInsertRowid);
    }
    if (fileMeta.parseStatus !== 'parsed' || !facts) {
      return fileId;
    }
    const scopeIds = [];
    const insertScope = db.prepare(`
      INSERT INTO scopes (file_id, parent_scope_id, kind, name, start_byte, end_byte, start_row, start_column, end_row, end_column)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const scope of facts.scopes) {
      const parentId = scope.parentIndex === null || scope.parentIndex === undefined
        ? null
        : scopeIds[scope.parentIndex];
      const result = insertScope.run(
        fileId,
        parentId === undefined ? null : parentId,
        scope.kind,
        scope.name,
        scope.startByte,
        scope.endByte,
        scope.startRow,
        scope.startColumn,
        scope.endRow,
        scope.endColumn
      );
      scopeIds.push(Number(result.lastInsertRowid));
    }
    const symbolIds = [];
    const insertSymbol = db.prepare(`
      INSERT INTO symbols (file_id, scope_id, name, qualified_name, kind, signature, start_byte, end_byte, start_row, start_column, end_row, end_column)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const symbol of facts.symbols) {
      const scopeId = scopeIds[symbol.scopeIndex];
      const result = insertSymbol.run(
        fileId,
        scopeId === undefined ? null : scopeId,
        symbol.name,
        symbol.qualifiedName,
        symbol.kind,
        symbol.signature,
        symbol.startByte,
        symbol.endByte,
        symbol.startRow,
        symbol.startColumn,
        symbol.endRow,
        symbol.endColumn
      );
      symbolIds.push(Number(result.lastInsertRowid));
    }
    const insertReference = db.prepare(`
      INSERT INTO reference_sites (file_id, scope_id, owner_symbol_id, name, role, detail, start_byte, end_byte, start_row, start_column, end_row, end_column)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const reference of facts.references) {
      const scopeId = scopeIds[reference.scopeIndex];
      const ownerId = reference.ownerSymbolIndex === null || reference.ownerSymbolIndex === undefined
        ? null
        : symbolIds[reference.ownerSymbolIndex];
      insertReference.run(
        fileId,
        scopeId === undefined ? null : scopeId,
        ownerId === undefined ? null : ownerId,
        reference.name,
        reference.role,
        reference.detail === undefined ? null : reference.detail,
        reference.startByte,
        reference.endByte,
        reference.startRow,
        reference.startColumn,
        reference.endRow,
        reference.endColumn
      );
    }
    return fileId;
  });
}

/**
 * 判断文件是否需要重新解析：比较内容哈希、grammar 版本与全局版本变化。
 * 输入：已有文件行、内容哈希、grammar 版本与版本变化标志；输出：布尔值。
 */
function shouldReparseFile(existing, sha256, grammarVersion, versionsChanged, force) {
  if (force || versionsChanged || !existing) {
    return true;
  }
  if (existing.parse_status === 'unsupported') {
    return false;
  }
  if (existing.sha256 !== sha256) {
    return true;
  }
  if ((existing.grammar_version || null) !== (grammarVersion || null)) {
    return true;
  }
  return false;
}

/**
 * 索引单个文件：哈希判断复用或调用 Worker 解析，并在单事务中替换其事实。
 * 输入：数据库、根目录、文件描述、解析客户端与版本/配置；
 * 输出：{ status, parsed, fileId, relativePath }。
 */
async function scanFile({
  db,
  rootPath,
  file,
  parserClient,
  grammarVersion,
  versionsChanged = false,
  force = false,
  now = Date.now(),
  maxFileBytes = DEFAULT_MAX_FILE_BYTES,
}) {
  const relativePath = file.relativePath;
  const { sha256, text } = await readRepositoryFile(rootPath, relativePath, maxFileBytes);
  const existing = db.prepare('SELECT * FROM files WHERE relative_path = ?').get(relativePath);
  const language = file.language || 'unsupported';
  let parseStatus = 'unsupported';
  let facts = null;
  let parsed = false;
  if (language !== 'unsupported') {
    if (!shouldReparseFile(existing, sha256, grammarVersion, versionsChanged, force)) {
      return {
        status: existing.parse_status,
        parsed: false,
        fileId: Number(existing.file_id),
        relativePath,
      };
    }
    const result = await parserClient.parse({ relativePath, language, text });
    parsed = true;
    if (result.status === 'parsed') {
      parseStatus = 'parsed';
      facts = result.facts;
    } else if (result.status === 'parse_error') {
      parseStatus = 'parse_error';
    } else {
      parseStatus = 'unsupported';
    }
  } else if (existing && !force && !versionsChanged && existing.sha256 === sha256 && existing.language === 'unsupported') {
    return {
      status: existing.parse_status,
      parsed: false,
      fileId: Number(existing.file_id),
      relativePath,
    };
  }
  const fileMeta = {
    relativePath,
    language,
    sha256,
    size: file.size,
    mtimeMs: file.mtimeMs,
    grammarVersion: language === 'unsupported' ? null : grammarVersion,
    parseStatus,
  };
  const fileId = replaceFileFacts(db, fileMeta, facts);
  return { status: parseStatus, parsed, fileId, relativePath };
}

/**
 * 生成版本信息哈希，供 index_state 判断解析器/grammar 是否整体变化。
 * 输入：grammar 清单与解析器版本；输出：十六进制哈希字符串。
 */
function buildRuntimeVersionsHash(manifest, parserVersion = '1') {
  const grammars = (manifest && manifest.grammars ? manifest.grammars : [])
    .map((grammar) => `${grammar.language}:${grammar.version}`)
    .sort()
    .join(',');
  const runtimeVersion = manifest && manifest.runtime ? manifest.runtime.version : 'unknown';
  return crypto
    .createHash('sha256')
    .update(`${runtimeVersion}|${grammars}|${parserVersion}`)
    .digest('hex');
}

/**
 * 创建不可变取消检查函数，合并函数式与 AbortSignal 两种取消来源。
 * 输入：可选 isCancelled 回调与 AbortSignal；输出：返回布尔值的函数。
 */
function createCancelCheck(isCancelled, signal) {
  return () => Boolean((isCancelled && isCancelled()) || (signal && signal.aborted));
}

/**
 * 在完整成功扫描后清理未出现的旧文件记录。
 * 输入：数据库连接与本次看到的相对路径集合；输出：删除的文件数。
 */
function cleanupMissingFiles(db, seenPaths) {
  return inTransaction(db, () => {
    const rows = db.prepare('SELECT file_id, relative_path FROM files').all();
    const remove = db.prepare('DELETE FROM files WHERE file_id = ?');
    let removed = 0;
    for (const row of rows) {
      if (!seenPaths.has(row.relative_path)) {
        remove.run(row.file_id);
        removed += 1;
      }
    }
    return removed;
  });
}

/**
 * 扫描整个仓库：枚举文件、逐个事务重建事实、更新状态并在完整成功后清理旧文件。
 * 输入：数据库、仓库根目录、解析客户端、版本与上限配置、进度/取消回调；
 * 输出：扫描结果摘要（状态、文件数、代次、截断与清理数量）。
 */
async function scanRepository({
  db,
  rootDir,
  manifest,
  parserClient,
  shouldIgnore = null,
  ignoreMatcher = null,
  languageForExtension = null,
  grammarVersionFor = null,
  parserVersion = '1',
  binderVersion = '1',
  runtimeVersionsHash = null,
  maxFileBytes = DEFAULT_MAX_FILE_BYTES,
  maxFiles = DEFAULT_MAX_FILES,
  onProgress = null,
  isCancelled = null,
  signal = null,
  now = Date.now(),
  force = false,
} = {}) {
  if (!db || !rootDir || !parserClient) {
    throw new Error('scanRepository 需要 db、rootDir 与 parserClient');
  }
  const cancelled = createCancelCheck(isCancelled, signal);
  const rootPath = await fsPromises.realpath(rootDir);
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
  const versionsHash = runtimeVersionsHash || (manifest ? buildRuntimeVersionsHash(manifest, parserVersion) : parserVersion);
  const previousState = getIndexState(db);
  const generation = Number(previousState.scan_generation || 0) + 1;
  const versionsChanged = Boolean(
    previousState.runtime_versions_hash !== versionsHash ||
    previousState.parser_version !== parserVersion ||
    previousState.binder_version !== binderVersion
  );
  updateIndexState(db, {
    syntaxStatus: 'scanning',
    scanGeneration: generation,
    runtimeVersionsHash: versionsHash,
    parserVersion,
    binderVersion,
    progressJson: { phase: 'walking', processed: 0, total: 0 },
    truncated: 0,
    errorMessage: null,
  });
  const report = (progress) => {
    if (onProgress) {
      onProgress(progress);
    }
  };
  report({ phase: 'walking', processed: 0, total: 0 });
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
      syntaxStatus: 'error',
      progressJson: null,
      errorMessage: error.message,
    });
    throw error;
  }
  const total = walkResult.files.length;
  const truncated = walkResult.truncated;
  updateIndexState(db, {
    progressJson: { phase: 'parsing', processed: 0, total, truncated },
    truncated: truncated ? 1 : 0,
  });
  report({ phase: 'parsing', processed: 0, total, truncated });
  const seenPaths = new Set();
  let processed = 0;
  let parsedCount = 0;
  try {
    for (const file of walkResult.files) {
      if (cancelled()) {
        updateIndexState(db, {
          syntaxStatus: 'partial',
          progressJson: { phase: 'cancelled', processed, total, truncated },
          errorMessage: '索引已取消',
        });
        return {
          status: 'cancelled',
          generation,
          total,
          processed,
          parsed: parsedCount,
          truncated,
          removed: 0,
        };
      }
      const fileOutcome = await scanFile({
        db,
        rootPath,
        file,
        parserClient,
        grammarVersion: resolveGrammarVersion(file.language),
        versionsChanged,
        force,
        now,
        maxFileBytes,
      });
      seenPaths.add(fileOutcome.relativePath);
      processed += 1;
      if (fileOutcome.parsed) {
        parsedCount += 1;
      }
      const progress = { phase: 'parsing', processed, total, truncated, relativePath: file.relativePath };
      report(progress);
      if (processed % 5 === 0) {
        updateIndexState(db, { progressJson: progress });
      }
      await new Promise((resolve) => setImmediate(resolve));
    }
    if (cancelled()) {
      updateIndexState(db, {
        syntaxStatus: 'partial',
        progressJson: { phase: 'cancelled', processed, total, truncated },
        errorMessage: '索引已取消',
      });
      return {
        status: 'cancelled',
        generation,
        total,
        processed,
        parsed: parsedCount,
        truncated,
        removed: 0,
      };
    }
    let removed = 0;
    if (!truncated && !cancelled()) {
      report({ phase: 'cleanup', processed, total, truncated });
      removed = cleanupMissingFiles(db, seenPaths);
    }
    const syntaxStatus = truncated ? 'truncated' : 'ready';
    updateIndexState(db, {
      syntaxStatus,
      bindingStatus: 'pending',
      scanGeneration: generation,
      runtimeVersionsHash: versionsHash,
      parserVersion,
      binderVersion,
      progressJson: { phase: 'done', processed, total, truncated },
      lastSuccessAt: now,
      truncated: truncated ? 1 : 0,
      errorMessage: truncated ? '扫描超过文件上限或存在超大文件，索引可能不完整' : null,
    });
    report({ phase: 'done', processed, total, truncated });
    return {
      status: syntaxStatus,
      generation,
      total,
      processed,
      parsed: parsedCount,
      truncated,
      removed,
      skippedLarge: walkResult.skippedLarge,
    };
  } catch (error) {
    updateIndexState(db, {
      syntaxStatus: 'error',
      progressJson: null,
      errorMessage: error.message,
    });
    throw error;
  }
}

module.exports = {
  readRepositoryFile,
  replaceFileFacts,
  shouldReparseFile,
  scanFile,
  buildRuntimeVersionsHash,
  createCancelCheck,
  cleanupMissingFiles,
  scanRepository,
};
