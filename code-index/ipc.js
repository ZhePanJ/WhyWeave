// 2026-12-16 pj 创建：索引 IPC 通道处理器、参数校验与仓库路径解析
'use strict';

const fs = require('node:fs');
const { canonicalizeRoot } = require('./store/catalog');
const { normalizeRelativePath } = require('./service');

const DIRECTIONS = new Set(['both', 'callers', 'callees', 'incoming', 'outgoing']);

/**
 * 从 payload 解析并校验仓库根路径，支持直接根路径或项目空间仓库索引引用。
 * 输入：payload 与 resolveSpaceRepository 回调；输出：规范化真实根路径。
 */
async function resolveRepositoryRoot(payload, resolveSpaceRepository) {
  if (!payload || typeof payload !== 'object') {
    const error = new Error('缺少请求参数');
    error.code = 'INVALID_ARGUMENT';
    throw error;
  }
  let rawRoot = null;
  if (typeof payload.rootPath === 'string' && payload.rootPath.trim()) {
    rawRoot = payload.rootPath;
  } else if (payload.spaceDirectoryName !== undefined) {
    if (typeof payload.spaceDirectoryName !== 'string' || !payload.spaceDirectoryName) {
      const error = new Error('项目空间名称无效');
      error.code = 'INVALID_ARGUMENT';
      throw error;
    }
    if (!Number.isInteger(payload.repositoryIndex) || payload.repositoryIndex < 0) {
      const error = new Error('代码仓库索引无效');
      error.code = 'INVALID_ARGUMENT';
      throw error;
    }
    if (!resolveSpaceRepository) {
      const error = new Error('当前环境无法解析项目空间仓库');
      error.code = 'REPOSITORY_NOT_FOUND';
      throw error;
    }
    rawRoot = await resolveSpaceRepository(payload.spaceDirectoryName, payload.repositoryIndex);
    if (!rawRoot) {
      const error = new Error('项目空间内未找到指定代码仓库');
      error.code = 'REPOSITORY_NOT_FOUND';
      throw error;
    }
  }
  if (!rawRoot) {
    const error = new Error('缺少代码仓库标识');
    error.code = 'INVALID_ARGUMENT';
    throw error;
  }
  let canonical;
  try {
    canonical = canonicalizeRoot(rawRoot);
  } catch (error) {
    const notFound = new Error(`无法解析代码仓库路径: ${error.message}`);
    notFound.code = 'REPOSITORY_NOT_FOUND';
    throw notFound;
  }
  let stat;
  try {
    stat = fs.statSync(canonical);
  } catch (error) {
    const notFound = new Error(`无法读取代码仓库目录: ${error.message}`);
    notFound.code = 'REPOSITORY_NOT_FOUND';
    throw notFound;
  }
  if (!stat.isDirectory()) {
    const invalid = new Error('代码仓库路径不是目录');
    invalid.code = 'REPOSITORY_NOT_FOUND';
    throw invalid;
  }
  return canonical;
}

/**
 * 校验符号 ID 参数为正整数。
 * 输入：payload；输出：数字符号 ID。
 */
function requireSymbolId(payload) {
  const symbolId = payload && payload.symbolId;
  if (!Number.isInteger(symbolId) || symbolId <= 0) {
    const error = new Error('符号 ID 无效');
    error.code = 'INVALID_ARGUMENT';
    throw error;
  }
  return symbolId;
}

/**
 * 包装处理器异常为界面可识别的错误返回结构。
 * 输入：异步处理函数；输出：返回 { ok: true, ... } 或 { ok: false, code, message } 的处理器。
 */
function wrapHandler(fn) {
  return async (payload) => {
    try {
      const result = await fn(payload);
      if (result && typeof result === 'object' && !Array.isArray(result)) {
        return { ok: true, ...result };
      }
      return { ok: true, result };
    } catch (error) {
      return {
        ok: false,
        code: error.code || 'INDEX_ERROR',
        message: error.message || '索引请求失败',
      };
    }
  };
}

/**
 * 创建索引 IPC 通道到处理器的映射；service 可为对象或返回对象的函数。
 * 输入：{ service, resolveSpaceRepository, resolveSpaceRoots }；
 * 输出：通道名到处理器的映射对象。
 */
