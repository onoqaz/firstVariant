import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Brain,
  Calculator,
  CheckCircle2,
  ListOrdered,
  MousePointerClick,
  RotateCcw,
  Ruler,
  Scale,
  ShieldAlert,
} from 'lucide-react';
import { gameSfx } from '../games/gameSfx';
import { ChallengeVisualSvg, VISUAL_CHALLENGES } from '../quiz/VisualQuizChallenges';
import type { SubchapterQuestion, SubchapterQuestionAnchors } from '../../types/course';

interface SubchapterCheckBlockProps {
  questions: SubchapterQuestion[];
  isClosed: boolean;
  onAllSolved: () => void;
}

function deterministicShuffle<T>(arr: T[], seedStr: string): T[] {
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const AnchorsStrip: React.FC<{ anchors?: SubchapterQuestionAnchors }> = ({ anchors }) => {
  if (!anchors) return null;
  const hasAny = anchors.norms || anchors.mnemonic || anchors.trap || anchors.contrast;
  if (!hasAny) return null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
      {anchors.norms && (
        <div className="p-2.5 rounded-lg bg-sky-500/10 border border-sky-500/30 text-[12px] flex items-start gap-2">
          <Ruler className="w-3.5 h-3.5 text-sky-500 shrink-0 mt-0.5" />
          <span>
            <strong className="text-sky-700 dark:text-sky-300">Эталон:</strong> {anchors.norms}
          </span>
        </div>
      )}
      {anchors.mnemonic && (
        <div className="p-2.5 rounded-lg bg-violet-500/10 border border-violet-500/30 text-[12px] flex items-start gap-2">
          <Brain className="w-3.5 h-3.5 text-violet-500 shrink-0 mt-0.5" />
          <span>
            <strong className="text-violet-700 dark:text-violet-300">Якорь:</strong> {anchors.mnemonic}
          </span>
        </div>
      )}
      {anchors.trap && (
        <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-[12px] flex items-start gap-2">
          <ShieldAlert className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
          <span>
            <strong className="text-rose-700 dark:text-rose-300">Ловушка:</strong> {anchors.trap}
          </span>
        </div>
      )}
      {anchors.contrast && (
        <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[12px] flex items-start gap-2">
          <Scale className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
          <span>
            <strong className="text-amber-700 dark:text-amber-300">Контраст:</strong>{' '}
            {anchors.contrast.left} ↔ {anchors.contrast.right}
          </span>
        </div>
      )}
    </div>
  );
};

const NumericCheckView: React.FC<{
  q: SubchapterQuestion;
  solved: boolean;
  onSolve: () => void;
}> = ({ q, solved, onSolve }) => {
  const [input, setInput] = useState('');
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'bad' | 'warn'; text: string } | null>(null);
  const [showHint, setShowHint] = useState(false);

  const handleCheck = () => {
    if (solved || q.numericAnswer === undefined) return;
    const val = Number(input.trim().replace(',', '.'));
    if (!Number.isFinite(val)) {
      setFeedback({ tone: 'warn', text: 'Введите число (можно через точку или запятую).' });
      return;
    }
    const tol = q.numericTolerance ?? Math.max(0.2, Math.abs(q.numericAnswer) * 0.05);
    if (Math.abs(val - q.numericAnswer) <= tol) {
      gameSfx.playSuccessStep();
      setFeedback({ tone: 'ok', text: q.explanation });
      onSolve();
      return;
    }

    gameSfx.playZapError();
    const ratio = q.numericAnswer !== 0 ? val / q.numericAnswer : 0;
    if (ratio > 800 && ratio < 1200) {
      setFeedback({
        tone: 'warn',
        text: `Похоже, ты ошибся в приставке (×1000)! Проверь единицы: нужно ввести в «${q.numericUnit}».`,
      });
    } else if (ratio > 0.0008 && ratio < 0.0012) {
      setFeedback({
        tone: 'warn',
        text: `Похоже, ты ошибся в приставке (÷1000)! Проверь единицы: нужно ввести в «${q.numericUnit}».`,
      });
    } else {
      setFeedback({
        tone: 'bad',
        text: `Пока не точно (${val} ${q.numericUnit}). Попробуй пересчитать${q.formulaHint ? ` — формула: ${q.formulaHint}` : ''}.`,
      });
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 text-[12px] font-extrabold">
          <Calculator className="w-3.5 h-3.5" />
          Расчётная задача
        </div>
        {q.formulaHint && !solved && (
          <button
            type="button"
            onClick={() => setShowHint((v) => !v)}
            className="text-[12px] font-bold text-amber-600 dark:text-amber-400 hover:underline"
          >
            {showHint ? `Подсказка: ${q.formulaHint}` : 'Показать формулу'}
          </button>
        )}
      </div>

      {!solved && (
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            id={`numeric-check-${q.id}`}
            name={`numeric-check-${q.id}`}
            type="text"
            inputMode="decimal"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCheck();
            }}
            placeholder={`Ответ (${q.numericUnit ?? ''})`}
            aria-label={`Ответ в ${q.numericUnit ?? 'числах'}`}
            className="w-40 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-mono text-sm font-bold focus:outline-none focus:border-sky-500"
          />
          <span className="text-xs font-extrabold text-slate-500">{q.numericUnit}</span>
          <button
            type="button"
            onClick={handleCheck}
            className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-extrabold"
          >
            Проверить расчёт
          </button>
        </div>
      )}

      {feedback && !solved && (
        <div
          className={`p-3 rounded-lg text-xs font-semibold flex items-start gap-2 border ${
            feedback.tone === 'warn'
              ? 'bg-amber-500/10 border-amber-500/40 text-amber-800 dark:text-amber-200'
              : 'bg-rose-500/10 border-rose-500/40 text-rose-700 dark:text-rose-300'
          }`}
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{feedback.text}</span>
        </div>
      )}

      {solved && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-800 dark:text-emerald-200 leading-relaxed space-y-1">
          <div>
            <strong>Эталон: {q.numericAnswer} {q.numericUnit}.</strong> {q.explanation}
          </div>
          <AnchorsStrip anchors={q.anchors} />
        </div>
      )}
    </div>
  );
};

