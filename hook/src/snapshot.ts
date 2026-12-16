import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import type { Stats } from 'node:fs';
import { lstat, mkdir, open, readFile, realpath, rename, rm } from 'node:fs/promises';
import path from 'node:path';
import { sha256, writeBufferAtomic, writeJsonAtomic } from './atomic';
import { writeDiagnostic } from './diagnostics';
import type {
  CaptureState,
  ExcludedFileRecord,
  ExcludedReason,
  GitStatusEntry,
  NormalizedInput,
  RepositoryInfo,
  SnapshotManifest,
} from './types';

const MAX_WORKSPACE_DIRECTORIES = 32;
const MAX_FILE_BYTES = 2 * 1024 * 1024;
const MAX_UNTRACKED_TOTAL_BYTES = 10 * 1024 * 1024;
const MAX_CHANGED_FILES = 2000;
const MAX_GIT_OUTPUT_BYTES = 40 * 1024 * 1024;
const GIT_TIMEOUT_MS = 5000;

const EXCLUDED_DIRECTORIES = new Set([
  '.git',
  'node_modules',
  'vendor',
  'dist',
  'build',
  'coverage',
  '.next',
  '.turbo',
]);

const BINARY_EXTENSIONS = new Set([
  '.7z', '.a', '.avi', '.bin', '.bmp', '.class', '.dmg', '.dll', '.exe', '.gif', '.gz',
  '.ico', '.jar', '.jpeg', '.jpg', '.mp3', '.mp4', '.o', '.otf', '.pdf', '.png', '.so',
  '.sqlite', '.tar', '.ttf', '.wasm', '.webm', '.woff', '.woff2', '.zip',
]);

const EXAMPLE_ENV_SUFFIXES = new Set(['example', 'sample', 'template', 'dist', 'default']);

export interface WorkspaceRepositories {
  directories: string[];
  repositories: RepositoryInfo[];
  warnings: string[];
}

export interface WorkspaceInspection extends WorkspaceRepositories {
  captureState: CaptureState;
}

export interface WorkspaceSnapshotResult extends WorkspaceRepositories {
  snapshotIds: string[];
  captureState: CaptureState;
}

interface SnapshotResult {
  snapshotId: string | null;
  repository: RepositoryInfo;
  captureState: CaptureState;
  warnings: string[];
}

interface CapturedUntracked {
  sourcePath: string;
  storagePath: string;
  bytes: Buffer;
}

// Resolves Git metadata for one directory; throws when it is not inside a repository.
function readRepositoryInfo(cwd: string): RepositoryInfo {
  const root = outputText(runGit(cwd, ['rev-parse', '--show-toplevel']));
  const headSha = (() => {
    try {
      return outputText(runGit(root, ['rev-parse', '--verify', 'HEAD'])) || null;
    } catch {
      return null;
    }
  })();
  const branch = (() => {
    try {
      return outputText(runGit(root, ['symbolic-ref', '--quiet', '--short', 'HEAD'])) || null;
    } catch {
      return null;
    }
  })();
  const remoteIdentity = (() => {
    try {
      return sanitizeRemote(outputText(runGit(root, ['config', '--get', 'remote.origin.url'])));
    } catch {
      return null;
    }
  })();
  return {
    root,
    repository_id: null,
    remote_identity: remoteIdentity,
    branch,
    head_sha: headSha,
  };
}

