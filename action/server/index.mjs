import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const PORT = Number(process.env.PORT || 3001);
const DB_PATH = process.env.DB_PATH || '/app/data/progress.db';
const MAX_BODY_BYTES = 1024 * 1024; // 1 MB
const VALID_PROFILE_RE = /^[a-zA-Z0-9_-]{1,32}$/;
const VALID_RATINGS = new Set(['known', 'unsure', 'wrong']);

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new DatabaseSync(DB_PATH);
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = NORMAL;
  PRAGMA foreign_keys = ON;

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

const stmts = {
  getProfile: db.prepare('SELECT id, theme, xp, garage_balance, updated_at FROM user_profile WHERE id = ?'),
  getModules: db.prepare('SELECT module_id FROM completed_modules WHERE profile_id = ? ORDER BY module_id'),
  getChapters: db.prepare('SELECT module_id, chapter_id FROM completed_chapters WHERE profile_id = ? ORDER BY module_id, chapter_id'),
  getQuestions: db.prepare('SELECT question_id, rating, updated_at FROM question_progress WHERE profile_id = ?'),
  getGames: db.prepare('SELECT module_id, stars, mistakes, updated_at FROM game_results WHERE profile_id = ?'),
  getCases: db.prepare('SELECT case_id, solved, clean_fix, spent FROM solved_cases WHERE profile_id = ?'),
  getLabs: db.prepare('SELECT lab_id FROM completed_labs WHERE profile_id = ? ORDER BY lab_id'),
  getMissions: db.prepare('SELECT mission_id FROM completed_missions WHERE profile_id = ? ORDER BY mission_id'),
  getChecklists: db.prepare('SELECT list_id, items_json FROM checklists WHERE profile_id = ?'),

  upsertProfile: db.prepare(`
    INSERT INTO user_profile (id, theme, xp, garage_balance, updated_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      theme = excluded.theme,
      xp = excluded.xp,
      garage_balance = excluded.garage_balance,
      updated_at = excluded.updated_at
  `),
  delModules: db.prepare('DELETE FROM completed_modules WHERE profile_id = ?'),
  insModule: db.prepare('INSERT OR REPLACE INTO completed_modules (profile_id, module_id, completed_at) VALUES (?, ?, ?)'),

  delChapters: db.prepare('DELETE FROM completed_chapters WHERE profile_id = ?'),
  insChapter: db.prepare('INSERT OR REPLACE INTO completed_chapters (profile_id, module_id, chapter_id, completed_at) VALUES (?, ?, ?, ?)'),

  delQuestions: db.prepare('DELETE FROM question_progress WHERE profile_id = ?'),
  insQuestion: db.prepare('INSERT OR REPLACE INTO question_progress (profile_id, question_id, rating, updated_at) VALUES (?, ?, ?, ?)'),

  delGames: db.prepare('DELETE FROM game_results WHERE profile_id = ?'),
  insGame: db.prepare('INSERT OR REPLACE INTO game_results (profile_id, module_id, stars, mistakes, updated_at) VALUES (?, ?, ?, ?, ?)'),

  delCases: db.prepare('DELETE FROM solved_cases WHERE profile_id = ?'),
  insCase: db.prepare('INSERT OR REPLACE INTO solved_cases (profile_id, case_id, solved, clean_fix, spent, updated_at) VALUES (?, ?, ?, ?, ?, ?)'),

  delLabs: db.prepare('DELETE FROM completed_labs WHERE profile_id = ?'),
  insLab: db.prepare('INSERT OR REPLACE INTO completed_labs (profile_id, lab_id, completed_at) VALUES (?, ?, ?)'),

  delMissions: db.prepare('DELETE FROM completed_missions WHERE profile_id = ?'),
  insMission: db.prepare('INSERT OR REPLACE INTO completed_missions (profile_id, mission_id, completed_at) VALUES (?, ?, ?)'),

  delChecklists: db.prepare('DELETE FROM checklists WHERE profile_id = ?'),
  insChecklist: db.prepare('INSERT OR REPLACE INTO checklists (profile_id, list_id, items_json, updated_at) VALUES (?, ?, ?, ?)'),

  delProfile: db.prepare('DELETE FROM user_profile WHERE id = ?'),
  insLog: db.prepare('INSERT INTO activity_log (profile_id, event_type, summary, created_at) VALUES (?, ?, ?, ?)'),
  pruneLog: db.prepare(`
    DELETE FROM activity_log
    WHERE profile_id = ? AND id NOT IN (
      SELECT id FROM activity_log WHERE profile_id = ? ORDER BY id DESC LIMIT 200
    )
  `),
};