const VisualCheckView: React.FC<{
  q: SubchapterQuestion;
  solved: boolean;
  onSolve: () => void;
}> = ({ q, solved, onSolve }) => {
  const [pickedId, setPickedId] = useState<string | null>(null);
  const challenge = useMemo(
    () => VISUAL_CHALLENGES.find((c) => c.id === q.visualChallengeId),
    [q.visualChallengeId]
  );

  if (!challenge) return null;
  const pickedOpt = challenge.options.find((o) => o.id === pickedId);

  const handlePick = (optId: string, isCorrect: boolean) => {
    if (solved) return;
    setPickedId(optId);
    if (isCorrect) {
      gameSfx.playSuccessStep();
      onSolve();
    } else {
      gameSfx.playZapError();
    }
  };

  return (
    <div className="space-y-3">
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[12px] font-extrabold">
        <MousePointerClick className="w-3.5 h-3.5" />
        Ткни в дефект · {challenge.title}
      </div>

      <ChallengeVisualSvg kind={challenge.kind} />

      <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">{challenge.prompt}</div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {challenge.options.map((opt) => {
          const highlightGreen = solved && opt.isCorrect;
          const isBad = pickedId === opt.id && !opt.isCorrect && !solved;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={solved}
              onClick={() => handlePick(opt.id, opt.isCorrect)}
              className={`p-2.5 rounded-xl border text-left transition-all ${
                highlightGreen
                  ? 'bg-emerald-500/15 border-emerald-500 text-emerald-800 dark:text-emerald-200'
                  : isBad
                    ? 'bg-rose-500/15 border-rose-500 text-rose-700 dark:text-rose-300'
                    : solved
                      ? 'bg-white/40 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 text-slate-400'
                      : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 hover:border-sky-500'
              }`}
            >
              <div className="text-xs font-extrabold">{opt.label}</div>
              {opt.sub && <div className="text-[11px] font-mono opacity-80 mt-0.5">{opt.sub}</div>}
            </button>
          );
        })}
      </div>

      {pickedOpt && !pickedOpt.isCorrect && !solved && (
        <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/35 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            <strong>Разбор ошибки:</strong> {pickedOpt.feedback}
          </span>
        </div>
      )}

      {solved && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-800 dark:text-emerald-200 leading-relaxed">
          <strong>Верно!</strong> {challenge.options.find((o) => o.isCorrect)?.feedback}
        </div>
      )}
    </div>
  );
};

const OrderCheckView: React.FC<{
  q: SubchapterQuestion;
  solved: boolean;
  onSolve: () => void;
}> = ({ q, solved, onSolve }) => {
  const shuffled = useMemo(
    () => deterministicShuffle(q.orderSteps || [], q.id),
    [q.orderSteps, q.id]
  );
  const [doneIds, setDoneIds] = useState<string[]>([]);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const correctOrder = q.correctOrder || [];

  const handlePick = (stepId: string) => {
    if (solved || doneIds.includes(stepId)) return;
    const expected = correctOrder[doneIds.length];
    if (stepId === expected) {
      gameSfx.playSuccessStep();
      setErrMsg(null);
      const next = [...doneIds, stepId];
      setDoneIds(next);
      if (next.length === correctOrder.length) {
        onSolve();
      }
    } else {
      gameSfx.playZapError();
      setErrMsg(
        `Не этот шаг! Сейчас нужен шаг №${doneIds.length + 1} по логике безопасности и диагностики. Попробуй другой вариант.`
      );
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[12px] font-extrabold">
          <ListOrdered className="w-3.5 h-3.5" />
          Порядок шагов ({solved ? correctOrder.length : doneIds.length}/{correctOrder.length})
        </span>
        {!solved && doneIds.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setDoneIds([]);
              setErrMsg(null);
            }}
            className="inline-flex items-center gap-1 text-[12px] font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <RotateCcw className="w-3 h-3" /> Сбросить
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {shuffled.map((s) => {
          const orderNum = solved ? correctOrder.indexOf(s.id) : doneIds.indexOf(s.id);
          const done = orderNum >= 0;
          return (
            <button
              key={s.id}
              type="button"
              disabled={solved || done}
              onClick={() => handlePick(s.id)}
              className={`p-3 rounded-xl border text-left text-xs font-semibold flex items-start gap-2.5 transition-all ${
                done
                  ? 'bg-emerald-500/15 border-emerald-500 text-emerald-800 dark:text-emerald-200'
                  : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 hover:border-sky-500'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-lg text-[12px] font-black flex items-center justify-center shrink-0 ${
                  done ? 'bg-emerald-500 text-white' : 'bg-slate-200 dark:bg-slate-700'
                }`}
              >
                {done ? orderNum + 1 : '?'}
              </span>
              <span>{s.text}</span>
            </button>
          );
        })}
      </div>

      {errMsg && !solved && (
        <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/35 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errMsg}</span>
        </div>
      )}

      {solved && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-800 dark:text-emerald-200 leading-relaxed">
          <strong>Пояснение:</strong> {q.explanation}
        </div>
      )}
    </div>
  );
};

