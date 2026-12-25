import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Eye,
  Gauge,
  Lightbulb,
  Search,
  Syringe,
  Thermometer,
  Wind,
  Wrench,
  Zap,
} from 'lucide-react';
import { gameSfx } from '../gameSfx';
import { calculateStars, PASS_MAX_MISTAKES, shuffleArray } from '../gameUtils';
import { PointAndClickSceneBackground } from './PointAndClickScenes';
import type { PacHotspotInteraction, PacToolDef, PointAndClickGameConfig } from '../types';

interface Props {
  config: PointAndClickGameConfig;
  onComplete: (stars: 1 | 2 | 3, mistakes: number) => void;
}

function PacToolIcon({ iconKey, className }: { iconKey: PacToolDef['iconKey']; className?: string }) {
  switch (iconKey) {
    case 'eye':
      return <Eye className={className} />;
    case 'meter':
      return <Gauge className={className} />;
    case 'scope':
      return <Activity className={className} />;
    case 'smoke':
      return <Wind className={className} />;
    case 'paint':
      return <Search className={className} />;
    case 'obd':
      return <Cpu className={className} />;
    case 'temp':
      return <Thermometer className={className} />;
    case 'lamp':
      return <Lightbulb className={className} />;
    case 'syringe':
      return <Syringe className={className} />;
    case 'wrench':
    default:
      return <Wrench className={className} />;
  }
}

