export function createProgressRepo(db) {
  const stmts = {
    getProfile: db.prepare(
      'SELECT id, theme, xp, garage_balance, updated_at FROM user_profile WHERE id = ?'
    ),
    getModules: db.prepare(
      'SELECT module_id FROM completed_modules WHERE profile_id = ? ORDER BY module_id'
    ),
    getChapters: db.prepare(
      'SELECT module_id, chapter_id FROM completed_chapters WHERE profile_id = ? ORDER BY module_id, chapter_id'
    ),
    getQuestions: db.prepare(
      'SELECT question_id, rating, updated_at FROM question_progress WHERE profile_id = ?'
    ),
    getGames: db.prepare(
      'SELECT module_id, stars, mistakes, updated_at FROM game_results WHERE profile_id = ?'
    ),
    getCases: db.prepare(
      'SELECT case_id, solved, clean_fix, spent FROM solved_cases WHERE profile_id = ?'
    ),
    getLabs: db.prepare(
      'SELECT lab_id FROM completed_labs WHERE profile_id = ? ORDER BY lab_id'
    ),
    getMissions: db.prepare(
      'SELECT mission_id FROM completed_missions WHERE profile_id = ? ORDER BY mission_id'
    ),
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
    insModule: db.prepare(
      'INSERT OR REPLACE INTO completed_modules (profile_id, module_id, completed_at) VALUES (?, ?, ?)'
    ),

    delChapters: db.prepare('DELETE FROM completed_chapters WHERE profile_id = ?'),
    insChapter: db.prepare(
      'INSERT OR REPLACE INTO completed_chapters (profile_id, module_id, chapter_id, completed_at) VALUES (?, ?, ?, ?)'
    ),

    delQuestions: db.prepare('DELETE FROM question_progress WHERE profile_id = ?'),
    insQuestion: db.prepare(
      'INSERT OR REPLACE INTO question_progress (profile_id, question_id, rating, updated_at) VALUES (?, ?, ?, ?)'
    ),

    delGames: db.prepare('DELETE FROM game_results WHERE profile_id = ?'),
    insGame: db.prepare(
      'INSERT OR REPLACE INTO game_results (profile_id, module_id, stars, mistakes, updated_at) VALUES (?, ?, ?, ?, ?)'
    ),

    delCases: db.prepare('DELETE FROM solved_cases WHERE profile_id = ?'),
    insCase: db.prepare(
      'INSERT OR REPLACE INTO solved_cases (profile_id, case_id, solved, clean_fix, spent, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
    ),

    delLabs: db.prepare('DELETE FROM completed_labs WHERE profile_id = ?'),
    insLab: db.prepare(
      'INSERT OR REPLACE INTO completed_labs (profile_id, lab_id, completed_at) VALUES (?, ?, ?)'
    ),

    delMissions: db.prepare('DELETE FROM completed_missions WHERE profile_id = ?'),
    insMission: db.prepare(
      'INSERT OR REPLACE INTO completed_missions (profile_id, mission_id, completed_at) VALUES (?, ?, ?)'
    ),

    delChecklists: db.prepare('DELETE FROM checklists WHERE profile_id = ?'),
    insChecklist: db.prepare(
      'INSERT OR REPLACE INTO checklists (profile_id, list_id, items_json, updated_at) VALUES (?, ?, ?, ?)'
    ),

    delProfile: db.prepare('DELETE FROM user_profile WHERE id = ?'),
    insLog: db.prepare(
      'INSERT INTO activity_log (profile_id, event_type, summary, created_at) VALUES (?, ?, ?, ?)'
    ),
    pruneLog: db.prepare(`
      DELETE FROM activity_log
      WHERE profile_id = ? AND id NOT IN (
        SELECT id FROM activity_log WHERE profile_id = ? ORDER BY id DESC LIMIT 200
      )
    `),
  };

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
        stmts.insCase.run(
          profileId,
          caseId,
          entry.solved ? 1 : 0,
          entry.cleanFix ? 1 : 0,
          entry.spent,
          now
        );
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

  return { loadProgress, saveProgress, resetProgress };
}
