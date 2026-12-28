import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Info, Lightbulb, Zap } from 'lucide-react';
import {
  SCHEMATICS,
  type CircuitId,
  type SchoolId,
} from '../data/schematics';

interface SchoolsTabProps {
  initialSchool?: SchoolId;
  visitedSchools: Record<SchoolId, boolean>;
  onSchoolVisited: (school: SchoolId) => void;
}

const SCHOOL_OPTIONS: ReadonlyArray<{ id: SchoolId; label: string }> = [
  { id: 'vag', label: 'VAG ElsaWin' },
  { id: 'toyota', label: 'Toyota EWD' },
  { id: 'ford', label: 'Ford / Mitchell1' },
];

const NODE_ACCENT_CLASS: Record<string, string> = {
  bus: 'fill-red-500/15 stroke-red-500',
  ground: 'fill-amber-800/20 stroke-amber-600',
  ecu: 'fill-sky-500/15 stroke-sky-500',
  relay: 'fill-amber-500/15 stroke-amber-500',
  load: 'fill-emerald-500/15 stroke-emerald-500',
  splice: 'fill-violet-500/15 stroke-violet-500',
};

export const SchoolsTab: React.FC<SchoolsTabProps> = ({
  initialSchool,
  visitedSchools,
  onSchoolVisited,
}) => {
  const [circuit, setCircuit] = useState<CircuitId>('fuel');
  const [school, setSchool] = useState<SchoolId>(initialSchool ?? 'vag');
  const [selectedId, setSelectedId] = useState<string>(SCHEMATICS.fuel[initialSchool ?? 'vag'].defaultItemId);

  const currentSchematic = SCHEMATICS[circuit][school];
  const activeItem =
    currentSchematic.items[selectedId] ?? currentSchematic.items[currentSchematic.defaultItemId];

  useEffect(() => {
    setSelectedId(SCHEMATICS[circuit][school].defaultItemId);
  }, [circuit, school]);

  useEffect(() => {
    onSchoolVisited(school);
  }, [school, onSchoolVisited]);

  const highlightedSet = useMemo(() => new Set(activeItem?.pathIds ?? []), [activeItem]);

  return (
    <div className="space-y-4">
      {/* Controls bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-1">
            Цепь:
          </span>
          <button
            type="button"
            onClick={() => setCircuit('fuel')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-colors ${
              circuit === 'fuel'
                ? 'bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-400'
                : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            1. Топливный насос и реле
          </button>
          <button
            type="button"
            onClick={() => setCircuit('headlight')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-colors ${
              circuit === 'headlight'
                ? 'bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-400'
                : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            2. Ближний свет фар
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-1">
            Школа:
          </span>
          {SCHOOL_OPTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSchool(s.id)}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-colors ${
                school === s.id
                  ? 'bg-sky-500 text-white border-sky-500'
                  : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-sky-400'
              }`}
            >
              {s.label}
              {visitedSchools[s.id] && <span className="ml-1.5 text-[11px] opacity-80">✓</span>}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: SVG Left + X-Ray Inspector Right */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col">
          <div className="mb-3">
            <h2 className="font-extrabold text-base sm:text-lg">{currentSchematic.title}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {currentSchematic.subtitle}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800 p-2 overflow-x-auto">
            <svg viewBox="0 0 660 510" className="w-full min-w-[540px] h-auto select-none">
              {/* Vertical track lines for VAG */}
              {currentSchematic.trackLabels && (
                <g>
                  {currentSchematic.trackLabels.map((tr) => (
                    <g key={tr.text}>
                      <line
                        x1={tr.x}
                        y1={16}
                        x2={tr.x}
                        y2={486}
                        stroke="currentColor"
                        className="text-slate-300 dark:text-slate-800"
                        strokeDasharray="4 4"
                      />
                      <rect
                        x={tr.x - 18}
                        y={484}
                        width={36}
                        height={20}
                        rx={4}
                        className="fill-slate-200 dark:fill-slate-800 stroke-slate-400 dark:stroke-slate-700"
                      />
                      <text
                        x={tr.x}
                        y={498}
                        textAnchor="middle"
                        className="fill-slate-700 dark:fill-slate-300 text-[12px] font-bold"
                      >
                        {tr.text}
                      </text>
                    </g>
                  ))}
                </g>
              )}

              {/* Background container nodes (like J/B №1) rendered behind other nodes */}
              {currentSchematic.nodes
                .filter((n) => n.id === 'jb1')
                .map((node) => {
                  const isSelected = selectedId === node.id;
                  const isPath = highlightedSet.has(node.id);
                  return (
                    <g
                      key={node.id}
                      onClick={() => setSelectedId(node.id)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={node.x}
                        y={node.y}
                        width={node.w}
                        height={node.h}
                        rx={12}
                        strokeDasharray="6 4"
                        strokeWidth={isSelected ? 3 : 2}
                        className={
                          isSelected || isPath
                            ? 'fill-sky-500/10 stroke-sky-500'
                            : 'fill-slate-200/40 dark:fill-slate-800/30 stroke-slate-400 dark:stroke-slate-600'
                        }
                      />
                      <text
                        x={node.x + 12}
                        y={node.y + 18}
                        className="fill-slate-700 dark:fill-slate-300 text-[12px] font-bold"
                      >
                        {node.title}
                      </text>
                      {node.subtitle && (
                        <text
                          x={node.x + node.w - 12}
                          y={node.y + 18}
                          textAnchor="end"
                          className="fill-slate-500 dark:fill-slate-400 text-[11px]"
                        >
                          {node.subtitle}
                        </text>
                      )}
                    </g>
                  );
                })}

              {/* Wires */}
              {currentSchematic.wires.map((wire) => {
                const isClickable = Boolean(currentSchematic.items[wire.id]);
                const isPath = highlightedSet.has(wire.id);
                const isSelected = selectedId === wire.id;

                return (
                  <g
                    key={wire.id}
                    onClick={() => {
                      if (isClickable) setSelectedId(wire.id);
                    }}
                    className={isClickable ? 'cursor-pointer' : ''}
                  >
                    <path d={wire.d} fill="none" stroke="transparent" strokeWidth={16} />
                    <path
                      d={wire.d}
                      fill="none"
                      stroke={wire.stroke}
                      strokeWidth={isPath || isSelected ? 5 : 3.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity={highlightedSet.size > 0 && !isPath ? 0.35 : 1}
                    />
                    {wire.stripe && (
                      <path
                        d={wire.d}
                        fill="none"
                        stroke={wire.stripe}
                        strokeWidth={2}
                        strokeDasharray="6 6"
                        strokeLinecap="round"
                        opacity={highlightedSet.size > 0 && !isPath ? 0.35 : 0.95}
                      />
                    )}
                    {isPath && (
                      <path
                        d={wire.d}
                        fill="none"
                        stroke="#38bdf8"
                        strokeWidth={4}
                        strokeLinecap="round"
                        className="xray-flow"
                      />
                    )}
                    {wire.label && wire.labelX && wire.labelY && (
                      <text
                        x={wire.labelX}
                        y={wire.labelY}
                        className={`text-[11px] font-bold ${
                          isSelected ? 'fill-sky-500' : 'fill-slate-700 dark:fill-slate-300'
                        }`}
                      >
                        {wire.label}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Foreground nodes */}
              {currentSchematic.nodes
                .filter((n) => n.id !== 'jb1')
                .map((node) => {
                  const isSelected = selectedId === node.id;
                  const isPath = highlightedSet.has(node.id);
                  const baseStyle = NODE_ACCENT_CLASS[node.accent ?? 'splice'];

                  return (
                    <g
                      key={node.id}
                      onClick={() => setSelectedId(node.id)}
                      className="cursor-pointer transition-opacity"
                      opacity={highlightedSet.size > 0 && !isPath ? 0.55 : 1}
                    >
                      <rect
                        x={node.x}
                        y={node.y}
                        width={node.w}
                        height={node.h}
                        rx={10}
                        strokeWidth={isSelected ? 3 : isPath ? 2.5 : 1.5}
                        className={`${baseStyle} ${isSelected ? 'ring-2 ring-sky-400' : ''}`}
                      />
                      {isSelected && (
                        <rect
                          x={node.x - 3}
                          y={node.y - 3}
                          width={node.w + 6}
                          height={node.h + 6}
                          rx={12}
                          fill="none"
                          stroke="#38bdf8"
                          strokeWidth={2}
                          strokeDasharray="4 3"
                        />
                      )}
                      <text
                        x={node.x + node.w / 2}
                        y={node.subtitle ? node.y + node.h / 2 - 4 : node.y + node.h / 2 + 4}
                        textAnchor="middle"
                        className="fill-slate-900 dark:fill-slate-100 text-[13px] font-extrabold"
                      >
                        {node.title}
                      </text>
                      {node.subtitle && (
                        <text
                          x={node.x + node.w / 2}
                          y={node.y + node.h / 2 + 13}
                          textAnchor="middle"
                          className="fill-slate-600 dark:fill-slate-400 text-[11px] font-medium"
                        >
                          {node.subtitle}
                        </text>
                      )}
                    </g>
                  );
                })}
            </svg>
          </div>

          <div className="mt-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2">
            <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <span>{currentSchematic.schoolNote}</span>
          </div>
        </div>

        {/* Right panel: X-Ray Decryption */}
        <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4">
          {activeItem && (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-sky-500/15 text-sky-600 dark:text-sky-400 text-[12px] font-bold uppercase">
                    <Zap className="w-3.5 h-3.5" />
                    Расшифровка X-Ray
                  </span>
                  <h3 className="text-xl font-extrabold mt-1.5">{activeItem.label}</h3>
                  <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                    {activeItem.designation}
                  </p>
                </div>
              </div>

              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {activeItem.description}
              </p>

              {activeItem.wireCode && (
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                  <div className="text-[12px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Код и цвет провода
                  </div>
                  <div className="font-mono font-bold text-sm mt-1 text-sky-600 dark:text-sky-400">
                    {activeItem.wireCode}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                    {activeItem.wireColorRu}
                  </div>
                </div>
              )}

              {activeItem.colorTrap && (
                <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <div className="text-xs text-rose-700 dark:text-rose-300 font-medium">
                    {activeItem.colorTrap}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <div className="text-[12px] font-bold uppercase text-slate-500 dark:text-slate-400">
                    Напряжение (покой)
                  </div>
                  <div className="text-sm font-bold mt-1">{activeItem.voltageIdle}</div>
                </div>
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                  <div className="text-[12px] font-bold uppercase text-emerald-600 dark:text-emerald-400">
                    В работе (IGN / Нагрузка)
                  </div>
                  <div className="text-sm font-bold mt-1">{activeItem.voltageActive}</div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-sky-500/10 border border-sky-500/30">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-sky-600 dark:text-sky-400">
                  <Info className="w-4 h-4" />
                  Куда ставить щупы
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-200 mt-1.5 leading-relaxed">
                  {activeItem.probeGuide}
                </p>
              </div>
            </div>
          )}

          {/* Quick clickable chips */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="text-[12px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              Кликните по любому элементу или проводу на схеме:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {Object.values(currentSchematic.items).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                    selectedId === item.id
                      ? 'bg-sky-500 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {item.designation.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
