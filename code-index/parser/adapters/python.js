// 2026-12-16 pj 创建：Python Tree-sitter 语法事实适配器（声明、作用域、引用点与导入/继承/类型关系）
'use strict';

const {
  createFactState,
  rangeKey,
  addScope,
  addSymbol,
  addReference,
  emitAndExclude,
  excludeSubtree,
} = require('./common');

const BINDING_TYPES = new Set(['identifier']);

/**
 * 递归查找节点内全部标识符叶子节点。
 * 输入：AST 节点；输出：identifier 节点数组。
 */
function findIdentifiers(node, result = []) {
  if (!node) {
    return result;
  }
  if (node.type === 'identifier') {
    result.push(node);
    return result;
  }
  for (const child of node.namedChildren) {
    findIdentifiers(child, result);
  }
  return result;
}

/**
 * 登记单个参数名并排除声明位置，可附带类型标注文本。
 * 输入：状态、名称节点、参数作用域与可选类型标注；输出：无。
 */
function addParameterName(state, nameNode, scopeIndex, signature = null) {
  if (!nameNode || !BINDING_TYPES.has(nameNode.type)) {
    return;
  }
  state.excludedRanges.add(rangeKey(nameNode));
  addSymbol(state, { name: nameNode.text, kind: 'parameter', scopeIndex, node: nameNode, signature });
}

/**
 * 解析 Python 参数列表中的各种参数形式，登记参数名与类型标注。
 * 输入：状态、parameters 节点与函数作用域；输出：无。
 */
function collectParameters(state, parametersNode, scopeIndex) {
  if (!parametersNode) {
    return;
  }
  for (const child of parametersNode.namedChildren) {
    if (child.type === 'identifier') {
      addParameterName(state, child, scopeIndex);
      continue;
    }
    if (child.type === 'typed_parameter' || child.type === 'default_parameter' || child.type === 'typed_default_parameter') {
      const nameNode = child.childForFieldName('name') || child.namedChildren.find((entry) => entry.type === 'identifier');
      const typeNode = child.childForFieldName('type') || child.namedChildren.find((entry) => entry.type === 'type');
      addParameterName(state, nameNode, scopeIndex, typeNode ? typeNode.text : null);
      continue;
    }
    if (child.type === 'list_splat_pattern' || child.type === 'dictionary_splat_pattern' || child.type === 'tuple_pattern') {
      for (const idNode of findIdentifiers(child)) {
        addParameterName(state, idNode, scopeIndex);
      }
    }
  }
}

/**
 * 处理 import 语句：支持 import、as 别名与 dotted 模块名。
 * 输入：状态与 import_statement 节点；输出：无。
 */
function collectImport(state, node) {
  for (const child of node.namedChildren) {
    if (child.type === 'dotted_name') {
      const identifiers = findIdentifiers(child);
      if (identifiers.length === 0) {
        continue;
      }
      const localNode = identifiers[0];
      addReference(state, localNode, 'import', JSON.stringify({ module: child.text, importedName: '*' }));
      excludeSubtree(state, child);
    } else if (child.type === 'aliased_import') {
      const moduleNode = child.namedChildren[0];
      const aliasNode = child.namedChildren[child.namedChildren.length - 1];
      if (!moduleNode || !aliasNode) {
        continue;
      }
      addReference(
        state,
        aliasNode,
        'import',
        JSON.stringify({ module: moduleNode.text, importedName: '*', alias: aliasNode.text })
      );
      state.excludedRanges.add(rangeKey(aliasNode));
      excludeSubtree(state, moduleNode);
    }
  }
}

/**
 * 处理 from ... import 语句：支持相对导入、别名与通配导入。
 * 输入：状态与 import_from_statement 节点；输出：无。
 */
function collectImportFrom(state, node) {
  const moduleNode = node.childForFieldName('module_name');
  const moduleText = moduleNode ? moduleNode.text : '';
  const moduleKey = moduleNode ? rangeKey(moduleNode) : null;
  for (const child of node.namedChildren) {
    if (moduleKey && rangeKey(child) === moduleKey) {
      continue;
    }
    if (child.type === 'aliased_import') {
      const importedNode = child.namedChildren[0];
      const aliasNode = child.namedChildren[child.namedChildren.length - 1];
      if (!importedNode || !aliasNode) {
        continue;
      }
      addReference(
        state,
        aliasNode,
        'import',
        JSON.stringify({ module: moduleText, importedName: importedNode.text, alias: aliasNode.text })
      );
      state.excludedRanges.add(rangeKey(aliasNode));
      excludeSubtree(state, importedNode);
    } else if (child.type === 'dotted_name') {
      const identifiers = findIdentifiers(child);
      if (identifiers.length === 0) {
        continue;
      }
      const localNode = identifiers[identifiers.length - 1];
      addReference(
        state,
        localNode,
        'import',
        JSON.stringify({ module: moduleText, importedName: child.text })
      );
      excludeSubtree(state, child);
    } else if (child.type === 'wildcard_import') {
      addReference(
        state,
        child,
        'import',
        JSON.stringify({ module: moduleText, importedName: '*', wildcard: true })
      );
    }
  }
  if (moduleNode) {
    excludeSubtree(state, moduleNode);
  }
}

