const VALID_RATINGS = new Set(['known', 'unsure', 'wrong']);

export function sanitizeState(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw Object.assign(new Error('Invalid progress state object'), { status: 400 });
  }
  const theme = input.theme === 'light' ? 'light' : 'dark';
  const xp = Math.max(0, Math.min(10000000, Math.floor(Number(input.xp) || 0)));
  const garageBalance = Math.max(
    0,
    Math.min(100000000, Math.floor(Number(input.garageBalance ?? 50000) || 0))
  );

  const sanitizeIdList = (arr) =>
    Array.isArray(arr)
      ? [...new Set(arr.filter((v) => typeof v === 'string' && v.length > 0 && v.length <= 128))]
      : [];

  const completedModules = sanitizeIdList(input.completedModules);
  const completedLabs = sanitizeIdList(input.completedLabs);
  const completedMissions = sanitizeIdList(input.completedMissions);

  const completedChapters = {};
  if (
    input.completedChapters &&
    typeof input.completedChapters === 'object' &&
    !Array.isArray(input.completedChapters)
  ) {
    for (const [mId, arr] of Object.entries(input.completedChapters)) {
      if (mId.length > 64 || !Array.isArray(arr)) continue;
      completedChapters[mId] = sanitizeIdList(arr).slice(0, 50);
    }
  }

  const questionStats = {};
  if (
    input.questionStats &&
    typeof input.questionStats === 'object' &&
    !Array.isArray(input.questionStats)
  ) {
    for (const [qId, entry] of Object.entries(input.questionStats)) {
      if (qId.length > 128 || !entry || typeof entry !== 'object') continue;
      const rating = VALID_RATINGS.has(entry.rating) ? entry.rating : 'unsure';
      const updatedAt = Number.isFinite(Number(entry.updatedAt))
        ? Math.floor(Number(entry.updatedAt))
        : Date.now();
      questionStats[qId] = { rating, updatedAt };
    }
  }

  const gameResults = {};
  if (
    input.gameResults &&
    typeof input.gameResults === 'object' &&
    !Array.isArray(input.gameResults)
  ) {
    for (const [mId, entry] of Object.entries(input.gameResults)) {
      if (mId.length > 64 || !entry || typeof entry !== 'object') continue;
      const rawStars = Math.floor(Number(entry.stars) || 1);
      const stars = Math.max(1, Math.min(3, rawStars));
      const mistakes = Math.max(0, Math.min(1000, Math.floor(Number(entry.mistakes) || 0)));
      const updatedAt = Number.isFinite(Number(entry.updatedAt))
        ? Math.floor(Number(entry.updatedAt))
        : Date.now();
      gameResults[mId] = { completed: Boolean(entry.completed), stars, mistakes, updatedAt };
    }
  }

  const solvedCases = {};
  if (
    input.solvedCases &&
    typeof input.solvedCases === 'object' &&
    !Array.isArray(input.solvedCases)
  ) {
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
  if (
    input.checklists &&
    typeof input.checklists === 'object' &&
    !Array.isArray(input.checklists)
  ) {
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
