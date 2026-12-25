import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Droplets,
  Flame,
  Gauge,
  Paintbrush,
  Scissors,
  ShieldCheck,
  Sparkles,
  Wind,
  Wrench,
  Zap,
} from 'lucide-react';
import { gameSfx } from '../gameSfx';
import { calculateStars, PASS_MAX_MISTAKES, shuffleArray } from '../gameUtils';
import { RestorationArtwork } from './RestorationArtwork';
import type { RestorationGameConfig, RestorationToolDef } from '../types';

interface Props {
  config: RestorationGameConfig;
  onComplete: (stars: 1 | 2 | 3, mistakes: number) => void;
}

const CANVAS_W = 720;
const CANVAS_H = 340;
const GRID_COLS = 18;
const GRID_ROWS = 10;

function ToolIcon({ iconKey, className }: { iconKey: RestorationToolDef['iconKey']; className?: string }) {
  switch (iconKey) {
    case 'spray':
    case 'water':
    case 'drain':
      return <Droplets className={className} />;
    case 'brush':
    case 'sander':
      return <Paintbrush className={className} />;
    case 'cut':
      return <Scissors className={className} />;
    case 'heat':
      return <Flame className={className} />;
    case 'air':
      return <Wind className={className} />;
    case 'ohm':
      return <Gauge className={className} />;
    case 'grease':
      return <ShieldCheck className={className} />;
    case 'tape':
    case 'acid':
      return <AlertTriangle className={className} />;
    case 'crimp':
    case 'parts':
    case 'screwdriver':
    case 'wrench':
    default:
      return <Wrench className={className} />;
  }
}

