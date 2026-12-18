// 创建时间：2026-12-18
// 创建者：pj
// 作用：基于 node:sqlite 持久化证据块与词项，提供增量更新、删除清理、读取与 BM25 检索。

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { analyzeText } from './tokenizer';
import { DROP_SCHEMA_SQL, INDEX_SCHEMA_SQL, INDEX_SCHEMA_VERSION } from './schema';
import { bm25Idf, bm25TermScore } from '../retrieval/bm25';

interface ChunkRow {
  id: string;
  source_id: string;
  chunk_type: string;
  title: string;
  heading_path: string | null;
  content: string;
  content_hash: string;
  repo_root: string | null;
  path: string | null;
  line_start: number | null;
  line_end: number | null;
  commit_sha: string | null;
  event_id: string | null;
  session_id: string | null;
  turn_id: string | null;
  round_index: number | null;
  association: string | null;
  metadata: string | null;
}

export interface Bm25Hit {
  chunkId: string;
  score: number;
}

export class EvidenceIndexStore {
  readonly dbPath: string;
  private db: DatabaseSync | null = null;

  constructor(dbPath: string) {
    this.dbPath = dbPath;
  }

  // 打开数据库并确保 schema 版本一致；版本变化时清理旧表并重建。
  open(): void {
    if (this.db) return;
    fs.mkdirSync(path.dirname(this.dbPath), { recursive: true });
    const db = new DatabaseSync(this.dbPath);
    const existingVersion = this.readSchemaVersion(db);
    if (existingVersion && existingVersion !== INDEX_SCHEMA_VERSION) {
      db.exec(DROP_SCHEMA_SQL);
    }
    db.exec(INDEX_SCHEMA_SQL);
    db.prepare('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)').run('schema_version', INDEX_SCHEMA_VERSION);
    this.db = db;
  }

  // 关闭数据库连接，释放文件句柄。
  close(): void {
    if (!this.db) return;
    this.db.close();
    this.db = null;
  }

