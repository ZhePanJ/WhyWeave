// 创建时间：2026-12-18
// 创建者：pj
// 作用：提供仓库与资料目录内的安全路径解析，阻止绝对路径、路径穿越和符号链接越界。

import fs from 'node:fs';
import path from 'node:path';

export class PathGuardError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PathGuardError';
  }
}

// 输入根目录和相对路径，校验其位于根目录内并返回规范化绝对路径；非法路径抛出 PathGuardError。
export function resolveInsideRoot(root: string, relativePath: string): string {
  if (typeof relativePath !== 'string' || !relativePath.trim() || relativePath.includes('\0')) {
    throw new PathGuardError('路径无效。');
  }
  if (path.isAbsolute(relativePath)) {
    throw new PathGuardError('不允许使用绝对路径。');
  }
  const normalizedRoot = path.resolve(root);
  const resolved = path.resolve(normalizedRoot, relativePath);
  if (!isPathInside(normalizedRoot, resolved)) {
    throw new PathGuardError('路径超出允许目录。');
  }
  return resolved;
}

// 输入根目录与已存在的目标路径，结合 realpath 校验符号链接不会逃逸根目录；目标不存在时抛出 PathGuardError。
export async function resolveExistingInsideRoot(root: string, relativePath: string): Promise<string> {
  const candidate = resolveInsideRoot(root, relativePath);
  const realRoot = await fs.promises.realpath(root);
  const realCandidate = await fs.promises.realpath(candidate);
  if (!isPathInside(realRoot, realCandidate)) {
    throw new PathGuardError('路径超出允许目录。');
  }
  return realCandidate;
}

// 输入根目录与候选绝对路径，返回候选是否位于根目录内（含根目录本身）。
export function isPathInside(root: string, candidate: string): boolean {
  const rootResolved = path.resolve(root);
  const candidateResolved = path.resolve(candidate);
  const relative = path.relative(rootResolved, candidateResolved);
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
}

// 输入任意路径片段，返回替换控制字符后的仓库相对 POSIX 路径，用于跨平台匹配和展示。
export function toPosixRelative(root: string, absolutePath: string): string {
  const rel = path.relative(root, absolutePath);
  if (path.isAbsolute(rel) || rel.split(path.sep).includes('..')) {
    throw new PathGuardError('路径超出仓库范围。');
  }
  return rel.split(path.sep).join('/');
}