function getProfileId(url) {
  const raw = url.searchParams.get('profile') || 'default';
  if (!VALID_PROFILE_RE.test(raw)) return null;
  return raw;
}

function sendJson(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Payload too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        if (!text.trim()) {
          reject(Object.assign(new Error('Empty body'), { status: 400 }));
          return;
        }
        resolve(JSON.parse(text));
      } catch {
        reject(Object.assign(new Error('Invalid JSON'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function sanitizeState(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw Object.assign(new Error('Invalid progress state object'), { status: 400 });
  }
  const theme = input.theme === 'light' ? 'light' : 'dark';
  const xp = Math.max(0, Math.min(10000000, Math.floor(Number(input.xp) || 0)));
  const garageBalance = Math.max(0, Math.min(100000000, Math.floor(Number(input.garageBalance ?? 50000) || 0)));

  const sanitizeIdList = (arr) =>
    Array.isArray(arr)
      ? [...new Set(arr.filter((v) => typeof v === 'string' && v.length > 0 && v.length <= 128))]
      : [];

  const completedModules = sanitizeIdList(input.completedModules);
  const completedLabs = sanitizeIdList(input.completedLabs);
  const completedMissions = sanitizeIdList(input.completedMissions);

  const completedChapters = {};
  if (input.completedChapters && typeof input.completedChapters === 'object' && !Array.isArray(input.completedChapters)) {
    for (const [mId, arr] of Object.entries(input.completedChapters)) {
      if (mId.length > 64 || !Array.isArray(arr)) continue;
      completedChapters[mId] = sanitizeIdList(arr).slice(0, 50);
    }
  }

  const questionStats = {};
  if (input.questionStats && typeof input.questionStats === 'object' && !Array.isArray(input.questionStats)) {
    for (const [qId, entry] of Object.entries(input.questionStats)) {
      if (qId.length > 128 || !entry || typeof entry !== 'object') continue;
      const rating = VALID_RATINGS.has(entry.rating) ? entry.rating : 'unsure';
      const updatedAt = Number.isFinite(Number(entry.updatedAt)) ? Math.floor(Number(entry.updatedAt)) : Date.now();
      questionStats[qId] = { rating, updatedAt };
    }
  }

  const gameResults = {};
  if (input.gameResults && typeof input.gameResults === 'object' && !Array.isArray(input.gameResults)) {
    for (const [mId, entry] of Object.entries(input.gameResults)) {
      if (mId.length > 64 || !entry || typeof entry !== 'object') continue;
      const rawStars = Math.floor(Number(entry.stars) || 1);
      const stars = Math.max(1, Math.min(3, rawStars));
      const mistakes = Math.max(0, Math.min(1000, Math.floor(Number(entry.mistakes) || 0)));
      const updatedAt = Number.isFinite(Number(entry.updatedAt)) ? Math.floor(Number(entry.updatedAt)) : Date.now();
      gameResults[mId] = { completed: Boolean(entry.completed), stars, mistakes, updatedAt };
    }
  }

  const solvedCases = {};
  if (input.solvedCases && typeof input.solvedCases === 'object' && !Array.isArray(input.solvedCases)) {
    for (const [cId, entry] of Object.entries(input.solvedCases)) {
      if (cId.length > 128 || !entry || typeof entry !== 'object') continue;
      solvedCases[cId] = {
        solved: Boolean(entry.solved),
        cleanFix: Boolean(entry.cleanFix),
        spent: Math.max(0, Math.floor(Number(entry.spent) || 0)),
      };
    }
  }

  const checklists = {};
  if (input.checklists && typeof input.checklists === 'object' && !Array.isArray(input.checklists)) {
    for (const [lId, arr] of Object.entries(input.checklists)) {
      if (lId.length > 128 || !Array.isArray(arr)) continue;
      checklists[lId] = arr.slice(0, 200).map((v) => Boolean(v));
    }
  }

  return {
    theme,
    xp,
    garageBalance,
    completedModules,
    completedChapters,
    questionStats,
    gameResults,
    solvedCases,
    completedLabs,
    completedMissions,
    checklists,
  };
}

function loadProgress(profileId) {
  const profile = stmts.getProfile.get(profileId);
  if (!profile) return { exists: false, updatedAt: null, state: null };

  const completedModules = stmts.getModules.all(profileId).map((r) => r.module_id);
  const completedChapters = {};
  for (const row of stmts.getChapters.all(profileId)) {
    if (!completedChapters[row.module_id]) completedChapters[row.module_id] = [];
    completedChapters[row.module_id].push(row.chapter_id);
  }
  const completedLabs = stmts.getLabs.all(profileId).map((r) => r.lab_id);
  const completedMissions = stmts.getMissions.all(profileId).map((r) => r.mission_id);

  const questionStats = {};
  for (const row of stmts.getQuestions.all(profileId)) {
    questionStats[row.question_id] = {
      rating: row.rating,
      updatedAt: row.updated_at,
    };
  }

  const gameResults = {};
  for (const row of stmts.getGames.all(profileId)) {
    gameResults[row.module_id] = {
      completed: true,
      stars: Math.max(1, Math.min(3, Number(row.stars) || 1)),
      mistakes: Math.max(0, Number(row.mistakes) || 0),
      updatedAt: row.updated_at,
    };
  }

  const solvedCases = {};
  for (const row of stmts.getCases.all(profileId)) {
    solvedCases[row.case_id] = {
      solved: Boolean(row.solved),
      cleanFix: Boolean(row.clean_fix),
      spent: row.spent,
    };
  }

  const checklists = {};
  for (const row of stmts.getChecklists.all(profileId)) {
    try {
      const parsed = JSON.parse(row.items_json);
      if (Array.isArray(parsed)) checklists[row.list_id] = parsed.map(Boolean);
    } catch {
      // ignore corrupted checklist entry
    }
  }

  return {
    exists: true,
    updatedAt: profile.updated_at,
    state: {
      theme: profile.theme === 'light' ? 'light' : 'dark',
      xp: profile.xp,
      garageBalance: profile.garage_balance,
      completedModules,
      completedChapters,
      questionStats,
      gameResults,
      solvedCases,
      completedLabs,
      completedMissions,
      checklists,
    },
  };
}

function saveProgress(profileId, state) {
  const now = Date.now();
  db.exec('BEGIN');
  try {
    stmts.upsertProfile.run(profileId, state.theme, state.xp, state.garageBalance, now);

    stmts.delModules.run(profileId);
    for (const moduleId of state.completedModules) {
      stmts.insModule.run(profileId, moduleId, now);
    }

    stmts.delChapters.run(profileId);
    for (const [moduleId, chList] of Object.entries(state.completedChapters || {})) {
      for (const chapterId of chList) {
        stmts.insChapter.run(profileId, moduleId, chapterId, now);
      }
    }

    stmts.delQuestions.run(profileId);
    for (const [questionId, entry] of Object.entries(state.questionStats)) {
      stmts.insQuestion.run(profileId, questionId, entry.rating, entry.updatedAt);
    }

    stmts.delGames.run(profileId);
    for (const [moduleId, entry] of Object.entries(state.gameResults || {})) {
      if (entry?.completed) {
        stmts.insGame.run(profileId, moduleId, entry.stars, entry.mistakes, entry.updatedAt);
      }
    }

    stmts.delCases.run(profileId);
    for (const [caseId, entry] of Object.entries(state.solvedCases)) {
      stmts.insCase.run(profileId, caseId, entry.solved ? 1 : 0, entry.cleanFix ? 1 : 0, entry.spent, now);
    }

    stmts.delLabs.run(profileId);
    for (const labId of state.completedLabs) {
      stmts.insLab.run(profileId, labId, now);
    }

    stmts.delMissions.run(profileId);
    for (const missionId of state.completedMissions) {
      stmts.insMission.run(profileId, missionId, now);
    }

    stmts.delChecklists.run(profileId);
    for (const [listId, items] of Object.entries(state.checklists)) {
      stmts.insChecklist.run(profileId, listId, JSON.stringify(items), now);
    }

    const summary = `xp=${state.xp}, modules=${state.completedModules.length}, games=${Object.keys(state.gameResults || {}).length}, cases=${Object.keys(state.solvedCases).length}`;
    stmts.insLog.run(profileId, 'save', summary, now);
    stmts.pruneLog.run(profileId, profileId);

    db.exec('COMMIT');
    return now;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

function resetProgress(profileId) {
  const now = Date.now();
  db.exec('BEGIN');
  try {
    stmts.delModules.run(profileId);
    stmts.delChapters.run(profileId);
    stmts.delQuestions.run(profileId);
    stmts.delGames.run(profileId);
    stmts.delCases.run(profileId);
    stmts.delLabs.run(profileId);
    stmts.delMissions.run(profileId);
    stmts.delChecklists.run(profileId);
    stmts.delProfile.run(profileId);
    stmts.insLog.run(profileId, 'reset', 'Progress cleared by user', now);
    db.exec('COMMIT');
    return now;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;
    const method = (req.method || 'GET').toUpperCase();

    if (method === 'GET' && pathname === '/api/health') {
      return sendJson(res, 200, {
        ok: true,
        engine: 'sqlite3',
        dbPath: DB_PATH,
        nodeVersion: process.version,
      });
    }

    if (pathname === '/api/progress' || pathname === '/api/progress/export') {
      const profileId = getProfileId(url);
      if (!profileId) {
        return sendJson(res, 400, { ok: false, error: 'Invalid profile id' });
      }

      if (method === 'GET' && pathname === '/api/progress/export') {
        const data = loadProgress(profileId);
        return sendJson(
          res,
          200,
          {
            exportedAt: new Date().toISOString(),
            profileId,
            ...data,
          },
          { 'Content-Disposition': 'attachment; filename="autoelectric-progress.json"' }
        );
      }

      if (method === 'GET' && pathname === '/api/progress') {
        return sendJson(res, 200, loadProgress(profileId));
      }

      if ((method === 'PUT' || method === 'POST') && pathname === '/api/progress') {
        const body = await readJsonBody(req);
        const sanitized = sanitizeState(body);
        const updatedAt = saveProgress(profileId, sanitized);
        return sendJson(res, 200, { ok: true, updatedAt });
      }

      if (method === 'DELETE' && pathname === '/api/progress') {
        const updatedAt = resetProgress(profileId);
        return sendJson(res, 200, { ok: true, updatedAt });
      }

      return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
    }

    return sendJson(res, 404, { ok: false, error: 'Not found' });
  } catch (err) {
    const status = err && typeof err.status === 'number' ? err.status : 500;
    console.error('[sqlite-api] Error:', err);
    return sendJson(res, status, { ok: false, error: status === 500 ? 'Internal server error' : err.message });
  }
});

function shutdown(signal) {
  console.log(`[sqlite-api] Received ${signal}, closing database...`);
  server.close(() => {
    try {
      db.close();
    } catch {
      // ignore
    }
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 5000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[sqlite-api] Listening on http://0.0.0.0:${PORT} (DB: ${DB_PATH})`);
});
