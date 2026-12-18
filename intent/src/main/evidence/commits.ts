// 创建时间：2026-12-18
// 创建者：pj
// 作用：读取 merge-base..HEAD 分支提交标题与正文，生成 commit 证据块。

import { createHash } from 'node:crypto';
import { GitClient } from '../git/git-client';
import { chunkText } from './text-chunker';

const MAX_COMMITS = 40;

// 输入分支范围，读取每个仓库 mergeBase..HEAD 的提交信息并生成证据块；无提交或失败时跳过该仓库。
export async function collectCommitEvidence(scope: WhyWeaveIntent.BranchScope): Promise<WhyWeaveIntent.EvidenceChunk[]> {
  const chunks: WhyWeaveIntent.EvidenceChunk[] = [];
  for (const repo of scope.repositories) {
    if (!repo.mergeBase || !repo.headSha) continue;
    if (repo.state !== 'ready' && repo.state !== 'no_changes') continue;
    const git = new GitClient(repo.root);
    const result = await git.exec(
      ['log', '--format=%H%x1f%an%x1f%aI%x1f%B%x1e', `${repo.mergeBase}..${repo.headSha}`, '--'],
      { allowFailure: true, maxBuffer: 8 * 1024 * 1024 },
    );
    if (result.exitCode !== 0) continue;
    const records = result.stdout.split('\x1e').map((item) => item.trim()).filter(Boolean);
    for (const record of records) {
      if (chunks.length >= MAX_COMMITS) break;
      const [sha, author, date, ...bodyParts] = record.split('\x1f');
      if (!sha) continue;
      const body = bodyParts.join('\x1f').trim();
      if (!body) continue;
      const segments = chunkText(body, 1200);
      const firstLine = body.split(/\r?\n/).find((line) => line.trim())?.trim() || '提交';
      segments.forEach((segment) => {
        const content = `提交 ${sha.slice(0, 10)}（${author || '未知作者'}，${date || ''}）\n${segment.content}`;
        const contentHash = createHash('sha256').update(content).digest('hex');
        chunks.push({
          id: `ev-commit-${createHash('sha256').update(`${repo.root}|${sha}|${segment.index}|${contentHash}`).digest('hex').slice(0, 16)}`,
          type: 'commit',
          sourceId: `commit:${repo.root}:${sha}`,
          title: `提交 ${sha.slice(0, 8)} · ${firstLine.slice(0, 80)}`,
          repoRoot: repo.root,
          commit: sha,
          content,
          contentHash,
          metadata: {
            repoName: repo.name,
            author: author || '',
            date: date || '',
            segmentIndex: segment.index,
          },
        });
      });
    }
  }
  return chunks;
}