  // 输入当前完整证据块列表，按证据类型同步索引：源哈希未变则跳过，变化则替换并清理缺失源。
  syncChunks(chunks: WhyWeaveIntent.EvidenceChunk[]): { indexed: number; skipped: number; removed: number } {
    this.open();
    const db = this.requireDb();
    const byKind = new Map<string, WhyWeaveIntent.EvidenceChunk[]>();
    for (const chunk of chunks) {
      const list = byKind.get(chunk.type) || [];
      list.push(chunk);
      byKind.set(chunk.type, list);
    }
    let indexed = 0;
    let skipped = 0;
    let removed = 0;
    db.exec('BEGIN');
    try {
      const existingRows = db.prepare('SELECT source_key, kind, content_hash FROM sources').all() as unknown as Array<{
        source_key: string;
        kind: string;
        content_hash: string;
      }>;
      const existingByKind = new Map<string, Map<string, string>>();
      for (const row of existingRows) {
        const map = existingByKind.get(row.kind) || new Map<string, string>();
        map.set(row.source_key, row.content_hash);
        existingByKind.set(row.kind, map);
      }
      const kindsToClear = new Set<string>([...Array.from(byKind.keys()), ...Array.from(existingByKind.keys())]);
      for (const kind of kindsToClear) {
        const groups = groupBySource(byKind.get(kind) || []);
        const existing = existingByKind.get(kind) || new Map<string, string>();
        const seen = new Set<string>();
        for (const [sourceKey, source] of groups) {
          seen.add(sourceKey);
          const hash = hashSource(source.chunks);
          if (existing.get(sourceKey) === hash) {
            skipped += source.chunks.length;
            continue;
          }
          removed += this.deleteSourceInternal(sourceKey);
          this.insertSource(sourceKey, kind, source.sourceId, hash, source.chunks);
          indexed += source.chunks.length;
        }
        for (const existingKey of existing.keys()) {
          if (seen.has(existingKey)) continue;
          const count = this.deleteSourceInternal(existingKey);
          removed += count;
        }
      }
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
    return { indexed, skipped, removed };
  }

  // 输入证据块 ID 列表，批量读取并还原完整证据块；不存在的 ID 被忽略。
  getChunksByIds(ids: string[]): WhyWeaveIntent.EvidenceChunk[] {
    this.open();
    const db = this.requireDb();
    const result: WhyWeaveIntent.EvidenceChunk[] = [];
    const stmt = db.prepare('SELECT * FROM chunks WHERE id = ?');
    for (const id of ids) {
      const row = stmt.get(id) as unknown as ChunkRow | undefined;
      if (row) result.push(rowToChunk(row));
    }
    return result;
  }

  // 输入单个证据块 ID，读取证据块；不存在时返回 null。
  getChunk(id: string): WhyWeaveIntent.EvidenceChunk | null {
    const chunks = this.getChunksByIds([id]);
    return chunks[0] || null;
  }

  // 读取全部已索引证据块，供路径/符号匹配与候选选择使用。
  allChunks(): WhyWeaveIntent.EvidenceChunk[] {
    this.open();
    const db = this.requireDb();
    const rows = db.prepare('SELECT * FROM chunks ORDER BY id').all() as unknown as ChunkRow[];
    return rows.map(rowToChunk);
  }

  // 输入查询词与返回上限，执行 BM25 检索并返回按分值倒序排列的证据块 ID。
  searchBm25(queryTerms: string[], limit = 40): Bm25Hit[] {
    this.open();
    const terms = Array.from(new Set(queryTerms.filter(Boolean))).slice(0, 48);
    if (terms.length === 0) return [];
    const db = this.requireDb();
    const placeholders = terms.map(() => '?').join(',');
    const totals = db.prepare('SELECT COUNT(*) AS n, COALESCE(SUM(LENGTH(content)), 0) AS total FROM chunks').get() as unknown as {
      n: number;
      total: number;
    };
    if (!totals.n) return [];
    const average = totals.total / totals.n || 1;
    const dfRows = db.prepare(`SELECT term, COUNT(DISTINCT chunk_id) AS df FROM terms WHERE term IN (${placeholders}) GROUP BY term`).all(...terms) as unknown as Array<{
      term: string;
      df: number;
    }>;
    const dfMap = new Map(dfRows.map((row) => [row.term, row.df]));
    const rows = db.prepare(
      `SELECT t.chunk_id AS chunk_id, t.term AS term, t.tf AS tf, LENGTH(c.content) AS doc_len
       FROM terms t JOIN chunks c ON c.id = t.chunk_id
       WHERE t.term IN (${placeholders})`,
    ).all(...terms) as unknown as Array<{ chunk_id: string; term: string; tf: number; doc_len: number }>;
    const scores = new Map<string, number>();
    for (const row of rows) {
      const df = dfMap.get(row.term) || 0;
      const score = bm25TermScore(bm25Idf(totals.n, df), row.tf, row.doc_len, average);
      scores.set(row.chunk_id, (scores.get(row.chunk_id) || 0) + score);
    }
    return Array.from(scores.entries())
      .map(([chunkId, score]) => ({ chunkId, score }))
      .sort((a, b) => b.score - a.score || a.chunkId.localeCompare(b.chunkId))
      .slice(0, limit);
  }

  // 输入源键，删除其证据块与词项并返回删除的块数量。
  private deleteSourceInternal(sourceKey: string): number {
    const db = this.requireDb();
    const ids = db.prepare('SELECT id FROM chunks WHERE source_key = ?').all(sourceKey) as unknown as Array<{ id: string }>;
    if (ids.length > 0) {
      const deleteTerms = db.prepare('DELETE FROM terms WHERE chunk_id = ?');
      for (const row of ids) deleteTerms.run(row.id);
    }
    db.prepare('DELETE FROM chunks WHERE source_key = ?').run(sourceKey);
    db.prepare('DELETE FROM sources WHERE source_key = ?').run(sourceKey);
    return ids.length;
  }

  // 输入源元数据与证据块，插入 chunks、terms 与 source 记录并存储中文/英文词频。
  private insertSource(
    sourceKey: string,
    kind: string,
    sourceId: string,
    sourceHash: string,
    chunks: WhyWeaveIntent.EvidenceChunk[],
  ): void {
    const db = this.requireDb();
    db.prepare(
      'INSERT OR REPLACE INTO sources (source_key, kind, source_id, content_hash, updated_at) VALUES (?, ?, ?, ?, ?)',
    ).run(sourceKey, kind, sourceId, sourceHash, new Date().toISOString());
    const insertChunk = db.prepare(
      `INSERT OR REPLACE INTO chunks (
        id, source_key, source_id, chunk_type, title, heading_path, content, content_hash,
        repo_root, path, line_start, line_end, commit_sha, event_id, session_id, turn_id,
        round_index, association, metadata
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    const insertTerm = db.prepare('INSERT OR REPLACE INTO terms (chunk_id, term, tf) VALUES (?, ?, ?)');
    for (const chunk of chunks) {
      insertChunk.run(
        chunk.id,
        sourceKey,
        chunk.sourceId,
        chunk.type,
        chunk.title,
        chunk.headingPath ?? null,
        chunk.content,
        chunk.contentHash,
        chunk.repoRoot ?? null,
        chunk.path ?? null,
        chunk.lineStart ?? null,
        chunk.lineEnd ?? null,
        chunk.commit ?? null,
        chunk.eventId ?? null,
        chunk.sessionId ?? null,
        chunk.turnId ?? null,
        chunk.roundIndex ?? null,
        chunk.association ?? null,
        chunk.metadata ? JSON.stringify(chunk.metadata) : null,
      );
      const frequencies = analyzeText(`${chunk.title}\n${chunk.headingPath || ''}\n${chunk.content}`);
      for (const [term, tf] of frequencies) insertTerm.run(chunk.id, term, tf);
    }
  }

  // 输入已打开数据库，读取 meta 表中的 schema_version；不存在时返回 null。
  private readSchemaVersion(db: DatabaseSync): string | null {
    try {
      const row = db.prepare("SELECT value FROM meta WHERE key = 'schema_version'").get() as unknown as { value?: string } | undefined;
      return row?.value || null;
    } catch {
      return null;
    }
  }

  // 返回已打开的数据库连接，未打开时抛出错误。
  private requireDb(): DatabaseSync {
    if (!this.db) throw new Error('证据索引未打开。');
    return this.db;
  }
}

// 输入同一类型的证据块列表，按 sourceId 分组并生成带类型的源键。
function groupBySource(chunks: WhyWeaveIntent.EvidenceChunk[]): Map<string, { sourceId: string; chunks: WhyWeaveIntent.EvidenceChunk[] }> {
  const map = new Map<string, { sourceId: string; chunks: WhyWeaveIntent.EvidenceChunk[] }>();
  for (const chunk of chunks) {
    const sourceKey = `${chunk.type}:${chunk.sourceId}`;
    const entry = map.get(sourceKey);
    if (entry) entry.chunks.push(chunk);
    else map.set(sourceKey, { sourceId: chunk.sourceId, chunks: [chunk] });
  }
  return map;
}

// 输入源内证据块，基于块 ID 与内容哈希计算稳定源哈希。
function hashSource(chunks: WhyWeaveIntent.EvidenceChunk[]): string {
  return createHash('sha256')
    .update(chunks.map((chunk) => `${chunk.id}:${chunk.contentHash}`).sort().join('|'))
    .digest('hex');
}

// 输入 SQLite 行记录，还原为统一证据块对象。
function rowToChunk(row: ChunkRow): WhyWeaveIntent.EvidenceChunk {
  let metadata: Record<string, unknown> | undefined;
  if (row.metadata) {
    try {
      metadata = JSON.parse(row.metadata) as Record<string, unknown>;
    } catch {
      metadata = undefined;
    }
  }
  return {
    id: row.id,
    type: row.chunk_type as WhyWeaveIntent.EvidenceType,
    sourceId: row.source_id,
    title: row.title,
    headingPath: row.heading_path ?? undefined,
    repoRoot: row.repo_root ?? undefined,
    path: row.path ?? undefined,
    lineStart: row.line_start ?? undefined,
    lineEnd: row.line_end ?? undefined,
    commit: row.commit_sha ?? undefined,
    eventId: row.event_id ?? undefined,
    sessionId: row.session_id ?? undefined,
    turnId: row.turn_id ?? undefined,
    roundIndex: row.round_index ?? undefined,
    association: (row.association as WhyWeaveIntent.Association | null) ?? undefined,
    content: row.content,
    contentHash: row.content_hash,
    metadata,
  };
}
