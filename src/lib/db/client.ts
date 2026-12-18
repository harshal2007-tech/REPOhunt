import { DatabaseSync } from "node:sqlite";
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
];

const g = globalThis as unknown as { __repohuntDb?: DatabaseSync };

export function dbPath(): string {
  return process.env.REPOHUNT_DB_PATH ?? path.join(process.cwd(), "data", "repohunt.db");
}

function migrate(db: DatabaseSync) {
  db.exec("CREATE TABLE IF NOT EXISTS schema_version (version INTEGER NOT NULL)");
  const row = db.prepare("SELECT version FROM schema_version LIMIT 1").get() as { version: number } | undefined;
  let version = row?.version ?? 0;
  if (!row) db.prepare("INSERT INTO schema_version (version) VALUES (0)").run();
  while (version < MIGRATIONS.length) {
    db.exec("BEGIN");
    try {
      db.exec(MIGRATIONS[version]!);
      version++;
      db.prepare("UPDATE schema_version SET version = ?").run(version);
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  }
}

export function openDb(file = dbPath()): DatabaseSync {
  if (file === ":memory:") {
    const mem = new DatabaseSync(":memory:");
    mem.exec("PRAGMA foreign_keys = ON;");
    migrate(mem);
    return mem;
  }

  // Normal read-write open: local dev and the collect/refresh jobs.
  let rw: DatabaseSync | null = null;
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    rw = new DatabaseSync(file);
    rw.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA synchronous = NORMAL;");
    migrate(rw);
    rw.prepare("SELECT 1 FROM sqlite_master LIMIT 1").get();
    return rw;
  } catch {
    try {
      rw?.close();
    } catch {
      /* already closed */
    }
  }

  // Read-only filesystem (serverless production): queries only, never writes.
  // A rollback-journal database opens directly.
  let ro: DatabaseSync | null = null;
  try {
    ro = new DatabaseSync(file, { readOnly: true });
    try {
      ro.exec("PRAGMA foreign_keys = ON;");
    } catch {
      /* per-connection pragma only — safe to ignore */
    }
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
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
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
