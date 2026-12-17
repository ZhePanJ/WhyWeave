// 2026-12-16 pj 创建：JavaScript Tree-sitter 语法事实适配器（声明、作用域、引用点与结构关系）
'use strict';

const OWNER_KINDS = new Set(['class', 'method', 'function']);

/**
 * 提取节点范围与文本，统一字节与行列字段。
 * 输入：Tree-sitter 节点；输出：包含 startByte/endByte 与行列范围的对象。
 */
function nodeRange(node) {
  return {
    startByte: node.startIndex,
    endByte: node.endIndex,
    startRow: node.startPosition.row,
    startColumn: node.startPosition.column,
    endRow: node.endPosition.row,
    endColumn: node.endPosition.column,
  };
}

function rangeKey(node) {
  return `${node.startIndex}:${node.endIndex}`;
}

/**
 * 创建内部状态：输出数组、作用域范围与排除的声明名范围。
 * 输入：源文本与根节点；输出：共享提取状态对象。
 */
function createState(text, rootNode) {
  const state = {
    text,
    scopes: [],
    scopeMeta: [],
    symbols: [],
    symbolMeta: [],
    references: [],
    excludedRanges: new Set(),
  };
  const moduleRange = nodeRange(rootNode);
  state.scopes.push({ kind: 'module', name: null, parentIndex: null, ...moduleRange });
  state.scopeMeta.push({ startByte: moduleRange.startByte, endByte: moduleRange.endByte, qualifier: '' });
  return state;
}

/**
 * 新增作用域并记录其限定名前缀。
 * 输入：状态、种类、名称、父作用域索引、节点与可选限定名；输出：新作用域索引。
 */
function addScope(state, kind, name, parentIndex, node, parentQualifier) {
  const index = state.scopes.length;
  state.scopes.push({ kind, name, parentIndex, ...nodeRange(node) });
  const qualifier = name ? [parentQualifier, name].filter(Boolean).join('.') : parentQualifier;
  state.scopeMeta.push({ startByte: node.startIndex, endByte: node.endIndex, qualifier });
  return index;
}

/**
 * 新增声明符号并记录源码范围，声明名范围会被排除出引用。
 * 输入：状态、字段对象与名称节点；输出：新符号索引。
 */
function addSymbol(state, { name, kind, scopeIndex, node, signature = null }) {
  const index = state.symbols.length;
  const qualifier = state.scopeMeta[scopeIndex].qualifier;
  const qualifiedName = qualifier ? `${qualifier}.${name}` : name;
  state.symbols.push({
    name,
    qualifiedName,
    kind,
    scopeIndex,
    signature,
    ...nodeRange(node),
  });
  state.symbolMeta.push({ startByte: node.startIndex, endByte: node.endIndex, kind });
  return index;
}

/**
 * 新增引用点并按位置确定所属作用域与所属函数/类型符号。
 * 输入：状态、名称节点、角色、附加 detail；输出：新引用索引。
 */
function addReference(state, node, role, detail = null) {
  const pos = node.startIndex;
  const scopeIndex = findInnermostScope(state, pos);
  const ownerSymbolIndex = findInnermostOwnerSymbol(state, pos);
  const entry = { name: node.text, role, scopeIndex, ownerSymbolIndex, ...nodeRange(node) };
  if (detail) {
    entry.detail = detail;
  }
  state.references.push(entry);
  return state.references.length - 1;
}

/**
 * 查找包含指定字节位置的最小作用域索引。
 * 输入：状态与字节位置；输出：作用域索引。
 */
function findInnermostScope(state, pos) {
  let best = 0;
  let bestSpan = Number.POSITIVE_INFINITY;
  for (let index = 0; index < state.scopeMeta.length; index += 1) {
    const meta = state.scopeMeta[index];
    if (meta.startByte <= pos && pos < meta.endByte) {
      const span = meta.endByte - meta.startByte;
      if (span < bestSpan) {
        best = index;
        bestSpan = span;
      }
    }
  }
  return best;
}

