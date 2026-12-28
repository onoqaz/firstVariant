import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function openProgressDb(dbPath) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  if (dbPath !== ':memory:') {
    db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = NORMAL;
    `);
  }

  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS schema_version (
      version INTEGER PRIMARY KEY,
      applied_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_profile (
      id TEXT PRIMARY KEY,
      theme TEXT NOT NULL DEFAULT 'dark',
      xp INTEGER NOT NULL DEFAULT 0,
      garage_balance INTEGER NOT NULL DEFAULT 50000,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS completed_modules (
      profile_id TEXT NOT NULL,
      module_id TEXT NOT NULL,
      completed_at INTEGER NOT NULL,
      PRIMARY KEY (profile_id, module_id)
    );

    CREATE TABLE IF NOT EXISTS completed_chapters (
      profile_id TEXT NOT NULL,
      module_id TEXT NOT NULL,
      chapter_id TEXT NOT NULL,
      completed_at INTEGER NOT NULL,
      PRIMARY KEY (profile_id, module_id, chapter_id)
    );

    CREATE TABLE IF NOT EXISTS question_progress (
      profile_id TEXT NOT NULL,
      question_id TEXT NOT NULL,
      rating TEXT NOT NULL,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (profile_id, question_id)
    );

    CREATE TABLE IF NOT EXISTS game_results (
      profile_id TEXT NOT NULL,
      module_id TEXT NOT NULL,
      stars INTEGER NOT NULL,
      mistakes INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (profile_id, module_id)
    );

    CREATE TABLE IF NOT EXISTS solved_cases (
      profile_id TEXT NOT NULL,
      case_id TEXT NOT NULL,
      solved INTEGER NOT NULL,
      clean_fix INTEGER NOT NULL,
      spent INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (profile_id, case_id)
    );

    CREATE TABLE IF NOT EXISTS completed_labs (
      profile_id TEXT NOT NULL,
      lab_id TEXT NOT NULL,
      completed_at INTEGER NOT NULL,
      PRIMARY KEY (profile_id, lab_id)
    );

    CREATE TABLE IF NOT EXISTS completed_missions (
      profile_id TEXT NOT NULL,
      mission_id TEXT NOT NULL,
      completed_at INTEGER NOT NULL,
      PRIMARY KEY (profile_id, mission_id)
    );

    CREATE TABLE IF NOT EXISTS checklists (
      profile_id TEXT NOT NULL,
      list_id TEXT NOT NULL,
      items_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (profile_id, list_id)
    );

    CREATE TABLE IF NOT EXISTS activity_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      profile_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      summary TEXT,
      created_at INTEGER NOT NULL
    );
  `);

  db.prepare('INSERT OR IGNORE INTO schema_version (version, applied_at) VALUES (1, ?)').run(
    Date.now()
  );

  return db;
}
