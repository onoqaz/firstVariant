import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Cable,
  CheckCircle2,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { gameSfx } from '../gameSfx';
import { calculateStars, PASS_MAX_MISTAKES, shuffleArray } from '../gameUtils';
import type {
  CalibrationRound,
  ForensicRound,
  PuzzleGameConfig,
  SequenceRound,
  WirePatchRound,
} from '../types';

interface Props {
  config: PuzzleGameConfig;
  onComplete: (stars: 1 | 2 | 3, mistakes: number) => void;
}

const WirePatchView: React.FC<{
  round: WirePatchRound;
  onMistake: (msg: string) => void;
  onSolve: (msg: string) => void;
}> = ({ round, onMistake, onSolve }) => {
  const [rightPins] = useState(() => shuffleArray(round.rightPins));
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [pairs, setPairs] = useState<Record<string, string>>({});
  const [hasError, setHasError] = useState(false);
  const [allOk, setAllOk] = useState(false);

  const handleRightClick = (rightId: string) => {
    if (!selectedLeft || allOk) return;
    gameSfx.playClick();
    setHasError(false);
    setPairs((prev) => {
      const next = { ...prev };
      // remove existing link pointing to same rightId
      for (const k of Object.keys(next)) {
        if (next[k] === rightId) delete next[k];
      }
      next[selectedLeft] = rightId;
      return next;
    });
    setSelectedLeft(null);
  };

  const handleCheck = () => {
    const leftIds = round.leftPins.map((p) => p.id);
    if (leftIds.some((id) => !pairs[id])) {
      onMistake('Подключи все провода перед проверкой!');
      return;
    }
    const correctCount = leftIds.filter((id) => pairs[id] === round.solution[id]).length;
    if (correctCount < leftIds.length) {
      gameSfx.playZapError();
      setHasError(true);
      const wrong = leftIds.find((id) => pairs[id] !== round.solution[id]);
      const pin = wrong ? round.leftPins.find((p) => p.id === wrong) : undefined;
      const hint = wrong
        ? (round.wrongExplanation[wrong] ??
          `Ошибка на линии «${pin?.label ?? wrong}» — проверь назначение контакта.`)
        : 'Перепроверь назначение контактов.';
      onMistake(`Верно подключено: ${correctCount} из ${leftIds.length}. ${hint}`);
      return;
    }
    setHasError(false);
    setAllOk(true);
    gameSfx.playSuccessStep();
    onSolve(round.successFeedback);
  };

  const rowH = 58;
  const svgH = Math.max(round.leftPins.length, rightPins.length) * rowH + 20;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[1fr_110px_1fr] sm:grid-cols-[1fr_160px_1fr] gap-2 items-start">
        <div className="space-y-2">
          <div className="text-[12px] font-extrabold uppercase text-slate-500 text-center">
            {round.leftTitle}
          </div>
          {round.leftPins.map((pin) => {
            const active = selectedLeft === pin.id;
            return (
              <button
                key={pin.id}
                type="button"
                disabled={allOk}
                onClick={() => {
                  gameSfx.playClick();
                  setSelectedLeft(pin.id);
                }}
                className={`w-full h-[50px] px-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-all ${
                  allOk
                    ? 'bg-emerald-500/15 border-emerald-500'
                    : hasError
                      ? 'bg-amber-500/10 border-amber-500/60'
                      : active
                        ? 'bg-sky-500/20 border-sky-500 ring-2 ring-sky-500/30'
                        : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 hover:border-sky-400'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-extrabold truncate">{pin.label}</div>
                  {pin.sub && <div className="text-[11px] text-slate-500 truncate">{pin.sub}</div>}
                </div>
                <span
                  className="w-4 h-4 rounded-full border-2 border-white shrink-0"
                  style={{ backgroundColor: pin.color }}
                />
              </button>
            );
          })}
        </div>

        {/* SVG wires middle */}
        <div className="pt-5">
          <svg viewBox={`0 0 160 ${svgH}`} className="w-full h-auto block">
            {round.leftPins.map((lp, li) => {
              const targetId = pairs[lp.id];
              if (!targetId) return null;
              const ri = rightPins.findIndex((rp) => rp.id === targetId);
              if (ri < 0) return null;
              const y1 = li * rowH + 34;
              const y2 = ri * rowH + 34;
              return (
                <path
                  key={`${lp.id}-${targetId}`}
                  d={`M 0 ${y1} C 80 ${y1}, 80 ${y2}, 160 ${y2}`}
                  fill="none"
                  stroke={allOk ? '#10b981' : hasError ? '#f59e0b' : lp.color}
                  strokeWidth={hasError ? 4.5 : 4}
                  strokeLinecap="round"
                  strokeDasharray={hasError ? '6 4' : undefined}
                />
              );
            })}
          </svg>
        </div>

        <div className="space-y-2">
          <div className="text-[12px] font-extrabold uppercase text-slate-500 text-center">
            {round.rightTitle}
          </div>
          {rightPins.map((pin) => {
            const isLinked = Object.values(pairs).includes(pin.id);
            return (
              <button
                key={pin.id}
                type="button"
                disabled={allOk}
                onClick={() => handleRightClick(pin.id)}
                className={`w-full h-[50px] px-2.5 rounded-xl border text-left flex items-center gap-2 transition-all ${
                  allOk && isLinked
                    ? 'bg-emerald-500/15 border-emerald-500'
                    : hasError && isLinked
                      ? 'bg-amber-500/10 border-amber-500/60'
                      : selectedLeft
                        ? 'bg-amber-500/10 border-amber-500/60 hover:bg-amber-500/20'
                        : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700'
                }`}
              >
                <span
                  className="w-4 h-4 rounded-full border-2 border-white shrink-0 bg-slate-500"
                  title="Клемма подключения"
                />
                <div className="min-w-0">
                  <div className="text-xs font-extrabold truncate">{pin.label}</div>
                  {pin.sub && <div className="text-[11px] text-slate-500 truncate">{pin.sub}</div>}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handleCheck}
          disabled={allOk}
          className="flex-1 py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-extrabold flex items-center justify-center gap-2"
        >
          <Cable className="w-4 h-4" />
          Проверить распиновку ({Object.keys(pairs).length}/{round.leftPins.length})
        </button>
        <button
          type="button"
          disabled={allOk}
          onClick={() => {
            setPairs({});
            setHasError(false);
            setSelectedLeft(null);
          }}
          className="py-2.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 flex items-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Сбросить провода
        </button>
      </div>
    </div>
  );
};

const SequenceView: React.FC<{
  round: SequenceRound;
  onMistake: (msg: string) => void;
  onSolve: (msg: string) => void;
}> = ({ round, onMistake, onSolve }) => {
  const [shuffled] = useState(() => shuffleArray(round.steps));
  const [pickedOrder, setPickedOrder] = useState<string[]>([]);
  const [hasError, setHasError] = useState(false);

  const handleToggle = (stepId: string) => {
    setHasError(false);
    gameSfx.playClick();
    setPickedOrder((prev) =>
      prev.includes(stepId) ? prev.filter((id) => id !== stepId) : [...prev, stepId]
    );
  };

  const handleCheck = () => {
    if (pickedOrder.length < round.correctOrder.length) return;
    const mismatchIdx = round.correctOrder.findIndex((id, idx) => pickedOrder[idx] !== id);
    if (mismatchIdx === -1) {
      gameSfx.playSuccessStep();
      setHasError(false);
      onSolve(round.successFeedback);
      return;
    }
    gameSfx.playZapError();
    setHasError(true);
    const wrongStepId = pickedOrder[mismatchIdx];
    const wrongStep = round.steps.find((s) => s.id === wrongStepId);
    onMistake(
      `Нарушен порядок на шаге #${mismatchIdx + 1}: ${wrongStep?.dangerNote ?? 'Проверь безопасную последовательность действий!'}`
    );
  };

  return (
    <div className="space-y-3">
      <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
        Выбрано шагов: {pickedOrder.length} / {round.correctOrder.length} (кликни повторно, чтобы снять номер)
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {shuffled.map((s) => {
          const orderNum = pickedOrder.indexOf(s.id);
          const picked = orderNum >= 0;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => handleToggle(s.id)}
              className={`p-3.5 rounded-xl border text-left transition-all flex items-start gap-3 ${
                picked
                  ? hasError
                    ? 'bg-amber-500/15 border-amber-500/70'
                    : 'bg-sky-500/15 border-sky-500'
                  : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 hover:border-sky-500'
              }`}
            >
              <span
                className={`w-7 h-7 rounded-lg flex items-center justify-center font-black text-xs shrink-0 ${
                  picked
                    ? hasError
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-sky-600 text-white'
                    : 'bg-slate-200 dark:bg-slate-700'
                }`}
              >
                {picked ? orderNum + 1 : '·'}
              </span>
              <div>
                <div className="text-xs font-extrabold">{s.label}</div>
                {s.sub && <div className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">{s.sub}</div>}
              </div>
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-2 pt-1">
        <button
          type="button"
          disabled={pickedOrder.length < round.correctOrder.length}
          onClick={handleCheck}
          className="flex-1 py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-extrabold"
        >
          Проверить порядок ({pickedOrder.length}/{round.correctOrder.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setPickedOrder([]);
            setHasError(false);
          }}
          className="py-2.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Сбросить
        </button>
      </div>
    </div>
  );
};

const CalibrationView: React.FC<{
  round: CalibrationRound;
  onMistake: (msg: string) => void;
  onSolve: (msg: string) => void;
}> = ({ round, onMistake, onSolve }) => {
  const [orderedControls] = useState(() => {
    const toggles = shuffleArray(round.controls.filter((c) => c.type === 'toggle'));
    const sliders = round.controls.filter((c) => c.type !== 'toggle');
    return [...toggles, ...sliders];
  });
  const [values, setValues] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    for (const c of round.controls) init[c.id] = c.initial;
    return init;
  });
  const [verified, setVerified] = useState(false);

  const gaugeValues = useMemo(() => {
    const res: Record<string, number> = {};
    for (const g of round.gauges) {
      if (g.formulaKey === 'ac-lp') {
        const flushed = values['rad-clean'] ?? 0;
        const txv = values['txv-replace'] ?? 0;
        const charge = values['freon'] ?? 40;
        res[g.id] = Number((0.2 + txv * 1.4 + (charge / 100) * 0.9 - (flushed ? 0.1 : 0)).toFixed(1));
      } else if (g.formulaKey === 'ac-hp') {
        const flushed = values['rad-clean'] ?? 0;
        const txv = values['txv-replace'] ?? 0;
        const charge = values['freon'] ?? 40;
        res[g.id] = Number((24 - txv * 6.5 - flushed * 5.2 + ((charge - 60) / 40) * 2.4).toFixed(1));
      } else if (g.formulaKey === 'clockspring-turns') {
        res[g.id] = Number((values['turns'] ?? 0).toFixed(1));
      } else if (g.formulaKey === 'sas-angle') {
        const locked = values['lock-wheel'] ?? 0;
        const turns = Math.abs(values['turns'] ?? 0);
        res[g.id] = Number((locked ? turns * 45 : 18 + turns * 90).toFixed(0));
      } else if (g.formulaKey === 'vac-inhg') {
        const vutFix = values['vut-check-valve'] ?? 0;
        const ventClean = values['solenoid-vent'] ?? 0;
        const smokeBar = values['smoke-bar'] ?? 1.4;
        res[g.id] = Number((11.5 + vutFix * 7.2 + ventClean * 1.1 - (smokeBar > 0.8 ? 2.5 : 0)).toFixed(1));
      } else if (g.formulaKey === 'vac-map') {
        const vutFix = values['vut-check-valve'] ?? 0;
        const ventClean = values['solenoid-vent'] ?? 0;
        const smokeBar = values['smoke-bar'] ?? 1.4;
        res[g.id] = Number((61 - vutFix * 25 - ventClean * 4 + (smokeBar > 0.8 ? 9 : 0)).toFixed(0));
      } else {
        const firstVal = Object.values(values)[0] ?? g.min;
        res[g.id] = Number(firstVal.toFixed(1));
      }
    }
    return res;
  }, [round.gauges, values]);

  const handleCheck = () => {
    setVerified(true);
    const badCtrl = round.controls.find((c) => {
      const v = values[c.id] ?? c.initial;
      return v < c.targetMin || v > c.targetMax;
    });
    if (badCtrl) {
      gameSfx.playZapError();
      onMistake(
        badCtrl.effectNote ?? `Параметр «${badCtrl.label}» ещё не в эталонной зоне!`
      );
      return;
    }
    const badGauge = round.gauges.find((g) => {
      const val = gaugeValues[g.id] ?? g.min;
      return val < g.idealMin || val > g.idealMax;
    });
    if (badGauge) {
      gameSfx.playZapError();
      onMistake(
        `Показание «${badGauge.label}» (${gaugeValues[badGauge.id]} ${badGauge.unit}) вне эталонной зоны (${badGauge.idealMin}–${badGauge.idealMax} ${badGauge.unit}).`
      );
      return;
    }
    gameSfx.playSuccessStep();
    onSolve(round.successFeedback);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {round.gauges.map((g) => {
          const val = gaugeValues[g.id] ?? g.min;
          const pct = Math.max(0, Math.min(100, ((val - g.min) / (g.max - g.min || 1)) * 100));
          const ok = val >= g.idealMin && val <= g.idealMax;
          return (
            <div
              key={g.id}
              className={`rounded-xl p-4 border ${
                !verified
                  ? 'bg-slate-900 border-slate-700'
                  : ok
                    ? 'bg-emerald-500/10 border-emerald-500/40'
                    : 'bg-slate-900 border-rose-500/50'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-400">{g.label}</span>
                {verified && (
                  <span className={ok ? 'text-emerald-400' : 'text-rose-400'}>
                    {ok ? 'В норме' : 'Вне нормы'}
                  </span>
                )}
              </div>
              <div
                className={`text-2xl font-black font-mono mt-1 ${
                  !verified ? 'text-sky-300' : ok ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {val} {g.unit}
              </div>
              <div className="mt-2 h-2.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-200 ${
                    !verified ? 'bg-sky-500' : ok ? 'bg-emerald-500' : 'bg-rose-500'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="space-y-2.5">
        {orderedControls.map((c) => {
          const v = values[c.id] ?? c.initial;
          return (
            <div
              key={c.id}
              className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <div className="text-xs font-extrabold">{c.label}</div>
              </div>
              {c.type === 'toggle' ? (
                <button
                  type="button"
                  onClick={() => {
                    gameSfx.playClick();
                    setVerified(false);
                    setValues((prev) => ({ ...prev, [c.id]: v ? 0 : 1 }));
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-colors shrink-0 ${
                    v ? 'bg-sky-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {v ? 'Включено' : 'Выполнить'}
                </button>
              ) : (
                <div className="flex items-center gap-3 w-full sm:w-64">
                  <input
                    type="range"
                    min={c.min ?? 0}
                    max={c.max ?? 100}
                    step={c.step ?? 1}
                    value={v}
                    onChange={(e) => {
                      setVerified(false);
                      setValues((prev) => ({ ...prev, [c.id]: Number(e.target.value) }));
                    }}
                    className="flex-1 accent-sky-500"
                  />
                  <span className="font-mono text-xs font-black w-16 text-right">
                    {v} {c.unit ?? ''}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={handleCheck}
        className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-extrabold flex items-center justify-center gap-2"
      >
        <Sliders className="w-4 h-4" />
        Зафиксировать настройку и проверить систему
      </button>
    </div>
  );
};

const ForensicView: React.FC<{
  round: ForensicRound;
  onMistake: (msg: string) => void;
  onSolve: (msg: string) => void;
}> = ({ round, onMistake, onSolve }) => {
  const [shuffledByQ] = useState(() =>
    Object.fromEntries(round.questions.map((q) => [q.id, shuffleArray(q.options)]))
  );
  const [qIdx, setQIdx] = useState(0);
  const [wrongPicks, setWrongPicks] = useState<string[]>([]);

  const q = round.questions[qIdx];
  if (!q) return null;

  const options = shuffledByQ[q.id] ?? q.options;

  const handleOption = (optId: string) => {
    const opt = q.options.find((o) => o.id === optId);
    if (!opt) return;
    if (opt.isCorrect) {
      gameSfx.playSuccessStep();
      if (qIdx + 1 >= round.questions.length) {
        onSolve(opt.feedback);
      } else {
        setWrongPicks([]);
        setQIdx((i) => i + 1);
      }
    } else {
      gameSfx.playZapError();
      if (!wrongPicks.includes(optId)) {
        setWrongPicks((prev) => [...prev, optId]);
        onMistake(opt.feedback);
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs font-bold text-slate-500">
        <span>{q.title}</span>
        <span>
          Задача {qIdx + 1} / {round.questions.length}
        </span>
      </div>

      {/* Schematic / Scanner Forensic Card (neutral tones so colors don't spoil answers) */}
      <div className="rounded-xl bg-slate-950 border border-slate-700 p-4 space-y-2.5">
        <div className="text-[12px] font-extrabold uppercase tracking-wider text-sky-400">
          {q.diagramTitle}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {q.diagramLines.map((line) => (
            <div
              key={line.label}
              className="rounded-lg px-3 py-2 border font-mono text-xs flex items-center justify-between gap-2 bg-slate-900 border-slate-800 text-slate-200"
            >
              <span className="text-slate-400">{line.label}</span>
              <span className="font-bold text-sky-300">{line.value}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="text-sm font-extrabold">{q.prompt}</div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => handleOption(opt.id)}
            className={`p-3.5 rounded-xl border text-left transition-all ${
              wrongPicks.includes(opt.id)
                ? 'bg-rose-500/15 border-rose-500 text-rose-700 dark:text-rose-300'
                : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 hover:border-sky-500'
            }`}
          >
            <div className="text-xs font-extrabold">{opt.label}</div>
            {opt.sub && <div className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">{opt.sub}</div>}
          </button>
        ))}
      </div>
    </div>
  );
};

export const InteractivePuzzleEngine: React.FC<Props> = ({ config, onComplete }) => {
  const [roundIndex, setRoundIndex] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'bad'; text: string } | null>(null);
  const [done, setDone] = useState(false);

  const currentRound = config.rounds[roundIndex];

  const handleMistake = (msg: string) => {
    setMistakes((m) => m + 1);
    setFeedback({ tone: 'bad', text: msg });
  };

  const handleSolve = (msg: string) => {
    setFeedback({ tone: 'ok', text: msg });
    if (roundIndex + 1 >= config.rounds.length) {
      setDone(true);
      gameSfx.playVictory();
      const stars = calculateStars(mistakes);
      window.setTimeout(() => onComplete(stars, mistakes), 900);
    } else {
      window.setTimeout(() => {
        setRoundIndex((i) => i + 1);
        setFeedback(null);
      }, 650);
    }
  };

  return (
    <div className="space-y-4">
      {/* Round progress bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[12px] font-extrabold uppercase tracking-wider text-violet-500 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            Этап {Math.min(roundIndex + 1, config.rounds.length)} из {config.rounds.length}
          </div>
          <div className="text-base font-extrabold mt-0.5">{currentRound?.title}</div>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{currentRound?.instruction}</p>
        </div>
        <div className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-extrabold">
          Ошибок:{' '}
          <span className={mistakes > PASS_MAX_MISTAKES ? 'text-rose-500' : mistakes > 0 ? 'text-amber-500' : 'text-emerald-500'}>
            {mistakes} / {PASS_MAX_MISTAKES}
          </span>
        </div>
      </div>

      {mistakes > PASS_MAX_MISTAKES && !done && (
        <div className="rounded-xl px-4 py-2.5 border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs font-bold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Превышен лимит ошибок ({'>'} {PASS_MAX_MISTAKES}): можно дорешать для тренировки, но работу придётся пересдать.</span>
        </div>
      )}

      {/* Feedback */}
      {feedback && (
        <div
          className={`rounded-xl px-4 py-3 border text-sm font-medium flex items-start gap-2.5 ${
            feedback.tone === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/40 text-rose-700 dark:text-rose-300'
          }`}
        >
          {feedback.tone === 'ok' ? (
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Active Puzzle Body */}
      {!done && currentRound && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 md:p-6">
          {currentRound.kind === 'wire-patch' && (
            <WirePatchView
              key={roundIndex}
              round={currentRound}
              onMistake={handleMistake}
              onSolve={handleSolve}
            />
          )}
          {currentRound.kind === 'sequence' && (
            <SequenceView
              key={roundIndex}
              round={currentRound}
              onMistake={handleMistake}
              onSolve={handleSolve}
            />
          )}
          {currentRound.kind === 'calibration' && (
            <CalibrationView
              key={roundIndex}
              round={currentRound}
              onMistake={handleMistake}
              onSolve={handleSolve}
            />
          )}
          {currentRound.kind === 'forensic' && (
            <ForensicView
              key={roundIndex}
              round={currentRound}
              onMistake={handleMistake}
              onSolve={handleSolve}
            />
          )}
        </div>
      )}

      {done && (
        <div className="rounded-2xl p-6 bg-emerald-500/10 border border-emerald-500/40 text-center space-y-2">
          <ShieldCheck className="w-10 h-10 text-emerald-500 mx-auto" />
          <div className="text-lg font-extrabold text-emerald-700 dark:text-emerald-300">
            Головоломка решена! Подводим итоги...
          </div>
        </div>
      )}
    </div>
  );
};