// Normalizes the declared workspace directories, keeping the primary cwd first, and
// resolves each unique Git repository root without reading file contents.
export function resolveWorkspaceRepositories(input: NormalizedInput): WorkspaceRepositories {
  const warnings: string[] = [];
  const directories = normalizeWorkspaceDirectories(input);
  const considered = directories.slice(0, MAX_WORKSPACE_DIRECTORIES);
  if (directories.length > considered.length) {
    warnings.push(`Only the first ${MAX_WORKSPACE_DIRECTORIES} workspace directories were considered.`);
  }

  const repositories: RepositoryInfo[] = [];
  const seenRoots = new Set<string>();
  let missingDirectories = 0;
  for (const directory of considered) {
    let repository: RepositoryInfo;
    try {
      repository = readRepositoryInfo(directory);
    } catch {
      missingDirectories += 1;
      continue;
    }
    if (!repository.root) {
      missingDirectories += 1;
      continue;
    }
    const rootKey = process.platform === 'win32' ? repository.root.toLowerCase() : repository.root;
    if (seenRoots.has(rootKey)) continue;
    seenRoots.add(rootKey);
    repositories.push(repository);
  }

  if (missingDirectories > 0) {
    warnings.push(missingDirectories === 1
      ? 'A workspace directory is not a Git repository; changes there were not captured.'
      : `${missingDirectories} workspace directories are not Git repositories; changes there were not captured.`);
  }
  return { directories: considered, repositories, warnings };
}

function normalizeWorkspaceDirectories(input: NormalizedInput): string[] {
  const declared = [...input.workspaceDirectories];
  if (input.cwd) declared.unshift(input.cwd);
  const directories: string[] = [];
  for (const directory of declared) {
    const resolved = path.resolve(directory);
    if (!directories.includes(resolved)) directories.push(resolved);
  }
  return directories;
}

// Inspects repository metadata for non-snapshot events without capturing file contents.
export function inspectWorkspace(input: NormalizedInput): WorkspaceInspection {
  const resolved = resolveWorkspaceRepositories(input);
  const warnings = [...resolved.warnings];
  let captureState: CaptureState = warnings.length > 0 ? 'partial' : 'complete';
  if (resolved.directories.length > 0 && resolved.repositories.length === 0) {
    warnings.push('Git repository metadata is unavailable for this event.');
    captureState = 'partial';
  }
  return { ...resolved, warnings, captureState };
}

function runGit(cwd: string, args: string[]): Buffer {
  return execFileSync('git', ['-C', cwd, ...args], {
    timeout: GIT_TIMEOUT_MS,
    maxBuffer: MAX_GIT_OUTPUT_BYTES,
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' },
  });
}

function outputText(bytes: Buffer): string {
  return bytes.toString('utf8').trim();
}

function nulSeparated(bytes: Buffer): string[] {
  return bytes.toString('utf8').split('\0').filter(Boolean);
}

function sanitizeRemote(remote: string): string | null {
  const value = remote.trim();
  if (!value) return null;

  const scpLike = value.match(/^[^/@:]+@([^:]+):(.+)$/);
  if (scpLike) return `${scpLike[1]}:${scpLike[2]}`;

  try {
    const url = new URL(value);
    url.username = '';
    url.password = '';
    url.search = '';
    url.hash = '';
    return url.toString().replace(/\/$/, '');
  } catch {
    return value.replace(/\/\/[^/@]+@/, '//');
  }
}

function isWithin(relativePath: string, directoryPath: string | null): boolean {
  if (!directoryPath) return false;
  const candidate = path.posix.normalize(relativePath.replaceAll('\\', '/'));
  const directory = path.posix.normalize(directoryPath.replaceAll('\\', '/'));
  return directory === '.' || candidate === directory || candidate.startsWith(`${directory}/`);
}

// 判断是否为应排除的密钥型 .env 文件：排除 .env 及 .env.<环境>，放行 .env.example 等示例模板。
function isSecretEnvFile(fileName: string): boolean {
  const match = /^\.env(?:\.(.+))?$/i.exec(fileName);
  if (!match) return false;
  if (!match[1]) return true;
  const tail = match[1].split('.').at(-1)?.toLowerCase() ?? '';
  return !EXAMPLE_ENV_SUFFIXES.has(tail);
}

