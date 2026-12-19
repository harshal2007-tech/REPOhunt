import { DatabaseSync, type StatementSync } from "node:sqlite";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/**
 * Local SQLite database using Node's built-in driver (no native add-ons).
 * The SQL is deliberately plain SQLite so it can run on Cloudflare D1 later;
 * only this file and store.ts would need a D1 adapter.
 */

const MIGRATIONS: string[] = [
  `
  CREATE TABLE IF NOT EXISTS repositories (
    id              INTEGER PRIMARY KEY,
    node_id         TEXT NOT NULL DEFAULT '',
    owner           TEXT NOT NULL,
    name            TEXT NOT NULL,
    full_name       TEXT NOT NULL COLLATE NOCASE,
    html_url        TEXT NOT NULL,
    description     TEXT NOT NULL DEFAULT '',
    homepage        TEXT,
    stars           INTEGER NOT NULL DEFAULT 0,
    forks           INTEGER NOT NULL DEFAULT 0,
    open_issues     INTEGER NOT NULL DEFAULT 0,
    language        TEXT,
    license_spdx    TEXT,
    license_name    TEXT,
    topics          TEXT NOT NULL DEFAULT '[]',
    default_branch  TEXT NOT NULL DEFAULT 'main',
    archived        INTEGER NOT NULL DEFAULT 0,
    is_fork         INTEGER NOT NULL DEFAULT 0,
    visibility      TEXT NOT NULL DEFAULT 'public',
    created_at      TEXT NOT NULL,
    updated_at      TEXT NOT NULL,
    pushed_at       TEXT NOT NULL,
    owner_avatar    TEXT,
    first_seen_at   TEXT NOT NULL,
    last_fetched_at TEXT NOT NULL,
    unavailable     INTEGER NOT NULL DEFAULT 0,
    search_text     TEXT NOT NULL DEFAULT ''
  );
  CREATE UNIQUE INDEX IF NOT EXISTS idx_repos_full_name ON repositories(full_name);
  CREATE INDEX IF NOT EXISTS idx_repos_stars ON repositories(stars DESC);
  CREATE INDEX IF NOT EXISTS idx_repos_pushed ON repositories(pushed_at DESC);
  CREATE INDEX IF NOT EXISTS idx_repos_created ON repositories(created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_repos_language ON repositories(language);
  CREATE INDEX IF NOT EXISTS idx_repos_license ON repositories(license_spdx);

  CREATE TABLE IF NOT EXISTS repo_categories (
    repo_id     INTEGER NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
    category    TEXT NOT NULL,
    subcategory TEXT NOT NULL DEFAULT '',
    PRIMARY KEY (repo_id, category, subcategory)
  );
  CREATE INDEX IF NOT EXISTS idx_repo_categories_cat ON repo_categories(category, subcategory);

  -- One row per repository per UTC day (latest value of that day wins).
  CREATE TABLE IF NOT EXISTS star_snapshots (
    repo_id  INTEGER NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
    day      TEXT NOT NULL,
    stars    INTEGER NOT NULL,
    forks    INTEGER NOT NULL,
    taken_at TEXT NOT NULL,
    PRIMARY KEY (repo_id, day)
  );
  CREATE INDEX IF NOT EXISTS idx_snapshots_day ON star_snapshots(day);

  -- Star growth computed from snapshots after each refresh. NULL = not enough history.
  CREATE TABLE IF NOT EXISTS repo_trends (
    repo_id     INTEGER PRIMARY KEY REFERENCES repositories(id) ON DELETE CASCADE,
    delta_day   INTEGER,
    delta_week  INTEGER,
    delta_month INTEGER,
    computed_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_trends_week ON repo_trends(delta_week DESC);
  CREATE INDEX IF NOT EXISTS idx_trends_day ON repo_trends(delta_day DESC);
  CREATE INDEX IF NOT EXISTS idx_trends_month ON repo_trends(delta_month DESC);

  CREATE TABLE IF NOT EXISTS repo_details (
    repo_id             INTEGER PRIMARY KEY REFERENCES repositories(id) ON DELETE CASCADE,
    readme_found        INTEGER NOT NULL DEFAULT 0,
    readme_url          TEXT,
    install_heading     TEXT,
    install_anchor      TEXT,
    has_getting_started INTEGER NOT NULL DEFAULT 0,
    readme_mentions     TEXT NOT NULL DEFAULT '[]',
    latest_release_tag  TEXT,
    latest_release_url  TEXT,
    latest_release_at   TEXT,
    contributors_count  INTEGER,
    fetched_at          TEXT NOT NULL,
    fetch_error         TEXT
  );

  CREATE TABLE IF NOT EXISTS refresh_log (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    kind           TEXT NOT NULL,
    started_at     TEXT NOT NULL,
    finished_at    TEXT,
    status         TEXT NOT NULL DEFAULT 'running',
    repos_upserted INTEGER NOT NULL DEFAULT 0,
    requests       INTEGER NOT NULL DEFAULT 0,
    message        TEXT
  );

  CREATE TABLE IF NOT EXISTS meta (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  `,
  `
  -- Partial & covering hot-path indexes: eliminate full table scans and temp B-trees
  -- on COUNT(*), sorted listings, language/license filters, facets, quick-search prefixes,
  -- category aggregates, and beginner-friendly picks.
  CREATE INDEX IF NOT EXISTS idx_repos_avail_stars ON repositories(stars DESC) WHERE unavailable = 0;
  CREATE INDEX IF NOT EXISTS idx_repos_avail_pushed ON repositories(pushed_at DESC) WHERE unavailable = 0;
  CREATE INDEX IF NOT EXISTS idx_repos_avail_created ON repositories(created_at DESC) WHERE unavailable = 0;
  CREATE INDEX IF NOT EXISTS idx_repos_avail_name ON repositories(lower(name), stars DESC) WHERE unavailable = 0;
  CREATE INDEX IF NOT EXISTS idx_repos_avail_lang_stars ON repositories(language, stars DESC) WHERE unavailable = 0;
  CREATE INDEX IF NOT EXISTS idx_repos_avail_license_stars ON repositories(license_spdx, stars DESC) WHERE unavailable = 0;
  CREATE INDEX IF NOT EXISTS idx_repos_avail_id ON repositories(id) WHERE unavailable = 0;
  CREATE INDEX IF NOT EXISTS idx_repos_unavailable ON repositories(id) WHERE unavailable = 1;

  CREATE INDEX IF NOT EXISTS idx_repo_categories_cat_repo ON repo_categories(category, repo_id);
  CREATE INDEX IF NOT EXISTS idx_repo_categories_cat_sub_repo ON repo_categories(category, subcategory, repo_id);

  CREATE INDEX IF NOT EXISTS idx_repo_details_beginner
    ON repo_details(repo_id)
    WHERE readme_found = 1 AND (install_anchor IS NOT NULL OR has_getting_started = 1);

  CREATE INDEX IF NOT EXISTS idx_refresh_log_status_id ON refresh_log(status, id DESC);
  `,
];

