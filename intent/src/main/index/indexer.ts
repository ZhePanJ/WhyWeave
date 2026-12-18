// 创建时间：2026-12-18
// 创建者：pj
// 作用：把一次分支采集得到的全部证据块增量同步到本地 SQLite 索引。

import type { EvidenceIndexStore } from './store';

export class EvidenceIndexer {
  readonly store: EvidenceIndexStore;

  constructor(store: EvidenceIndexStore) {
    this.store = store;
  }

  // 输入本次分支采集的全部证据块，同步源级增量更新并清理已不存在的来源。
  indexEvidence(chunks: WhyWeaveIntent.EvidenceChunk[]): { indexed: number; skipped: number; removed: number } {
    return this.store.syncChunks(chunks);
  }
}
