// 2026-12-16 pj 创建：目录库与单仓库索引库的 schema 迁移执行
'use strict';

const CATALOG_MIGRATIONS = [
  {
    version: 1,
    statements: [
      `CREATE TABLE IF NOT EXISTS repository_cache (
        repo_id TEXT PRIMARY KEY,
        canonical_root TEXT NOT NULL UNIQUE,
        last_accessed_at INTEGER NOT NULL,
        cache_state TEXT NOT NULL DEFAULT 'empty',
        index_path TEXT NOT NULL,
        index_bytes INTEGER NOT NULL DEFAULT 0,
        last_indexed_at INTEGER
      )`,
    ],
  },
];

const REPOSITORY_MIGRATIONS = [
  {
    version: 1,
    statements: [
      `CREATE TABLE IF NOT EXISTS index_state (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        syntax_status TEXT NOT NULL DEFAULT 'empty',
        binding_status TEXT NOT NULL DEFAULT 'empty',
        scan_generation INTEGER NOT NULL DEFAULT 0,
        runtime_versions_hash TEXT,
        parser_version TEXT,
        binder_version TEXT,
        progress_json TEXT,
        last_success_at INTEGER,
        truncated INTEGER NOT NULL DEFAULT 0,
        error_message TEXT
      )`,
      `CREATE TABLE IF NOT EXISTS files (
        file_id INTEGER PRIMARY KEY AUTOINCREMENT,
        relative_path TEXT NOT NULL UNIQUE,
        language TEXT,
        sha256 TEXT,
        size INTEGER,
        mtime_ms INTEGER,
        grammar_version TEXT,
        parse_status TEXT NOT NULL DEFAULT 'pending'
      )`,
      `CREATE TABLE IF NOT EXISTS scopes (
        scope_id INTEGER PRIMARY KEY AUTOINCREMENT,
        file_id INTEGER NOT NULL REFERENCES files(file_id) ON DELETE CASCADE,
        parent_scope_id INTEGER REFERENCES scopes(scope_id) ON DELETE CASCADE,
        kind TEXT NOT NULL,
        name TEXT,
        start_byte INTEGER NOT NULL,
        end_byte INTEGER NOT NULL,
        start_row INTEGER NOT NULL,
        start_column INTEGER NOT NULL,
        end_row INTEGER NOT NULL,
        end_column INTEGER NOT NULL,
        UNIQUE (file_id, start_byte, end_byte, kind)
      )`,
      `CREATE TABLE IF NOT EXISTS symbols (
        symbol_id INTEGER PRIMARY KEY AUTOINCREMENT,
        file_id INTEGER NOT NULL REFERENCES files(file_id) ON DELETE CASCADE,
        scope_id INTEGER REFERENCES scopes(scope_id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        qualified_name TEXT NOT NULL,
        kind TEXT NOT NULL,
        signature TEXT,
        start_byte INTEGER NOT NULL,
        end_byte INTEGER NOT NULL,
        start_row INTEGER NOT NULL,
        start_column INTEGER NOT NULL,
        end_row INTEGER NOT NULL,
        end_column INTEGER NOT NULL,
        UNIQUE (file_id, start_byte, kind)
      )`,
      `CREATE TABLE IF NOT EXISTS reference_sites (
        reference_id INTEGER PRIMARY KEY AUTOINCREMENT,
        file_id INTEGER NOT NULL REFERENCES files(file_id) ON DELETE CASCADE,
        scope_id INTEGER REFERENCES scopes(scope_id) ON DELETE CASCADE,
        owner_symbol_id INTEGER REFERENCES symbols(symbol_id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        role TEXT NOT NULL,
        detail TEXT,
        start_byte INTEGER NOT NULL,
        end_byte INTEGER NOT NULL,
        start_row INTEGER NOT NULL,
        start_column INTEGER NOT NULL,
        end_row INTEGER NOT NULL,
        end_column INTEGER NOT NULL,
        UNIQUE (file_id, start_byte, role)
      )`,
      `CREATE TABLE IF NOT EXISTS reference_bindings (
        reference_id INTEGER PRIMARY KEY REFERENCES reference_sites(reference_id) ON DELETE CASCADE,
        status TEXT NOT NULL,
        target_symbol_id INTEGER REFERENCES symbols(symbol_id) ON DELETE SET NULL,
        target_file_id INTEGER REFERENCES files(file_id) ON DELETE SET NULL,
        method TEXT,
        confidence TEXT
      )`,
      `CREATE TABLE IF NOT EXISTS reference_candidates (
        reference_id INTEGER NOT NULL REFERENCES reference_sites(reference_id) ON DELETE CASCADE,
        candidate_symbol_id INTEGER NOT NULL REFERENCES symbols(symbol_id) ON DELETE CASCADE,
        rank INTEGER NOT NULL DEFAULT 0,
        reason TEXT,
        PRIMARY KEY (reference_id, candidate_symbol_id)
      )`,
      'CREATE INDEX IF NOT EXISTS idx_symbols_file_start ON symbols(file_id, start_byte)',
      'CREATE INDEX IF NOT EXISTS idx_symbols_name ON symbols(name)',
      'CREATE INDEX IF NOT EXISTS idx_symbols_qualified_name ON symbols(qualified_name)',
      'CREATE INDEX IF NOT EXISTS idx_reference_sites_file_start ON reference_sites(file_id, start_byte)',
      'CREATE INDEX IF NOT EXISTS idx_reference_sites_owner_role ON reference_sites(owner_symbol_id, role)',
      'CREATE INDEX IF NOT EXISTS idx_reference_bindings_target_status ON reference_bindings(target_symbol_id, status)',
      'CREATE INDEX IF NOT EXISTS idx_reference_candidates_symbol ON reference_candidates(candidate_symbol_id)',
    ],
  },
  {
    version: 2,
    statements: [
      'CREATE INDEX IF NOT EXISTS idx_reference_sites_name ON reference_sites(name)',
      'CREATE INDEX IF NOT EXISTS idx_symbols_name_nocase ON symbols(name COLLATE NOCASE)',
    ],
  },
  {
    version: 3,
    statements: [
      'CREATE INDEX IF NOT EXISTS idx_scopes_parent ON scopes(parent_scope_id)',
      'CREATE INDEX IF NOT EXISTS idx_symbols_scope ON symbols(scope_id)',
      'CREATE INDEX IF NOT EXISTS idx_reference_sites_scope ON reference_sites(scope_id)',
      'CREATE INDEX IF NOT EXISTS idx_reference_bindings_target_file ON reference_bindings(target_file_id)',
    ],
  },
];

