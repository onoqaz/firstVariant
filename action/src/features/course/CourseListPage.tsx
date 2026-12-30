import { workOrderReward } from './workOrderReward';
import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Car,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Gamepad2,
  Image as ImageIcon,
  Layers,
  Lock,
  Star,
  Trophy,
  Wallet,
} from 'lucide-react';
import { useProgress } from '../../store/useProgressStore';
import { useCourseIndex } from '../../shared/api/courseRepo';
import { getModuleGame } from '../games/registry';
import { getModuleSequenceInfo, isLevelUnlocked } from './courseSequence';
import { LEVEL_BOSS_CASES } from './levelBossData';
import { LevelBossModal } from './LevelBossModal';

type LevelFilter = 1 | 2 | 3 | 4;

const LEVEL_TITLES: Record<LevelFilter, string> = {
  1: 'Уровень 1: Водитель',
  2: 'Уровень 2: Диагност',
  3: 'Уровень 3: Автоэлектрик',
  4: 'Уровень 4: Мастер-эксперт',
};

export const CourseListPage: React.FC = () => {
  const { state, rank, completeLevelBoss } = useProgress();
  const { data: modules } = useCourseIndex();
  const [levelFilter, setLevelFilter] = useState<LevelFilter>(1);
  const [trackFilter, setTrackFilter] = useState<string>('all');
  const [showJournal, setShowJournal] = useState(false);
  const [openBossLevel, setOpenBossLevel] = useState<1 | 2 | 3 | 4 | null>(null);

  const tracks = useMemo(() => {
    const set = new Set<string>();
    for (const m of modules) {
      if (m.level === levelFilter) set.add(m.track);
    }
    return Array.from(set);
  }, [modules, levelFilter]);

  const filteredModules = useMemo(() => {
    return modules.filter((m) => {
      if (m.level !== levelFilter) return false;
      if (trackFilter !== 'all' && m.track !== trackFilter) return false;
      return true;
    });
  }, [modules, levelFilter, trackFilter]);

  const levelModules = useMemo(
    () => modules.filter((m) => m.level === levelFilter),
    [modules, levelFilter]
  );

  const levelCompletedCount = useMemo(
    () =>
      levelModules.filter((m) => {
        const totalCh = m.subchapterCount;
        const doneCh = (state.completedChapters[m.id] || []).length;
        return state.completedModules.includes(m.id) || (totalCh > 0 && doneCh >= totalCh);
      }).length,
    [levelModules, state.completedChapters, state.completedModules]
  );

  const level2Unlocked = isLevelUnlocked(2, state, modules);
  const level3Unlocked = isLevelUnlocked(3, state, modules);
  const level4Unlocked = isLevelUnlocked(4, state, modules);

  const bossCase = LEVEL_BOSS_CASES[levelFilter];
  const bossUnlocked = levelCompletedCount >= levelModules.length && levelModules.length > 0;
  const bossCompleted = state.completedMissions.includes(`level-boss-${levelFilter}`);

  // Career stats
  const totalSubchapters = useMemo(
    () => modules.reduce((acc, m) => acc + m.subchapterCount, 0),
    [modules]
  );
  const closedSubchapters = useMemo(
    () => Object.values(state.completedChapters).reduce((acc, arr) => acc + arr.length, 0),
    [state.completedChapters]
  );
  const finishedGames = useMemo(
    () => Object.values(state.gameResults).filter((g) => g.completed),
    [state.gameResults]
  );
  const perfectGames = finishedGames.filter((g) => g.stars === 3).length;

  const journalEntries = useMemo(
    () =>
      modules.filter(
        (m) => state.completedModules.includes(m.id) || state.gameResults[m.id]?.completed
      ),
    [modules, state.completedModules, state.gameResults]
  );

  const handleLevelChange = (next: LevelFilter) => {
    setLevelFilter(next);
    setTrackFilter('all');
  };

  const xpPct = rank.nextXp
    ? Math.min(100, Math.round(((state.xp - rank.minXp) / (rank.nextXp - rank.minXp)) * 100))
    : 100;

  return (
    <div className="space-y-6">
      {/* Сюжетная панель карьеры и бокса */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950 border border-sky-500/35 p-5 md:p-6 text-white shadow-lg space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-400">
              <Award className="w-4 h-4" />
              Твой диагностический бокс · Карьера мастера
            </div>
            <h1 className="text-2xl font-extrabold">
              Ранг: <span className="text-amber-400">{rank.title}</span>
            </h1>
            <div className="max-w-sm space-y-1">
              <div className="flex justify-between text-[12px] font-semibold text-slate-300">
                <span>{state.xp} XP</span>
                <span>{rank.nextXp ? `До следующего: ${rank.nextXp - state.xp} XP` : 'Макс. ранг'}</span>
              </div>
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-300"
                  style={{ width: `${xpPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
            <div className="px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[11px] font-bold text-slate-400 uppercase flex items-center gap-1">
                <Wallet className="w-3 h-3 text-emerald-400" /> Касса
              </div>
              <div className="text-base font-black text-emerald-300 mt-0.5">
                {state.garageBalance.toLocaleString('ru-RU')} ₽
              </div>
            </div>
            <div className="px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[11px] font-bold text-slate-400 uppercase">Подглавы</div>
              <div className="text-base font-black text-sky-300 mt-0.5">
                {closedSubchapters}/{totalSubchapters}
              </div>
            </div>
            <div className="px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[11px] font-bold text-slate-400 uppercase flex items-center gap-1">
                <Car className="w-3 h-3 text-amber-400" /> Выпущено
              </div>
              <div className="text-base font-black text-amber-300 mt-0.5">
                {finishedGames.length}/{modules.length}
              </div>
            </div>
            <div className="px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[11px] font-bold text-slate-400 uppercase flex items-center gap-1">
                <Star className="w-3 h-3 text-yellow-400" /> Чисто (3★)
              </div>
              <div className="text-base font-black text-yellow-300 mt-0.5">{perfectGames}</div>
            </div>
          </div>
        </div>

        {/* Журнал выполненных заказ-нарядов */}
        {journalEntries.length > 0 && (
          <div className="pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={() => setShowJournal((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-sky-300 hover:text-sky-200"
            >
              <span>Журнал заказ-нарядов бокса ({journalEntries.length})</span>
              {showJournal ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
            {showJournal && (
              <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {journalEntries.map((m) => (
                  <Link
                    key={m.id}
                    to={`/course/${m.id}`}
                    className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs flex items-center justify-between gap-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="font-bold truncate">
                        М{m.id} · {m.workOrderSummary?.car}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {m.workOrderSummary?.rootCause}
                      </div>
                    </div>
                    <span className="text-[11px] font-mono font-bold text-emerald-300 shrink-0">
                      {state.gameResults[m.id]?.completed
                        ? '★'.repeat(state.gameResults[m.id].stars)
                        : 'Читал ✓'}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Заголовок уровня и фильтры */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
              <Layers className="w-4 h-4" />
              Учебник автоэлектрика
            </div>
            <h2 className="text-2xl font-extrabold mt-1">{LEVEL_TITLES[levelFilter]}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Всего в курсе: {modules.length} модулей · Первичная редактура: {modules.filter((m) => m.editorialReviewed).length} из {modules.length} · Изучено на этом уровне: {levelCompletedCount} из {levelModules.length}. Читай подглавы по порядку, отвечай на вопросы и открывай практику и игру модуля.
            </p>
          </div>
        </div>

        {/* Фильтры */}
        <div className="mt-5 pt-5 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleLevelChange(1)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                  levelFilter === 1
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                Уровень 1: Водитель ({modules.filter((m) => m.level === 1).length})
              </button>
              <button
                type="button"
                onClick={() => handleLevelChange(2)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                  levelFilter === 2
                    ? 'bg-amber-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {!level2Unlocked && <Lock className="w-3.5 h-3.5 opacity-80" />}
                <span>Уровень 2: Диагност ({modules.filter((m) => m.level === 2).length})</span>
              </button>
              <button
                type="button"
                onClick={() => handleLevelChange(3)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                  levelFilter === 3
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {!level3Unlocked && <Lock className="w-3.5 h-3.5 opacity-80" />}
                <span>Уровень 3: Автоэлектрик ({modules.filter((m) => m.level === 3).length})</span>
              </button>
              <button
                type="button"
                onClick={() => handleLevelChange(4)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                  levelFilter === 4
                    ? 'bg-violet-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {!level4Unlocked && <Lock className="w-3.5 h-3.5 opacity-80" />}
                <span>Уровень 4: Мастер-эксперт ({modules.filter((m) => m.level === 4).length})</span>
              </button>
            </div>
          </div>

          {tracks.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 mr-1">
                Трек:
              </span>
              <button
                type="button"
                onClick={() => setTrackFilter('all')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  trackFilter === 'all'
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                Все треки
              </button>
              {tracks.map((track) => (
                <button
                  key={track}
                  type="button"
                  onClick={() => setTrackFilter(track)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                    trackFilter === track
                      ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                      : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {track}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Сетка модулей */}
      {filteredModules.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-3">
          <div className="text-lg font-bold">Модули не найдены</div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Попробуйте сбросить фильтр трека.
          </p>
          <button
            type="button"
            onClick={() => setTrackFilter('all')}
            className="px-4 py-2 rounded-xl text-sm font-bold bg-sky-600 text-white hover:bg-sky-500"
          >
            Сбросить фильтры
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredModules.map((mod) => {
            const seq = getModuleSequenceInfo(mod.id, state, modules);
            const isLocked = !seq?.unlocked;
            const isCompleted = state.completedModules.includes(mod.id);
            const isCurrent = !isLocked && !isCompleted && seq?.currentMod?.id === mod.id;
            const game = getModuleGame(mod.id);
            const gameRes = state.gameResults[mod.id];
            const totalCh = mod.subchapterCount;
            const doneCh = (state.completedChapters[mod.id] || []).length;
            const chPct = totalCh > 0 ? Math.min(100, Math.round((doneCh / totalCh) * 100)) : 0;
            const gameUnlocked = !isLocked && totalCh > 0 && doneCh >= totalCh;
            const reward = workOrderReward(mod.workOrderSummary?.rewardRub);

            return (
              <article
                key={mod.id}
                className={`bg-white dark:bg-slate-900 border rounded-2xl p-5 flex flex-col justify-between transition-colors ${
                  isLocked
                    ? 'border-dashed border-slate-300 dark:border-slate-800 opacity-80'
                    : isCompleted
                      ? 'border-emerald-500/40'
                      : isCurrent
                        ? 'border-sky-500/60 shadow-sm'
                        : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-extrabold ${
                          isLocked
                            ? 'bg-slate-200/80 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                            : isCompleted
                              ? 'bg-emerald-500 text-white'
                              : 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
                        }`}
                      >
                        Модуль {String(mod.order ?? mod.id).padStart(2, '0')}
                      </span>
                      <span className="px-2 py-0.5 rounded-md text-[12px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {mod.track}
                      </span>
                    </div>
                    {isLocked ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-400 shrink-0">
                        <Lock className="w-3.5 h-3.5" />
                        Закрыт
                      </span>
                    ) : isCompleted ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-500 shrink-0">
                        <CheckCircle2 className="w-4 h-4" />
                        Изучен
                      </span>
                    ) : null}
                  </div>

                  <h3 className="mt-3 text-lg font-extrabold leading-snug">{mod.shortTitle}</h3>

                  {mod.workOrderSummary && (
                    <div className="mt-2 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 flex items-center justify-between gap-2 text-[12px]">
                      <span className="inline-flex items-center gap-1.5 truncate font-semibold text-slate-700 dark:text-slate-300">
                        <Car className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <span className="truncate">{mod.workOrderSummary.car}</span>
                      </span>
                      <span className={`font-mono font-bold shrink-0 ${reward.hasReward ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-300'}`}>
                        {reward.label}
                      </span>
                    </div>
                  )}

                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                    {mod.summary || mod.fullTitle}
                  </p>
                </div>

                <div className="mt-4 pt-4 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      {mod.readingMinutes} мин
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5" />
                      {mod.imageCount} схем
                    </span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {gameUnlocked && gameRes?.completed
                        ? `Игра: ${'★'.repeat(gameRes.stars)}${'☆'.repeat(3 - gameRes.stars)}`
                        : `Подглавы: ${doneCh}/${totalCh}`}
                    </span>
                  </div>

                  <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        gameUnlocked ? 'bg-emerald-500' : 'bg-sky-500'
                      }`}
                      style={{ width: `${chPct}%` }}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    {isLocked ? (
                      <span
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-800/40 text-slate-400 cursor-not-allowed"
                        title={`Откроется после изучения модуля ${seq?.prevMod?.id} «${seq?.prevMod?.shortTitle}»`}
                      >
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">После М{seq?.prevMod?.id}</span>
                      </span>
                    ) : (
                      <Link
                        to={`/course/${mod.id}`}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white transition-colors"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>{gameUnlocked ? 'Перечитать' : 'Читать'}</span>
                      </Link>
                    )}
                    {gameUnlocked && game ? (
                      <Link
                        to={`/quiz/${mod.id}`}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
                        title={game.title}
                      >
                        <Gamepad2 className="w-3.5 h-3.5" />
                        <span>{gameRes?.completed ? 'Переиграть' : 'Игра'}</span>
                      </Link>
                    ) : (
                      <span
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-800/40 text-slate-400 cursor-not-allowed"
                        title="Откроется после закрытия всех подглав модуля"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>Игра ({doneCh}/{totalCh})</span>
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Финальный межмодульный Босс-кейс выбранного уровня */}
      <section
        className={`rounded-2xl p-5 md:p-6 border-2 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
          bossCompleted
            ? 'bg-emerald-500/10 border-emerald-500/50'
            : bossUnlocked
              ? 'bg-gradient-to-r from-amber-500/15 via-sky-500/10 to-emerald-500/15 border-amber-500'
              : 'bg-slate-100/80 dark:bg-slate-900/60 border-dashed border-slate-300 dark:border-slate-700'
        }`}
      >
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
            <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400 uppercase tracking-wider">
              <Trophy className="w-4 h-4" />
              Финальный экзамен Уровня {levelFilter}
            </span>
            {bossCase.modulesCovered.map((tag) => (
              <span
                key={tag}
                className="px-2 py-0.5 rounded-md bg-white/70 dark:bg-slate-800 text-[11px] font-bold"
              >
                {tag}
              </span>
            ))}
            {bossCompleted && (
              <span className="px-2 py-0.5 rounded-md bg-emerald-500 text-white text-[11px] font-black">
                СДАН ✓
              </span>
            )}
          </div>
          <h3 className="text-lg font-extrabold">{bossCase.title}</h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {bossCase.car} — {bossCase.story}
          </p>
        </div>

        <div className="shrink-0 flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2">
          <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
            Прогресс уровня: {levelCompletedCount} / {levelModules.length} модулей
          </div>
          {bossUnlocked ? (
            <button
              type="button"
              onClick={() => setOpenBossLevel(levelFilter)}
              className="px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold inline-flex items-center justify-center gap-2 shadow-md transition-colors"
            >
              <Trophy className="w-4 h-4" />
              <span>
                {bossCompleted
                  ? 'Перепройти финальный кейс'
                  : `Запустить кейс (+${bossCase.rewardXp} XP · +${bossCase.rewardRub.toLocaleString('ru-RU')} ₽)`}
              </span>
            </button>
          ) : (
            <span className="px-5 py-3 rounded-xl bg-slate-200/70 dark:bg-slate-800 text-slate-500 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-not-allowed">
              <Lock className="w-4 h-4" />
              <span>Откроется после всех модулей уровня</span>
            </span>
          )}
        </div>
      </section>

      <LevelBossModal
        boss={openBossLevel ? LEVEL_BOSS_CASES[openBossLevel] : null}
        alreadyCompleted={openBossLevel ? state.completedMissions.includes(`level-boss-${openBossLevel}`) : false}
        onClose={() => setOpenBossLevel(null)}
        onComplete={(lvl) => completeLevelBoss(lvl)}
      />
    </div>
  );
};
