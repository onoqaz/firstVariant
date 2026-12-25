import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Trophy, X } from 'lucide-react';
import { gameSfx } from '../games/gameSfx';
import type { LevelBossCase } from './levelBossData';

interface LevelBossModalProps {
  boss: LevelBossCase | null;
  alreadyCompleted: boolean;
  onClose: () => void;
  onComplete: (level: 1 | 2 | 3 | 4) => void;
}

export const LevelBossModal: React.FC<LevelBossModalProps> = ({
  boss,
  alreadyCompleted,
  onClose,
  onComplete,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'bad'; text: string } | null>(null);
  const [finished, setFinished] = useState(false);

  if (!boss) return null;
  const step = boss.steps[stepIdx];

  const handlePick = (optId: string) => {
    const opt = step.options.find((o) => o.id === optId);
    if (!opt) return;
    setPicked(optId);
    if (opt.isCorrect) {
      gameSfx.playSuccessStep();
      setFeedback({ tone: 'ok', text: opt.feedback });
      if (stepIdx + 1 >= boss.steps.length) {
        window.setTimeout(() => {
          gameSfx.playVictory();
          setFinished(true);
          onComplete(boss.level);
        }, 700);
      } else {
        window.setTimeout(() => {
          setStepIdx((i) => i + 1);
          setPicked(null);
          setFeedback(null);
        }, 900);
      }
    } else {
      gameSfx.playZapError();
      setFeedback({ tone: 'bad', text: opt.feedback });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 border border-amber-500/50 rounded-2xl shadow-2xl p-5 md:p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[12px] font-extrabold uppercase">
              <Trophy className="w-3.5 h-3.5" />
              Финальный кейс уровня {boss.level}
            </div>
            <h2 className="text-lg md:text-xl font-extrabold mt-1">{boss.title}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{boss.car}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Закрыть экзамен"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {finished ? (
          <div className="py-6 text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
              <Trophy className="w-9 h-9" />
            </div>
            <h3 className="text-2xl font-extrabold">Экзамен уровня {boss.level} сдан!</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {alreadyCompleted
                ? 'Повторное прохождение завершено — блестящее подтверждение мастерства!'
                : `Начислено +${boss.rewardXp} XP и +${boss.rewardRub.toLocaleString('ru-RU')} ₽ в кассу бокса!`}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-extrabold"
            >
              Вернуться в учебник
            </button>
          </div>
        ) : (
          <>
            <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200 dark:border-slate-700 leading-relaxed">
              {boss.story}
            </p>

            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-extrabold">
                <span className="text-sky-600 dark:text-sky-400">
                  {step.title} ({step.moduleTag})
                </span>
                <span className="text-slate-400">
                  Этап {stepIdx + 1} / {boss.steps.length}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {step.dataLines.map((line) => (
                  <div
                    key={line.label}
                    className={`p-2.5 rounded-xl border font-mono text-xs ${
                      line.tone === 'bad'
                        ? 'bg-rose-500/10 border-rose-500/40 text-rose-700 dark:text-rose-300'
                        : line.tone === 'warn'
                          ? 'bg-amber-500/10 border-amber-500/40 text-amber-700 dark:text-amber-300'
                          : line.tone === 'good'
                            ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                            : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="text-[11px] opacity-75">{line.label}</div>
                    <div className="font-black mt-0.5">{line.value}</div>
                  </div>
                ))}
              </div>

              <div className="text-sm font-extrabold">{step.prompt}</div>

              <div className="space-y-2">
                {step.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handlePick(opt.id)}
                    className={`w-full p-3 rounded-xl border text-left text-xs font-bold transition-colors ${
                      picked === opt.id && !opt.isCorrect
                        ? 'bg-rose-500/15 border-rose-500 text-rose-700 dark:text-rose-300'
                        : picked === opt.id && opt.isCorrect
                          ? 'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                          : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-sky-500'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {feedback && (
                <div
                  className={`p-3 rounded-xl border text-xs font-semibold flex items-start gap-2 ${
                    feedback.tone === 'ok'
                      ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                      : 'bg-rose-500/10 border-rose-500/40 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {feedback.tone === 'ok' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{feedback.text}</span>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
