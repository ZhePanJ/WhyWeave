// 2026-12-16 pj 创建：索引只读查询层（声明计数、引用位置、候选、调用层级与类型依赖）
'use strict';

const DECLARATION_KINDS = ['class', 'interface', 'enum', 'record', 'method', 'function', 'type'];

/**
 * 将数据库 symbol 行转换为查询接口使用的对象。
 * 输入：symbol 行与可选文件路径；输出：camelCase 符号对象。
 */
function mapSymbol(row, relativePath = row.relative_path || null) {
  if (!row) {
    return null;
  }
  return {
    symbolId: Number(row.symbol_id),
    name: row.name,
    qualifiedName: row.qualified_name,
    kind: row.kind,
    signature: row.signature || null,
    filePath: relativePath,
    startByte: Number(row.start_byte),
    endByte: Number(row.end_byte),
    startRow: Number(row.start_row),
    startColumn: Number(row.start_column),
    endRow: Number(row.end_row),
    endColumn: Number(row.end_column),
  };
}

/**
 * 读取单个符号及其所属文件路径。
 * 输入：数据库连接与符号 ID；输出：符号对象或 null。
 */
function getSymbol(db, symbolId) {
  const row = db.prepare(`
    SELECT s.*, f.relative_path
    FROM symbols s
    JOIN files f ON f.file_id = s.file_id
    WHERE s.symbol_id = ?
  `).get(symbolId);
  return row ? mapSymbol(row, row.relative_path) : null;
}

/**
 * 按名称或限定名查找仓库内符号，返回简化列表。
 * 输入：数据库连接与查询文本；输出：符号对象数组。
 */
function findSymbols(db, query) {
  const text = String(query || '').trim();
  if (!text) {
    return [];
  }
  const rows = db.prepare(`
    SELECT s.*, f.relative_path
    FROM symbols s
    JOIN files f ON f.file_id = s.file_id
    WHERE s.name = ? OR s.qualified_name = ? OR s.name LIKE ?
    ORDER BY f.relative_path, s.start_byte
    LIMIT 200
  `).all(text, text, `${text}%`);
  return rows.map((row) => mapSymbol(row, row.relative_path));
}

/**
 * 统计目标符号的已解析引用数与候选引用数，仅精确计数 resolved 绑定。
 * 输入：数据库连接与符号 ID；输出：{ resolvedCount, candidateCount }。
 */
function getReferenceCounts(db, symbolId) {
  const resolved = db.prepare(`
    SELECT COUNT(*) AS count
    FROM reference_bindings b
    WHERE b.status = 'resolved' AND b.target_symbol_id = ?
  `).get(symbolId);
  const candidate = db.prepare(`
    SELECT COUNT(DISTINCT rc.reference_id) AS count
    FROM reference_candidates rc
    JOIN reference_bindings b ON b.reference_id = rc.reference_id
    WHERE rc.candidate_symbol_id = ? AND b.status = 'ambiguous'
  `).get(symbolId);
  return {
    resolvedCount: Number(resolved ? resolved.count : 0),
    candidateCount: Number(candidate ? candidate.count : 0),
  };
}

/**
 * 读取单个已索引文件的语言、解析状态与 grammar 版本。
 * 输入：数据库连接与仓库相对路径；输出：文件索引信息或 null。
 */
function getFileIndexInfo(db, relativePath) {
  const row = db.prepare(`
    SELECT relative_path, language, parse_status, grammar_version, size, mtime_ms
    FROM files
    WHERE relative_path = ?
  `).get(relativePath);
  if (!row) {
    return null;
  }
  return {
    relativePath: row.relative_path,
    language: row.language,
    parseStatus: row.parse_status,
    grammarVersion: row.grammar_version || null,
    size: Number(row.size || 0),
    mtimeMs: row.mtime_ms === null || row.mtime_ms === undefined ? null : Number(row.mtime_ms),
  };
}

/**
 * 列出指定文件内的类型/方法/函数声明及其已解析计数与候选数量。
 * 输入：数据库连接与仓库相对路径；输出：声明对象数组。
 */
function listFileDeclarations(db, relativePath) {
  const file = db.prepare('SELECT file_id FROM files WHERE relative_path = ?').get(relativePath);
  if (!file) {
    return [];
  }
  const placeholders = DECLARATION_KINDS.map(() => '?').join(', ');
  const rows = db.prepare(`
    SELECT s.*, f.relative_path
    FROM symbols s
    JOIN files f ON f.file_id = s.file_id
    WHERE s.file_id = ? AND s.kind IN (${placeholders})
    ORDER BY s.start_byte, s.symbol_id
  `).all(file.file_id, ...DECLARATION_KINDS);
  return rows.map((row) => {
    const symbol = mapSymbol(row, row.relative_path);
    const counts = getReferenceCounts(db, symbol.symbolId);
    return {
      ...symbol,
      resolvedCount: counts.resolvedCount,
      candidateCount: counts.candidateCount,
    };
  });
}

