// 创建时间：2026-12-18
// 创建者：pj
// 作用：从分支范围构建逐文件 Diff、hunk 列表、预算裁剪结果与工作区指纹。

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { GitClient } from './git-client';
import { resolveInsideRoot } from '../safety/path-guard';

export interface DiffHunk {
  oldStart: number;
  oldLines: number;
  newStart: number;
  newLines: number;
  lines: string[];
  addedLines: string[];
  deletedLines: string[];
}

export interface DiffFile {
  repoRoot: string;
  repoName: string;
  path: string;
  oldPath?: string;
  status: 'A' | 'M' | 'D' | 'R' | 'C' | '?';
  diffText: string;
  hunks: DiffHunk[];
  addedLines: number;
  deletedLines: number;
  truncated: boolean;
  untracked?: boolean;
}

export interface DiffBuildResult {
  files: DiffFile[];
  included: string[];
  excluded: Array<{ path: string; reason: string }>;
  truncatedFiles: string[];
  totalChars: number;
  worktreeFingerprint: string;
}

const MAX_FILES = 80;
const MAX_FILE_CHARS = 16_000;
const MAX_TOTAL_CHARS = 180_000;
const LOCK_FILES = new Set([
  'package-lock.json',
  'yarn.lock',
  'pnpm-lock.yaml',
  'npm-shrinkwrap.json',
  'cargo.lock',
  'poetry.lock',
  'composer.lock',
  'gemfile.lock',
]);
const IGNORED_DIRS = new Set([
  '.git',
  'node_modules',
  'dist',
  'build',
  'target',
  '.next',
  'out',
  'coverage',
  'vendor',
  '.cache',
  'assets/tree-sitter',
]);
const BINARY_EXTENSIONS = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.icns', '.bmp',
  '.pdf', '.zip', '.gz', '.tgz', '.7z', '.dmg', '.exe', '.dll', '.so', '.dylib',
  '.woff', '.woff2', '.ttf', '.eot', '.mp3', '.mp4', '.mov', '.wasm', '.node',
]);

// 输入仓库范围、是否包含未提交/未跟踪文件及取消信号，返回预算裁剪后的 Diff 文件列表与指纹。
export async function buildBranchDiff(
  scope: WhyWeaveIntent.BranchScope,
  options: { includeUncommitted?: boolean; includeUntracked?: boolean; signal?: AbortSignal } = {},
): Promise<DiffBuildResult> {
  const includeUncommitted = Boolean(options.includeUncommitted);
  const includeUntracked = Boolean(options.includeUntracked);
  const files: DiffFile[] = [];
  const included: string[] = [];
  const excluded: Array<{ path: string; reason: string }> = [];
  const truncatedFiles: string[] = [];
  const fingerprintParts: string[] = [];
  let totalChars = 0;
  let fileCount = 0;
  for (const repo of scope.repositories) {
    if (repo.state !== 'ready' && repo.state !== 'no_changes') continue;
    if (!repo.headSha || !repo.mergeBase) continue;
    const git = new GitClient(repo.root);
    const changed = await collectChanges(repo, git, includeUncommitted, includeUntracked, options.signal);
    for (const entry of changed.changes) {
      if (isIgnoredPath(entry.path)) {
        excluded.push({ path: `${repo.name}/${entry.path}`, reason: 'ignore_rule' });
        continue;
      }
      if (fileCount >= MAX_FILES) {
        excluded.push({ path: `${repo.name}/${entry.path}`, reason: 'file_budget' });
        continue;
      }
      const built = await buildFileDiff(repo, git, entry, includeUncommitted, includeUntracked, options.signal);
      if (!built) {
        excluded.push({ path: `${repo.name}/${entry.path}`, reason: 'binary_or_empty' });
        continue;
      }
      const remaining = MAX_TOTAL_CHARS - totalChars;
      if (remaining <= 0) {
        excluded.push({ path: `${repo.name}/${entry.path}`, reason: 'total_budget' });
        continue;
      }
      let diffText = built.diffText;
      let truncated = false;
      if (diffText.length > MAX_FILE_CHARS || diffText.length > remaining) {
        diffText = diffText.slice(0, Math.min(MAX_FILE_CHARS, remaining));
        truncated = true;
        truncatedFiles.push(`${repo.name}/${entry.path}`);
      }
      const parsed = parseUnifiedDiff(diffText);
      const diffFile: DiffFile = {
        ...built,
        diffText,
        hunks: parsed.hunks,
        addedLines: parsed.addedLines,
        deletedLines: parsed.deletedLines,
        truncated,
      };
      files.push(diffFile);
      included.push(`${repo.name}/${entry.path}`);
      totalChars += diffText.length;
      fileCount += 1;
    }
    fingerprintParts.push(await worktreeFingerprintForRepo(repo, git, includeUncommitted, includeUntracked, options.signal));
  }
  const worktreeFingerprint = includeUncommitted || includeUntracked
    ? createHash('sha256').update(fingerprintParts.join('\n')).digest('hex')
    : '';
  return {
    files,
    included,
    excluded,
    truncatedFiles,
    totalChars,
    worktreeFingerprint,
  };
}

