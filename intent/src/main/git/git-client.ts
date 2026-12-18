// 创建时间：2026-12-18
// 创建者：pj
// 作用：提供基于 execFile 的安全 Git 命令封装、超时/取消控制和统一错误分类。

import { execFile } from 'node:child_process';

export type GitErrorCode =
  | 'GIT_NOT_INSTALLED'
  | 'NOT_GIT_REPOSITORY'
  | 'REF_NOT_FOUND'
  | 'NO_COMMITS'
  | 'MERGE_BASE_FAILED'
  | 'TIMEOUT'
  | 'ABORTED'
  | 'OUTPUT_LIMIT'
  | 'GIT_COMMAND_FAILED';

export class GitError extends Error {
  readonly code: GitErrorCode;
  readonly exitCode: number | null;
  readonly stderr: string;

  constructor(code: GitErrorCode, message: string, exitCode: number | null = null, stderr = '') {
    super(message);
    this.name = 'GitError';
    this.code = code;
    this.exitCode = exitCode;
    this.stderr = stderr;
  }
}

export interface GitExecOptions {
  timeoutMs?: number;
  maxBuffer?: number;
  signal?: AbortSignal;
  allowFailure?: boolean;
  input?: string;
}

export interface GitExecResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

const DEFAULT_TIMEOUT_MS = 30_000;
const DEFAULT_MAX_BUFFER = 32 * 1024 * 1024;

// 输入 Git 参数、目标目录和选项，返回 stdout/stderr/退出码；失败时按超时、取消、输出上限和命令错误分类抛出 GitError。
export function runGit(
  cwd: string,
  args: string[],
  options: GitExecOptions = {},
): Promise<GitExecResult> {
  return new Promise((resolve, reject) => {
    if (options.signal?.aborted) {
      reject(new GitError('ABORTED', 'Git 操作已取消。'));
      return;
    }
    const child = execFile(
      'git',
      ['-C', cwd, ...args],
      {
        windowsHide: true,
        timeout: options.timeoutMs ?? DEFAULT_TIMEOUT_MS,
        maxBuffer: options.maxBuffer ?? DEFAULT_MAX_BUFFER,
        encoding: 'utf8',
        env: { ...process.env, GIT_TERMINAL_PROMPT: '0', LC_ALL: 'C' },
        signal: options.signal,
      },
      (error, stdout, stderr) => {
        if (!error) {
          resolve({ stdout, stderr, exitCode: 0 });
          return;
        }
        const err = error as NodeJS.ErrnoException & { code?: string | number; killed?: boolean; signal?: string | null };
        const safeStderr = typeof stderr === 'string' ? stderr : '';
        if (err.code === 'ENOENT') {
          reject(new GitError('GIT_NOT_INSTALLED', '未找到 git 命令，请先安装 Git。'));
          return;
        }
        if (err.name === 'AbortError' || err.code === 'ABORT_ERR' || options.signal?.aborted) {
          reject(new GitError('ABORTED', 'Git 操作已取消。'));
          return;
        }
        if (err.killed || err.code === 'ETIMEDOUT') {
          reject(new GitError('TIMEOUT', 'Git 操作超时。'));
          return;
        }
        if (err.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER') {
          reject(new GitError('OUTPUT_LIMIT', 'Git 输出超过大小限制。'));
          return;
        }
        const exitCode = typeof err.code === 'number' ? err.code : null;
        if (options.allowFailure) {
          resolve({ stdout: typeof stdout === 'string' ? stdout : '', stderr: safeStderr, exitCode: exitCode ?? 1 });
          return;
        }
        reject(new GitError('GIT_COMMAND_FAILED', firstSafeLine(safeStderr) || 'Git 命令执行失败。', exitCode, safeStderr));
      },
    );
    if (options.input !== undefined) {
      child.stdin?.end(options.input);
    }
  });
}

// 输入原始 stderr 文本，返回首行安全错误信息，避免向前端暴露完整命令与敏感路径。
export function firstSafeLine(value: string): string {
  const line = value.split(/\r?\n/).map((item) => item.trim()).find(Boolean) || '';
  return line.replace(/[\u0000-\u001f]/g, '').slice(0, 240);
}

export class GitClient {
  readonly root: string;

  constructor(root: string) {
    this.root = root;
  }

  async exec(args: string[], options: GitExecOptions = {}): Promise<GitExecResult> {
    return runGit(this.root, args, options);
  }

  async text(args: string[], options: GitExecOptions = {}): Promise<string> {
    const result = await this.exec(args, options);
    return result.stdout.trim();
  }

  async resolveCommit(ref: string, options: GitExecOptions = {}): Promise<string | null> {
    const result = await this.exec(['rev-parse', '--verify', '--quiet', `${ref}^{commit}`], {
      ...options,
      allowFailure: true,
    });
    const sha = result.stdout.trim();
    return result.exitCode === 0 && /^[0-9a-f]{40}$/i.test(sha) ? sha : null;
  }
}