function excludedReason(relativePath: string, capturePath: string | null): ExcludedReason | null {
  const normalized = relativePath.replaceAll('\\', '/').replace(/^\.\//, '');
  if (isWithin(normalized, capturePath)) return 'excluded_path';
  const parts = normalized.split('/');
  if (parts.some((part) => EXCLUDED_DIRECTORIES.has(part))) return 'excluded_path';
  if (isSecretEnvFile(parts[parts.length - 1])) return 'secret_pattern';
  if (/(^|\/)(?:id_rsa|id_ed25519|credentials?|secrets?)(?:\.|-|$)/i.test(normalized)) {
    return 'secret_pattern';
  }
  if (/\.(?:pem|key|p12|pfx|keystore|kdbx)$/i.test(normalized)) return 'secret_pattern';
  if (BINARY_EXTENSIONS.has(path.extname(normalized).toLowerCase())) return 'binary';
  return null;
}

function parseGitStatus(bytes: Buffer): GitStatusEntry[] {
  const tokens = nulSeparated(bytes);
  const entries: GitStatusEntry[] = [];
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (token.length < 4) continue;
    const status = token.slice(0, 2);
    let originalPath: string | null = null;
    if ((status[0] === 'R' || status[0] === 'C') && index + 1 < tokens.length) {
      originalPath = tokens[index + 1];
      index += 1;
    }
    entries.push({ status, path: token.slice(3), original_path: originalPath });
  }
  return entries;
}

function isSafeRelativePath(relativePath: string): boolean {
  if (!relativePath || path.isAbsolute(relativePath)) return false;
  const normalized = path.normalize(relativePath);
  return normalized !== '..' && !normalized.startsWith(`..${path.sep}`);
}

async function readTrackedFileSize(root: string, relativePath: string, headSha: string | null): Promise<number | null> {
  try {
    return (await lstat(path.join(root, relativePath))).size;
  } catch {
    if (!headSha) return null;
    try {
      return Number(outputText(runGit(root, ['cat-file', '-s', `${headSha}:${relativePath}`])));
    } catch {
      return null;
    }
  }
}

async function collectTrackedPaths(root: string, headSha: string | null): Promise<string[]> {
  const paths = new Set<string>();
  if (headSha) {
    for (const entry of nulSeparated(runGit(root, ['diff', '--name-only', '-z', headSha, '--']))) paths.add(entry);
  } else {
    for (const entry of nulSeparated(runGit(root, ['diff', '--cached', '--name-only', '-z', '--']))) paths.add(entry);
    for (const entry of nulSeparated(runGit(root, ['diff', '--name-only', '-z', '--']))) paths.add(entry);
  }
  return [...paths];
}

function trackedPatch(root: string, headSha: string | null, paths: string[]): Buffer {
  if (paths.length === 0) return Buffer.alloc(0);
  if (headSha) return runGit(root, ['diff', '--binary', '--no-ext-diff', '--no-textconv', headSha, '--', ...paths]);
  const staged = runGit(root, ['diff', '--binary', '--no-ext-diff', '--no-textconv', '--cached', '--', ...paths]);
  const unstaged = runGit(root, ['diff', '--binary', '--no-ext-diff', '--no-textconv', '--', ...paths]);
  return Buffer.concat([staged, unstaged]);
}

