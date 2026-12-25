import React, { useEffect, useMemo, useState } from 'react';
import {
  Brain,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flame,
  Ruler,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useProgress } from '../../store/useProgressStore';
import { getQuiz } from '../../shared/api/courseRepo';
import { gameSfx } from '../games/gameSfx';
import type { ModuleQuiz, QuizItem } from '../../types/course';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_WARMUP_MODULES = 5;

interface WarmupWidgetProps {
  currentModuleId: string;
}

function cleanText(s: string): string {
  return s.replace(/\*\*/g, '').replace(/`/g, '').replace(/\s+/g, ' ').trim();
}

export const WarmupWidget: React.FC<WarmupWidgetProps> = ({ currentModuleId }) => {
  const { state, rateQuestion, completeMission } = useProgress();
  const [open, setOpen] = useState(false);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [answered, setAnswered] = useState<Record<string, 'known' | 'wrong'>>({});

  const missionKey = `warmup-mod-${currentModuleId}`;
  const bonusClaimed = state.completedMissions.includes(missionKey);

  // Build list of previously studied module IDs (prioritize modules with wrong/unsure stats, then recent)
  const prevModuleIds = useMemo(() => {
    const ids = new Set<string>(state.completedModules);
    for (const [mId, chs] of Object.entries(state.completedChapters)) {
      if (chs.length > 0) ids.add(mId);
    }
    ids.delete(currentModuleId);

    const priorityIds = new Set<string>();
    for (const [qId, stat] of Object.entries(state.questionStats)) {
      if (stat.rating === 'wrong' || stat.rating === 'unsure') {
        const modMatch = qId.match(/^(\d+[a-z]?)-/i);
        if (modMatch && ids.has(modMatch[1])) priorityIds.add(modMatch[1]);
      }
    }

    const prioritized = [...priorityIds];
    const rest = [...ids].filter((id) => !priorityIds.has(id)).reverse();
    return [...prioritized, ...rest].slice(0, MAX_WARMUP_MODULES);
    // Snapshot once per module visit so answering doesn't re-fetch quizzes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentModuleId]);

  const [loadedQuizzes, setLoadedQuizzes] = useState<ModuleQuiz[]>([]);

  useEffect(() => {
    if (prevModuleIds.length === 0) {
      setLoadedQuizzes([]);
      return;
    }

    let cancelled = false;
    Promise.all(prevModuleIds.map((mId) => getQuiz(mId).catch(() => null))).then((results) => {
      if (!cancelled) {
        setLoadedQuizzes(results.filter((q): q is ModuleQuiz => q !== null));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [prevModuleIds]);

  // Select 3 spaced-repetition questions (prioritize wrong/unsure/stale > unseen rich-anchor items)
  const items = useMemo<{ moduleId: string; item: QuizItem }[]>(() => {
    if (loadedQuizzes.length === 0) return [];
    const now = Date.now();
    const candidates: { moduleId: string; item: QuizItem; score: number }[] = [];

    for (const q of loadedQuizzes) {
      for (const item of q.items) {
        const stat = state.questionStats[item.id];
        let score = 0;
        if (stat?.rating === 'wrong') score = 100;
        else if (stat?.rating === 'unsure') score = 80;
        else if (!stat) score = item.hasRichAnchors ? 65 : 45;
        else if (now - stat.updatedAt > SEVEN_DAYS_MS) score = 55;
        else score = 5;
        candidates.push({ moduleId: q.moduleId, item, score });
      }
    }

    candidates.sort((a, b) => b.score - a.score);
    return candidates.slice(0, 3).map(({ moduleId, item }) => ({ moduleId, item }));
    // Snapshot once per quiz load so answering doesn't shuffle the card out from under the user
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadedQuizzes]);

  if (items.length === 0) return null;

  const doneCount = Object.keys(answered).length;
  const allDone = doneCount >= items.length;

  const handleMark = (itemId: string, rating: 'known' | 'wrong') => {
    rateQuestion(itemId, rating);
    const next = { ...answered, [itemId]: rating };
    setAnswered(next);
    if (rating === 'known') gameSfx.playSuccessStep();
    else gameSfx.playClick();

    if (Object.keys(next).length >= items.length && !bonusClaimed) {
      gameSfx.playVictory();
      completeMission(missionKey, 15);
    }
  };

  return (
    <div className="bg-gradient-to-r from-amber-500/10 via-slate-900/5 to-sky-500/10 border border-amber-500/35 rounded-2xl overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-4 md:px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-amber-500/5 transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-500 flex items-center justify-center shrink-0">
            <Flame className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-extrabold flex items-center gap-2 flex-wrap">
              <span>Разминка памяти (3 вопроса из прошлых модулей)</span>
              {bonusClaimed && (
                <span className="px-2 py-0.5 rounded-md text-[11px] font-black bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                  +15 XP получено ✓
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-extrabold text-amber-600 dark:text-amber-400">
            {doneCount}/{items.length}
          </span>
          {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </button>

      {open && (
        <div className="px-4 md:px-5 pb-5 pt-2 border-t border-amber-500/20 space-y-3">
          {items.map(({ moduleId, item }, idx) => {
            const isRev = Boolean(revealed[item.id]);
            const mark = answered[item.id];
            return (
              <div
                key={item.id}
                className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 text-[12px] font-bold">
                  <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    Из модуля {moduleId} · Вопрос #{idx + 1}
                  </span>
                  {mark && (
                    <span className={mark === 'known' ? 'text-emerald-500' : 'text-amber-500'}>
                      {mark === 'known' ? 'Вспомнил ✓' : 'Повторю позже'}
                    </span>
                  )}
                </div>

                <div className="text-xs sm:text-sm font-bold leading-relaxed">
                  {cleanText(item.question)}
                </div>

                {!isRev ? (
                  <button
                    type="button"
                    onClick={() => setRevealed((p) => ({ ...p, [item.id]: true }))}
                    className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-extrabold"
                  >
                    Проверить ответ
                  </button>
                ) : (
                  <div className="space-y-2.5">
                    <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                      {cleanText(item.answer)}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {item.norms && (
                        <div className="p-2 rounded-lg bg-sky-500/10 border border-sky-500/25 text-[12px] flex items-start gap-1.5">
                          <Ruler className="w-3.5 h-3.5 text-sky-500 shrink-0 mt-0.5" />
                          <span>{cleanText(item.norms)}</span>
                        </div>
                      )}
                      {item.mnemonic && (
                        <div className="p-2 rounded-lg bg-violet-500/10 border border-violet-500/25 text-[12px] flex items-start gap-1.5">
                          <Brain className="w-3.5 h-3.5 text-violet-500 shrink-0 mt-0.5" />
                          <span>{cleanText(item.mnemonic)}</span>
                        </div>
                      )}
                      {item.trap && (
                        <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/25 text-[12px] flex items-start gap-1.5 sm:col-span-2">
                          <ShieldAlert className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                          <span>
                            <strong>Ловушка:</strong> {cleanText(item.trap)}
                          </span>
                        </div>
                      )}
                    </div>

                    {!mark && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleMark(item.id, 'known')}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Помню чётко
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMark(item.id, 'wrong')}
                          className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-700 dark:text-amber-300 border border-amber-500/40 text-xs font-bold"
                        >
                          Подзабыл — вернуть позже
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {allDone && (
            <div className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              Разминка пройдена! Мозг прогрет — можно идти к подглаве.
            </div>
          )}
        </div>
      )}
    </div>
  );
};
