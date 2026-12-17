// 2026-12-16 pj 创建：仓库默认排除项与 .gitignore 合并忽略规则
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_EXCLUDED_DIRS = new Set([
  '.git',
  'node_modules',
  'dist',
  'build',
  'coverage',
  'target',
  'vendor',
  '__pycache__',
  '.venv',
  'venv',
  '.idea',
  '.vscode',
]);

/**
 * 将 gitignore 的通配模式转换为正则片段。
 * 输入：模式文本；输出：不含锚点的正则片段字符串。
 */
function globToRegexSource(pattern) {
  let source = '';
  for (let index = 0; index < pattern.length; index += 1) {
    const char = pattern[index];
    if (char === '*') {
      if (pattern[index + 1] === '*') {
        source += '.*';
        index += 1;
      } else {
        source += '[^/]*';
      }
    } else if (char === '?') {
      source += '[^/]';
    } else if ('\\^$.|+()[]{}'.includes(char)) {
      source += `\\${char}`;
    } else {
      source += char;
    }
  }
  return source;
}

/**
 * 解析单行 gitignore 规则为结构化对象。
 * 输入：规则行与基准目录；输出：规则对象或 null。
 */
function parseIgnoreLine(rawLine, baseDir = '') {
  let line = rawLine.replace(/\r$/, '').trim();
  if (!line || line.startsWith('#')) {
    return null;
  }
  let negated = false;
  if (line.startsWith('!')) {
    negated = true;
    line = line.slice(1);
  } else if (line.startsWith('\\#') || line.startsWith('\\!')) {
    line = line.slice(1);
  }
  if (!line) {
    return null;
  }
  const directoryOnly = line.endsWith('/');
  if (directoryOnly) {
    line = line.replace(/\/+$/, '');
  }
  const anchored = line.startsWith('/');
  if (anchored) {
    line = line.slice(1);
  }
  if (!line) {
    return null;
  }
  const hasSlash = line.includes('/');
  const regex = new RegExp(`^${globToRegexSource(line)}$`);
  return {
    raw: rawLine,
    negated,
    directoryOnly,
    anchored: anchored || hasSlash,
    hasSlash,
    baseDir: baseDir ? baseDir.replace(/\\/g, '/').replace(/\/+$/, '') : '',
    regex,
  };
}

/**
 * 解析完整 .gitignore 文本为规则列表。
 * 输入：文件内容与基准目录；输出：规则数组。
 */
function parseGitignore(content, baseDir = '') {
  const rules = [];
  for (const line of String(content || '').split('\n')) {
    const rule = parseIgnoreLine(line, baseDir);
    if (rule) {
      rules.push(rule);
    }
  }
  return rules;
}

/**
 * 判断单个忽略规则是否命中相对路径（含目录前缀）。
 * 输入：规则、相对仓库路径与是否目录；输出：布尔值。
 */
function ruleMatches(rule, relativePath, isDir) {
  const normalized = relativePath.replace(/\\/g, '/').replace(/^\/+/, '');
  let target = normalized;
  if (rule.baseDir) {
    if (target !== rule.baseDir && !target.startsWith(`${rule.baseDir}/`)) {
      return false;
    }
    target = target.slice(rule.baseDir.length).replace(/^\/+/, '');
  }
  const segments = target.split('/').filter(Boolean);
  if (segments.length === 0) {
    return false;
  }
  if (!rule.anchored) {
    const limit = rule.directoryOnly && !isDir ? segments.length - 1 : segments.length;
    for (let index = 0; index < limit; index += 1) {
      if (rule.regex.test(segments[index])) {
        return true;
      }
    }
    return false;
  }
  const full = segments.join('/');
  if (rule.regex.test(full)) {
    return rule.directoryOnly ? isDir || true : true;
  }
  for (let index = 1; index < segments.length; index += 1) {
    const prefix = segments.slice(0, index).join('/');
    if (rule.regex.test(prefix)) {
      return true;
    }
  }
  return false;
}

/**
 * 判断路径是否属于默认排除目录或命中 .gitignore 规则。
 * 输入：相对路径、是否目录、gitignore 规则列表；输出：是否忽略。
 */
function isPathIgnored(relativePath, isDir, rules) {
  const normalized = relativePath.replace(/\\/g, '/').replace(/^\/+/, '');
  const segments = normalized.split('/').filter(Boolean);
  if (segments.length === 0) {
    return false;
  }
  for (let index = 0; index < segments.length; index += 1) {
    if (DEFAULT_EXCLUDED_DIRS.has(segments[index])) {
      return true;
    }
  }
  let ignored = false;
  for (const rule of rules) {
    if (ruleMatches(rule, normalized, isDir)) {
      ignored = !rule.negated;
    }
  }
  return ignored;
}

/**
 * 从仓库根目录创建忽略判断器；读取根 .gitignore（不存在时只用默认排除）。
 * 输入：仓库根目录与可选规则覆盖；输出：{ shouldIgnore, addNestedGitignore }。
 */
function createIgnoreMatcher({ rootDir, gitignoreContent = null } = {}) {
  let rules = [];
  if (typeof gitignoreContent === 'string') {
    rules = parseGitignore(gitignoreContent);
  } else if (rootDir) {
    const ignorePath = path.join(rootDir, '.gitignore');
    try {
      rules = parseGitignore(fs.readFileSync(ignorePath, 'utf8'));
    } catch (error) {
      if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') {
        throw error;
      }
    }
  }
  return {
    rules,
    shouldIgnore(relativePath, isDir = false) {
      return isPathIgnored(relativePath, isDir, rules);
    },
    addNestedGitignore(baseDir, content) {
      rules = rules.concat(parseGitignore(content, baseDir));
    },
  };
}

module.exports = {
  DEFAULT_EXCLUDED_DIRS,
  globToRegexSource,
  parseIgnoreLine,
  parseGitignore,
  ruleMatches,
  isPathIgnored,
  createIgnoreMatcher,
};
