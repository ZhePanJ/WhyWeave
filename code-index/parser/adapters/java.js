// 2026-12-16 pj 创建：Java Tree-sitter 语法事实适配器（声明、作用域、引用点与继承/实现/导入关系）
'use strict';

const {
  createFactState,
  nodeRange,
  rangeKey,
  addScope,
  addSymbol,
  addReference,
  emitAndExclude,
  excludeSubtree,
} = require('./common');

const TYPE_DECLARATIONS = new Set(['class_declaration', 'interface_declaration', 'enum_declaration', 'record_declaration']);

/**
 * 从类型节点取出基础类型名节点（剥去泛型参数与数组包装）。
 * 输入：Tree-sitter 类型节点；输出：名称节点或 null。
 */
function baseTypeNode(typeNode) {
  if (!typeNode) {
    return null;
  }
  if (['type_identifier', 'identifier', 'scoped_type_identifier'].includes(typeNode.type)) {
    return typeNode;
  }
  if (typeNode.type === 'generic_type' || typeNode.type === 'array_type') {
    const named = typeNode.namedChildren.find((child) => child.type !== 'type_arguments' && child.type !== 'dimensions');
    return baseTypeNode(named || typeNode.namedChildren[0]);
  }
  return typeNode.namedChildren[0] ? baseTypeNode(typeNode.namedChildren[0]) : typeNode;
}

/**
 * 查找节点内最后一个文本匹配的标识符叶子节点。
 * 输入：语句节点与目标文本；输出：匹配节点或原节点。
 */
function findIdentifierByText(node, text) {
  if (node.type === 'identifier' && node.text === text) {
    return node;
  }
  for (const child of node.namedChildren) {
    const found = findIdentifierByText(child, text);
    if (found) {
      return found;
    }
  }
  return null;
}

/**
 * 解析 import 声明文本并生成带模块与导入信息的 import 引用。
 * 输入：状态与 import_declaration 节点；输出：无。
 */
function collectImport(state, node) {
  const match = node.text.match(/^import\s+(static\s+)?([\w.]+?)(\.\*)?\s*;$/);
  if (!match) {
    return;
  }
  const isStatic = Boolean(match[1]);
  const isWildcard = Boolean(match[3]);
  const specifier = match[2];
  const segments = specifier.split('.');
  const importedName = isWildcard ? '*' : segments.pop();
  const modulePath = isWildcard ? specifier : segments.join('.');
  const targetNode = isWildcard
    ? (node.namedChildren.find((child) => child.type === 'asterisk') || node)
    : (findIdentifierByText(node, importedName) || node);
  if (!isWildcard) {
    state.excludedRanges.add(rangeKey(targetNode));
  } else {
    excludeSubtree(state, node);
  }
  addReference(
    state,
    targetNode,
    'import',
    JSON.stringify({ specifier: modulePath, importedName, static: isStatic, wildcard: isWildcard })
  );
}

/**
 * 解析 package 声明并写入模块作用域名称，供同包与导入解析使用。
 * 输入：状态与 package_declaration 节点；输出：无。
 */
function collectPackage(state, node) {
  const packageName = node.text.replace(/^package\s+/, '').replace(/;\s*$/, '').trim();
  if (packageName && state.scopes[0]) {
    state.scopes[0].name = packageName;
  }
}

/**
 * 登记 Java 参数声明，支持普通参数与可变参数，并记录参数类型。
 * 输入：状态、参数列表节点与函数作用域索引；输出：无。
 */
function collectParameters(state, parametersNode, scopeIndex) {
  if (!parametersNode) {
    return;
  }
  for (const child of parametersNode.namedChildren) {
    const nameNode = child.childForFieldName('name');
    if (nameNode && nameNode.type === 'identifier') {
      const typeNode = child.childForFieldName('type');
      state.excludedRanges.add(rangeKey(nameNode));
      addSymbol(state, {
        name: nameNode.text,
        kind: 'parameter',
        scopeIndex,
        node: nameNode,
        signature: typeNode ? typeNode.text : null,
      });
    }
  }
}

/**
 * 处理方法/构造器：登记方法符号、创建作用域、收集参数与方法体声明。
 * 输入：状态、节点与外层作用域；输出：无。
 */