/**
 * 查询绑定到指定符号的已解析引用位置。
 * 输入：数据库连接与符号 ID；输出：引用位置对象数组。
 */
function getResolvedReferenceLocations(db, symbolId) {
  const rows = db.prepare(`
    SELECT r.reference_id, r.name, r.role, r.detail, r.start_row, r.start_column, r.end_row, r.end_column,
           f.relative_path, b.method, b.confidence, r.owner_symbol_id
    FROM reference_bindings b
    JOIN reference_sites r ON r.reference_id = b.reference_id
    JOIN files f ON f.file_id = r.file_id
    WHERE b.status = 'resolved' AND b.target_symbol_id = ?
    ORDER BY f.relative_path, r.start_row, r.start_column, r.reference_id
  `).all(symbolId);
  return rows.map((row) => ({
    referenceId: Number(row.reference_id),
    filePath: row.relative_path,
    name: row.name,
    role: row.role,
    detail: row.detail || null,
    startRow: Number(row.start_row),
    startColumn: Number(row.start_column),
    endRow: Number(row.end_row),
    endColumn: Number(row.end_column),
    method: row.method || null,
    confidence: row.confidence || null,
    ownerSymbolId: row.owner_symbol_id === null ? null : Number(row.owner_symbol_id),
  }));
}

/**
 * 查询将指定符号列为候选的歧义引用及其原因和解析状态。
 * 输入：数据库连接与符号 ID；输出：候选引用数组。
 */
function queryCandidateReferences(db, symbolId) {
  const rows = db.prepare(`
    SELECT r.reference_id, r.name, r.role, r.start_row, r.start_column, r.end_row, r.end_column,
           f.relative_path, b.status, b.method, rc.rank, rc.reason, b.confidence
    FROM reference_candidates rc
    JOIN reference_bindings b ON b.reference_id = rc.reference_id
    JOIN reference_sites r ON r.reference_id = rc.reference_id
    JOIN files f ON f.file_id = r.file_id
    WHERE rc.candidate_symbol_id = ? AND b.status = 'ambiguous'
    ORDER BY rc.rank, f.relative_path, r.start_row, r.start_column
  `).all(symbolId);
  return rows.map((row) => ({
    referenceId: Number(row.reference_id),
    filePath: row.relative_path,
    name: row.name,
    role: row.role,
    startRow: Number(row.start_row),
    startColumn: Number(row.start_column),
    endRow: Number(row.end_row),
    endColumn: Number(row.end_column),
    status: row.status,
    method: row.method || null,
    rank: Number(row.rank),
    reason: row.reason || null,
    confidence: row.confidence || null,
  }));
}

/**
 * 按名称查找未解析或未支持引用点，供引用面板单独分组展示。
 * 输入：数据库连接、名称与绑定状态；输出：引用位置数组。
 */
function queryUnboundReferencesByName(db, name, status) {
  const rows = db.prepare(`
    SELECT r.reference_id, r.name, r.role, r.start_row, r.start_column, r.end_row, r.end_column,
           f.relative_path, b.status, b.method
    FROM reference_sites r
    JOIN reference_bindings b ON b.reference_id = r.reference_id
    JOIN files f ON f.file_id = r.file_id
    WHERE r.name = ? AND b.status = ?
    ORDER BY f.relative_path, r.start_row, r.start_column
  `).all(name, status);
  return rows.map((row) => ({
    referenceId: Number(row.reference_id),
    filePath: row.relative_path,
    name: row.name,
    role: row.role,
    startRow: Number(row.start_row),
    startColumn: Number(row.start_column),
    endRow: Number(row.end_row),
    endColumn: Number(row.end_column),
    status: row.status,
    method: row.method || null,
  }));
}

/**
 * 汇总符号引用面板数据：已解析、候选、未解析与未支持引用分组。
 * 输入：数据库连接与符号 ID；输出：符号及分组引用对象或 null。
 */
function getSymbolReferences(db, symbolId) {
  const symbol = getSymbol(db, symbolId);
  if (!symbol) {
    return null;
  }
  return {
    symbol,
    resolved: getResolvedReferenceLocations(db, symbolId),
    candidates: queryCandidateReferences(db, symbolId),
    unresolved: queryUnboundReferencesByName(db, symbol.name, 'unresolved'),
    unsupported: queryUnboundReferencesByName(db, symbol.name, 'unsupported'),
  };
}