async function collectUntracked(
  root: string,
  excluded: ExcludedFileRecord[],
  capturePath: string | null,
): Promise<{ files: CapturedUntracked[]; warnings: string[] }> {
  const files: CapturedUntracked[] = [];
  const warnings: string[] = [];
  let totalBytes = 0;
  const paths = nulSeparated(runGit(root, ['ls-files', '--others', '--exclude-standard', '-z']));

  for (const relativePath of paths) {
    if (!isSafeRelativePath(relativePath)) {
      excluded.push({ path: relativePath, reason: 'excluded_path', bytes: null });
      continue;
    }

    const absolutePath = path.join(root, relativePath);
    let metadata: Stats | null = null;
    try {
      metadata = await lstat(absolutePath);
    } catch {
      metadata = null;
    }

    const reason = excludedReason(relativePath, capturePath);
    if (reason) {
      excluded.push({ path: relativePath, reason, bytes: metadata?.size ?? null });
      continue;
    }
    if (!metadata) {
      excluded.push({ path: relativePath, reason: 'unreadable', bytes: null });
      warnings.push('An untracked file could not be read.');
      continue;
    }
    if (!metadata.isFile() || metadata.isSymbolicLink()) {
      excluded.push({ path: relativePath, reason: 'excluded_path', bytes: metadata.size });
      continue;
    }
    if (metadata.size > MAX_FILE_BYTES) {
      excluded.push({ path: relativePath, reason: 'size_limit', bytes: metadata.size });
      continue;
    }
    if (totalBytes + metadata.size > MAX_UNTRACKED_TOTAL_BYTES) {
      excluded.push({ path: relativePath, reason: 'size_limit', bytes: metadata.size });
      continue;
    }

    try {
      const bytes = await readFile(absolutePath);
      if (bytes.includes(0)) {
        excluded.push({ path: relativePath, reason: 'binary', bytes: metadata.size });
        continue;
      }
      const storagePath = path.posix.join('untracked', relativePath.replaceAll('\\', '/'));
      files.push({ sourcePath: relativePath, storagePath, bytes });
      totalBytes += bytes.byteLength;
    } catch {
      excluded.push({ path: relativePath, reason: 'unreadable', bytes: metadata.size });
      warnings.push('An untracked file could not be read.');
    }
  }

  return { files, warnings };
}

function createSnapshotManifest(
  snapshotId: string,
  eventId: string,
  capturedAt: string,
  repository: RepositoryInfo,
  gitStatus: GitStatusEntry[],
  patch: Buffer,
  untracked: CapturedUntracked[],
  excluded: ExcludedFileRecord[],
  captureState: CaptureState,
  warnings: string[],
): SnapshotManifest {
  return {
    schema_version: 1,
    snapshot_id: snapshotId,
    event_id: eventId,
    captured_at: capturedAt,
    scope: 'worktree_vs_head',
    repository,
    git_status: gitStatus,
    tracked_patch: {
      path: 'tracked.patch',
      sha256: sha256(patch),
      bytes: patch.byteLength,
    },
    untracked_files: untracked.map((file) => ({
      path: file.sourcePath,
      stored_path: file.storagePath,
      sha256: sha256(file.bytes),
      bytes: file.bytes.byteLength,
    })),
    excluded_files: excluded,
    capture_state: captureState,
    warnings,
  };
}