/**
 * 查找包含指定字节位置的最小函数/方法/类型符号索引。
 * 输入：状态与字节位置；输出：符号索引或 null。
 */
function findInnermostOwnerSymbol(state, pos) {
  let best = null;
  let bestSpan = Number.POSITIVE_INFINITY;
  for (let index = 0; index < state.symbolMeta.length; index += 1) {
    const meta = state.symbolMeta[index];
    if (!OWNER_KINDS.has(meta.kind)) {
      continue;
    }
    if (meta.startByte <= pos && pos < meta.endByte) {
      const span = meta.endByte - meta.startByte;
      if (span < bestSpan) {
        best = index;
        bestSpan = span;
      }
    }
  }
  return best;
}

/**
 * 递归收集绑定模式中的声明名（对象/数组解构、赋值模式、剩余参数）。
 * 输入：状态、模式节点、所属作用域与符号种类；输出：新符号索引数组。
 */
function collectBindingNames(state, node, scopeIndex, kind) {
  if (!node) {
    return [];
  }
  if (node.type === 'identifier' || node.type === 'shorthand_property_identifier_pattern') {
    state.excludedRanges.add(rangeKey(node));
    return [addSymbol(state, { name: node.text, kind, scopeIndex, node })];
  }
  const added = [];
  if (node.type === 'assignment_pattern' || node.type === 'object_assignment_pattern') {
    added.push(...collectBindingNames(state, node.childForFieldName('left'), scopeIndex, kind));
    return added;
  }
  if (node.type === 'rest_pattern' || node.type === 'rest_element') {
    return collectBindingNames(state, node.namedChildren[0], scopeIndex, kind);
  }
  if (node.type === 'pair' || node.type === 'object_pattern' || node.type === 'array_pattern') {
    for (const child of node.namedChildren) {
      added.push(...collectBindingNames(state, child, scopeIndex, kind));
    }
    return added;
  }
  if (node.type === 'pair_pattern') {
    added.push(...collectBindingNames(state, node.childForFieldName('value'), scopeIndex, kind));
    return added;
  }
  return added;
}

/**
 * 登记参数声明，参数名在当前函数作用域内作为 parameter 符号。
 * 输入：状态、参数列表节点与函数作用域索引；输出：无。
 */
function collectParameters(state, parametersNode, scopeIndex) {
  if (!parametersNode) {
    return;
  }
  for (const child of parametersNode.namedChildren) {
    collectBindingNames(state, child, scopeIndex, 'parameter');
  }
}

/**
 * 处理函数类节点：声明函数/方法符号，创建函数作用域并登记参数与函数体。
 * 输入：状态、节点、外层作用域、符号种类、名称节点与可选签名。
 */
function collectFunctionLike(state, node, outerScope, kind, nameNode, signature) {
  const name = nameNode ? nameNode.text : null;
  if (nameNode) {
    state.excludedRanges.add(rangeKey(nameNode));
    if (kind !== 'arrow') {
      addSymbol(state, { name, kind, scopeIndex: outerScope, node, signature });
    }
  }
  const functionScope = addScope(
    state,
    kind === 'method' ? 'method' : 'function',
    name,
    outerScope,
    node,
    state.scopeMeta[outerScope].qualifier
  );
  const parameters = node.childForFieldName('parameters');
  collectParameters(state, parameters, functionScope);
  const body = node.childForFieldName('body');
  if (body && body.type === 'statement_block') {
    for (const child of body.namedChildren) {
      collectDeclarations(state, child, functionScope);
    }
  } else if (body) {
    collectDeclarations(state, body, functionScope);
  }
}

/**
 * 处理 import 语句：生成 import 角色的引用点并携带模块说明与导入名。
 * 输入：状态、import_statement 节点与当前作用域；输出：无。
 */