const MAX_PREPARED_STATEMENTS = 256;
const stmtCache = new WeakMap<DatabaseSync, Map<string, StatementSync>>();

const g = globalThis as unknown as { __repohuntDb?: DatabaseSync };

export function dbPath(): string {
  return process.env.REPOHUNT_DB_PATH ?? path.join(process.cwd(), "data", "repohunt.db");
}

/**
 * Per-connection bounded LRU cache for prepared statements. Safe across test DB swaps
 * (keyed via WeakMap on the DatabaseSync instance) and capped so dynamic SQL never leaks.
 */
export function prepareCached(db: DatabaseSync, sql: string): StatementSync {
  let map = stmtCache.get(db);
  if (!map) {
    map = new Map();
    stmtCache.set(db, map);
  }
  const hit = map.get(sql);
  if (hit) {
    map.delete(sql);
    map.set(sql, hit);
    return hit;
  }
  const stmt = db.prepare(sql);
  if (map.size >= MAX_PREPARED_STATEMENTS) {
    const oldest = map.keys().next().value;
    if (oldest !== undefined) map.delete(oldest);
  }
  map.set(sql, stmt);
  return stmt;
}

function applyReadPragmas(db: DatabaseSync) {
  try {
    db.exec("PRAGMA cache_size = -32000; PRAGMA temp_store = MEMORY; PRAGMA mmap_size = 134217728;");
  } catch {
    /* optional performance pragmas — safe to ignore in restricted environments */
  }
}