export const SubchapterCheckBlock: React.FC<SubchapterCheckBlockProps> = ({
  questions,
  isClosed,
  onAllSolved,
}) => {
  const [selectedOpts, setSelectedOpts] = useState<Record<string, string>>({});
  const [solvedMap, setSolvedMap] = useState<Record<string, boolean>>({});

  const markSolved = (qId: string) => {
    const next = { ...solvedMap, [qId]: true };
    setSolvedMap(next);
    if (questions.every((q) => next[q.id])) {
      onAllSolved();
    }
  };

  const handleMcqPick = (q: SubchapterQuestion, optId: string) => {
    if (isClosed || solvedMap[q.id]) return;
    setSelectedOpts((prev) => ({ ...prev, [q.id]: optId }));
    if (optId === q.correctOptionId) {
      gameSfx.playSuccessStep();
      markSolved(q.id);
    } else {
      gameSfx.playZapError();
    }
  };

  return (
    <div className="space-y-5">
      {questions.map((q, qIdx) => {
        const solved = isClosed || Boolean(solvedMap[q.id]);
        const chosenId = selectedOpts[q.id];
        const chosenOpt = q.options?.find((o) => o.id === chosenId);

        return (
          <div
            key={q.id}
            className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3"
          >
            <div className="text-sm font-extrabold flex items-start gap-2">
              <span
                className={`w-6 h-6 rounded-lg text-xs font-black flex items-center justify-center shrink-0 mt-0.5 ${
                  solved
                    ? 'bg-emerald-500 text-white'
                    : 'bg-sky-500/20 text-sky-600 dark:text-sky-400'
                }`}
              >
                {solved ? <CheckCircle2 className="w-4 h-4" /> : qIdx + 1}
              </span>
              <span className="leading-snug">{q.prompt}</span>
            </div>

            {q.kind === 'mcq' && q.options && (
              <>
                <div className="space-y-2">
                  {q.options.map((opt) => {
                    const isCorrectOpt = opt.id === q.correctOptionId;
                    const isPickedWrong = chosenId === opt.id && !isCorrectOpt && !solved;
                    const highlightGreen = solved && isCorrectOpt;

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={solved}
                        onClick={() => handleMcqPick(q, opt.id)}
                        className={`w-full p-3 rounded-xl border text-left text-xs font-semibold leading-relaxed transition-all flex items-start gap-2.5 ${
                          highlightGreen
                            ? 'bg-emerald-500/15 border-emerald-500 text-emerald-800 dark:text-emerald-200'
                            : isPickedWrong
                              ? 'bg-rose-500/15 border-rose-500 text-rose-700 dark:text-rose-300'
                              : solved
                                ? 'bg-white/40 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 text-slate-400'
                                : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 hover:border-sky-500 cursor-pointer'
                        }`}
                      >
                        <span className="uppercase font-black text-[12px] px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 shrink-0">
                          {opt.id}
                        </span>
                        <span>{opt.text}</span>
                      </button>
                    );
                  })}
                </div>

                {chosenOpt && chosenOpt.id !== q.correctOptionId && !solved && (
                  <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/35 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{chosenOpt.feedback}</span>
                  </div>
                )}

                {solved && (
                  <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-800 dark:text-emerald-200 leading-relaxed space-y-1">
                    <div>
                      <strong>Пояснение:</strong> {q.explanation}
                    </div>
                    <AnchorsStrip anchors={q.anchors} />
                  </div>
                )}
              </>
            )}

            {q.kind === 'numeric' && (
              <NumericCheckView q={q} solved={solved} onSolve={() => markSolved(q.id)} />
            )}

            {q.kind === 'visual' && (
              <VisualCheckView q={q} solved={solved} onSolve={() => markSolved(q.id)} />
            )}

            {q.kind === 'order' && (
              <OrderCheckView q={q} solved={solved} onSolve={() => markSolved(q.id)} />
            )}
          </div>
        );
      })}
    </div>
  );
};
