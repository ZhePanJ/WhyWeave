// 创建时间：2026-12-18
// 创建者：pj
// 作用：定义本地 SQLite 证据索引的 schema 版本、建表语句与索引。

export const INDEX_SCHEMA_VERSION = '1';

export const INDEX_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sources (
  source_key TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  source_id TEXT NOT NULL,
  content_hash TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS chunks (
  id TEXT PRIMARY KEY,
  source_key TEXT NOT NULL,
  source_id TEXT NOT NULL,
  chunk_type TEXT NOT NULL,
  title TEXT NOT NULL,
  heading_path TEXT,
  content TEXT NOT NULL,
  content_hash TEXT NOT NULL,
  repo_root TEXT,
  path TEXT,
  line_start INTEGER,
  line_end INTEGER,
  commit_sha TEXT,
  event_id TEXT,
  session_id TEXT,
  turn_id TEXT,
  round_index INTEGER,
  association TEXT,
  metadata TEXT
);
CREATE INDEX IF NOT EXISTS idx_chunks_source ON chunks(source_key);
CREATE INDEX IF NOT EXISTS idx_chunks_type ON chunks(chunk_type);
CREATE TABLE IF NOT EXISTS terms (
  chunk_id TEXT NOT NULL,
  term TEXT NOT NULL,
  tf INTEGER NOT NULL,
  PRIMARY KEY (chunk_id, term)
);
CREATE INDEX IF NOT EXISTS idx_terms_term ON terms(term);
`;

export const DROP_SCHEMA_SQL = `
DROP TABLE IF EXISTS terms;
DROP TABLE IF EXISTS chunks;
DROP TABLE IF EXISTS sources;
DROP TABLE IF EXISTS meta;
`;