/**
 * 处理类定义：登记类符号、创建类作用域、记录继承关系并进入类体。
 * 输入：状态、class_definition 节点与外层作用域；输出：无。
 */
function collectClass(state, node, outerScope) {
  const nameNode = node.childForFieldName('name');
  if (!nameNode) {
    return;
  }
  state.excludedRanges.add(rangeKey(nameNode));
  addSymbol(state, { name: nameNode.text, kind: 'class', scopeIndex: outerScope, node });
  const classScope = addScope(
    state,
    'class',
    nameNode.text,
    outerScope,
    node,
    state.scopeMeta[outerScope].qualifier
  );
  const bases = node.childForFieldName('superclasses') || node.namedChildren.find((child) => child.type === 'argument_list');
  if (bases) {
    for (const base of bases.namedChildren) {
      state.excludedRanges.add(rangeKey(base));
      addReference(state, base, 'extends', JSON.stringify({ name: base.text }));
    }
  }
  const body = node.childForFieldName('body');
  if (body) {
    for (const child of body.namedChildren) {
      collectDeclarations(state, child, classScope);
    }
  }
}

/**
 * 处理函数定义：识别方法/函数种类，登记符号、参数与函数体声明。
 * 输入：状态、function_definition 节点与当前作用域；输出：无。
 */
function collectFunction(state, node, scopeIndex) {
  const nameNode = node.childForFieldName('name');
  if (!nameNode) {
    return;
  }
  const parentKind = state.scopes[scopeIndex].kind;
  const kind = parentKind === 'class' ? 'method' : 'function';
  const parameters = node.childForFieldName('parameters');
  const signature = `${nameNode.text}${parameters ? parameters.text : ''}`;
  state.excludedRanges.add(rangeKey(nameNode));
  addSymbol(state, { name: nameNode.text, kind, scopeIndex, node, signature });
  const functionScope = addScope(
    state,
    kind === 'method' ? 'method' : 'function',
    nameNode.text,
    scopeIndex,
    node,
    state.scopeMeta[scopeIndex].qualifier
  );
  collectParameters(state, parameters, functionScope);
  const body = node.childForFieldName('body');
  if (body) {
    for (const child of body.namedChildren) {
      collectDeclarations(state, child, functionScope);
    }
  }
}

/**
 * 处理赋值目标的声明部分：简单标识符登记为变量或字段并记录类型线索。
 * 输入：状态、赋值目标节点、当前作用域与可选类型线索；输出：无。
 */
function collectAssignmentTarget(state, target, scopeIndex, signature = null) {
  if (!target) {
    return;
  }
  if (target.type === 'identifier') {
    const kind = state.scopes[scopeIndex].kind === 'class' ? 'field' : 'variable';
    state.excludedRanges.add(rangeKey(target));
    addSymbol(state, { name: target.text, kind, scopeIndex, node: target, signature });
    return;
  }
  if (target.type === 'pattern_list' || target.type === 'tuple_pattern' || target.type === 'list_pattern') {
    for (const child of target.namedChildren) {
      collectAssignmentTarget(state, child, scopeIndex, signature);
    }
  }
}

/**
 * 第一遍声明收集：遍历 Python 语法树建立作用域、符号与 import/继承引用。
 * 输入：状态、节点与当前作用域索引；输出：无。
 */