// Captures one snapshot for a single resolved repository, including tracked diff,
// untracked files, and the capture path exclusion used by the manifest.
async function captureRepositorySnapshot(
  captureV1Directory: string,
  input: NormalizedInput,
  eventId: string,
  capturedAt: string,
  repository: RepositoryInfo,
): Promise<SnapshotResult> {
  const snapshotId = randomUUID();
  const warnings: string[] = [];
  const excluded: ExcludedFileRecord[] = [];
  let captureState: CaptureState = 'complete';
  let gitStatus: GitStatusEntry[] = [];
  let patch: Buffer = Buffer.alloc(0);
  let untracked: CapturedUntracked[] = [];
  let capturePath: string | null = null;

  try {
    const root = repository.root!;
    const headSha = repository.head_sha;
    const resolvedCaptureDirectory = await realpath(captureV1Directory).catch(() => path.resolve(captureV1Directory));
    const captureRelativePath = path.relative(root, resolvedCaptureDirectory);
    if (captureRelativePath === '' || (!path.isAbsolute(captureRelativePath)
      && captureRelativePath !== '..' && !captureRelativePath.startsWith(`..${path.sep}`))) {
      capturePath = captureRelativePath || '.';
    }
    gitStatus = parseGitStatus(runGit(root, ['status', '--porcelain=v1', '-z', '--untracked-files=all']));

    const changedPaths = await collectTrackedPaths(root, headSha);
    const allowedPaths: string[] = [];
    if (changedPaths.length > MAX_CHANGED_FILES) {
      warnings.push(`Only the first ${MAX_CHANGED_FILES} changed tracked files were considered.`);
      captureState = 'partial';
    }
    for (const relativePath of changedPaths.slice(0, MAX_CHANGED_FILES)) {
      if (!isSafeRelativePath(relativePath)) {
        excluded.push({ path: relativePath, reason: 'excluded_path', bytes: null });
        captureState = 'partial';
        continue;
      }
      const size = await readTrackedFileSize(root, relativePath, headSha);
      const reason = excludedReason(relativePath, capturePath);
      if (reason) {
        excluded.push({ path: relativePath, reason, bytes: size });
        captureState = 'partial';
        continue;
      }
      if (size !== null && size > MAX_FILE_BYTES) {
        excluded.push({ path: relativePath, reason: 'size_limit', bytes: size });
        captureState = 'partial';
        continue;
      }
      if (size === null) {
        warnings.push('A changed tracked file size could not be determined.');
        captureState = 'partial';
      }
      try {
        const currentPath = path.join(root, relativePath);
        const currentStat = await lstat(currentPath).catch(() => null);
        if (currentStat?.isFile() && !currentStat.isSymbolicLink() && currentStat.size <= MAX_FILE_BYTES) {
          const prefix = Buffer.alloc(4096);
          const handle = await open(currentPath, 'r').catch(() => null);
          if (handle) {
            const { bytesRead } = await handle.read(prefix, 0, prefix.byteLength, 0).catch(() => ({ bytesRead: 0 }));
            await handle.close().catch(() => undefined);
            if (prefix.subarray(0, bytesRead).includes(0)) {
              excluded.push({ path: relativePath, reason: 'binary', bytes: size });
              captureState = 'partial';
              continue;
            }
          }
        }
      } catch {
        // Deletions and unreadable worktree paths can still be represented by Git.
      }
      allowedPaths.push(relativePath);
    }

    try {
      patch = trackedPatch(root, headSha, allowedPaths);
    } catch {
      warnings.push('Tracked file diff could not be captured.');
      captureState = 'partial';
      await writeDiagnostic(path.dirname(captureV1Directory), {
        severity: 'warning',
        stage: 'git_capture',
        errorCode: 'TRACKED_PATCH_UNAVAILABLE',
        message: 'Tracked file diff could not be captured.',
        client: input.client,
        hookEvent: input.hookEvent,
        sessionId: input.sessionId,
        eventId,
        snapshotId,
        retryable: true,
      }).catch(() => undefined);
    }

    const untrackedResult = await collectUntracked(root, excluded, capturePath);
    untracked = untrackedResult.files;
    if (untrackedResult.warnings.length > 0) captureState = 'partial';
    warnings.push(...untrackedResult.warnings);
    if (excluded.length > 0) captureState = 'partial';
  } catch {
    warnings.push('Git repository information or snapshot data could not be captured.');
    captureState = 'failed';
    gitStatus = [];
    patch = Buffer.alloc(0);
    untracked = [];
    await writeDiagnostic(path.dirname(captureV1Directory), {
      severity: 'error',
      stage: 'git_capture',
      errorCode: 'GIT_CAPTURE_FAILED',
      message: 'Git repository information or snapshot data could not be captured.',
      client: input.client,
      hookEvent: input.hookEvent,
      sessionId: input.sessionId,
      eventId,
      snapshotId: null,
      retryable: true,
    }).catch(() => undefined);
  }

  const snapshotsDirectory = path.join(captureV1Directory, 'snapshots');
  const stagingDirectory = path.join(snapshotsDirectory, `.${snapshotId}.tmp`);
  const finalDirectory = path.join(snapshotsDirectory, snapshotId);
  try {
    await mkdir(snapshotsDirectory, { recursive: true, mode: 0o700 });
    await mkdir(stagingDirectory, { recursive: false });
    await writeBufferAtomic(path.join(stagingDirectory, 'tracked.patch'), patch);
    for (const file of untracked) {
      const outputPath = path.join(stagingDirectory, ...file.storagePath.split('/'));
      await writeBufferAtomic(outputPath, file.bytes);
    }
    const manifest = createSnapshotManifest(
      snapshotId,
      eventId,
      capturedAt,
      repository,
      gitStatus,
      patch,
      untracked,
      excluded,
      captureState,
      warnings,
    );
    await writeJsonAtomic(path.join(stagingDirectory, 'manifest.json'), manifest);
    await rename(stagingDirectory, finalDirectory);
    return { snapshotId, repository, captureState, warnings };
  } catch {
    await rm(stagingDirectory, { recursive: true, force: true }).catch(() => undefined);
    await writeDiagnostic(path.dirname(captureV1Directory), {
      severity: 'error',
      stage: 'write_snapshot',
      errorCode: 'SNAPSHOT_WRITE_FAILED',
      message: 'Snapshot files could not be written.',
      client: input.client,
      hookEvent: input.hookEvent,
      sessionId: input.sessionId,
      eventId,
      snapshotId: null,
      retryable: true,
    }).catch(() => undefined);
    return {
      snapshotId: null,
      repository,
      captureState: 'failed',
      warnings: ['Snapshot files could not be written.'],
    };
  }
}

