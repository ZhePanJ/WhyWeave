// 2026-12-16 pj 创建：Java/JavaScript/Python 语言能力表，声明各语言支持的声明、作用域、引用角色与结构关系
'use strict';

const CAPABILITIES = Object.freeze({
  javascript: Object.freeze({
    language: 'javascript',
    extensions: Object.freeze(['.js', '.jsx', '.mjs', '.cjs']),
    declarations: Object.freeze(['class', 'method', 'function', 'variable', 'parameter']),
    scopes: Object.freeze(['module', 'class', 'method', 'function', 'block']),
    referenceRoles: Object.freeze(['call', 'read', 'write', 'import', 'extends', 'type_use']),
    relations: Object.freeze({
      imports: 'explicit_default_namespace',
      reexports: true,
      importAliases: true,
      extends: true,
      implements: false,
      typeUse: 'new_expression',
      staticTyping: 'constructor_type_hint',
    }),
    unsupported: Object.freeze(['implements', 'interface_declarations', 'type_annotations', 'runtime_inference']),
  }),
  java: Object.freeze({
    language: 'java',
    extensions: Object.freeze(['.java']),
    declarations: Object.freeze(['class', 'interface', 'enum', 'record', 'method', 'field', 'parameter', 'variable']),
    scopes: Object.freeze(['module', 'class', 'interface', 'enum', 'record', 'method', 'function', 'block']),
    referenceRoles: Object.freeze(['call', 'read', 'write', 'import', 'extends', 'implements', 'type_use']),
    relations: Object.freeze({
      imports: 'explicit_wildcard_static',
      reexports: false,
      importAliases: false,
      extends: true,
      implements: true,
      typeUse: 'declared_types',
      staticTyping: 'declared_types',
    }),
    unsupported: Object.freeze(['re_exports', 'import_aliases', 'runtime_dispatch', 'annotation_processing']),
  }),
  python: Object.freeze({
    language: 'python',
    extensions: Object.freeze(['.py']),
    declarations: Object.freeze(['class', 'method', 'function', 'field', 'variable', 'parameter']),
    scopes: Object.freeze(['module', 'class', 'method', 'function']),
    referenceRoles: Object.freeze(['call', 'read', 'write', 'import', 'extends', 'type_use']),
    relations: Object.freeze({
      imports: 'absolute_relative_from_wildcard',
      reexports: true,
      importAliases: true,
      extends: true,
      implements: false,
      typeUse: 'type_annotations',
      staticTyping: 'annotations_and_constructor_hint',
    }),
    unsupported: Object.freeze(['interfaces', 'mro_resolution', 'runtime_inference']),
  }),
});

const DEFAULT_CAPABILITY = Object.freeze({
  language: 'unsupported',
  extensions: Object.freeze([]),
  declarations: Object.freeze([]),
  scopes: Object.freeze([]),
  referenceRoles: Object.freeze([]),
  relations: Object.freeze({}),
  unsupported: Object.freeze(['language_not_supported']),
});

/**
 * 读取指定语言的能力表，未接入语言返回统一的空能力表。
 * 输入：语言 ID；输出：能力表对象。
 */
function getLanguageCapabilities(language) {
  return CAPABILITIES[language] || { ...DEFAULT_CAPABILITY, language: language || 'unsupported' };
}

/**
 * 判断语言是否声明支持某引用角色。
 * 输入：语言 ID 与引用角色；输出：布尔值。
 */
function supportsReferenceRole(language, role) {
  return getLanguageCapabilities(language).referenceRoles.includes(role);
}

/**
 * 判断语言是否声明支持某声明符号种类。
 * 输入：语言 ID 与符号种类；输出：布尔值。
 */
function supportsDeclarationKind(language, kind) {
  return getLanguageCapabilities(language).declarations.includes(kind);
}

/**
 * 判断语言关系能力是否启用；false/空值表示未支持。
 * 输入：语言 ID 与关系名；输出：布尔值或能力说明字符串。
 */
function getRelationCapability(language, relation) {
  const relations = getLanguageCapabilities(language).relations;
  return relations ? relations[relation] : undefined;
}

/**
 * 列出能力表中显式标注为未支持的能力项。
 * 输入：语言 ID；输出：能力项名称数组。
 */
function getUnsupportedCapabilities(language) {
  return [...getLanguageCapabilities(language).unsupported];
}

/**
 * 列出能力表覆盖的全部语言 ID。
 * 输入：无；输出：语言 ID 数组。
 */
function supportedCapabilityLanguages() {
  return Object.keys(CAPABILITIES);
}

module.exports = {
  CAPABILITIES,
  getLanguageCapabilities,
  supportsReferenceRole,
  supportsDeclarationKind,
  getRelationCapability,
  getUnsupportedCapabilities,
  supportedCapabilityLanguages,
};