interface ChangeEntry {
  path: string;
  oldPath?: string;
  status: DiffFile['status'];
  untracked?: boolean;
}

interface RepoChanges {
  changes: ChangeEntry[];
}

// 输入仓库范围与 Git 客户端，收集已提交、未提交与未跟踪文件变更并合并同一路径的状态。
async function collectChanges(
  repo: WhyWeaveIntent.ScopeRepository,
  git: GitClient,
  includeUncommitted: boolean,
  includeUntracked: boolean,
  signal?: AbortSignal,
): Promise<RepoChanges> {
  const map = new Map<string, ChangeEntry>();
  if (repo.mergeBase && repo.headSha) {
    const result = await git.exec(['diff', '--name-status', '-z', '--find-renames', repo.mergeBase, repo.headSha, '--'], {
      allowFailure: true,
      signal,
    });
    if (result.exitCode === 0) {
      for (const entry of parseNameStatusZ(result.stdout)) map.set(entry.path, entry);
    }
  }
  if (includeUncommitted) {
    const result = await git.exec(['diff', '--name-status', '-z', '--find-renames', 'HEAD', '--'], {
      allowFailure: true,
      signal,
    });
    if (result.exitCode === 0) {
      for (const entry of parseNameStatusZ(result.stdout)) {
        const existing = map.get(entry.path);
        map.set(entry.path, existing ? { ...existing, status: existing.status } : entry);
      }
    }
  }
  if (includeUntracked) {
    const result = await git.exec(['ls-files', '--others', '--exclude-standard', '-z'], {
      allowFailure: true,
      signal,
    });
    if (result.exitCode === 0) {
      for (const filePath of result.stdout.split('\0').filter(Boolean)) {
        if (!map.has(filePath)) map.set(filePath, { path: filePath, status: '?', untracked: true });
      }
    }
  }
  return { changes: Array.from(map.values()).sort((a, b) => a.path.localeCompare(b.path)) };
}

// 输入 name-status -z 输出，解析为带重命名旧路径的变更条目列表。
export function parseNameStatusZ(output: string): ChangeEntry[] {
  const tokens = output.split('\0').filter((token) => token.length > 0);
  const result: ChangeEntry[] = [];
  for (let i = 0; i < tokens.length;) {
    const rawStatus = tokens[i++] || '';
    if (!rawStatus) break;
    const letter = rawStatus[0] as DiffFile['status'];
    if (letter === 'R' || letter === 'C') {
      const oldPath = tokens[i++];
      const newPath = tokens[i++];
      if (oldPath && newPath) result.push({ path: newPath, oldPath, status: letter });
    } else {
      const pathValue = tokens[i++];
      if (pathValue) result.push({ path: pathValue, status: letter });
    }
  }
  return result;
}

// 输入仓库、变更条目与选项，生成该文件的组合 Diff 文本；二进制或空内容返回 null。
async function buildFileDiff(
  repo: WhyWeaveIntent.ScopeRepository,
  git: GitClient,
  entry: ChangeEntry,
  includeUncommitted: boolean,
  includeUntracked: boolean,
  signal?: AbortSignal,
): Promise<Omit<DiffFile, 'hunks' | 'addedLines' | 'deletedLines'> | null> {
  const segments: string[] = [];
  let status = entry.status;
  let untracked = entry.untracked;
  if (!untracked && repo.mergeBase && repo.headSha) {
    const committed = await git.exec(
      ['diff', '--no-color', '--no-ext-diff', '--unified=3', repo.mergeBase, repo.headSha, '--', entry.path],
      { allowFailure: true, signal },
    );
    if (committed.exitCode === 0) segments.push(committed.stdout);
  }
  if (includeUncommitted && !untracked) {
    const working = await git.exec(
      ['diff', '--no-color', '--no-ext-diff', '--unified=3', 'HEAD', '--', entry.path],
      { allowFailure: true, signal },
    );
    if (working.exitCode === 0 && working.stdout.trim()) segments.push(working.stdout);
  }
  if (includeUntracked && untracked) {
    const safePath = resolveInsideRoot(repo.root, entry.path);
    try {
      const data = await fs.promises.readFile(safePath);
      if (isBinaryBuffer(data)) return null;
      const content = data.toString('utf8');
      const lines = content.split(/\r?\n/);
      if (content.length === 0) return null;
      const body = lines.map((line) => `+${line}`).join('\n');
      segments.push(`diff --git a/${entry.path} b/${entry.path}\nnew file mode 100644\n--- /dev/null\n+++ b/${entry.path}\n@@ -0,0 +1,${lines.length} @@\n${body}\n`);
      status = '?';
      untracked = true;
    } catch {
      return null;
    }
  }
  const diffText = segments.join('\n').trim();
  if (!diffText || diffText.includes('Binary files ')) return null;
  return {
    repoRoot: repo.root,
    repoName: repo.name,
    path: entry.path,
    oldPath: entry.oldPath,
    status,
    diffText,
    truncated: false,
    untracked,
  };
}