function collectImport(state, node, scopeIndex) {
  const sourceNode = node.namedChildren.find((child) => child.type === 'string');
  if (!sourceNode) {
    return;
  }
  const specifier = sourceNode.text.replace(/^['"`]|['"`]$/g, '');
  const clause = node.namedChildren.find((child) => child.type === 'import_clause');
  if (!clause) {
    return;
  }
  for (const part of clause.namedChildren) {
    if (part.type === 'identifier') {
      emitImportReference(state, part, part, specifier, 'default');
    } else if (part.type === 'namespace_import') {
      const local = part.namedChildren.find((child) => child.type === 'identifier');
      if (local) emitImportReference(state, local, local, specifier, '*');
    } else if (part.type === 'named_imports') {
      for (const spec of part.namedChildren) {
        if (spec.type !== 'import_specifier') continue;
        const imported = spec.childForFieldName('name');
        const alias = spec.childForFieldName('alias');
        const local = alias || imported;
        if (imported && local) emitImportReference(state, local, imported, specifier, imported.text);
      }
    }
  }
}

/**
 * 写入单条 import 引用并排除局部名节点，防止被当作普通标识符引用。
 * 输入：状态、局部名节点、导入名节点/文本、模块说明符与导入名；输出：无。
 */
function emitImportReference(state, localNode, importedNode, specifier, importedName) {
  state.excludedRanges.add(rangeKey(localNode));
  addReference(state, localNode, 'import', JSON.stringify({ specifier, importedName }));
  void importedNode;
}

/**
 * 处理类声明/类表达式：登记类符号、继承关系与类作用域成员。
 * 输入：状态、节点、外层作用域；输出：无。
 */
function collectClass(state, node, outerScope) {
  const nameNode = node.childForFieldName('name');
  if (nameNode) {
    state.excludedRanges.add(rangeKey(nameNode));
    addSymbol(state, { name: nameNode.text, kind: 'class', scopeIndex: outerScope, node });
  }
  const className = nameNode ? nameNode.text : null;
  const classScope = addScope(
    state,
    'class',
    className,
    outerScope,
    node,
    state.scopeMeta[outerScope].qualifier
  );
  const heritage = node.namedChildren.find((child) => child.type === 'class_heritage');
  if (heritage) {
    const target = heritage.namedChildren[0];
    if (target) {
      state.excludedRanges.add(rangeKey(target));
      addReference(state, target, 'extends');
    }
  }
  for (const child of node.namedChildren) {
    if (child === nameNode || child.type === 'class_heritage') {
      continue;
    }
    if (child.type === 'class_body') {
      for (const member of child.namedChildren) {
        collectDeclarations(state, member, classScope);
      }
    } else {
      collectDeclarations(state, child, classScope);
    }
  }
}

/**
 * 解析变量声明符：按 var/let/const 规则登记变量绑定并记录构造函数类型线索。
 * 输入：状态、variable_declarator 节点与当前作用域；输出：无。
 */
function collectVariableDeclarator(state, node, scopeIndex) {
  const nameNode = node.childForFieldName('name');
  const value = node.childForFieldName('value');
  let targetScope = scopeIndex;
  const declaration = node.parent;
  if (declaration && declaration.type === 'variable_declaration') {
    targetScope = nearestFunctionOrModuleScope(state, scopeIndex);
  }
  let typeHint = null;
  if (nameNode && nameNode.type === 'identifier' && value && value.type === 'new_expression') {
    const ctor = value.childForFieldName('constructor') || value.namedChildren[0];
    if (ctor && ctor.type === 'identifier') {
      typeHint = `@type:${ctor.text}`;
    }
  }
  const added = nameNode ? collectBindingNames(state, nameNode, targetScope, 'variable') : [];
  if (typeHint) {
    for (const index of added) {
      state.symbols[index].signature = typeHint;
    }
  }
  for (const child of node.namedChildren) {
    if (child === nameNode) {
      continue;
    }
    collectDeclarations(state, child, scopeIndex);
  }
}

/**
 * 查找最近的函数/方法/模块作用域索引，用于 var 提升。
 * 输入：状态与当前作用域索引；输出：作用域索引。
 */
function nearestFunctionOrModuleScope(state, scopeIndex) {
  let cursor = scopeIndex;
  while (cursor !== null && cursor !== 0) {
    const kind = state.scopes[cursor].kind;
    if (kind === 'function' || kind === 'method' || kind === 'module') {
      return cursor;
    }
    cursor = state.scopes[cursor].parentIndex;
  }
  return 0;
}

/**
 * 给符号签名追加导出标记，供模块解析识别导出名。
 * 输入：符号对象与可选导出别名；输出：无。
 */
function appendExportTag(symbol, exportName) {
  const tag = exportName ? `[export:${exportName}]` : '[export]';
  if (!symbol.signature) {
    symbol.signature = tag;
  } else if (!symbol.signature.includes(tag)) {
    symbol.signature = `${symbol.signature} ${tag}`;
  }
}

/**
 * 将节点范围内的声明符号标记为导出，支持默认导出别名。
 * 输入：状态、字节起止位置与可选导出名；输出：无。
 */
function markExportedSymbols(state, startByte, endByte, exportName = null) {
  for (let index = 0; index < state.symbols.length; index += 1) {
    const symbol = state.symbols[index];
    if (symbol.kind === 'export') {
      continue;
    }
    const meta = state.symbolMeta[index];
    if (meta.startByte >= startByte && meta.endByte <= endByte) {
      appendExportTag(symbol, exportName);
    }
  }
}

/**
 * 在模块作用域查找本地同名声明，用于 export 子句绑定本地导出。
 * 输入：状态与名称；输出：符号或 null。
 */
function findModuleSymbol(state, name) {
  for (let index = 0; index < state.symbols.length; index += 1) {
    const symbol = state.symbols[index];
    if (symbol.scopeIndex === 0 && symbol.kind !== 'export' && symbol.name === name) {
      return symbol;
    }
  }
  return null;
}

/**
 * 登记合成导出符号，用于重导出、通配导出与默认表达式导出。
 * 输入：状态、导出名、元数据签名与节点；输出：无。
 */
function addExportSymbol(state, name, signature, node) {
  addSymbol(state, { name, kind: 'export', scopeIndex: 0, node, signature });
}

/**
 * 处理 export 语句：标记声明导出或登记重导出/本地导出元数据。
 * 输入：状态、export_statement 节点与当前作用域；输出：无。
 */
function collectExportStatement(state, node, scopeIndex) {
  const isDefault = /^export\s+default\b/.test(node.text);
  const declaration = node.childForFieldName('declaration') ||
    node.namedChildren.find((child) => child !== node.childForFieldName('source') &&
      ['class_declaration', 'function_declaration', 'generator_function_declaration',
        'lexical_declaration', 'variable_declaration'].includes(child.type));
  const sourceNode = node.childForFieldName('source') ||
    node.namedChildren.find((child) => child.type === 'string');
  const clause = node.namedChildren.find((child) => child.type === 'export_clause');
  if (declaration) {
    collectDeclarations(state, declaration, scopeIndex);
    markExportedSymbols(state, declaration.startIndex, declaration.endIndex, isDefault ? 'default' : null);
    return;
  }
  if (clause) {
    const specifier = sourceNode ? sourceNode.text.replace(/^['"`]|['"`]$/g, '') : null;
    for (const spec of clause.namedChildren) {
      if (spec.type !== 'export_specifier') {
        continue;
      }
      const localNameNode = spec.childForFieldName('name');
      const aliasNode = spec.childForFieldName('alias');
      if (!localNameNode) {
        continue;
      }
      const exportedName = aliasNode ? aliasNode.text : localNameNode.text;
      if (specifier) {
        addExportSymbol(state, exportedName, `@reexport:${specifier}:${localNameNode.text}`, spec);
      } else {
        const localSymbol = findModuleSymbol(state, localNameNode.text);
        if (localSymbol) {
          appendExportTag(localSymbol, exportedName === localNameNode.text ? null : exportedName);
        } else {
          addExportSymbol(state, exportedName, `@export-local:${localNameNode.text}`, spec);
        }
      }
      excludeSubtree(state, spec);
    }
    if (sourceNode) {
      excludeSubtree(state, sourceNode);
    }
    return;
  }
  if (sourceNode && /^export\s+\*/.test(node.text)) {
    const specifier = sourceNode.text.replace(/^['"`]|['"`]$/g, '');
    addExportSymbol(state, '*', `@reexport-star:${specifier}`, node);
    excludeSubtree(state, sourceNode);
    return;
  }
  if (isDefault) {
    const valueNode = node.namedChildren.find((child) => child.type === 'identifier');
    if (valueNode) {
      addExportSymbol(state, 'default', `@export-local:${valueNode.text}`, valueNode);
    }
  }
}

/**
 * 第一遍声明收集：遍历语法树建立作用域、符号与 import/extends 结构引用。
 * 输入：状态、AST 节点与当前作用域索引；输出：无。
 */
function collectDeclarations(state, node, scopeIndex) {
  if (!node) {
    return;
  }
  switch (node.type) {
    case 'import_statement':
      collectImport(state, node, scopeIndex);
      return;
    case 'export_statement':
      collectExportStatement(state, node, scopeIndex);
      return;
    case 'class_declaration':
    case 'class':
      collectClass(state, node, scopeIndex);
      return;
    case 'method_definition': {
      const nameNode = node.childForFieldName('name');
      const parameters = node.childForFieldName('parameters');
      const signature = parameters ? nameNode.text + parameters.text : nameNode ? nameNode.text : null;
      collectFunctionLike(state, node, scopeIndex, 'method', nameNode, signature);
      return;
    }
    case 'function_declaration':
    case 'generator_function_declaration':
    case 'function_expression': {
      const nameNode = node.childForFieldName('name');
      const parameters = node.childForFieldName('parameters');
      const signature = nameNode && parameters ? nameNode.text + parameters.text : null;
      collectFunctionLike(state, node, scopeIndex, 'function', nameNode, signature);
      return;
    }
    case 'arrow_function': {
      const parameters = node.childForFieldName('parameters');
      const signature = parameters ? parameters.text : null;
      collectFunctionLike(state, node, scopeIndex, 'arrow', null, signature);
      return;
    }
    case 'variable_declarator':
      collectVariableDeclarator(state, node, scopeIndex);
      return;
    case 'statement_block':
    case 'for_statement':
    case 'for_in_statement':
    case 'catch_clause': {
      const blockScope = addScope(state, 'block', null, scopeIndex, node, state.scopeMeta[scopeIndex].qualifier);
      if (node.type === 'catch_clause') {
        const param = node.childForFieldName('parameter');
        if (param) collectBindingNames(state, param, blockScope, 'variable');
      }
      for (const child of node.namedChildren) {
        collectDeclarations(state, child, blockScope);
      }
      return;
    }
    case 'pair':
    case 'labeled_statement':
      for (const child of node.namedChildren) {
        if (child === node.childForFieldName('key') || child === node.childForFieldName('label')) {
          continue;
        }
        collectDeclarations(state, child, scopeIndex);
      }
      return;
    default:
      for (const child of node.namedChildren) {
        collectDeclarations(state, child, scopeIndex);
      }
  }
}

/**
 * 第二遍引用收集：处理调用、成员访问、赋值与普通标识符读取，跳过已排除声明名。
 * 输入：状态与 AST 节点；输出：无。
 */
function collectReferences(state, node) {
  if (!node) {
    return;
  }
  if (state.excludedRanges.has(rangeKey(node))) {
    return;
  }
  switch (node.type) {
    case 'import_statement':
      return;
    case 'call_expression':
      collectCallReference(state, node);
      break;
    case 'new_expression': {
      const ctor = node.childForFieldName('constructor') || node.namedChildren[0];
      if (ctor && ctor.type === 'identifier') {
        emitAndExclude(state, ctor, 'type_use');
      }
      break;
    }
    case 'member_expression':
      collectMemberReference(state, node);
      break;
    case 'assignment_expression':
      collectWriteReference(state, node.childForFieldName('left'));
      break;
    case 'augmented_assignment_expression':
      collectWriteReference(state, node.childForFieldName('left'));
      break;
    case 'update_expression': {
      const argument = node.namedChildren[0];
      if (argument && argument.type === 'identifier') {
        emitAndExclude(state, argument, 'write');
      }
      break;
    }
    case 'identifier':
    case 'shorthand_property_identifier':
      addReference(state, node, 'read');
      return;
    case 'property_identifier':
      return;
    default:
      break;
  }
  for (const child of node.namedChildren) {
    collectReferences(state, child);
  }
}

/**
 * 生成带接收者文本的引用 detail JSON，无接收者时返回 null。
 * 输入：对象节点；输出：JSON 文本或 null。
 */
function receiverDetail(objectNode) {
  return objectNode ? JSON.stringify({ receiver: objectNode.text }) : null;
}

/**
 * 处理调用表达式：为被调用标识符或成员属性生成带接收者 detail 的 call 引用。
 * 输入：状态与 call_expression 节点；输出：无。
 */
function collectCallReference(state, node) {
  const callee = node.childForFieldName('function') || node.namedChildren[0];
  if (!callee) {
    return;
  }
  if (callee.type === 'identifier') {
    emitAndExclude(state, callee, 'call');
  } else if (callee.type === 'member_expression') {
    const property = callee.childForFieldName('property');
    if (property && property.type === 'property_identifier') {
      emitAndExclude(state, property, 'call', receiverDetail(callee.childForFieldName('object')));
    }
  }
}

/**
 * 处理成员表达式：静态属性生成带接收者 detail 的 read 引用，对象部分继续递归。
 * 输入：状态与 member_expression 节点；输出：无。
 */
function collectMemberReference(state, node) {
  const property = node.childForFieldName('property');
  if (property && property.type === 'property_identifier') {
    emitAndExclude(state, property, 'read', receiverDetail(node.childForFieldName('object')));
  }
}

/**
 * 处理赋值左侧：标识符或成员属性生成 write 引用，成员属性附带接收者。
 * 输入：状态与左侧节点；输出：无。
 */
function collectWriteReference(state, target) {
  if (!target) {
    return;
  }
  if (target.type === 'identifier') {
    emitAndExclude(state, target, 'write');
  } else if (target.type === 'member_expression') {
    const property = target.childForFieldName('property');
    if (property && property.type === 'property_identifier') {
      emitAndExclude(state, property, 'write', receiverDetail(target.childForFieldName('object')));
    }
  } else if (target.type === 'array_pattern' || target.type === 'object_pattern') {
    for (const child of target.namedChildren) {
      collectWriteReference(state, child);
    }
  } else if (target.type === 'assignment_pattern') {
    collectWriteReference(state, target.childForFieldName('left'));
  }
}

/**
 * 将节点及其子节点范围全部标记为排除，用于导出子句与模块来源路径。
 * 输入：状态与节点；输出：无。
 */
function excludeSubtree(state, node) {
  if (!node) {
    return;
  }
  state.excludedRanges.add(rangeKey(node));
  for (const child of node.namedChildren) {
    excludeSubtree(state, child);
  }
}

/**
 * 生成引用并排除该节点，避免通用遍历重复计入。
 * 输入：状态、节点、角色与可选 detail；输出：无。
 */
function emitAndExclude(state, node, role, detail = null) {
  if (state.excludedRanges.has(rangeKey(node))) {
    return;
  }
  state.excludedRanges.add(rangeKey(node));
  addReference(state, node, role, detail);
}

/**
 * 提取 JavaScript 文件的归一化语法事实。
 * 输入：{ text, rootNode }；输出：{ scopes, symbols, references }。
 */
function extractFacts({ text, rootNode }) {
  const state = createState(text, rootNode);
  collectDeclarations(state, rootNode, 0);
  collectReferences(state, rootNode);
  return {
    scopes: state.scopes,
    symbols: state.symbols,
    references: state.references,
  };
}

module.exports = {
  language: 'javascript',
  extensions: ['.js', '.jsx', '.mjs', '.cjs'],
  extractFacts,
};
