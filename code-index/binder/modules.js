// 2026-12-16 pj 创建：跨文件模块解析器，处理 JS/Java/Python 导入、别名、导出与重导出链
'use strict';

const path = require('node:path');
const { isCompatibleSymbol } = require('./lexical');

const TYPE_KINDS = new Set(['class', 'interface', 'enum', 'record', 'type']);
const TYPE_SCOPE_KINDS = new Set(['class', 'interface', 'enum', 'record']);
const JS_EXTENSIONS = ['.js', '.jsx', '.mjs', '.cjs'];

function parseDetail(detail) {
  if (!detail) {
    return null;
  }
  if (typeof detail === 'object') {
    return detail;
  }
  try {
    const parsed = JSON.parse(detail);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * 解析符号签名中的导出标记与基础签名文本。
 * 输入：签名字符串；输出：{ base, exports }，exports 中 null 表示按原名导出。
 */
function parseSignatureMeta(signature) {
  const exports = [];
  const base = String(signature || '')
    .replace(/\s*\[export(?::([^\]]+))?\]/g, (_match, name) => {
      exports.push(name || null);
      return '';
    })
    .trim();
  return { base, exports };
}

/**
 * 从符号签名提取接收者变量/字段的类型线索并规范化为基础类型名。
 * 输入：签名字符串；输出：简单类型名或 null。
 */
function extractTypeHint(signature) {
  const { base } = parseSignatureMeta(signature);
  if (!base || base.startsWith('@reexport')) {
    return null;
  }
  let text = base.startsWith('@type:') ? base.slice(6) : base;
  text = text.trim().replace(/<[^>]*>/g, '').replace(/\[\]/g, '');
  const parts = text.split(/[|&]/).map((part) => part.trim()).filter(Boolean);
  text = parts[0] || '';
  text = text.replace(/^(extends|super)\s+/, '').trim();
  if (text.includes('.')) {
    text = text.split('.').pop();
  }
  return /^[A-Za-z_$][\w$]*$/.test(text) ? text : null;
}

function groupByFile(rows) {
  const map = new Map();
  for (const row of rows) {
    const fileId = Number(row.file_id);
    if (!map.has(fileId)) {
      map.set(fileId, []);
    }
    map.get(fileId).push(row);
  }
  return map;
}

/**
 * 构建模块解析索引：文件路径表、导入引用分组、继承引用分组、类型作用域索引与导出缓存。
 * 输入：绑定上下文；输出：模块解析所需的索引对象。
 */
function buildModuleIndex(context) {
  const fileByPath = new Map();
  const moduleScopeByFile = new Map();
  const scopeById = context.scopeById;
  for (const file of context.files) {
    fileByPath.set(file.relative_path, file);
  }
  for (const scope of context.scopes) {
    if (scope.kind === 'module' && (scope.parent_scope_id === null || scope.parent_scope_id === undefined)) {
      moduleScopeByFile.set(Number(scope.file_id), scope);
    }
  }
  const symbolsByFile = groupByFile(context.symbols);
  const referencesByFile = groupByFile(context.references);
  const importsByFile = new Map();
  const baseRefsByOwner = new Map();
  for (const reference of context.references) {
    if (reference.role === 'import') {
      const fileId = Number(reference.file_id);
      if (!importsByFile.has(fileId)) {
        importsByFile.set(fileId, []);
      }
      importsByFile.get(fileId).push(reference);
    }
    if (reference.role === 'extends' || reference.role === 'implements') {
      if (reference.owner_symbol_id !== null && reference.owner_symbol_id !== undefined) {
        const ownerId = Number(reference.owner_symbol_id);
        if (!baseRefsByOwner.has(ownerId)) {
          baseRefsByOwner.set(ownerId, []);
        }
        baseRefsByOwner.get(ownerId).push(reference);
      }
    }
  }
  const packageTypes = new Map();
  for (const file of context.files) {
    if (file.language !== 'java') {
      continue;
    }
    const moduleScope = moduleScopeByFile.get(Number(file.file_id));
    const packageName = moduleScope && moduleScope.name ? moduleScope.name : '';
    if (!packageTypes.has(packageName)) {
      packageTypes.set(packageName, new Map());
    }
    const byName = packageTypes.get(packageName);
    for (const symbol of symbolsByFile.get(Number(file.file_id)) || []) {
      if (!TYPE_KINDS.has(symbol.kind) || Number(symbol.scope_id) !== Number(moduleScope.scope_id)) {
        continue;
      }
      if (!byName.has(symbol.name)) {
        byName.set(symbol.name, []);
      }
      byName.get(symbol.name).push(symbol);
    }
  }
  return {
    context,
    fileByPath,
    moduleScopeByFile,
    symbolsByFile,
    referencesByFile,
    importsByFile,
    baseRefsByOwner,
    packageTypes,
    tables: new Map(),
    exportCache: new Map(),
    scopeById,
  };
}

function getModuleIndex(context) {
  if (!context.moduleIndex) {
    context.moduleIndex = buildModuleIndex(context);
  }
  return context.moduleIndex;
}

/**
 * 读取文件内全部 import 引用点，避免每次解析都扫描文件全部引用。
 * 输入：模块索引与文件 ID；输出：import 引用点数组。
 */
function getImportRefs(index, fileId) {
  return index.importsByFile.get(Number(fileId)) || [];
}

/**
 * 按导出名查找文件内首个 import 引用点。
 * 输入：模块索引、文件 ID 与名称；输出：import 引用点或 null。
 */
function findImportRef(index, fileId, name) {
  return getImportRefs(index, fileId).find((ref) => ref.name === name) || null;
}

/**
 * 查找 JS 模块说明符对应的仓库内文件，支持扩展名补全与 index 文件。
 * 输入：索引、导入方文件与说明符；输出：文件行或 null。
 */
function resolveJsModuleFile(index, fromFile, specifier) {
  if (!specifier) {
    return null;
  }
  const clean = String(specifier).trim();
  const fromDir = path.posix.dirname(fromFile.relative_path);
  let base;
  if (clean.startsWith('.')) {
    base = path.posix.normalize(path.posix.join(fromDir, clean));
  } else {
    base = path.posix.normalize(clean.startsWith('/') ? clean.slice(1) : clean);
  }
  if (base.startsWith('..') || base.startsWith('/')) {
    return null;
  }
  const candidates = [];
  if (path.posix.extname(base)) {
    candidates.push(base);
  } else {
    for (const ext of JS_EXTENSIONS) {
      candidates.push(`${base}${ext}`);
    }
    for (const ext of JS_EXTENSIONS) {
      candidates.push(path.posix.join(base, `index${ext}`));
    }
  }
  for (const candidate of candidates) {
    if (index.fileByPath.has(candidate)) {
      return index.fileByPath.get(candidate);
    }
  }
  return null;
}

/**
 * 将 Python 模块路径段映射到仓库内的 .py 文件或包 __init__.py。
 * 输入：索引与模块路径段数组；输出：文件行或 null。
 */
function findPythonModuleFile(index, segments) {
  if (segments.some((segment) => !segment || segment === '..')) {
    return null;
  }
  if (segments.length === 0) {
    return null;
  }
  const candidates = [
    `${segments.join('/')}.py`,
    `${segments.join('/')}/__init__.py`,
  ];
  for (const candidate of candidates) {
    if (index.fileByPath.has(candidate)) {
      return index.fileByPath.get(candidate);
    }
  }
  return null;
}

/**
 * 解析 Python 模块文本（支持前导点相对导入）到仓库内文件。
 * 输入：索引、导入方文件与模块文本；输出：文件行或 null。
 */
function resolvePythonModuleFile(index, fromFile, moduleText) {
  const raw = String(moduleText || '').trim();
  let dots = 0;
  while (dots < raw.length && raw[dots] === '.') {
    dots += 1;
  }
  const rest = raw.slice(dots);
  const restSegments = rest ? rest.split('.').filter(Boolean) : [];
  if (dots === 0) {
    return findPythonModuleFile(index, restSegments);
  }
  const base = path.posix.dirname(fromFile.relative_path).split('/').filter((part) => part && part !== '.');
  for (let step = 0; step < dots - 1; step += 1) {
    base.pop();
  }
  return findPythonModuleFile(index, base.concat(restSegments));
}

/**
 * 查找类型符号对应的类/接口作用域，用于遍历成员声明与继承成员。
 * 输入：索引与类型符号；输出：作用域行或 null。
 */
function findTypeScope(index, symbol) {
  const fileId = Number(symbol.file_id);
  if (!index.tables.has(fileId)) {
    const rows = index.context.scopes.filter(
      (scope) => Number(scope.file_id) === fileId && TYPE_SCOPE_KINDS.has(scope.kind)
    );
    index.tables.set(fileId, rows);
  }
  for (const scope of index.tables.get(fileId)) {
    if (scope.name === symbol.name &&
      Number(scope.parent_scope_id) === Number(symbol.scope_id) &&
      scope.kind === symbol.kind) {
      return scope;
    }
  }
  for (const scope of index.tables.get(fileId)) {
    if (scope.name === symbol.name &&
      Number(scope.parent_scope_id) === Number(symbol.scope_id) &&
      TYPE_SCOPE_KINDS.has(scope.kind)) {
      return scope;
    }
  }
  return null;
}

/**
 * 查找类型作用域内指定名称的成员符号。
 * 输入：索引、类型符号、成员名与可选角色；输出：符号数组。
 */
function findTypeMembers(index, symbol, memberName, role = null) {
  const scope = findTypeScope(index, symbol);
  if (!scope) {
    return [];
  }
  const byName = index.context.symbolsByScope.get(Number(scope.scope_id));
  const candidates = byName ? byName.get(memberName) || [] : [];
  if (!role) {
    return candidates.filter((entry) => entry.kind !== 'export');
  }
  return candidates.filter((entry) => isCompatibleSymbol(role, entry.kind));
}

/**
 * 构建符号目标的目标对象与绑定决策。
 * 输入：符号与解析方法/原因；输出：绑定决策对象。
 */
function resolvedSymbol(symbol, method = 'import_path', confidence = 'high') {
  return {
    status: 'resolved',
    method,
    confidence,
    target: { symbol_id: Number(symbol.symbol_id), file_id: Number(symbol.file_id) },
    candidates: [],
  };
}

/**
 * 构建仅绑定到文件（模块命名空间）的目标对象与绑定决策。
 * 输入：文件行与解析方法；输出：绑定决策对象。
 */
function resolvedFile(file, method = 'import_path') {
  return {
    status: 'resolved',
    method,
    confidence: 'high',
    target: { symbol_id: null, file_id: Number(file.file_id) },
    candidates: [],
  };
}

function unresolved(reason, method = 'import_path') {
  return {
    status: 'unresolved',
    method,
    confidence: 'low',
    target: null,
    candidates: [],
    reason,
  };
}

function ambiguousFor(symbols, reason, method = 'import_path') {
  return {
    status: 'ambiguous',
    method,
    confidence: 'medium',
    target: null,
    candidates: symbols.map((symbol) => ({
      symbolId: Number(symbol.symbol_id),
      reason,
      confidence: 'medium',
    })),
  };
}

/**
 * 在模块文件中按名称查找本地顶层声明（不含合成 export 符号）。
 * 输入：索引、文件与名称；输出：符号数组。
 */
function findTopLevelSymbols(index, file, name) {
  const moduleScope = index.moduleScopeByFile.get(Number(file.file_id));
  if (!moduleScope) {
    return [];
  }
  const byName = index.context.symbolsByScope.get(Number(moduleScope.scope_id));
  const rows = byName ? byName.get(name) || [] : [];
  return rows.filter((symbol) => symbol.kind !== 'export');
}

/**
 * 在模块文件中查找直接导出或本地别名导出的符号。
 * 输入：索引、文件、导出名与访问集合；输出：符号/文件目标集合。
 */
function collectJsDirectExports(index, file, exportName) {
  const results = [];
  const symbols = index.symbolsByFile.get(Number(file.file_id)) || [];
  for (const symbol of symbols) {
    if (symbol.kind === 'export') {
      continue;
    }
    const meta = parseSignatureMeta(symbol.signature);
    const matched = meta.exports.some((entry) => (
      entry === null ? symbol.name === exportName : entry === exportName
    ));
    if (matched) {
      results.push(symbol);
    }
  }
  return results;
}

/**
 * 解析 JS 模块导出名，递归跟随重导出、本地导出与 export * 链。
 * 输入：索引、模块文件、导出名与访问集合；输出：解析结果对象。
 */
function resolveJsExport(index, file, exportName, visited = new Set()) {
  const cacheKey = `${file.file_id}:${exportName}`;
  if (visited.has(cacheKey)) {
    return { status: 'unresolved', reason: '循环导出无法解析' };
  }
  if (!visited.size && index.exportCache.has(cacheKey)) {
    return index.exportCache.get(cacheKey);
  }
  visited.add(cacheKey);
  const direct = collectJsDirectExports(index, file, exportName);
  if (direct.length === 1) {
    const result = { status: 'resolved', symbol: direct[0] };
    if (visited.size === 1) index.exportCache.set(cacheKey, result);
    return result;
  }
  if (direct.length > 1) {
    return { status: 'ambiguous', symbols: direct, reason: '模块内存在多个同名导出' };
  }
  const symbols = index.symbolsByFile.get(Number(file.file_id)) || [];
  const exportSymbols = symbols.filter((symbol) => symbol.kind === 'export');
  for (const symbol of exportSymbols) {
    if (symbol.name !== exportName) {
      continue;
    }
    const result = followExportSymbol(index, file, symbol, visited);
    if (result && result.status === 'resolved') {
      return result;
    }
    if (result && result.status === 'ambiguous') {
      return result;
    }
  }
  if (exportName !== 'default') {
    const starred = exportSymbols.filter((symbol) => symbol.name === '*' &&
      String(symbol.signature || '').startsWith('@reexport-star:'));
    const hits = [];
    for (const symbol of starred) {
      const specifier = String(symbol.signature).slice('@reexport-star:'.length);
      const targetFile = resolveJsModuleFile(index, file, specifier);
      if (!targetFile) {
        continue;
      }
      const result = resolveJsExport(index, targetFile, exportName, new Set(visited));
      if (result.status === 'resolved') {
        hits.push(result.symbol);
      } else if (result.status === 'ambiguous') {
        hits.push(...result.symbols);
      }
    }
    if (hits.length === 1) {
      return { status: 'resolved', symbol: hits[0] };
    }
    if (hits.length > 1) {
      return { status: 'ambiguous', symbols: hits, reason: '多个 export * 模块提供同名导出' };
    }
  }
  return { status: 'unresolved', reason: '模块内未找到导出符号' };
}

/**
 * 跟随合成 export 符号的元数据签名解析真实目标。
 * 输入：索引、所属文件、导出符号与访问集合；输出：解析结果或 null。
 */
function followExportSymbol(index, file, symbol, visited) {
  const signature = String(symbol.signature || '');
  if (signature.startsWith('@reexport:')) {
    const rest = signature.slice('@reexport:'.length);
    const splitAt = rest.lastIndexOf(':');
    if (splitAt <= 0) {
      return { status: 'unresolved', reason: '重导出元数据无效' };
    }
    const specifier = rest.slice(0, splitAt);
    const importedName = rest.slice(splitAt + 1);
    const targetFile = resolveJsModuleFile(index, file, specifier);
    if (!targetFile) {
      return { status: 'unresolved', reason: '重导出模块未在仓库内解析' };
    }
    return resolveJsExport(index, targetFile, importedName, visited);
  }
  if (signature.startsWith('@export-local:')) {
    const localName = signature.slice('@export-local:'.length);
    const localSymbols = findTopLevelSymbols(index, file, localName);
    if (localSymbols.length === 1) {
      return { status: 'resolved', symbol: localSymbols[0] };
    }
    if (localSymbols.length > 1) {
      return { status: 'ambiguous', symbols: localSymbols, reason: '模块内存在多个同名本地声明' };
    }
    const importRef = findImportRef(index, file.file_id, localName);
    if (importRef) {
      const decision = resolveJsImportReference(index, file, importRef);
      if (decision.status === 'resolved' && decision.target && decision.target.symbol_id) {
        const symbolRow = index.context.symbolById.get(Number(decision.target.symbol_id));
        return { status: 'resolved', symbol: symbolRow };
      }
      if (decision.status === 'ambiguous') {
        return {
          status: 'ambiguous',
          symbols: decision.candidates
            .map((entry) => index.context.symbolById.get(Number(entry.symbolId)))
            .filter(Boolean),
          reason: decision.candidates[0] ? decision.candidates[0].reason : '本地导出导入歧义',
        };
      }
    }
    return { status: 'unresolved', reason: '模块内未找到本地导出声明' };
  }
  return null;
}

/**
 * 解析 Python 模块导出名：先查顶层声明，再跟随同文件导入绑定实现重导出。
 * 输入：索引、模块文件、导出名与访问集合；输出：解析结果对象。
 */
function resolvePythonExport(index, file, exportName, visited = new Set()) {
  const cacheKey = `${file.file_id}:${exportName}`;
  if (visited.has(cacheKey)) {
    return { status: 'unresolved', reason: '循环导入无法解析' };
  }
  if (!visited.size && index.exportCache.has(cacheKey)) {
    return index.exportCache.get(cacheKey);
  }
  visited.add(cacheKey);
  const topLevel = findTopLevelSymbols(index, file, exportName);
  if (topLevel.length === 1) {
    const result = { status: 'resolved', symbol: topLevel[0] };
    if (visited.size === 1) index.exportCache.set(cacheKey, result);
    return result;
  }
  if (topLevel.length > 1) {
    return { status: 'ambiguous', symbols: topLevel, reason: '模块内存在多个同名声明' };
  }
  const importRef = findImportRef(index, file.file_id, exportName);
  if (importRef) {
    const detail = parseDetail(importRef.detail);
    if (detail && detail.importedName && detail.importedName !== '*') {
      const moduleFile = resolvePythonFromModule(index, file, detail.module, detail.importedName);
      if (moduleFile) {
        const result = resolvePythonExport(index, moduleFile, detail.importedName, visited);
        if (result.status === 'resolved' || result.status === 'ambiguous') {
          return result;
        }
      }
    }
  }
  return { status: 'unresolved', reason: '模块内未找到导出符号' };
}

/**
 * 解析 Python from-import 的模块文件，支持包内子模块文件回退。
 * 输入：索引、导入方文件、模块文本与导入名；输出：文件行或 null。
 */
function resolvePythonFromModule(index, file, moduleText, importedName) {
  const direct = resolvePythonModuleFile(index, file, moduleText);
  if (direct) {
    return direct;
  }
  if (importedName && importedName !== '*') {
    const joined = String(moduleText || '').endsWith('.')
      ? `${moduleText}${importedName}`
      : `${moduleText}.${importedName}`;
    return resolvePythonModuleFile(index, file, joined);
  }
  return null;
}

function javaPackageOf(index, file) {
  const scope = index.moduleScopeByFile.get(Number(file.file_id));
  return scope && scope.name ? scope.name : '';
}

function lookupJavaTypes(index, packageName, className) {
  const byName = index.packageTypes.get(packageName);
  return byName ? byName.get(className) || [] : [];
}

/**
 * 解析 Java 全限定类名（包名 + 类名）为仓库内类型符号。
 * 输入：索引与全限定名；输出：类型符号数组。
 */
function lookupJavaQualifiedType(index, qualifiedName) {
  if (!qualifiedName || !qualifiedName.includes('.')) {
    return [];
  }
  const splitAt = qualifiedName.lastIndexOf('.');
  return lookupJavaTypes(index, qualifiedName.slice(0, splitAt), qualifiedName.slice(splitAt + 1));
}

/**
 * 解析 JS import 引用点为绑定决策，处理默认/命名/命名空间导入与外部模块。
 * 输入：索引、导入方文件与 import 引用点；输出：绑定决策对象。
 */
function resolveJsImportReference(index, file, site) {
  const detail = parseDetail(site.detail) || {};
  const moduleFile = resolveJsModuleFile(index, file, detail.specifier);
  if (!moduleFile) {
    return unresolved('模块未在仓库内解析（外部或缺失）');
  }
  if (detail.importedName === '*') {
    return resolvedFile(moduleFile);
  }
  const result = resolveJsExport(index, moduleFile, detail.importedName || 'default');
  if (result.status === 'resolved') {
    return resolvedSymbol(result.symbol);
  }
  if (result.status === 'ambiguous') {
    return ambiguousFor(result.symbols, result.reason || '多个导出候选');
  }
  return unresolved(result.reason || '模块内未找到导出符号');
}

/**
 * 解析 Python import 引用点为绑定决策，支持模块导入与 from-import 符号/子模块。
 * 输入：索引、导入方文件与 import 引用点；输出：绑定决策对象。
 */
function resolvePythonImportReference(index, file, site) {
  const detail = parseDetail(site.detail) || {};
  const importedName = detail.importedName || '*';
  if (importedName === '*') {
    const moduleFile = resolvePythonModuleFile(index, file, detail.module);
    if (!moduleFile) {
      return unresolved('模块未在仓库内解析（外部或缺失）');
    }
    return resolvedFile(moduleFile);
  }
  const moduleFile = resolvePythonFromModule(index, file, detail.module, importedName);
  if (!moduleFile) {
    return unresolved('模块未在仓库内解析（外部或缺失）');
  }
  const result = resolvePythonExport(index, moduleFile, importedName);
  if (result.status === 'resolved') {
    return resolvedSymbol(result.symbol);
  }
  if (result.status === 'ambiguous') {
    return ambiguousFor(result.symbols, result.reason || '多个导出候选');
  }
  const submodule = resolvePythonModuleFile(
    index,
    file,
    String(detail.module || '').endsWith('.') ? `${detail.module}${importedName}` : `${detail.module}.${importedName}`
  );
  if (submodule && Number(submodule.file_id) !== Number(moduleFile.file_id)) {
    return resolvedFile(submodule);
  }
  return unresolved(result.reason || '模块内未找到导出符号');
}

/**
 * 解析 Java import 引用点为绑定决策，覆盖显式类型、通配与静态导入。
 * 输入：索引、导入方文件与 import 引用点；输出：绑定决策对象。
 */
function resolveJavaImportReference(index, file, site) {
  const detail = parseDetail(site.detail) || {};
  if (!detail.static) {
    if (detail.wildcard || detail.importedName === '*') {
      return unresolved('通配导入需结合引用名称解析');
    }
    const symbols = lookupJavaTypes(index, detail.specifier || '', detail.importedName || '');
    if (symbols.length === 1) {
      return resolvedSymbol(symbols[0]);
    }
    if (symbols.length > 1) {
      return ambiguousFor(symbols, '同一包内存在多个同名类型');
    }
    return unresolved('仓库内未找到导入类型（可能为外部依赖）');
  }
  const classes = lookupJavaQualifiedType(index, detail.specifier || '');
  if (classes.length !== 1) {
    if (classes.length > 1) {
      return ambiguousFor(classes, '静态导入类型存在多个候选');
    }
    return unresolved('仓库内未找到静态导入类型（可能为外部依赖）');
  }
  const classSymbol = classes[0];
  if (detail.wildcard || detail.importedName === '*') {
    return resolvedFile(index.context.fileById.get(Number(classSymbol.file_id)));
  }
  const members = findTypeMembers(index, classSymbol, detail.importedName);
  if (members.length === 1) {
    return resolvedSymbol(members[0]);
  }
  if (members.length > 1) {
    return ambiguousFor(members, '静态导入成员存在多个候选');
  }
  return unresolved('导入类型中未找到指定静态成员');
}

/**
 * 解析导入引用点绑定决策，按文件语言分派到对应导入解析器。
 * 输入：索引、导入方文件与 import 引用点；输出：绑定决策对象。
 */
function resolveImportReference(index, file, site) {
  if (file.language === 'javascript') {
    return resolveJsImportReference(index, file, site);
  }
  if (file.language === 'python') {
    return resolvePythonImportReference(index, file, site);
  }
  if (file.language === 'java') {
    return resolveJavaImportReference(index, file, site);
  }
  return unresolved('暂不支持该语言的模块解析');
}

/**
 * 将模块导出解析结果转换为引用绑定决策并校验角色兼容性。
 * 输入：导出结果、引用角色与解析方法；输出：绑定决策对象。
 */
function decisionFromExport(result, role, method = 'import_path') {
  if (result.status === 'resolved') {
    if (!isCompatibleSymbol(role, result.symbol.kind)) {
      return unresolved('导入目标种类与引用角色不匹配', method);
    }
    return resolvedSymbol(result.symbol, method);
  }
  if (result.status === 'ambiguous') {
    return ambiguousFor(result.symbols, result.reason || '多个导出候选', method);
  }
  return unresolved(result.reason || '模块内未找到导出符号', method);
}

/**
 * 解析 JS 引用点通过同文件 import 绑定到目标符号或模块命名空间。
 * 输入：索引、引用点所在文件与引用点；输出：绑定决策或 null。
 */
function resolveJsNameViaImports(index, file, site) {
  const importRef = findImportRef(index, file.file_id, site.name);
  if (!importRef) {
    return null;
  }
  const detail = parseDetail(importRef.detail) || {};
  const moduleFile = resolveJsModuleFile(index, file, detail.specifier);
  if (!moduleFile) {
    return unresolved('模块未在仓库内解析（外部或缺失）');
  }
  if (detail.importedName === '*') {
    if (site.role === 'call') {
      return unresolved('命名空间对象不可直接调用');
    }
    return resolvedFile(moduleFile);
  }
  const result = resolveJsExport(index, moduleFile, detail.importedName || 'default');
  return decisionFromExport(result, site.role);
}

/**
 * 解析 Python 引用点通过同文件 import 绑定或通配导入查找目标符号。
 * 输入：索引、引用点所在文件与引用点；输出：绑定决策或 null。
 */
function resolvePythonNameViaImports(index, file, site) {
  const imports = getImportRefs(index, file.file_id);
  const direct = imports.find((ref) => ref.name === site.name);
  if (direct) {
    const detail = parseDetail(direct.detail) || {};
    if (detail.importedName === '*') {
      const moduleFile = resolvePythonModuleFile(index, file, detail.module);
      if (!moduleFile) {
        return unresolved('模块未在仓库内解析（外部或缺失）');
      }
      if (site.role === 'call') {
        return unresolved('模块命名空间不可直接调用');
      }
      return resolvedFile(moduleFile);
    }
    const moduleFile = resolvePythonFromModule(index, file, detail.module, detail.importedName);
    if (!moduleFile) {
      return unresolved('模块未在仓库内解析（外部或缺失）');
    }
    const result = resolvePythonExport(index, moduleFile, detail.importedName);
    if (result.status === 'unresolved') {
      const submodule = resolvePythonModuleFile(
        index,
        file,
        String(detail.module || '').endsWith('.') ? `${detail.module}${detail.importedName}` : `${detail.module}.${detail.importedName}`
      );
      if (submodule && Number(submodule.file_id) !== Number(moduleFile.file_id)) {
        return resolvedFile(submodule);
      }
    }
    return decisionFromExport(result, site.role);
  }
  const wildcardImports = imports.filter((ref) => parseDetail(ref.detail)?.wildcard);
  if (wildcardImports.length === 0) {
    return null;
  }
  const hits = [];
  for (const importRef of wildcardImports) {
    const detail = parseDetail(importRef.detail) || {};
    const moduleFile = resolvePythonFromModule(index, file, detail.module, null);
    if (!moduleFile) {
      continue;
    }
    const result = resolvePythonExport(index, moduleFile, site.name);
    if (result.status === 'resolved') {
      hits.push(result.symbol);
    } else if (result.status === 'ambiguous') {
      hits.push(...result.symbols);
    }
  }
  if (hits.length === 1) {
    return decisionFromExport({ status: 'resolved', symbol: hits[0] }, site.role);
  }
  if (hits.length > 1) {
    return ambiguousFor(hits, '多个通配导入模块提供同名符号');
  }
  return null;
}

/**
 * 解析 Java 类型名（type_use/extends/implements）显式导入、通配导入或同包类型。
 * 输入：索引、引用点所在文件与引用点；输出：绑定决策或 null。
 */
function resolveJavaTypeViaImports(index, file, site) {
  const imports = getImportRefs(index, file.file_id);
  const explicit = imports.find((ref) => {
    const detail = parseDetail(ref.detail) || {};
    return !detail.static && !detail.wildcard && detail.importedName === site.name;
  });
  if (explicit) {
    const detail = parseDetail(explicit.detail) || {};
    const symbols = lookupJavaTypes(index, detail.specifier || '', site.name);
    if (symbols.length === 1) {
      return resolvedSymbol(symbols[0]);
    }
    if (symbols.length > 1) {
      return ambiguousFor(symbols, '同一包内存在多个同名类型');
    }
    return unresolved('仓库内未找到导入类型（可能为外部依赖）');
  }
  const hits = [];
  for (const importRef of imports) {
    const detail = parseDetail(importRef.detail) || {};
    if (detail.static || !detail.wildcard) {
      continue;
    }
    hits.push(...lookupJavaTypes(index, detail.specifier || '', site.name));
  }
  const localPackage = javaPackageOf(index, file);
  const samePackage = lookupJavaTypes(index, localPackage, site.name);
  if (hits.length === 0 && samePackage.length > 0) {
    hits.push(...samePackage);
  }
  if (hits.length === 0) {
    return null;
  }
  if (hits.length === 1) {
    return resolvedSymbol(hits[0]);
  }
  return ambiguousFor(hits, '多个导入或同包类型匹配');
}

/**
 * 解析 Java 未限定调用/字段名通过静态导入绑定的成员。
 * 输入：索引、引用点所在文件与引用点；输出：绑定决策或 null。
 */
function resolveJavaStaticViaImports(index, file, site) {
  const imports = getImportRefs(index, file.file_id);
  const hits = [];
  for (const importRef of imports) {
    const detail = parseDetail(importRef.detail) || {};
    if (!detail.static) {
      continue;
    }
    if (!detail.wildcard && importRef.name !== site.name) {
      continue;
    }
    const classes = lookupJavaQualifiedType(index, detail.specifier || '');
    for (const classSymbol of classes) {
      hits.push(...findTypeMembers(index, classSymbol, site.name, site.role));
    }
  }
  if (hits.length === 0) {
    return null;
  }
  if (hits.length === 1) {
    return resolvedSymbol(hits[0]);
  }
  return ambiguousFor(hits, '多个静态导入提供同名成员');
}

/**
 * 解析普通引用点通过同文件导入语句绑定的目标，按语言分派。
 * 输入：索引、引用点所在文件与引用点；输出：绑定决策或 null。
 */
function resolveNameViaImports(index, file, site) {
  if (file.language === 'javascript') {
    return resolveJsNameViaImports(index, file, site);
  }
  if (file.language === 'python') {
    return resolvePythonNameViaImports(index, file, site);
  }
  if (file.language === 'java') {
    if (site.role === 'type_use' || site.role === 'extends' || site.role === 'implements') {
      return resolveJavaTypeViaImports(index, file, site);
    }
    return resolveJavaStaticViaImports(index, file, site);
  }
  return null;
}

/**
 * 解析模块命名空间接收者的成员访问，如 ns.util()、m.fn() 或 Python 子模块别名调用。
 * 输入：索引、引用点文件、接收者文本、成员名与角色；输出：绑定决策或 null。
 */
function resolveMemberViaModule(index, file, receiverText, memberName, role) {
  const importRefs = getImportRefs(index, file.file_id).filter((ref) => {
    if (ref.name === receiverText) {
      return true;
    }
    if (file.language !== 'python') {
      return false;
    }
    const detail = parseDetail(ref.detail) || {};
    return detail.importedName === '*' && detail.module === receiverText;
  });
  for (const importRef of importRefs) {
    const detail = parseDetail(importRef.detail) || {};
    if (file.language === 'javascript') {
      if (detail.importedName !== '*') {
        continue;
      }
      const moduleFile = resolveJsModuleFile(index, file, detail.specifier);
      if (!moduleFile) {
        return unresolved('模块未在仓库内解析（外部或缺失）');
      }
      return decisionFromExport(resolveJsExport(index, moduleFile, memberName), role);
    }
    if (file.language === 'python') {
      if (detail.importedName === '*') {
        const moduleFile = resolvePythonModuleFile(index, file, detail.module);
        if (!moduleFile) {
          return unresolved('模块未在仓库内解析（外部或缺失）');
        }
        return decisionFromExport(resolvePythonExport(index, moduleFile, memberName), role);
      }
      const imported = resolvePythonImportReference(index, file, importRef);
      if (imported.status !== 'resolved' || !imported.target || imported.target.symbol_id !== null) {
        continue;
      }
      const moduleFile = index.context.fileById.get(Number(imported.target.file_id));
      if (!moduleFile) {
        continue;
      }
      return decisionFromExport(resolvePythonExport(index, moduleFile, memberName), role);
    }
  }
  return null;
}

/**
 * 沿作用域父链查找指定名称的声明，支持按类型种类过滤。
 * 输入：索引、作用域 ID、名称与可选种类集合；输出：符号数组或 null。
 */
function findLexicalSymbols(index, scopeId, name, kinds = null) {
  let cursor = scopeId === null || scopeId === undefined ? null : Number(scopeId);
  const visited = new Set();
  while (cursor !== null && !visited.has(cursor)) {
    visited.add(cursor);
    const byName = index.context.symbolsByScope.get(cursor);
    const rows = byName ? (byName.get(name) || []).filter((symbol) => symbol.kind !== 'export') : [];
    if (rows.length > 0) {
      const filtered = kinds ? rows.filter((symbol) => kinds.has(symbol.kind)) : rows;
      if (filtered.length > 0) {
        return filtered;
      }
    }
    const scope = index.scopeById.get(cursor);
    if (!scope || scope.parent_scope_id === null || scope.parent_scope_id === undefined) {
      break;
    }
    cursor = Number(scope.parent_scope_id);
  }
  return null;
}

/**
 * 解析声明上下文中的类型名到仓库内类型符号，先词法作用域再导入规则。
 * 输入：索引、文件、作用域 ID 与类型名；输出：包含解析状态与候选的决策对象。
 */
function resolveTypeName(index, file, scopeId, typeName) {
  if (!typeName) {
    return { status: 'unresolved', reason: '缺少类型名' };
  }
  const lexical = findLexicalSymbols(index, scopeId, typeName, TYPE_KINDS);
  if (lexical) {
    return lexical.length === 1
      ? { status: 'resolved', symbol: lexical[0] }
      : { status: 'ambiguous', symbols: lexical, reason: '作用域内存在多个同名类型' };
  }
  const pseudo = {
    name: typeName,
    role: 'type_use',
    scope_id: scopeId,
    file_id: file.file_id,
  };
  const decision = resolveNameViaImports(index, file, pseudo);
  if (!decision) {
    return { status: 'unresolved', reason: '未找到类型声明' };
  }
  if (decision.status === 'resolved' && decision.target && decision.target.symbol_id) {
    const symbol = index.context.symbolById.get(Number(decision.target.symbol_id));
    return symbol
      ? { status: 'resolved', symbol }
      : { status: 'unresolved', reason: '未找到类型声明' };
  }
  if (decision.status === 'ambiguous') {
    const symbols = decision.candidates
      .map((entry) => index.context.symbolById.get(Number(entry.symbolId)))
      .filter(Boolean);
    return { status: 'ambiguous', symbols, reason: '类型解析存在多个候选' };
  }
  return { status: 'unresolved', reason: decision.reason || '未找到类型声明' };
}

/**
 * 解析引用点接收者名称对应的类型符号：局部变量类型、this/self 或类型名。
 * 输入：索引、引用点所在文件与引用点、接收者文本；输出：类型符号/候选或 null。
 */
function resolveReceiverType(index, file, site, receiverText) {
  const ownerSymbol = site.owner_symbol_id === null || site.owner_symbol_id === undefined
    ? null
    : index.context.symbolById.get(Number(site.owner_symbol_id));
  if (receiverText === 'this' || receiverText === 'self' || receiverText === 'cls') {
    const currentType = findEnclosingTypeSymbol(index, site);
    return currentType ? { status: 'resolved', symbol: currentType } : null;
  }
  if (receiverText === 'super') {
    const currentType = findEnclosingTypeSymbol(index, site);
    if (!currentType) {
      return null;
    }
    const baseRefs = (index.baseRefsByOwner.get(Number(currentType.symbol_id)) || [])
      .filter((ref) => ref.role === 'extends');
    const bases = [];
    for (const baseRef of baseRefs) {
      const resolvedBase = resolveTypeName(index, file, baseRef.scope_id, baseRef.name);
      if (resolvedBase.status === 'resolved') {
        bases.push(resolvedBase.symbol);
      }
    }
    if (bases.length === 1) {
      return { status: 'resolved', symbol: bases[0] };
    }
    return bases.length > 1
      ? { status: 'ambiguous', symbols: bases, reason: '存在多个父类型候选' }
      : null;
  }
  const localSymbols = findLexicalSymbols(index, site.scope_id, receiverText, null);
  if (localSymbols && localSymbols.length === 1) {
    const local = localSymbols[0];
    if (['variable', 'parameter', 'field', 'property'].includes(local.kind)) {
      const typeName = extractTypeHint(local.signature);
      if (!typeName) {
        return null;
      }
      return resolveTypeName(index, file, site.scope_id, typeName);
    }
    if (TYPE_KINDS.has(local.kind)) {
      return { status: 'resolved', symbol: local };
    }
  }
  if (!localSymbols) {
    const imported = resolveTypeName(index, file, site.scope_id, receiverText);
    if (imported.status === 'resolved') {
      return imported;
    }
  }
  void ownerSymbol;
  return null;
}

/**
 * 查找引用点所在方法所属的类/接口类型符号。
 * 输入：索引与引用点；输出：类型符号或 null。
 */
function findEnclosingTypeSymbol(index, site) {
  let scopeId = site.scope_id === null || site.scope_id === undefined ? null : Number(site.scope_id);
  const visited = new Set();
  while (scopeId !== null && !visited.has(scopeId)) {
    visited.add(scopeId);
    const scope = index.scopeById.get(scopeId);
    if (!scope) {
      break;
    }
    if (TYPE_SCOPE_KINDS.has(scope.kind) && scope.name) {
      const fileId = Number(scope.file_id);
      const symbols = index.symbolsByFile.get(fileId) || [];
      const typeSymbol = symbols.find((symbol) => TYPE_KINDS.has(symbol.kind) &&
        symbol.name === scope.name &&
        Number(symbol.scope_id) === Number(scope.parent_scope_id));
      if (typeSymbol) {
        return typeSymbol;
      }
    }
    scopeId = scope.parent_scope_id === null || scope.parent_scope_id === undefined
      ? null
      : Number(scope.parent_scope_id);
  }
  return null;
}

/**
 * 汇总类型自身及继承/实现链上的同名成员，用于静态接收者方法/字段解析。
 * 输入：索引、类型符号、成员名、角色与访问集合；输出：成员符号数组。
 */
function collectTypeMembersWithBases(index, typeSymbol, memberName, role, visited = new Set()) {
  const key = Number(typeSymbol.symbol_id);
  if (visited.has(key)) {
    return [];
  }
  visited.add(key);
  const own = findTypeMembers(index, typeSymbol, memberName, role);
  if (own.length > 0) {
    return own;
  }
  const file = index.context.fileById.get(Number(typeSymbol.file_id));
  const baseRefs = index.baseRefsByOwner.get(Number(typeSymbol.symbol_id)) || [];
  const results = [];
  for (const baseRef of baseRefs) {
    const resolvedBase = resolveTypeName(index, file, baseRef.scope_id, baseRef.name);
    if (resolvedBase.status === 'resolved') {
      results.push(...collectTypeMembersWithBases(index, resolvedBase.symbol, memberName, role, visited));
    } else if (resolvedBase.status === 'ambiguous') {
      for (const baseSymbol of resolvedBase.symbols) {
        results.push(...collectTypeMembersWithBases(index, baseSymbol, memberName, role, visited));
      }
    }
  }
  return results;
}

/**
 * 解析引用点的模块相关绑定：import 引用或命名空间接收者成员调用。
 * 输入：引用点与绑定上下文；输出：绑定决策或 null（非模块场景）。
 */
function resolveModuleBinding(site, context) {
  const index = getModuleIndex(context);
  const file = index.context.fileById.get(Number(site.file_id));
  if (!file) {
    return null;
  }
  if (site.role === 'import') {
    return resolveImportReference(index, file, site);
  }
  const detail = parseDetail(site.detail);
  if (detail && detail.receiver) {
    return resolveMemberViaModule(index, file, detail.receiver, site.name, site.role);
  }
  return resolveNameViaImports(index, file, site);
}

module.exports = {
  parseDetail,
  parseSignatureMeta,
  extractTypeHint,
  getModuleIndex,
  resolveModuleBinding,
  resolveMemberViaModule,
  resolveNameViaImports,
  resolveTypeName,
  resolveReceiverType,
  findTypeMembers,
  collectTypeMembersWithBases,
  findEnclosingTypeSymbol,
  findTypeScope,
};