// 输入统一 Diff 文本，解析 hunk 范围与新增/删除行；返回 hunks 与行数统计。
export function parseUnifiedDiff(diffText: string): { hunks: DiffHunk[]; addedLines: number; deletedLines: number } {
  const hunks: DiffHunk[] = [];
  let current: DiffHunk | null = null;
  let addedLines = 0;
  let deletedLines = 0;
  for (const line of diffText.split(/\r?\n/)) {
    const match = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(line);
    if (match) {
      current = {
        oldStart: Number(match[1]),
        oldLines: match[2] === undefined ? 1 : Number(match[2]),
        newStart: Number(match[3]),
        newLines: match[4] === undefined ? 1 : Number(match[4]),
        lines: [],
        addedLines: [],
        deletedLines: [],
      };
      hunks.push(current);
      continue;
    }
    if (!current) continue;
    if (line.startsWith('+') && !line.startsWith('+++')) {
      const value = line.slice(1);
      current.addedLines.push(value);
      current.lines.push(line);
      addedLines += 1;
    } else if (line.startsWith('-') && !line.startsWith('---')) {
      const value = line.slice(1);
      current.deletedLines.push(value);
      current.lines.push(line);
      deletedLines += 1;
    } else if (line.startsWith(' ')) {
      current.lines.push(line);
    }
  }
  return { hunks, addedLines, deletedLines };
}

// 输入路径，判断其是否命中锁文件、生成目录或二进制扩展名忽略规则。
export function isIgnoredPath(filePath: string): boolean {
  const normalized = filePath.split(path.sep).join('/');
  const segments = normalized.split('/');
  const base = (segments[segments.length - 1] || '').toLowerCase();
  if (LOCK_FILES.has(base)) return true;
  if (segments.some((segment) => IGNORED_DIRS.has(segment))) return true;
  if (normalized.includes('assets/tree-sitter/')) return true;
  const ext = path.extname(base);
  return BINARY_EXTENSIONS.has(ext);
}

// 输入文件原始内容，检查是否包含 NUL 字节以判定二进制文件。
function isBinaryBuffer(data: Buffer): boolean {
  const limit = Math.min(data.length, 8000);
  for (let i = 0; i < limit; i += 1) {
    if (data[i] === 0) return true;
  }
  return false;
}

// 输入仓库与选项，计算包含 status、diff 摘要和未跟踪文件哈希的工作区指纹。
async function worktreeFingerprintForRepo(
  repo: WhyWeaveIntent.ScopeRepository,
  git: GitClient,
  includeUncommitted: boolean,
  includeUntracked: boolean,
  signal?: AbortSignal,
): Promise<string> {
  const hash = createHash('sha256');
  hash.update(repo.root);
  if (includeUncommitted || includeUntracked) {
    const status = await git.exec(['status', '--porcelain=v1', '-z'], { allowFailure: true, signal });
    hash.update(status.stdout);
  }
  if (includeUncommitted) {
    const diff = await git.exec(['diff', 'HEAD', '--binary'], { allowFailure: true, signal, maxBuffer: 64 * 1024 * 1024 });
    hash.update(diff.stdout);
  }
  if (includeUntracked) {
    const list = await git.exec(['ls-files', '--others', '--exclude-standard', '-z'], { allowFailure: true, signal });
    for (const filePath of list.stdout.split('\0').filter(Boolean).sort()) {
      hash.update(filePath);
      try {
        const data = await fs.promises.readFile(resolveInsideRoot(repo.root, filePath));
        hash.update(createHash('sha256').update(data).digest('hex'));
      } catch {
        hash.update('missing');
      }
    }
  }
  return hash.digest('hex');
}