function collectMethodLike(state, node, outerScope) {
  const nameNode = node.childForFieldName('name');
  const typeNode = node.childForFieldName('type');
  const parameters = node.childForFieldName('parameters');
  if (!nameNode) {
    return;
  }
  state.excludedRanges.add(rangeKey(nameNode));
  const signature = `${typeNode ? `${typeNode.text} ` : ''}${nameNode.text}${parameters ? parameters.text : ''}`;
  addSymbol(state, { name: nameNode.text, kind: 'method', scopeIndex: outerScope, node, signature });
  const methodScope = addScope(
    state,
    'method',
    nameNode.text,
    outerScope,
    node,
    state.scopeMeta[outerScope].qualifier
  );
  collectParameters(state, parameters, methodScope);
  const body = node.childForFieldName('body');
  if (body) {
    for (const child of body.namedChildren) {
      collectDeclarations(state, child, methodScope);
    }
  }
}

/**
 * 处理变量声明器列表（字段或局部变量），登记声明与类型并递归初始化表达式。
 * 输入：状态、声明节点、当前作用域与符号种类；输出：无。
 */
function collectVariableDeclarators(state, node, scopeIndex, kind) {
  const typeNode = node.childForFieldName('type');
  const typeText = typeNode ? typeNode.text : null;
  for (const child of node.namedChildren) {
    if (child.type !== 'variable_declarator') {
      continue;
    }
    const nameNode = child.childForFieldName('name');
    if (nameNode && nameNode.type === 'identifier') {
      state.excludedRanges.add(rangeKey(nameNode));
      addSymbol(state, { name: nameNode.text, kind, scopeIndex, node: nameNode, signature: typeText });
    }
    const value = child.childForFieldName('value');
    if (value) {
      collectDeclarations(state, value, scopeIndex);
    }
  }
}

/**
 * 处理类/接口/枚举/记录声明：登记符号、继承与实现关系，并进入类型作用域。
 * 输入：状态、节点与外层作用域；输出：无。
 */
function collectTypeDeclaration(state, node, outerScope) {
  const nameNode = node.childForFieldName('name');
  const kind = node.type.replace('_declaration', '');
  if (nameNode) {
    state.excludedRanges.add(rangeKey(nameNode));
    addSymbol(state, { name: nameNode.text, kind, scopeIndex: outerScope, node });
  }
  const typeScope = addScope(
    state,
    kind,
    nameNode ? nameNode.text : null,
    outerScope,
    node,
    state.scopeMeta[outerScope].qualifier
  );
  const superclass = node.namedChildren.find((child) => child.type === 'superclass');
  if (superclass) {
    const target = baseTypeNode(superclass.namedChildren[0]);
    if (target) {
      state.excludedRanges.add(rangeKey(target));
      addReference(state, target, 'extends', JSON.stringify({ name: target.text }));
    }
  }
  const interfaces = node.namedChildren.find((child) => child.type === 'super_interfaces');
  if (interfaces) {
    const list = interfaces.namedChildren.find((child) => child.type === 'type_list') || interfaces;
    for (const entry of list.namedChildren) {
      const target = baseTypeNode(entry);
      if (target) {
        state.excludedRanges.add(rangeKey(target));
        addReference(state, target, 'implements', JSON.stringify({ name: target.text }));
      }
    }
  }
  const body = node.childForFieldName('body') || node.namedChildren.find((child) => child.type.endsWith('_body'));
  if (body) {
    for (const member of body.namedChildren) {
      collectDeclarations(state, member, typeScope);
    }
  }
}

/**
 * 处理 lambda 表达式：创建函数作用域并登记参数。
 * 输入：状态、lambda 节点与当前作用域；输出：无。
 */
function collectLambda(state, node, scopeIndex) {
  const lambdaScope = addScope(state, 'function', null, scopeIndex, node, state.scopeMeta[scopeIndex].qualifier);
  const params = node.childForFieldName('parameters');
  if (params) {
    if (params.type === 'identifier') {
      state.excludedRanges.add(rangeKey(params));
      addSymbol(state, { name: params.text, kind: 'parameter', scopeIndex: lambdaScope, node: params });
    } else {
      collectParameters(state, params, lambdaScope);
    }
  }
  const body = node.childForFieldName('body');
  if (body && body.type === 'block') {
    for (const child of body.namedChildren) {
      collectDeclarations(state, child, lambdaScope);
    }
  } else if (body) {
    collectDeclarations(state, body, lambdaScope);
  }
}

/**
 * 第一遍声明收集：遍历 Java 语法树建立作用域、符号与 import/继承/实现引用。
 * 输入：状态、节点与当前作用域索引；输出：无。
 */