function createIndexHandlers({ service, resolveSpaceRepository = null, resolveSpaceRoots = null } = {}) {
  const getService = () => (typeof service === 'function' ? service() : service);
  return {
    'index:status': wrapHandler(async (payload) => {
      const rootPath = await resolveRepositoryRoot(payload, resolveSpaceRepository);
      const status = getService().getStatus(rootPath);
      return { status, rootPath };
    }),
    'index:space-status': wrapHandler(async (payload) => {
      if (!payload || typeof payload.spaceDirectoryName !== 'string' || !payload.spaceDirectoryName) {
        const error = new Error('项目空间名称无效');
        error.code = 'INVALID_ARGUMENT';
        throw error;
      }
      if (!resolveSpaceRoots) {
        const error = new Error('当前环境无法读取项目空间');
        error.code = 'REPOSITORY_NOT_FOUND';
        throw error;
      }
      const roots = await resolveSpaceRoots(payload.spaceDirectoryName);
      if (!Array.isArray(roots)) {
        const error = new Error('项目空间内没有可读取的代码仓库');
        error.code = 'REPOSITORY_NOT_FOUND';
        throw error;
      }
      return getService().aggregateSpaceStatus(roots);
    }),
    'index:open': wrapHandler(async (payload) => {
      const rootPath = await resolveRepositoryRoot(payload, resolveSpaceRepository);
      const service = getService();
      const status = typeof service.openRepositoryAndSync === 'function'
        ? await service.openRepositoryAndSync(rootPath)
        : service.openRepository(rootPath);
      return { status, rootPath };
    }),
    'index:start': wrapHandler(async (payload) => {
      const rootPath = await resolveRepositoryRoot(payload, resolveSpaceRepository);
      const result = await getService().startIndex(rootPath, {
        force: Boolean(payload && payload.force),
      });
      return { rootPath, ...result };
    }),
    'index:refresh': wrapHandler(async (payload) => {
      const rootPath = await resolveRepositoryRoot(payload, resolveSpaceRepository);
      const result = await getService().refreshIndex(rootPath, {
        force: Boolean(payload && payload.force),
      });
      return { rootPath, ...result };
    }),
    'index:cancel': wrapHandler(async (payload) => {
      const rootPath = await resolveRepositoryRoot(payload, resolveSpaceRepository);
      const cancelled = getService().cancelIndex(rootPath);
      return { rootPath, cancelled };
    }),
    'index:declarations': wrapHandler(async (payload) => {
      const rootPath = await resolveRepositoryRoot(payload, resolveSpaceRepository);
      let normalized;
      try {
        normalized = normalizeRelativePath(payload.relativePath);
      } catch (error) {
        error.code = 'INVALID_PATH';
        throw error;
      }
      const result = getService().getFileDeclarations(rootPath, normalized);
      return { ...result, rootPath };
    }),
    'index:references': wrapHandler(async (payload) => {
      const rootPath = await resolveRepositoryRoot(payload, resolveSpaceRepository);
      const symbolId = requireSymbolId(payload);
      const result = getService().getSymbolReferences(rootPath, symbolId);
      return { ...result, rootPath };
    }),
    'index:candidates': wrapHandler(async (payload) => {
      const rootPath = await resolveRepositoryRoot(payload, resolveSpaceRepository);
      const symbolId = requireSymbolId(payload);
      const result = getService().getSymbolReferences(rootPath, symbolId);
      return {
        rootPath,
        status: result.status,
        symbol: result.symbol,
        candidates: result.candidates,
      };
    }),
    'index:call-hierarchy': wrapHandler(async (payload) => {
      const rootPath = await resolveRepositoryRoot(payload, resolveSpaceRepository);
      const symbolId = requireSymbolId(payload);
      const direction = payload.direction || 'both';
      if (!DIRECTIONS.has(direction)) {
        const error = new Error('调用层级方向无效');
        error.code = 'INVALID_ARGUMENT';
        throw error;
      }
      const result = getService().getCallHierarchy(rootPath, symbolId, direction);
      return { ...result, rootPath };
    }),
    'index:dependencies': wrapHandler(async (payload) => {
      const rootPath = await resolveRepositoryRoot(payload, resolveSpaceRepository);
      const symbolId = requireSymbolId(payload);
      const result = getService().getTypeDependencies(rootPath, symbolId);
      return { ...result, rootPath };
    }),
    'index:symbols': wrapHandler(async (payload) => {
      const rootPath = await resolveRepositoryRoot(payload, resolveSpaceRepository);
      const query = payload && typeof payload.query === 'string' ? payload.query.trim() : '';
      if (!query) {
        const error = new Error('缺少符号查询文本');
        error.code = 'INVALID_ARGUMENT';
        throw error;
      }
      return { rootPath, symbols: getService().findSymbols(rootPath, query) };
    }),
  };
}

/**
 * 将索引处理器注册到 ipcMain，沿用 ipcMain.handle(channel, (_event, payload) => handler(payload))。
 * 输入：ipcMain 对象、处理器映射或创建选项；输出：无。
 */
function registerIndexIpc(ipcMain, handlersOrOptions) {
  const handlers = handlersOrOptions && handlersOrOptions['index:status']
    ? handlersOrOptions
    : createIndexHandlers(handlersOrOptions);
  for (const [channel, handler] of Object.entries(handlers)) {
    ipcMain.handle(channel, (_event, payload) => handler(payload));
  }
  return handlers;
}

module.exports = {
  DIRECTIONS,
  resolveRepositoryRoot,
  createIndexHandlers,
  registerIndexIpc,
};