export const PointAndClickEngine: React.FC<Props> = ({ config, onComplete }) => {
  const [selectedToolId, setSelectedToolId] = useState<string>(config.tools[0]?.id ?? '');
  const [verdictOptions] = useState(() => (config.verdict ? shuffleArray(config.verdict.options) : []));
  const [inspectedMap, setInspectedMap] = useState<Record<string, boolean>>({});
  const [checkedPairs, setCheckedPairs] = useState<string[]>([]);
  const [clues, setClues] = useState<string[]>([]);
  const [activeTags, setActiveTags] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [log, setLog] = useState<{ hotspot: string; tool: string; data: PacHotspotInteraction }[]>([]);
  const [lastReading, setLastReading] = useState<{ hotspot: string; tool: string; data: PacHotspotInteraction } | null>(null);
  const [wrongVerdictIds, setWrongVerdictIds] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);

  const selectedTool = useMemo(
    () => config.tools.find((t) => t.id === selectedToolId) ?? config.tools[0],
    [config.tools, selectedToolId]
  );

  const parChecks = Math.max(config.requiredClues + 2, config.hotspots.length + 1);
  const diagChecks = checkedPairs.length;
  const enoughClues = clues.length >= config.requiredClues;

  const triggerWin = (finalMistakes: number) => {
    setSolved(true);
    gameSfx.playVictory();
    const stars = calculateStars(finalMistakes);
    window.setTimeout(() => onComplete(stars, finalMistakes), 850);
  };

  const handleHotspotClick = (hotspotId: string) => {
    if (solved) return;
    const hs = config.hotspots.find((h) => h.id === hotspotId);
    if (!hs || !selectedTool) return;

    // Repair tool logic
    if (selectedTool.isRepair) {
      if (!enoughClues) {
        gameSfx.playZapError();
        setMistakes((m) => m + 1);
        setLastReading({
          hotspot: hs.label,
          tool: selectedTool.label,
          data: {
            readingTitle: 'Рано менять детали! (+1 ошибка)',
            readingValue: `Улик: ${clues.length}/${config.requiredClues}`,
            status: 'danger',
            log: 'Нельзя менять детали без подтверждённых замеров! Настоящий диагност сначала доказывает неисправность (+1 ошибка).',
          },
        });
        return;
      }

      if (hs.isCulprit) {
        const entry = {
          hotspot: hs.label,
          tool: selectedTool.label,
          data: {
            readingTitle: 'ТОЧНЫЙ РЕМОНТ ВЫПОЛНЕН',
            readingValue: 'OK ✓',
            status: 'normal' as const,
            log: hs.repairFeedback ?? config.winHint,
          },
        };
        setLastReading(entry);
        setLog((prev) => [entry, ...prev.slice(0, 6)]);
        setInspectedMap((m) => ({ ...m, [hs.id]: true }));
        triggerWin(mistakes);
        return;
      }

      gameSfx.playZapError();
      setMistakes((m) => m + 1);
      setLastReading({
        hotspot: hs.label,
        tool: selectedTool.label,
        data: {
          readingTitle: 'ЛИШНЯЯ ЗАМЕНА ДЕТАЛИ',
          readingValue: 'ОШИБКА',
          status: 'danger',
          log:
            hs.wrongRepairFeedback ??
            `Узел «${hs.label}» исправен! Это была бы лишняя трата денег клиента.`,
        },
      });
      return;
    }

    // Diagnostic tool logic
    const reaction = hs.reactions[selectedTool.id] ?? hs.defaultReaction;
    const pairKey = `${hs.id}::${selectedTool.id}`;
    const isNewPair = !checkedPairs.includes(pairKey);
    const nextChecks = isNewPair ? checkedPairs.length + 1 : checkedPairs.length;
    const overBudgetPenalty = isNewPair && nextChecks > parChecks && (nextChecks - parChecks) % 2 === 1;

    if (isNewPair) {
      setCheckedPairs((prev) => [...prev, pairKey]);
    }
    if (overBudgetPenalty) {
      setMistakes((m) => m + 1);
    }

    setInspectedMap((m) => ({ ...m, [hs.id]: true }));

    if (reaction.revealsClue) {
      gameSfx.playSuccessStep();
      setClues((prev) => (prev.includes(reaction.revealsClue!) ? prev : [...prev, reaction.revealsClue!]));
    } else if (overBudgetPenalty) {
      gameSfx.playZapError();
    } else if (selectedTool.iconKey === 'meter' || selectedTool.iconKey === 'scope') {
      gameSfx.playProbeBeep();
    } else {
      gameSfx.playClick();
    }

    if (reaction.visualTag) {
      setActiveTags((prev) => (prev.includes(reaction.visualTag!) ? prev : [...prev, reaction.visualTag!]));
    }

    const displayData: PacHotspotInteraction = overBudgetPenalty
      ? {
          ...reaction,
          status: 'warning',
          log: `${reaction.log} Перерасход замеров (${nextChecks}/${parChecks}): бессистемный перебор приборов тратит время клиента (+1 ошибка)!`,
        }
      : reaction;

    const entry = { hotspot: hs.label, tool: selectedTool.label, data: displayData };
    setLastReading(entry);
    setLog((prev) => [entry, ...prev.slice(0, 6)]);
  };

  const handleVerdictPick = (optId: string) => {
    if (!config.verdict || solved) return;
    const opt = config.verdict.options.find((o) => o.id === optId);
    if (!opt) return;
    if (opt.isCorrect) {
      triggerWin(mistakes);
    } else {
      gameSfx.playZapError();
      if (!wrongVerdictIds.includes(optId)) {
        setMistakes((m) => m + 1);
        setWrongVerdictIds((prev) => [...prev, optId]);
      }
      setLastReading({
        hotspot: 'Вердикт',
        tool: 'Анализ',
        data: {
          readingTitle: 'Неверный вывод',
          readingValue: 'Перепроверь улики',
          status: 'danger',
          log: opt.feedback,
        },
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* Status bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl p-3 border bg-slate-900 border-sky-500/40">
          <div className="text-[12px] font-bold text-slate-400">Улики найдены</div>
          <div className="text-xl font-black font-mono text-sky-400">
            {clues.length} / {config.requiredClues}
          </div>
        </div>
        <div className="rounded-xl p-3 border bg-slate-900 border-slate-700">
          <div className="text-[12px] font-bold text-slate-400">Замеры (норма)</div>
          <div className={`text-xl font-black font-mono ${diagChecks > parChecks ? 'text-amber-400' : 'text-slate-200'}`}>
            {diagChecks} / {parChecks}
          </div>
        </div>
        <div className="rounded-xl p-3 border bg-slate-900 border-slate-700">
          <div className="text-[12px] font-bold text-slate-400">Активный прибор</div>
          <div className="text-sm font-extrabold text-amber-300 mt-1 truncate">
            {selectedTool?.label}
          </div>
        </div>
        <div className="rounded-xl p-3 border bg-slate-900 border-slate-700">
          <div className="text-[12px] font-bold text-slate-400">Ошибки</div>
          <div className={`text-xl font-black font-mono ${mistakes > PASS_MAX_MISTAKES ? 'text-rose-400' : mistakes > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
            {mistakes} / {PASS_MAX_MISTAKES}
          </div>
        </div>
      </div>

      {mistakes > PASS_MAX_MISTAKES && (
        <div className="rounded-xl px-4 py-2.5 border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs font-bold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Превышен лимит ошибок ({'>'} {PASS_MAX_MISTAKES}): можно закончить диагностику для тренировки, но работу придётся пересдать.</span>
        </div>
      )}

      {/* Main interactive scene */}
      <div className="rounded-2xl overflow-hidden border border-slate-700 bg-slate-950 shadow-lg">
        <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-extrabold text-amber-400">{config.sceneCaption}</span>
          <span className="text-slate-400">
            {enoughClues
              ? config.goalMode === 'repair-hotspot'
                ? 'Улики собраны! Выбери инструмент «Ремонт» и кликни виновника.'
                : 'Улики собраны! Вынеси вердикт ниже.'
              : 'Выбери прибор ниже и кликай по зонам сцены.'}
          </span>
        </div>

        <svg viewBox="0 0 720 400" className="w-full h-auto block select-none">
          <PointAndClickSceneBackground sceneId={config.sceneId} activeTags={activeTags} />
          {config.hotspots.map((hs) => {
            const inspected = Boolean(inspectedMap[hs.id]);
            return (
              <g
                key={hs.id}
                onClick={() => handleHotspotClick(hs.id)}
                className="cursor-pointer group"
              >
                <rect
                  x={hs.x}
                  y={hs.y}
                  width={hs.w}
                  height={hs.h}
                  rx="10"
                  fill={inspected ? 'rgba(99, 102, 241, 0.14)' : 'rgba(56, 189, 248, 0.12)'}
                  stroke={inspected ? '#818cf8' : '#38bdf8'}
                  strokeWidth="2.5"
                  strokeDasharray={inspected ? undefined : '6 4'}
                />
                <rect
                  x={hs.x + 6}
                  y={hs.y + 6}
                  width={Math.min(hs.w - 12, Math.max(76, hs.label.length * 7.2 + 16))}
                  height="22"
                  rx="6"
                  fill="rgba(2, 6, 23, 0.85)"
                />
                <text
                  x={hs.x + 14}
                  y={hs.y + 21}
                  fill={inspected ? '#c7d2fe' : '#e0f2fe'}
                  fontSize="11"
                  fontWeight="800"
                >
                  {hs.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Tool inventory */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2.5">
        <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Сумка диагноста (выбери инструмент)
        </div>
        <div
          className={`grid grid-cols-2 sm:grid-cols-3 gap-2 ${
            config.tools.length === 4 ? 'lg:grid-cols-4' : config.tools.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-5'
          }`}
        >
          {config.tools.map((tool) => {
            const active = tool.id === selectedToolId;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => {
                  gameSfx.playClick();
                  setSelectedToolId(tool.id);
                }}
                className={`p-2.5 rounded-xl border text-left transition-all flex items-start gap-2 ${
                  active
                    ? tool.isRepair
                      ? 'bg-emerald-500/20 border-emerald-500 ring-2 ring-emerald-500/30'
                      : 'bg-sky-500/20 border-sky-500 ring-2 ring-sky-500/30'
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-sky-400'
                }`}
              >
                <div
                  className={`p-1.5 rounded-lg shrink-0 ${
                    active
                      ? tool.isRepair
                        ? 'bg-emerald-500 text-white'
                        : 'bg-sky-500 text-white'
                      : 'bg-slate-200 dark:bg-slate-700'
                  }`}
                >
                  <PacToolIcon iconKey={tool.iconKey} className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold leading-tight">{tool.label}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                    {tool.shortDesc}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live reading + Clues notebook */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2.5">
          <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Экран прибора
          </div>
          {lastReading ? (
            <div
              className={`rounded-xl p-3.5 border space-y-1.5 ${
                lastReading.data.status === 'clue'
                  ? 'bg-amber-500/10 border-amber-500/40'
                  : lastReading.data.status === 'danger'
                    ? 'bg-rose-500/10 border-rose-500/40'
                    : lastReading.data.status === 'normal'
                      ? 'bg-emerald-500/10 border-emerald-500/40'
                      : 'bg-sky-500/10 border-sky-500/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold">
                  {lastReading.hotspot} · {lastReading.tool}
                </span>
                <span className="text-xs font-mono font-black px-2 py-0.5 rounded bg-slate-900 text-amber-300">
                  {lastReading.data.readingValue}
                </span>
              </div>
              <div className="text-sm font-extrabold">{lastReading.data.readingTitle}</div>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                {lastReading.data.log}
              </p>
            </div>
          ) : (
            <div className="rounded-xl p-4 bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-500">
              Кликни любым инструментом по зоне на сцене, чтобы снять показания.
            </div>
          )}

          {log.length > 1 && (
            <div className="space-y-1 pt-1">
              {log.slice(1, 4).map((item, i) => (
                <div
                  key={`${item.hotspot}-${i}`}
                  className="text-[12px] flex items-center justify-between gap-2 text-slate-500 dark:text-slate-400"
                >
                  <span className="truncate">
                    {item.hotspot} ({item.tool})
                  </span>
                  <span className="font-mono font-bold shrink-0">{item.data.readingValue}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2.5">
          <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>Блокнот улик</span>
            <span className="text-sky-500">
              {clues.length}/{config.requiredClues}
            </span>
          </div>
          {clues.length === 0 ? (
            <div className="rounded-xl p-4 bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-500">
              Пока улик нет. Применяй приборы (мультиметр, дымогенератор, осциллограф, OBD) к подозрительным зонам!
            </div>
          ) : (
            <ul className="space-y-2">
              {clues.map((c, idx) => (
                <li
                  key={c}
                  className="flex items-start gap-2 text-xs font-medium p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200"
                >
                  <CheckCircle2 className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <span>
                    <strong>#{idx + 1}:</strong> {c}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {enoughClues && config.goalMode === 'repair-hotspot' && !solved && (
            <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
              <Zap className="w-4 h-4 shrink-0" />
              <span>Улики собраны! Возьми инструмент «Ремонт / Замена» и кликни по виновнику на сцене.</span>
            </div>
          )}
        </div>
      </div>

      {/* Verdict panel (if goalMode === 'verdict') */}
      {config.goalMode === 'verdict' && config.verdict && enoughClues && !solved && (
        <div className="bg-amber-500/10 border border-amber-500/40 rounded-2xl p-4 space-y-3">
          <div className="text-sm font-extrabold flex items-center gap-2 text-amber-800 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4" />
            {config.verdict.prompt}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {verdictOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleVerdictPick(opt.id)}
                className={`p-3 rounded-xl border text-left text-xs font-bold transition-colors ${
                  wrongVerdictIds.includes(opt.id)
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
    </div>
  );
};