function migrate(db: DatabaseSync, runAnalyze: boolean) {
  db.exec("CREATE TABLE IF NOT EXISTS schema_version (version INTEGER NOT NULL)");
  const row = db.prepare("SELECT version FROM schema_version LIMIT 1").get() as { version: number } | undefined;
  let version = row?.version ?? 0;
  if (!row) db.prepare("INSERT INTO schema_version (version) VALUES (0)").run();
  let migrated = false;
  while (version < MIGRATIONS.length) {
    db.exec("BEGIN");
    try {
      db.exec(MIGRATIONS[version]!);
      version++;
      db.prepare("UPDATE schema_version SET version = ?").run(version);
      db.exec("COMMIT");
      migrated = true;
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  }
  if (migrated && runAnalyze) {
    try {
      db.exec("ANALYZE;");
    } catch {
      /* optional query-planner stats — safe to ignore */
    }
  }
}

export function openDb(file = dbPath()): DatabaseSync {
  if (file === ":memory:") {
    const mem = new DatabaseSync(":memory:");
    mem.exec("PRAGMA foreign_keys = ON; PRAGMA temp_store = MEMORY;");
    migrate(mem, false);
    return mem;
  }

  // Normal read-write open: local dev and the collect/refresh jobs.
  let rw: DatabaseSync | null = null;
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    rw = new DatabaseSync(file);
    rw.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA synchronous = NORMAL;");
    applyReadPragmas(rw);
    migrate(rw, true);
    rw.prepare("SELECT 1 FROM sqlite_master LIMIT 1").get();
    return rw;
  } catch {
    try {
      rw?.close();
    } catch {
      /* already closed */
    }
  }

  // Read-only filesystem (serverless production): queries only, never writes or runs DDL.
  // A rollback-journal database opens directly.
  let ro: DatabaseSync | null = null;
  try {
    ro = new DatabaseSync(file, { readOnly: true });
    try {
      ro.exec("PRAGMA foreign_keys = ON;");
    } catch {
      /* per-connection pragma only — safe to ignore */
    }
    applyReadPragmas(ro);
    // Force a real read: SQLite only fails on a WAL-mode DB hosted on a
    // read-only filesystem at query time (it cannot create the `-shm` index).
    ro.prepare("SELECT 1 FROM sqlite_master LIMIT 1").get();
    return ro;
  } catch {
    try {
      ro?.close();
    } catch {
      /* already closed */
    }
  }

  // Last resort: copy the catalogue into the writable temp dir and open it
  // there. Serverless instances each get their own /tmp, so this is safe.
  const tmpFile = path.join(os.tmpdir(), "repohunt.db");
  if (!fs.existsSync(tmpFile)) fs.copyFileSync(file, tmpFile);
  const db = new DatabaseSync(tmpFile);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA synchronous = NORMAL;");
  applyReadPragmas(db);
  try {
    migrate(db, true);
  } catch {
    /* keep running even if the temp copy cannot be migrated */
  }
  return db;
}

/** Shared connection (survives Next.js dev hot reloads). */
export function getDb(): DatabaseSync {
  if (!g.__repohuntDb) g.__repohuntDb = openDb();
  return g.__repohuntDb;
}

export function setDbForTests(db: DatabaseSync) {
  g.__repohuntDb = db;
}

export function transaction<T>(db: DatabaseSync, fn: () => T): T {
  db.exec("BEGIN");
  try {
    const out = fn();
    db.exec("COMMIT");
    return out;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
