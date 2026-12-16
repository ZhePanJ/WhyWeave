// 创建时间：2026-12-15
// 创建者：pj
// 作用：计算项目仓库当前分支与本地目标分支的逐文件差异，并读取两侧文件内容供左右对比。

const { execFile } = require('node:child_process');
const { promisify } = require('node:util');

const execFileAsync = promisify(execFile);
const MAX_DIFF_FILE_BYTES = 2 * 1024 * 1024;
const MAX_GIT_BUFFER_BYTES = 32 * 1024 * 1024;
const DEFAULT_TARGET_BRANCHES = ['master', 'main'];

// 执行 Git 子命令并统一处理 Git 未安装与输出缓冲区上限。
async function runGit(repositoryPath, args, options = {}) {
  try {
    return await execFileAsync('git', ['-C', repositoryPath, ...args], {
      encoding: 'utf8',
      windowsHide: true,
      maxBuffer: MAX_GIT_BUFFER_BYTES,
      ...options,
    });
  } catch (error) {
    if (error.code === 'ENOENT' && error.path === 'git') {
      const gitError = new Error('未找到 Git。请先安装 Git，再查看分支差异。');
      gitError.code = 'GIT_NOT_INSTALLED';
      throw gitError;
    }
    throw error;
  }
}

// 把 Git 错误转换为界面可直接展示的结果，优先使用 stderr 首行避免暴露完整命令。
function toErrorResult(error, fallbackMessage) {
  if (error?.code === 'GIT_NOT_INSTALLED') return { ok: false, message: error.message };
  const detail = typeof error?.stderr === 'string' && error.stderr.trim()
    ? error.stderr.trim().split('\n')[0]
    : error?.message;
  return { ok: false, message: `${fallbackMessage}：${detail || '未知错误'}` };
}

// 读取仓库的本地分支名称列表；远程引用不会出现在目标分支候选中。
async function listLocalBranches(repositoryPath) {
  const { stdout } = await runGit(repositoryPath, [
    'for-each-ref',
    '--format=%(refname:short)',
    'refs/heads',
  ]);
  return stdout.split('\n').map((line) => line.trim()).filter(Boolean);
}

// 读取当前分支名称与 HEAD 短提交；分离 HEAD 时 currentBranch 为 null，无提交时 hasHead 为 false。
async function readCurrentState(repositoryPath) {
  let currentBranch = null;
  try {
    const { stdout } = await runGit(repositoryPath, ['symbolic-ref', '--quiet', '--short', 'HEAD']);
    currentBranch = stdout.trim() || null;
  } catch {
    // Detached HEAD repositories have no current branch name.
  }
  try {
    const { stdout } = await runGit(repositoryPath, ['rev-parse', '--short', 'HEAD']);
    const headSha = stdout.trim() || null;
    return { currentBranch, headSha, hasHead: Boolean(headSha) };
  } catch {
    return { currentBranch, headSha: null, hasHead: false };
  }
}

// 按默认优先级选择目标分支：依次尝试本地 master、main，且不与当前分支相同。
function pickDefaultTargetBranch(branches, currentBranch) {
  for (const candidate of DEFAULT_TARGET_BRANCHES) {
    if (branches.includes(candidate) && candidate !== currentBranch) return candidate;
  }
  return null;
}

// 解析 git diff --name-status -z 的输出，识别重命名/复制的旧路径与新路径。
function parseNameStatus(output) {
  const tokens = String(output || '').split('\0');
  const files = [];
  let index = 0;
  while (index < tokens.length) {
    const statusToken = tokens[index++];
    if (!statusToken) continue;
    const status = statusToken[0];
    if (status === 'R' || status === 'C') {
      const targetPath = tokens[index++];
      const filePath = tokens[index++];
      if (!targetPath || !filePath) break;
      files.push({
        path: filePath,
        targetPath,
        status,
        score: statusToken.slice(1),
      });
    } else {
      const filePath = tokens[index++];
      if (!filePath) continue;
      files.push({ path: filePath, targetPath: filePath, status });
    }
  }
  return files;
}