/**
 * 查询符号的调用方与被调用方，按同一调用方到同一目标汇总调用次数。
 * 输入：数据库连接、符号 ID 与方向（callers/callees/both）；输出：调用层级对象。
 */
function queryCallHierarchy(db, symbolId, direction = 'both') {
  const symbol = getSymbol(db, symbolId);
  if (!symbol) {
    return null;
  }
  const includeCallers = direction === 'both' || direction === 'callers' || direction === 'incoming';
  const includeCallees = direction === 'both' || direction === 'callees' || direction === 'outgoing';
  const callers = [];
  const callees = [];
  if (includeCallers) {
    const rows = db.prepare(`
      SELECT s.symbol_id, s.name, s.qualified_name, s.kind, s.start_row, s.start_column, f.relative_path,
             COUNT(*) AS call_count
      FROM reference_bindings b
      JOIN reference_sites r ON r.reference_id = b.reference_id
      JOIN symbols s ON s.symbol_id = r.owner_symbol_id
      JOIN files f ON f.file_id = s.file_id
      WHERE b.status = 'resolved' AND b.target_symbol_id = ? AND r.role = 'call'
      GROUP BY s.symbol_id
      ORDER BY call_count DESC, s.qualified_name
    `).all(symbolId);
    for (const row of rows) {
      callers.push({
        symbolId: Number(row.symbol_id),
        name: row.name,
        qualifiedName: row.qualified_name,
        kind: row.kind,
        filePath: row.relative_path,
        startRow: Number(row.start_row),
        startColumn: Number(row.start_column),
        callCount: Number(row.call_count),
      });
    }
  }
  if (includeCallees) {
    const rows = db.prepare(`
      SELECT s.symbol_id, s.name, s.qualified_name, s.kind, s.start_row, s.start_column, f.relative_path,
             COUNT(*) AS call_count
      FROM reference_sites r
      JOIN reference_bindings b ON b.reference_id = r.reference_id
      JOIN symbols s ON s.symbol_id = b.target_symbol_id
      JOIN files f ON f.file_id = s.file_id
      WHERE b.status = 'resolved' AND r.owner_symbol_id = ? AND r.role = 'call'
      GROUP BY s.symbol_id
      ORDER BY call_count DESC, s.qualified_name
    `).all(symbolId);
    for (const row of rows) {
      callees.push({
        symbolId: Number(row.symbol_id),
        name: row.name,
        qualifiedName: row.qualified_name,
        kind: row.kind,
        filePath: row.relative_path,
        startRow: Number(row.start_row),
        startColumn: Number(row.start_column),
        callCount: Number(row.call_count),
      });
    }
  }
  return { symbol, callers, callees };
}

/**
 * 查询符号的静态类型依赖边（继承、实现与类型使用）。
 * 输入：数据库连接与符号 ID；输出：{ symbol, edges } 对象或 null。
 */
function queryTypeDependencies(db, symbolId) {
  const symbol = getSymbol(db, symbolId);
  if (!symbol) {
    return null;
  }
  const rows = db.prepare(`
    SELECT r.role, s.symbol_id, s.name, s.qualified_name, s.kind, s.start_row, s.start_column,
           f.relative_path, b.method, b.confidence, COUNT(*) AS edge_count
    FROM reference_sites r
    JOIN reference_bindings b ON b.reference_id = r.reference_id
    JOIN symbols s ON s.symbol_id = b.target_symbol_id
    JOIN files f ON f.file_id = s.file_id
    WHERE b.status = 'resolved' AND r.owner_symbol_id = ?
      AND r.role IN ('extends', 'implements', 'type_use')
    GROUP BY r.role, s.symbol_id
    ORDER BY r.role, s.qualified_name
  `).all(symbolId);
  return {
    symbol,
    edges: rows.map((row) => ({
      role: row.role,
      targetSymbolId: Number(row.symbol_id),
      targetName: row.name,
      targetQualifiedName: row.qualified_name,
      targetKind: row.kind,
      targetFilePath: row.relative_path,
      targetStartRow: Number(row.start_row),
      targetStartColumn: Number(row.start_column),
      method: row.method || null,
      confidence: row.confidence || null,
      count: Number(row.edge_count),
    })),
  };
}

module.exports = {
  DECLARATION_KINDS,
  mapSymbol,
  getSymbol,
  findSymbols,
  getReferenceCounts,
  listFileDeclarations,
  getFileIndexInfo,
  getResolvedReferenceLocations,
  queryCandidateReferences,
  queryUnboundReferencesByName,
  getSymbolReferences,
  queryCallHierarchy,
  queryTypeDependencies,
};