export const RestorationBenchEngine: React.FC<Props> = ({ config, onComplete }) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [shuffledTools, setShuffledTools] = useState<RestorationToolDef[]>(() => shuffleArray(config.tools));
  const [shuffledBonusOptions, setShuffledBonusOptions] = useState(() =>
    config.bonusQuiz ? shuffleArray(config.bonusQuiz.options) : []
  );
  const [selectedToolId, setSelectedToolId] = useState<string | null>(null);
  const [cleanPct, setCleanPct] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [feedback, setFeedback] = useState<{ tone: 'info' | 'ok' | 'bad'; text: string } | null>({
    tone: 'info',
    text: config.steps[0]?.instruction ?? '',
  });
  const [readyToVerify, setReadyToVerify] = useState(false);
  const [powered, setPowered] = useState(false);
  const [wrongBonusIds, setWrongBonusIds] = useState<string[]>([]);
  const [bonusDone, setBonusDone] = useState(!config.bonusQuiz);
  const [isDrawing, setIsDrawing] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const clearedCellsRef = useRef<Set<string>>(new Set());

  const currentStep = config.steps[stepIndex];
  const allStepsDone = stepIndex >= config.steps.length;

  // Draw realistic dirt/oxidation layer onto canvas on mount
  const paintDirtLayer = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    clearedCellsRef.current.clear();
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    // Paint textured oxidation/grime over center working zone
    for (let i = 0; i < 185; i++) {
      const cx = 130 + Math.random() * 460;
      const cy = 82 + Math.random() * 180;
      const r = 12 + Math.random() * 28;
      const alpha = 0.24 + Math.random() * 0.36;
      ctx.fillStyle = i % 2 === 0 ? config.dirtColor : config.dirtSecondaryColor;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Add speckled crust grains
    ctx.globalAlpha = 0.65;
    for (let i = 0; i < 420; i++) {
      const x = 100 + Math.random() * 520;
      const y = 70 + Math.random() * 200;
      ctx.fillStyle = i % 3 === 0 ? '#f8fafc' : config.dirtSecondaryColor;
      ctx.fillRect(x, y, 2 + Math.random() * 3, 2 + Math.random() * 3);
    }

    ctx.globalAlpha = 1;
    // Label pill directly on dirt layer
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.beginPath();
    ctx.roundRect(220, 14, 280, 28, 8);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(config.dirtLabel, 360, 32);
  }, [config.dirtColor, config.dirtLabel, config.dirtSecondaryColor]);

  useEffect(() => {
    paintDirtLayer();
    setStepIndex(0);
    setShuffledTools(shuffleArray(config.tools));
    setShuffledBonusOptions(config.bonusQuiz ? shuffleArray(config.bonusQuiz.options) : []);
    setSelectedToolId(null);
    setCleanPct(0);
    setMistakes(0);
    setReadyToVerify(false);
    setPowered(false);
    setWrongBonusIds([]);
    setBonusDone(!config.bonusQuiz);
    setFeedback({ tone: 'info', text: config.steps[0]?.instruction ?? '' });
  }, [config, paintDirtLayer]);

  // Overall progress factor 0..1 combining completed steps and scrubbing
  const totalProgress = useMemo(() => {
    const totalSteps = config.steps.length || 1;
    const partial = currentStep?.kind === 'scrub' ? Math.min(1, cleanPct / 100) : 0;
    return Math.min(1, (stepIndex + partial) / totalSteps);
  }, [cleanPct, config.steps.length, currentStep, stepIndex]);

  const advanceStep = useCallback(
    (doneText: string) => {
      gameSfx.playSuccessStep();
      setFeedback({ tone: 'ok', text: doneText });
      const next = stepIndex + 1;
      setStepIndex(next);
      if (next >= config.steps.length) {
        setReadyToVerify(true);
      }
    },
    [config.steps.length, stepIndex]
  );

  const handleTrapTool = (tool: RestorationToolDef) => {
    gameSfx.playZapError();
    setMistakes((m) => m + 1);
    setSelectedToolId(null);
    setFeedback({
      tone: 'bad',
      text: `Ошибка технологии! ${tool.trapMessage ?? 'Этот инструмент нельзя применять здесь.'}`,
    });
  };

  const handleSelectTool = (tool: RestorationToolDef) => {
    gameSfx.playClick();
    setSelectedToolId(tool.id);
    setFeedback({
      tone: 'info',
      text: `Инструмент «${tool.label}» в руках — примени его на рабочей области верстака.`,
    });
  };

  const scrubAtClientPoint = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      if (!canvas || !currentStep || currentStep.kind !== 'scrub') return;
      if (selectedToolId !== currentStep.toolId) return;

      const rect = canvas.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * CANVAS_W;
      const y = ((clientY - rect.top) / rect.height) * CANVAS_H;
      const radius = currentStep.scrubRadius ?? 34;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';

      gameSfx.playScrub();

      // Update grid coverage inside working area (x: 110..610, y: 70..270)
      const cellW = 500 / GRID_COLS;
      const cellH = 200 / GRID_ROWS;
      for (let gx = 0; gx < GRID_COLS; gx++) {
        for (let gy = 0; gy < GRID_ROWS; gy++) {
          const cx = 110 + (gx + 0.5) * cellW;
          const cy = 70 + (gy + 0.5) * cellH;
          if (Math.hypot(cx - x, cy - y) <= radius + 10) {
            clearedCellsRef.current.add(`${gx}:${gy}`);
          }
        }
      }

      const rawPct = Math.round((clearedCellsRef.current.size / (GRID_COLS * GRID_ROWS)) * 100);
      const target = currentStep.scrubTargetPct ?? 88;
      if (rawPct >= target) {
        ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
        setCleanPct(100);
        setIsDrawing(false);
        advanceStep(currentStep.doneFeedback);
      } else {
        setCleanPct(rawPct);
      }
    },
    [advanceStep, currentStep, selectedToolId]
  );

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (allStepsDone || !currentStep) return;

    if (!selectedToolId) {
      setFeedback({
        tone: 'info',
        text: 'Сначала выбери инструмент на панели ниже.',
      });
      return;
    }

    const tool = config.tools.find((t) => t.id === selectedToolId);
    if (!tool) return;

    if (tool.isTrap) {
      handleTrapTool(tool);
      return;
    }

    if (selectedToolId !== currentStep.toolId) {
      gameSfx.playZapError();
      setMistakes((m) => m + 1);
      setFeedback({
        tone: 'bad',
        text: `Инструмент «${tool.label}» сейчас не подходит для этапа «${currentStep.title}». Проверь правильную технологическую последовательность.`,
      });
      return;
    }

    if (currentStep.kind === 'action') {
      if (tool.sound === 'spray') gameSfx.playSpray();
      else if (tool.sound === 'probe') gameSfx.playProbeBeep();
      else gameSfx.playClick();
      advanceStep(currentStep.doneFeedback);
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDrawing(true);
    scrubAtClientPoint(e.clientX, e.clientY);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    scrubAtClientPoint(e.clientX, e.clientY);
  };

  const handleCanvasPointerUp = () => {
    setIsDrawing(false);
  };

  const handleFinalVerify = () => {
    if (!bonusDone) {
      setFeedback({
        tone: 'info',
        text: 'Сначала ответь на короткую контрольную проверку под верстаком!',
      });
      return;
    }
    setPowered(true);
    gameSfx.playVictory();
    setFeedback({ tone: 'ok', text: config.finalSuccessText });
    const stars = calculateStars(mistakes);
    window.setTimeout(() => onComplete(stars, mistakes), 900);
  };

  const handleBonusPick = (optId: string) => {
    if (!config.bonusQuiz || bonusDone) return;
    const opt = config.bonusQuiz.options.find((o) => o.id === optId);
    if (!opt) return;
    if (opt.isCorrect) {
      gameSfx.playSuccessStep();
      setBonusDone(true);
      setFeedback({ tone: 'ok', text: opt.feedback });
    } else {
      gameSfx.playZapError();
      if (!wrongBonusIds.includes(optId)) {
        setMistakes((m) => m + 1);
        setWrongBonusIds((prev) => [...prev, optId]);
      }
      setFeedback({ tone: 'bad', text: opt.feedback });
    }
  };

  return (
    <div className="space-y-4">
      {/* Live Physics Meters */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {config.meters.map((m) => {
          const val = m.startValue + (m.targetValue - m.startValue) * totalProgress;
          const isGood =
            m.goodDirection === 'down'
              ? val <= m.targetValue + Math.abs(m.startValue - m.targetValue) * 0.25
              : val >= m.targetValue - Math.abs(m.startValue - m.targetValue) * 0.25;
          return (
            <div
              key={m.id}
              className={`rounded-xl p-3 border transition-colors ${
                isGood
                  ? 'bg-emerald-500/10 border-emerald-500/40'
                  : 'bg-slate-900 border-amber-500/35'
              }`}
            >
              <div className="text-[12px] font-bold text-slate-400">{m.label}</div>
              <div
                className={`text-xl font-black font-mono mt-0.5 ${
                  isGood ? 'text-emerald-400' : 'text-amber-300'
                }`}
              >
                {val.toFixed(m.decimals)} {m.unit}
              </div>
              {m.thresholdNote && (
                <div className="text-[11px] text-slate-400 mt-0.5">{m.thresholdNote}</div>
              )}
            </div>
          );
        })}
        <div className="rounded-xl p-3 border bg-slate-900 border-slate-700">
          <div className="text-[12px] font-bold text-slate-400">Очистка / Прогресс</div>
          <div className="text-xl font-black font-mono mt-0.5 text-sky-400">
            {Math.round(totalProgress * 100)}%
          </div>
          <div className={`text-[11px] font-bold mt-0.5 ${mistakes > PASS_MAX_MISTAKES ? 'text-rose-400' : 'text-slate-400'}`}>
            Ошибок: {mistakes} / {PASS_MAX_MISTAKES}
          </div>
        </div>
      </div>

      {mistakes > PASS_MAX_MISTAKES && (
        <div className="rounded-xl px-4 py-2.5 border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs font-bold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Превышен лимит ошибок ({'>'} {PASS_MAX_MISTAKES}): можно дойти до конца для тренировки, но работу придётся пересдать.</span>
        </div>
      )}

      {/* Main Workbench Canvas */}
      <div className="rounded-2xl overflow-hidden border border-slate-700 bg-slate-950 shadow-lg">
        <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="font-extrabold text-amber-400 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            {allStepsDone
              ? 'Реставрация завершена! Проверь работу под нагрузкой'
              : `Шаг ${stepIndex + 1} из ${config.steps.length}: ${currentStep.title}`}
          </div>
          {currentStep?.kind === 'scrub' && (
            <span className="px-2 py-0.5 rounded-md bg-sky-500/20 text-sky-300 font-bold">
              Зачищено: {cleanPct}% (нужно {currentStep.scrubTargetPct ?? 88}%)
            </span>
          )}
        </div>

        <div className="relative aspect-[720/340] w-full bg-slate-950">
          <RestorationArtwork artworkId={config.artworkId} cleanPct={cleanPct} powered={powered} />
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            onPointerCancel={handleCanvasPointerUp}
            className={`absolute inset-0 w-full h-full touch-none ${
              allStepsDone
                ? 'cursor-default'
                : currentStep?.kind === 'scrub'
                  ? 'cursor-crosshair'
                  : 'cursor-pointer'
            }`}
          />
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`rounded-xl px-4 py-3 border text-sm font-medium flex items-start gap-2.5 ${
            feedback.tone === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
              : feedback.tone === 'bad'
                ? 'bg-rose-500/10 border-rose-500/40 text-rose-700 dark:text-rose-300'
                : 'bg-sky-500/10 border-sky-500/35 text-sky-800 dark:text-sky-200'
          }`}
        >
          {feedback.tone === 'ok' ? (
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
          ) : feedback.tone === 'bad' ? (
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          ) : (
            <Zap className="w-5 h-5 shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Tool Belt */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Инструменты на верстаке
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
          {shuffledTools.map((tool) => {
            const active = selectedToolId === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => handleSelectTool(tool)}
                className={`p-2.5 rounded-xl border text-left transition-all flex items-start gap-2.5 ${
                  active
                    ? 'bg-amber-500/20 border-amber-500 text-amber-900 dark:text-amber-200 ring-2 ring-amber-500/30'
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-sky-400'
                }`}
              >
                <div
                  className={`p-1.5 rounded-lg shrink-0 ${
                    active
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <ToolIcon iconKey={tool.iconKey} className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold leading-tight">{tool.label}</div>
                  <div className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                    {tool.shortDesc}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Checklist of steps */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
        <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
          Технологическая карта ремонта
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {config.steps.map((s, idx) => {
            const done = idx < stepIndex;
            const current = idx === stepIndex;
            const hidden = idx > stepIndex;
            return (
              <div
                key={s.id}
                className={`p-2.5 rounded-xl border text-xs ${
                  done
                    ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                    : current
                      ? 'bg-sky-500/10 border-sky-500/50 text-sky-900 dark:text-sky-200'
                      : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-500'
                }`}
              >
                <div className="font-extrabold flex items-center gap-1.5">
                  <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${done ? 'opacity-100' : 'opacity-30'}`} />
                  <span>
                    {hidden ? `Шаг ${idx + 1}. Откроется после выполнения предыдущего этапа` : `${idx + 1}. ${s.title}`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Optional Bonus Quiz after restoration */}
      {readyToVerify && config.bonusQuiz && !bonusDone && (
        <div className="bg-amber-500/10 border border-amber-500/40 rounded-2xl p-4 space-y-3">
          <div className="text-sm font-extrabold text-amber-800 dark:text-amber-300">
            Контрольный замер мастера: {config.bonusQuiz.prompt}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {shuffledBonusOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleBonusPick(opt.id)}
                className={`p-3 rounded-xl border text-left text-xs font-bold transition-colors ${
                  wrongBonusIds.includes(opt.id)
                    ? 'bg-rose-500/15 border-rose-500 text-rose-700 dark:text-rose-300'
                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 hover:border-amber-500'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Final verify button */}
      {readyToVerify && (
        <button
          type="button"
          disabled={powered || !bonusDone}
          onClick={handleFinalVerify}
          className="w-full py-3.5 px-6 rounded-2xl font-extrabold text-sm bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white shadow-lg transition-colors flex items-center justify-center gap-2"
        >
          <Zap className="w-5 h-5" />
          <span>{powered ? 'Проверка пройдена! Засчитываем результат...' : config.finalButtonLabel}</span>
        </button>
      )}
    </div>
  );
};
