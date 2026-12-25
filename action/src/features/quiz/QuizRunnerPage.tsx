import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Gamepad2,
  Lock,
  RotateCcw,
  Star,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useProgress } from '../../store/useProgressStore';
import { getModuleSequenceInfo } from '../course/courseSequence';
import courseData from '../../data/courseData.json';
import { GENRE_META, getModuleGame } from '../games/registry';
import { gameSfx } from '../games/gameSfx';
import { isPassingStars, PASS_MAX_MISTAKES } from '../games/gameUtils';
import { RestorationBenchEngine } from '../games/engines/RestorationBenchEngine';
import { PointAndClickEngine } from '../games/engines/PointAndClickEngine';
import { InteractivePuzzleEngine } from '../games/engines/InteractivePuzzleEngine';
import { SimulatorMissionEngine } from '../games/engines/SimulatorMissionEngine';
import type { CourseModule } from '../../types/course';

const modules = courseData as CourseModule[];

export const QuizRunnerPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { state, recordGameResult } = useProgress();

  const [soundEnabled, setSoundEnabled] = useState(true);
  const [runKey, setRunKey] = useState(0);
  const [outcome, setOutcome] = useState<{ stars: 1 | 2 | 3; mistakes: number } | null>(null);

  const game = useMemo(() => getModuleGame(id), [id]);
  const mod = useMemo(() => modules.find((m) => m.id === id), [id]);

  const seq = useMemo(() => (mod ? getModuleSequenceInfo(mod.id, state) : undefined), [mod, state]);
  const nextMod = seq?.nextMod;

  const totalChapters = mod?.subchapters?.length ?? 0;
  const closedChapters = state.completedChapters[id ?? ''] ?? [];
  const isUnlocked = totalChapters > 0 && closedChapters.length >= totalChapters;

  useEffect(() => {
    setOutcome(null);
    setRunKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [id]);

  useEffect(() => {
    gameSfx.setEnabled(soundEnabled);
  }, [soundEnabled]);

  const handleRestart = () => {
    gameSfx.playClick();
    setOutcome(null);
    setRunKey((k) => k + 1);
  };

  const handleComplete = (stars: 1 | 2 | 3, mistakes: number) => {
    if (!game) return;
    if (isPassingStars(stars)) {
      recordGameResult(game.moduleId, stars, mistakes);
    }
    setOutcome({ stars, mistakes });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!game || !mod) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-4">
        <h1 className="text-2xl font-extrabold">Игра для модуля не найдена</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Модуль «{id}» отсутствует в учебнике.
        </p>
        <Link
          to="/course"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm bg-sky-600 text-white hover:bg-sky-500"
        >
          <ArrowLeft className="w-4 h-4" />
          К учебнику
        </Link>
      </div>
    );
  }

  // Жёсткая проверка: модуль закрыт, пока не изучены предыдущие
  if (seq && !seq.unlocked && seq.blockingMod) {
    const blockingMod = seq.blockingMod;
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white dark:bg-slate-900 border border-amber-500/40 rounded-2xl p-6 md:p-8 text-center space-y-5 shadow-lg">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
            <Lock className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              Модуль {mod.id} · {mod.shortTitle}
            </div>
            <h1 className="text-2xl font-extrabold">Модуль {mod.id} пока закрыт</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-lg mx-auto">
              Сначала изучи модуль {blockingMod.id} «{blockingMod.shortTitle}» и предыдущие модули курса — игра откроется после прохождения теории модуля {mod.id}.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              to={`/course/${blockingMod.id}`}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-extrabold bg-sky-600 hover:bg-sky-500 text-white transition-colors"
            >
              <BookOpen className="w-4 h-4" />
              <span>Перейти к модулю {blockingMod.id}</span>
            </Link>
            <Link
              to="/course"
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-bold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              К учебнику
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Hard gate: game opens ONLY after every subchapter in the module is confirmed
  if (!isUnlocked) {
    const pct = totalChapters > 0 ? Math.round((closedChapters.length / totalChapters) * 100) : 0;
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white dark:bg-slate-900 border border-amber-500/40 rounded-2xl p-6 md:p-8 text-center space-y-5 shadow-lg">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
            <Lock className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              Модуль {mod.id} · {mod.shortTitle}
            </div>
            <h1 className="text-2xl font-extrabold">
              Игра откроется после прочтения модуля {mod.id}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-lg mx-auto">
              Прочитай каждую подглаву по порядку и подтверди понимание ответами на 2 коротких вопроса. Как только все подглавы будут закрыты, здесь откроется практическая игра.
            </p>
          </div>

          <div className="max-w-md mx-auto space-y-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-slate-500 dark:text-slate-400">Закрыто подглав</span>
              <span className="text-amber-500">
                {closedChapters.length} из {totalChapters}
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-sky-500 to-emerald-500 transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              to={`/course/${mod.id}`}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-extrabold bg-sky-600 hover:bg-sky-500 text-white transition-colors"
            >
              <BookOpen className="w-4 h-4" />
              <span>Перейти к чтению модуля {mod.id}</span>
            </Link>
            <Link
              to="/course"
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-bold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              К учебнику
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const meta = GENRE_META[game.genre];
  const saved = state.gameResults[game.moduleId];

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* Top bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <Link
              to={`/course/${game.moduleId}`}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              К модулю {game.moduleId}
            </Link>
            <span className="px-2.5 py-1.5 rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400">
              Модуль {game.moduleId}
            </span>
            <span className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border ${meta.badgeClass}`}>
              <Gamepad2 className="w-3.5 h-3.5" />
              {meta.shortLabel}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              Зачёт: ≥ 2★ (≤ {PASS_MAX_MISTAKES} ошибок)
            </span>
            {saved?.completed && (
              <span className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30">
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={`w-3.5 h-3.5 ${
                      n <= saved.stars ? 'text-amber-400 fill-amber-400' : 'text-slate-400/40'
                    }`}
                  />
                ))}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
              title={soundEnabled ? 'Выключить звуки' : 'Включить звуки'}
              aria-label="Переключить звук"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-500" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            </button>
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Заново
            </button>
            <Link
              to={`/course/${game.moduleId}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-sky-600 dark:text-sky-400 bg-sky-500/10 hover:bg-sky-500/20"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Учебник
            </Link>
          </div>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-xl md:text-2xl font-extrabold">{game.title}</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">{game.briefing}</p>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <p className="text-xs italic text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-xl px-3 py-1.5">
              Клиент: {game.clientQuote}
            </p>
            {game.externalLink &&
              (game.externalLink.external ? (
                <a
                  href={game.externalLink.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-900 text-amber-300 border border-amber-500/40 hover:bg-slate-800"
                >
                  <span>{game.externalLink.label}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <Link
                  to={
                    game.externalLink.href.includes('fromModule=')
                      ? game.externalLink.href
                      : `${game.externalLink.href}${game.externalLink.href.includes('?') ? '&' : '?'}fromModule=${encodeURIComponent(game.moduleId)}`
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  <span>{game.externalLink.label}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              ))}
          </div>
        </div>
      </div>

      {/* Victory / Retake screen OR Active Game Engine */}
      {outcome ? (
        isPassingStars(outcome.stars) ? (
          <div className="bg-white dark:bg-slate-900 border border-emerald-500/40 rounded-2xl p-6 md:p-8 space-y-6 text-center shadow-lg">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
              <Trophy className="w-9 h-9" />
            </div>

            <div className="space-y-1">
              <h2 className="text-2xl md:text-3xl font-extrabold">Работа сдана!</h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Модуль {mod.id}: {mod.shortTitle}
              </p>
            </div>

            <div className="flex items-center justify-center gap-2">
              {[1, 2, 3].map((n) => (
                <Star
                  key={n}
                  className={`w-10 h-10 transition-transform ${
                    n <= outcome.stars
                      ? 'text-amber-400 fill-amber-400 scale-110'
                      : 'text-slate-300 dark:text-slate-700'
                  }`}
                />
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-extrabold">
              <span className="px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                Ошибок: {outcome.mistakes}
              </span>
              <span className="px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                {outcome.stars === 3 ? 'Безупречный ремонт (+80 XP · +3 500 ₽)' : 'Засчитано (+60 XP · +2 500 ₽)'}
              </span>
            </div>

            <div className="max-w-2xl mx-auto text-left bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Что закрепили на практике
              </div>
              {game.takeaways.map((t) => (
                <div key={t} className="flex items-start gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{t}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <RotateCcw className="w-4 h-4" />
                Переиграть
              </button>
              {nextMod && (
                <Link
                  to={`/course/${nextMod.id}`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-extrabold bg-sky-600 hover:bg-sky-500 text-white"
                >
                  <span>К следующему модулю (М{nextMod.id})</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
              <Link
                to="/course"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90"
              >
                К учебнику
              </Link>
            </div>
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-rose-500/40 rounded-2xl p-6 md:p-8 space-y-6 text-center shadow-lg">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-500/15 text-rose-500 flex items-center justify-center">
              <AlertTriangle className="w-9 h-9" />
            </div>

            <div className="space-y-1">
              <h2 className="text-2xl md:text-3xl font-extrabold">Работа не принята — нужна пересдача</h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Модуль {mod.id}: {mod.shortTitle}
              </p>
            </div>

            <div className="flex items-center justify-center gap-2">
              {[1, 2, 3].map((n) => (
                <Star
                  key={n}
                  className={`w-10 h-10 transition-transform ${
                    n <= 1
                      ? 'text-rose-400 fill-rose-400'
                      : 'text-slate-300 dark:text-slate-700'
                  }`}
                />
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-extrabold">
              <span className="px-3 py-1.5 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400">
                Ошибок: {outcome.mistakes} (для зачёта допускается не более {PASS_MAX_MISTAKES})
              </span>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-xl mx-auto">
              Слишком много ошибок для допуска. Звёзды и XP не начислены — повтори теорию и пересдай практику (порядок вариантов обновится).
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-extrabold bg-rose-600 hover:bg-rose-500 text-white"
              >
                <RotateCcw className="w-4 h-4" />
                Пересдать практику
              </button>
              <Link
                to={`/course/${mod.id}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <BookOpen className="w-4 h-4" />
                Повторить теорию модуля
              </Link>
            </div>
          </div>
        )
      ) : (
        <div key={`${game.moduleId}-${runKey}`}>
          {game.genre === 'restoration' && (
            <RestorationBenchEngine config={game} onComplete={handleComplete} />
          )}
          {game.genre === 'point-and-click' && (
            <PointAndClickEngine config={game} onComplete={handleComplete} />
          )}
          {game.genre === 'puzzle' && (
            <InteractivePuzzleEngine config={game} onComplete={handleComplete} />
          )}
          {game.genre === 'simulator' && (
            <SimulatorMissionEngine config={game} onComplete={handleComplete} />
          )}
        </div>
      )}
    </div>
  );
};