function collectDeclarations(state, node, scopeIndex) {
  if (!node) {
    return;
  }
  switch (node.type) {
    case 'import_statement':
      collectImport(state, node);
      return;
    case 'import_from_statement':
      collectImportFrom(state, node);
      return;
    case 'class_definition':
      collectClass(state, node, scopeIndex);
      return;
    case 'function_definition':
      collectFunction(state, node, scopeIndex);
      return;
    case 'assignment': {
      const left = node.childForFieldName('left');
      const typeNode = node.childForFieldName('type');
      const right = node.childForFieldName('right');
      let typeHint = typeNode ? typeNode.text : null;
      if (!typeHint && right && right.type === 'call') {
        const callee = right.childForFieldName('function') || right.namedChildren[0];
        if (callee && callee.type === 'identifier') {
          typeHint = `@type:${callee.text}`;
        }
      }
      collectAssignmentTarget(state, left, scopeIndex, typeHint);
      if (right) {
        collectDeclarations(state, right, scopeIndex);
      }
      if (typeNode) {
        collectDeclarations(state, typeNode, scopeIndex);
      }
      return;
    }
    case 'lambda': {
      const lambdaScope = addScope(state, 'function', null, scopeIndex, node, state.scopeMeta[scopeIndex].qualifier);
      const params = node.childForFieldName('parameters');
      if (params) {
        collectParameters(state, params, lambdaScope);
      }
      const body = node.childForFieldName('body');
      if (body) {
        collectDeclarations(state, body, lambdaScope);
      }
      return;
    }
    default:
      for (const child of node.namedChildren) {
        collectDeclarations(state, child, scopeIndex);
      }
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
 * 处理调用表达式：为被调用名生成带接收者 detail 的 call 引用并排除重复读取。
 * 输入：状态与 call 节点；输出：无。
 */
function collectCallReference(state, node) {
  const callee = node.childForFieldName('function') || node.namedChildren[0];
  if (!callee) {
    return;
  }
  if (callee.type === 'identifier') {
    emitAndExclude(state, callee, 'call');
    return;
  }
  if (callee.type === 'attribute') {
    const attribute = callee.childForFieldName('attribute') ||
      callee.namedChildren[callee.namedChildren.length - 1];
    const objectNode = callee.childForFieldName('object') || callee.namedChildren[0];
    if (attribute && attribute.type === 'identifier') {
      emitAndExclude(state, attribute, 'call', receiverDetail(objectNode));
    }
  }
}

/**
 * 处理属性访问：生成带接收者 detail 的属性 read 引用，对象部分继续遍历。
 * 输入：状态与 attribute 节点；输出：无。
 */
function collectAttributeReference(state, node) {
  const attribute = node.childForFieldName('attribute') ||
    node.namedChildren[node.namedChildren.length - 1];
  const objectNode = node.childForFieldName('object') || node.namedChildren[0];
  if (attribute && attribute.type === 'identifier') {
    emitAndExclude(state, attribute, 'read', receiverDetail(objectNode));
  }
}

/**
 * 处理赋值左侧的写入引用：属性写或标识符重写，属性写附带接收者。
 * 输入：状态与左值节点；输出：无。
 */
function collectWriteTarget(state, target) {
  if (!target) {
    return;
  }
  if (target.type === 'identifier') {
    emitAndExclude(state, target, 'write');
    return;
  }
  if (target.type === 'attribute') {
    const attribute = target.childForFieldName('attribute') ||
      target.namedChildren[target.namedChildren.length - 1];
    const objectNode = target.childForFieldName('object') || target.namedChildren[0];
    if (attribute && attribute.type === 'identifier') {
      emitAndExclude(state, attribute, 'write', receiverDetail(objectNode));
    }
    return;
  }
  if (target.type === 'pattern_list' || target.type === 'tuple_pattern' || target.type === 'list_pattern') {
    for (const child of target.namedChildren) {
      collectWriteTarget(state, child);
    }
  }
}

/**
 * 第二遍引用收集：处理调用、属性、赋值、类型标注与普通标识符读取。
 * 输入：状态、AST 节点与是否处于类型标注上下文；输出：无。
 */
function collectReferences(state, node, inType = false) {
  if (!node) {
    return;
  }
  if (state.excludedRanges.has(rangeKey(node))) {
    return;
  }
  if (node.type === 'type') {
    for (const child of node.namedChildren) {
      collectReferences(state, child, true);
    }
    return;
  }
  switch (node.type) {
    case 'import_statement':
    case 'import_from_statement':
      return;
    case 'call':
      collectCallReference(state, node);
      break;
    case 'attribute':
      collectAttributeReference(state, node);
      break;
    case 'assignment':
      collectWriteTarget(state, node.childForFieldName('left'));
      break;
    case 'augmented_assignment':
      collectWriteTarget(state, node.childForFieldName('left'));
      break;
    case 'identifier':
      addReference(state, node, inType ? 'type_use' : 'read');
      return;
    default:
      break;
  }
  for (const child of node.namedChildren) {
    collectReferences(state, child, inType);
  }
}

/**
 * 提取 Python 文件的归一化语法事实。
 * 输入：{ text, rootNode }；输出：{ scopes, symbols, references }。
 */
function extractFacts({ text, rootNode }) {
  const state = createFactState(text, rootNode, ['class', 'method', 'function']);
  collectDeclarations(state, rootNode, 0);
  collectReferences(state, rootNode);
  return {
    scopes: state.scopes,
    symbols: state.symbols,
    references: state.references,
  };
}

module.exports = {
  language: 'python',
  extensions: ['.py'],
  extractFacts,
};