function collectDeclarations(state, node, scopeIndex) {
  if (!node) {
    return;
  }
  if (TYPE_DECLARATIONS.has(node.type)) {
    collectTypeDeclaration(state, node, scopeIndex);
    return;
  }
  switch (node.type) {
    case 'import_declaration':
      collectImport(state, node);
      return;
    case 'package_declaration':
      collectPackage(state, node);
      return;
    case 'modifiers':
    case 'annotation':
    case 'marker_annotation':
      return;
    case 'method_declaration':
    case 'constructor_declaration':
      collectMethodLike(state, node, scopeIndex);
      return;
    case 'field_declaration':
      collectVariableDeclarators(state, node, scopeIndex, 'field');
      return;
    case 'local_variable_declaration':
    case 'resource':
      collectVariableDeclarators(state, node, scopeIndex, 'variable');
      return;
    case 'lambda_expression':
      collectLambda(state, node, scopeIndex);
      return;
    case 'block': {
      const blockScope = addScope(state, 'block', null, scopeIndex, node, state.scopeMeta[scopeIndex].qualifier);
      for (const child of node.namedChildren) {
        collectDeclarations(state, child, blockScope);
      }
      return;
    }
    case 'catch_clause': {
      const blockScope = addScope(state, 'block', null, scopeIndex, node, state.scopeMeta[scopeIndex].qualifier);
      const param = node.namedChildren.find((child) => child.type === 'catch_formal_parameter');
      if (param) {
        const nameNode = param.childForFieldName('name');
        if (nameNode) {
          state.excludedRanges.add(rangeKey(nameNode));
          addSymbol(state, { name: nameNode.text, kind: 'variable', scopeIndex: blockScope, node: nameNode });
        }
      }
      for (const child of node.namedChildren) {
        if (child.type !== 'catch_formal_parameter') {
          collectDeclarations(state, child, blockScope);
        }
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
 * 处理方法调用：为方法名生成带接收者 detail 的 call 引用并排除重复读取。
 * 输入：状态与 method_invocation 节点；输出：无。
 */
function collectInvocation(state, node) {
  const nameNode = node.childForFieldName('name');
  if (nameNode && nameNode.type === 'identifier') {
    emitAndExclude(state, nameNode, 'call', receiverDetail(node.childForFieldName('object')));
  }
}

/**
 * 处理字段访问：生成带接收者 detail 的字段 read 引用并排除属性名重复读取。
 * 输入：状态与 field_access 节点；输出：无。
 */
function collectFieldAccess(state, node) {
  const fieldNode = node.childForFieldName('field') || node.namedChildren[node.namedChildren.length - 1];
  if (fieldNode && fieldNode.type === 'identifier') {
    emitAndExclude(state, fieldNode, 'read', receiverDetail(node.childForFieldName('object')));
  }
}

/**
 * 处理赋值左侧：标识符或字段访问生成 write 引用，字段访问附带接收者。
 * 输入：状态与左侧节点；输出：无。
 */
function collectWriteTarget(state, target) {
  if (!target) {
    return;
  }
  if (target.type === 'identifier') {
    emitAndExclude(state, target, 'write');
  } else if (target.type === 'field_access') {
    const fieldNode = target.childForFieldName('field') || target.namedChildren[target.namedChildren.length - 1];
    if (fieldNode && fieldNode.type === 'identifier') {
      emitAndExclude(state, fieldNode, 'write', receiverDetail(target.childForFieldName('object')));
    }
  }
}

/**
 * 第二遍引用收集：处理调用、字段访问、赋值、类型使用与普通标识符读取。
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
    case 'package_declaration':
    case 'import_declaration':
    case 'modifiers':
    case 'annotation':
    case 'marker_annotation':
      return;
    case 'method_invocation':
      collectInvocation(state, node);
      break;
    case 'field_access':
      collectFieldAccess(state, node);
      break;
    case 'assignment_expression':
      collectWriteTarget(state, node.childForFieldName('left'));
      break;
    case 'update_expression': {
      const argument = node.namedChildren[0];
      if (argument) {
        collectWriteTarget(state, argument);
      }
      break;
    }
    case 'type_identifier':
      emitAndExclude(state, node, 'type_use');
      return;
    case 'scoped_type_identifier':
      emitAndExclude(state, node, 'type_use');
      return;
    case 'identifier':
      addReference(state, node, 'read');
      return;
    default:
      break;
  }
  for (const child of node.namedChildren) {
    collectReferences(state, child);
  }
}

/**
 * 提取 Java 文件的归一化语法事实。
 * 输入：{ text, rootNode }；输出：{ scopes, symbols, references }。
 */
function extractFacts({ text, rootNode }) {
  const state = createFactState(text, rootNode, ['class', 'interface', 'enum', 'record', 'method', 'function']);
  collectDeclarations(state, rootNode, 0);
  collectReferences(state, rootNode);
  return {
    scopes: state.scopes,
    symbols: state.symbols,
    references: state.references,
  };
}

module.exports = {
  language: 'java',
  extensions: ['.java'],
  extractFacts,
  nodeRange,
};