// Resolves every workspace directory, then captures one independent snapshot per
// unique Git repository and aggregates their ids, warnings, and capture state.
export async function captureWorkspaceSnapshot(
  captureV1Directory: string,
  input: NormalizedInput,
  eventId: string,
  capturedAt: string,
): Promise<WorkspaceSnapshotResult> {
  const resolved = resolveWorkspaceRepositories(input);
  const warnings = [...resolved.warnings];

  if (resolved.directories.length === 0) {
    warnings.push('Hook event did not include a working directory.');
    await writeDiagnostic(path.dirname(captureV1Directory), {
      severity: 'error',
      stage: 'git_capture',
      errorCode: 'CWD_UNAVAILABLE',
      message: 'Hook event did not include a working directory.',
      client: input.client,
      hookEvent: input.hookEvent,
      sessionId: input.sessionId,
      eventId,
      snapshotId: null,
      retryable: false,
    }).catch(() => undefined);
    return { ...resolved, snapshotIds: [], captureState: 'failed', warnings };
  }

  if (resolved.repositories.length === 0) {
    warnings.push('No workspace directory is a Git repository.');
    await writeDiagnostic(path.dirname(captureV1Directory), {
      severity: 'error',
      stage: 'git_capture',
      errorCode: 'GIT_CAPTURE_FAILED',
      message: 'No workspace directory is a Git repository.',
      client: input.client,
      hookEvent: input.hookEvent,
      sessionId: input.sessionId,
      eventId,
      snapshotId: null,
      retryable: true,
    }).catch(() => undefined);
    return { ...resolved, snapshotIds: [], captureState: 'failed', warnings };
  }

  const snapshotIds: string[] = [];
  let succeeded = 0;
  let failed = 0;
  let anyPartial = resolved.warnings.length > 0;
  for (const repository of resolved.repositories) {
    const result = await captureRepositorySnapshot(captureV1Directory, input, eventId, capturedAt, repository);
    if (result.snapshotId) snapshotIds.push(result.snapshotId);
    if (result.captureState === 'failed') failed += 1;
    else succeeded += 1;
    if (result.captureState !== 'complete') anyPartial = true;
    warnings.push(...result.warnings);
  }

  let captureState: CaptureState = 'complete';
  if (failed > 0) captureState = succeeded > 0 ? 'partial' : 'failed';
  else if (anyPartial) captureState = 'partial';
  return { ...resolved, snapshotIds, captureState, warnings };
}
