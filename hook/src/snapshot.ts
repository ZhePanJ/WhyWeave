import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { lstat, mkdir, open, readFile, realpath, rename, rm } from 'node:fs/promises';
import path from 'node:path';
import { sha256, writeBufferAtomic, writeJsonAtomic } from './atomic';
import type {
  CaptureState,
  ExcludedFileRecord,
  NormalizedInput,
  SnapshotManifest,
} from './types';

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

interface RepositoryInfo {
  root: string | null;
  remoteIdentity: string | null;
  branch: string | null;
  headSha: string | null;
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
  return { root, remoteIdentity, branch, headSha };
}

export function inspectRepository(cwd: string): RepositoryInfo {
  return readRepositoryInfo(path.resolve(cwd));
}

function runGit(cwd: string, args: string[]): Buffer {
  return execFileSync('git', ['-C', cwd, ...args], {
    timeout: GIT_TIMEOUT_MS,
    maxBuffer: MAX_GIT_OUTPUT_BYTES,
    windowsHide: true,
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

function excludedReason(relativePath: string, capturePath: string | null): string | null {
  const normalized = relativePath.replaceAll('\\', '/').replace(/^\.\//, '');
  if (isWithin(normalized, capturePath)) return 'WhyWeave capture directory';
  const parts = normalized.split('/');
  if (parts.some((part) => EXCLUDED_DIRECTORIES.has(part))) return 'generated or dependency directory';
  if (/(^|\/)\.env(?:\.|$)/i.test(normalized)) return 'environment file may contain secrets';
  if (/(^|\/)(?:id_rsa|id_ed25519|credentials?|secrets?)(?:\.|-|$)/i.test(normalized)) {
    return 'file name suggests credentials or secrets';
  }
  if (/\.(?:pem|key|p12|pfx|keystore|kdbx)$/i.test(normalized)) return 'key or certificate file';
  if (BINARY_EXTENSIONS.has(path.extname(normalized).toLowerCase())) return 'binary file';
  return null;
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
      excluded.push({ path: relativePath, reason: 'unsafe repository-relative path' });
      continue;
    }
    const reason = excludedReason(relativePath, capturePath);
    if (reason) {
      excluded.push({ path: relativePath, reason });
      continue;
    }

    const absolutePath = path.join(root, relativePath);
    try {
      const metadata = await lstat(absolutePath);
      if (!metadata.isFile() || metadata.isSymbolicLink()) {
        excluded.push({ path: relativePath, reason: 'not a regular file' });
        continue;
      }
      if (metadata.size > MAX_FILE_BYTES) {
        excluded.push({ path: relativePath, reason: `file exceeds ${MAX_FILE_BYTES} byte limit` });
        continue;
      }
      if (totalBytes + metadata.size > MAX_UNTRACKED_TOTAL_BYTES) {
        excluded.push({ path: relativePath, reason: `snapshot exceeds ${MAX_UNTRACKED_TOTAL_BYTES} byte total limit` });
        continue;
      }

      const bytes = await readFile(absolutePath);
      if (bytes.includes(0)) {
        excluded.push({ path: relativePath, reason: 'binary file content' });
        continue;
      }
      const storagePath = path.posix.join('untracked', relativePath.replaceAll('\\', '/'));
      files.push({ sourcePath: relativePath, storagePath, bytes });
      totalBytes += bytes.byteLength;
    } catch {
      warnings.push('An untracked file could not be read.');
    }
  }

  return { files, warnings };
}

function createSnapshotManifest(
  input: NormalizedInput,
  snapshotId: string,
  eventId: string,
  capturedAt: string,
  repository: RepositoryInfo,
  gitStatus: string[],
  patch: Buffer | null,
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
    capture_point: input.hookEvent === 'SessionStart' ? 'session_start' : 'stop',
    repository: {
      root: repository.root,
      repository_id: null,
      remote_identity: repository.remoteIdentity,
      branch: repository.branch,
      head_sha: repository.headSha,
    },
    git_status: gitStatus,
    tracked_patch: patch === null ? null : {
      path: 'tracked.patch',
      sha256: sha256(patch),
      bytes: patch.byteLength,
    },
    untracked_files: untracked.map((file) => ({
      source_path: file.sourcePath,
      path: file.storagePath,
      sha256: sha256(file.bytes),
      bytes: file.bytes.byteLength,
    })),
    excluded_files: excluded,
    capture_state: captureState,
    warnings,
  };
}

export async function captureSnapshot(
  captureV1Directory: string,
  input: NormalizedInput,
  eventId: string,
  capturedAt: string,
): Promise<SnapshotResult> {
  const snapshotId = randomUUID();
  const warnings: string[] = [];
  const excluded: ExcludedFileRecord[] = [];
  let captureState: CaptureState = 'complete';
  let repository: RepositoryInfo = { root: null, remoteIdentity: null, branch: null, headSha: null };
  let gitStatus: string[] = [];
  let patch: Buffer | null = null;
  let untracked: CapturedUntracked[] = [];
  let capturePath: string | null = null;

  if (!input.cwd) {
    warnings.push('Hook event did not include a working directory.');
    captureState = 'failed';
  } else {
    try {
      const cwd = path.resolve(input.cwd);
      repository = readRepositoryInfo(cwd);
      const root = repository.root!;
      const headSha = repository.headSha;
      const resolvedCaptureDirectory = await realpath(captureV1Directory).catch(() => path.resolve(captureV1Directory));
      const captureRelativePath = path.relative(root, resolvedCaptureDirectory);
      if (captureRelativePath === '' || (!path.isAbsolute(captureRelativePath)
        && captureRelativePath !== '..' && !captureRelativePath.startsWith(`..${path.sep}`))) {
        capturePath = captureRelativePath || '.';
      }
      gitStatus = nulSeparated(runGit(root, ['status', '--porcelain=v1', '-z', '--untracked-files=all']));

      const changedPaths = await collectTrackedPaths(root, headSha);
      const allowedPaths: string[] = [];
      if (changedPaths.length > MAX_CHANGED_FILES) {
        warnings.push(`Only the first ${MAX_CHANGED_FILES} changed tracked files were considered.`);
        captureState = 'partial';
      }
      for (const relativePath of changedPaths.slice(0, MAX_CHANGED_FILES)) {
        if (!isSafeRelativePath(relativePath)) {
          excluded.push({ path: relativePath, reason: 'unsafe repository-relative path' });
          captureState = 'partial';
          continue;
        }
        const reason = excludedReason(relativePath, capturePath);
        if (reason) {
          excluded.push({ path: relativePath, reason });
          captureState = 'partial';
          continue;
        }
        const size = await readTrackedFileSize(root, relativePath, headSha);
        if (size !== null && size > MAX_FILE_BYTES) {
          excluded.push({ path: relativePath, reason: `file exceeds ${MAX_FILE_BYTES} byte limit` });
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
              if (bytesRead < prefix.byteLength) prefix.fill(0, bytesRead);
            }
            if (prefix.includes(0)) {
              excluded.push({ path: relativePath, reason: 'binary file content' });
              captureState = 'partial';
              continue;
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
      }

      const untrackedResult = await collectUntracked(root, excluded, capturePath);
      untracked = untrackedResult.files;
      if (untrackedResult.warnings.length > 0) captureState = 'partial';
      warnings.push(...untrackedResult.warnings);
      if (excluded.length > 0) captureState = 'partial';
    } catch {
      warnings.push('Git repository information or snapshot data could not be captured.');
      captureState = 'failed';
      repository = { root: null, remoteIdentity: null, branch: null, headSha: null };
      gitStatus = [];
      patch = null;
      untracked = [];
    }
  }

  const snapshotsDirectory = path.join(captureV1Directory, 'snapshots');
  const stagingDirectory = path.join(snapshotsDirectory, `.${snapshotId}.tmp`);
  const finalDirectory = path.join(snapshotsDirectory, snapshotId);
  try {
    await mkdir(snapshotsDirectory, { recursive: true, mode: 0o700 });
    await mkdir(stagingDirectory, { recursive: false });
    if (patch !== null) {
      await writeBufferAtomic(path.join(stagingDirectory, 'tracked.patch'), patch);
    }
    for (const file of untracked) {
      const outputPath = path.join(stagingDirectory, ...file.storagePath.split('/'));
      await writeBufferAtomic(outputPath, file.bytes);
    }
    const manifest = createSnapshotManifest(
      input,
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
    return {
      snapshotId: null,
      repository,
      captureState: 'failed',
      warnings: ['Snapshot files could not be written.'],
    };
  }
}
