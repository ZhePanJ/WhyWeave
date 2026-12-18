// 创建时间：2026-12-18
// 创建者：pj
// 作用：在内存中保存短期一次性确认令牌及其绑定的预览哈希与作用域选项。

import { randomBytes } from 'node:crypto';

export interface PreviewTokenEntry {
  token: string;
  spaceId: string;
  scopeId: string;
  previewHash: string;
  cacheKey: string;
  expiresAt: number;
  excludeKey: string;
}

const TOKEN_TTL_MS = 10 * 60 * 1000;

export class PreviewCache {
  private readonly entries = new Map<string, PreviewTokenEntry>();

  // 输入作用域、预览哈希、缓存键与排除项，生成并保存短期随机确认令牌，返回令牌字符串。
  create(spaceId: string, scopeId: string, previewHash: string, cacheKey: string, excludedUserInputIds: string[] = [], excludedRecordIds: string[] = []): string {
    this.cleanup();
    const token = randomBytes(24).toString('hex');
    this.entries.set(token, {
      token,
      spaceId,
      scopeId,
      previewHash,
      cacheKey,
      expiresAt: Date.now() + TOKEN_TTL_MS,
      excludeKey: exclusionKey(excludedUserInputIds, excludedRecordIds),
    });
    return token;
  }

  // 输入令牌与当前预览信息，校验存在性/过期/作用域/预览哈希与排除项后一次性消费；失败返回原因。
  consume(
    token: string,
    context: { spaceId: string; scopeId: string; previewHash: string; cacheKey: string; excludedUserInputIds?: string[]; excludedRecordIds?: string[] },
  ): { ok: true; entry: PreviewTokenEntry } | { ok: false; message: string } {
    this.cleanup();
    if (typeof token !== 'string' || !token) return { ok: false, message: '缺少确认令牌，请重新预览。' };
    const entry = this.entries.get(token);
    if (!entry) return { ok: false, message: '确认令牌无效或已使用，请重新预览确认。' };
    this.entries.delete(token);
    if (entry.expiresAt <= Date.now()) return { ok: false, message: '确认令牌已过期，请重新预览确认。' };
    if (entry.spaceId !== context.spaceId || entry.scopeId !== context.scopeId) {
      return { ok: false, message: '确认令牌与当前项目或分支范围不匹配。' };
    }
    if (entry.cacheKey !== context.cacheKey || entry.previewHash !== context.previewHash) {
      return { ok: false, message: '工作区、证据或选项已变化，请重新预览确认。' };
    }
    const currentExclude = exclusionKey(context.excludedUserInputIds || [], context.excludedRecordIds || []);
    if (entry.excludeKey !== currentExclude) {
      return { ok: false, message: '排除选项已变化，请重新预览确认。' };
    }
    return { ok: true, entry };
  }

  // 清理已过期的令牌记录，防止内存长期累积。
  cleanup(): void {
    const now = Date.now();
    for (const [token, entry] of this.entries) {
      if (entry.expiresAt <= now) this.entries.delete(token);
    }
  }
}

// 输入两类排除 ID 列表，生成用于令牌绑定的规范化排序键。
function exclusionKey(userInputIds: string[], recordIds: string[]): string {
  return `${[...userInputIds].sort().join(',')}|${[...recordIds].sort().join(',')}`;
}