// 计算仓库当前分支与目标本地分支的差异概览；未指定目标时默认本地 master 或 main。
async function getRepositoryDiffOverview(repositoryPath, requestedTargetBranch) {
  if (typeof repositoryPath !== 'string' || !repositoryPath.trim()) {
    return { ok: false, message: '代码仓库无效。' };
  }

  let branches;
  let currentState;
  try {
    branches = await listLocalBranches(repositoryPath);
    currentState = await readCurrentState(repositoryPath);
  } catch (error) {
    return toErrorResult(error, '无法读取代码仓库分支');
  }

  const requested = typeof requestedTargetBranch === 'string' ? requestedTargetBranch.trim() : '';
  if (requested && !branches.includes(requested)) {
    return {
      ok: false,
      code: 'TARGET_BRANCH_NOT_FOUND',
      message: `本地分支“${requested}”不存在，请重新选择目标分支。`,
      branches,
      currentBranch: currentState.currentBranch,
      headSha: currentState.headSha,
    };
  }

  const targetBranch = requested || pickDefaultTargetBranch(branches, currentState.currentBranch);
  const baseResult = {
    ok: true,
    currentBranch: currentState.currentBranch,
    headSha: currentState.headSha,
    branches,
    targetBranch,
  };
  if (!targetBranch) return { ...baseResult, files: [] };
  if (!currentState.hasHead) {
    return {
      ...baseResult,
      ok: false,
      message: '当前分支还没有任何提交，无法计算分支差异。',
    };
  }

  try {
    const { stdout } = await runGit(repositoryPath, [
      'diff',
      '--no-color',
      '--no-ext-diff',
      '--name-status',
      '-z',
      '--find-renames',
      targetBranch,
      'HEAD',
      '--',
    ]);
    return { ...baseResult, files: parseNameStatus(stdout) };
  } catch (error) {
    return toErrorResult(error, '计算分支差异失败');
  }
}

// 读取指定 Git 对象文本；路径不存在返回 exists=false，二进制或超过大小上限单独标记。
async function readBlobAtRevision(repositoryPath, spec) {
  let objectType;
  try {
    const { stdout } = await runGit(repositoryPath, ['cat-file', '-t', spec]);
    objectType = stdout.trim();
  } catch (error) {
    if (error?.code === 'GIT_NOT_INSTALLED') throw error;
    return { exists: false, content: '', binary: false, tooLarge: false, bytes: null };
  }
  if (objectType !== 'blob') {
    return { exists: true, content: '', binary: true, tooLarge: false, bytes: null };
  }

  const { stdout: sizeOutput } = await runGit(repositoryPath, ['cat-file', '-s', spec]);
  const bytes = Number(sizeOutput.trim());
  if (!Number.isFinite(bytes) || bytes < 0) {
    return { exists: false, content: '', binary: false, tooLarge: false, bytes: null };
  }
  if (bytes > MAX_DIFF_FILE_BYTES) {
    return { exists: true, content: '', binary: false, tooLarge: true, bytes };
  }

  const { stdout } = await runGit(repositoryPath, ['cat-file', 'blob', spec], {
    encoding: 'buffer',
  });
  const buffer = Buffer.isBuffer(stdout) ? stdout : Buffer.from(stdout);
  if (buffer.includes(0)) {
    return { exists: true, content: '', binary: true, tooLarge: false, bytes };
  }
  return {
    exists: true,
    content: buffer.toString('utf8'),
    binary: false,
    tooLarge: false,
    bytes,
  };
}

// 读取差异中指定文件的当前分支与目标分支内容，供左右 Diff 编辑器展示。
async function readRepositoryDiffFile(repositoryPath, targetBranch, filePath) {
  if (typeof filePath !== 'string' || !filePath || filePath.length > 4096 || filePath.includes('\0')) {
    return { ok: false, message: '文件路径无效。' };
  }

  let overview;
  try {
    overview = await getRepositoryDiffOverview(repositoryPath, targetBranch);
  } catch (error) {
    return toErrorResult(error, '读取分支差异失败');
  }
  if (!overview.ok) return overview;
  if (!overview.targetBranch) return { ok: false, message: '请先选择目标分支。' };

  const entry = overview.files.find((file) => file.path === filePath);
  if (!entry) return { ok: false, message: '该文件不在当前分支与目标分支的差异中。' };

  try {
    const [current, target] = await Promise.all([
      readBlobAtRevision(repositoryPath, `HEAD:${entry.path}`),
      readBlobAtRevision(repositoryPath, `refs/heads/${overview.targetBranch}:${entry.targetPath}`),
    ]);
    return {
      ok: true,
      path: entry.path,
      targetPath: entry.targetPath,
      status: entry.status,
      currentBranch: overview.currentBranch,
      targetBranch: overview.targetBranch,
      current,
      target,
    };
  } catch (error) {
    return toErrorResult(error, '读取文件差异失败');
  }
}

module.exports = {
  getRepositoryDiffOverview,
  readRepositoryDiffFile,
};