/**
 * 读取当前连接的 schema 版本。
 * 输入：SQLite 连接；输出：PRAGMA user_version 数值。
 */
function getSchemaVersion(db) {
  const row = db.prepare('PRAGMA user_version').get();
  return row ? Number(row.user_version) : 0;
}

/**
 * 按迁移列表逐版本执行未应用的迁移，版本高于代码支持时抛错。
 * 输入：SQLite 连接与迁移数组；输出：迁移后的版本号。
 */
function applyMigrations(db, migrations) {
  const latest = migrations[migrations.length - 1].version;
  let current = getSchemaVersion(db);
  if (current > latest) {
    throw new Error(`数据库 schema 版本 ${current} 高于当前支持的 ${latest}`);
  }
  for (const migration of migrations) {
    if (migration.version <= current) {
      continue;
    }
    db.exec('BEGIN IMMEDIATE');
    try {
      for (const statement of migration.statements) {
        db.exec(statement);
      }
      db.exec(`PRAGMA user_version = ${migration.version}`);
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw new Error(`迁移到版本 ${migration.version} 失败: ${error.message}`);
    }
    current = migration.version;
  }
  return current;
}

/**
 * 执行目录库迁移。
 * 输入：catalog 数据库连接；输出：迁移后的版本号。
 */
function migrateCatalog(db) {
  return applyMigrations(db, CATALOG_MIGRATIONS);
}

/**
 * 执行单仓库索引库迁移。
 * 输入：仓库索引库连接；输出：迁移后的版本号。
 */
function migrateRepository(db) {
  return applyMigrations(db, REPOSITORY_MIGRATIONS);
}

module.exports = {
  CATALOG_MIGRATIONS,
  REPOSITORY_MIGRATIONS,
  getSchemaVersion,
  applyMigrations,
  migrateCatalog,
  migrateRepository,
};
