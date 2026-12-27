import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw, Wrench } from 'lucide-react';

export type ProbeTracePreset =
  | 'half-split'
  | 'vag-flow'
  | 'toyota-efi'
  | 'us-power'
  | 'shared-ground'
  | 'can-joint'
  | 'most-ring'
  | 'starter-trace';

export type ProbeTraceFault = 'none' | 'open-mid' | 'bad-ground';

interface TraceMeta {
  title: string;
  nodes: string[];
}

const TRACE_META: Record<ProbeTracePreset, TraceMeta> = {
  'half-split': {
    title: 'Метод половинного деления (учебная ветвь)',
    nodes: ['Пред F3', 'Разъём X1', 'Середина C', 'Точка X2', 'Нагрузка E'],
  },
  'vag-flow': {
    title: 'Вертикальная схема VAG/DIN (30/15 → J17 → 31)',
    nodes: ['Шина 30', 'Реле J17', 'Пред SB18', 'Разъём T6', 'Масса 31'],
  },
  'toyota-efi': {
    title: 'Схема Toyota EWD (+B → EFI Main → C/OPN)',
    nodes: ['+B АКБ', 'EFI Main', 'C/OPN', 'Разъём B1', 'Масса E1'],
  },
  'us-power': {
    title: 'Американская разводка (Fuse Box → Splice → Load)',
    nodes: ['B+ Bus', 'Fuse 20A', 'Splice S104', 'Connector C2', 'GND G201'],
  },
  'shared-ground': {
    title: 'Общая масса / скрутка (эффект «паразитного плюса»)',
    nodes: ['Плюс +12', 'Фара A', 'Фара B', 'Скрутка S1', 'Болт G102'],
  },
  'can-joint': {
    title: 'Звезда / распредколодка CAN (Joint Connector)',
    nodes: ['ECM (60 Ω)', 'Joint JC', 'Отвод ABS', 'Отвод BCM', 'IPC (60 Ω)'],
  },
  'most-ring': {
    title: 'Оптическое кольцо MOST (поиск оборванного блока)',
    nodes: ['Голова HU', 'Усилитель', 'ТВ-тюнер', 'Телефон', 'Возврат HU'],
  },
  'starter-trace': {
    title: 'Трасса запуска стартера (50 / 30 / G102)',
    nodes: ['АКБ (+)', 'Кл. 30 старт.', 'Кл. 50 втяг.', 'Блок ДВС', 'АКБ (−)'],
  },
};

export interface ProbeTraceResult {
  readings: string[];
  isFaulty: boolean[];
  hint: string;
}

export function calculateProbeTrace(
  preset: ProbeTracePreset,
  fault: ProbeTraceFault,
  loadOn: boolean,
  mode: 'VDC' | 'mV' | 'OHM',
  isolated = false
): ProbeTraceResult {
  if (preset === 'most-ring') {
    const readings = ['Свет OK', 'Свет OK', fault === 'open-mid' ? 'НЕТ СВЕТА' : 'Свет OK', fault === 'open-mid' ? 'Тёмный' : 'Свет OK', 'Возврат'];
    return {
      readings,
      isFaulty: [false, false, fault === 'open-mid', fault === 'open-mid', false],
      hint:
        fault === 'none'
          ? 'Кольцо MOST замкнуто: красный луч возвращается на головное устройство.'
          : 'На ТВ-тюнере луч оборвался — замкните оптической перемычкой (петлёй MOST), чтобы оживить остальное кольцо!',
    };
  }

  if (mode === 'OHM' && (!isolated || loadOn)) return {readings: ['СТОП','СТОП','СТОП','СТОП','СТОП'],isFaulty:[false,false,false,false,false],hint:'Измерение сопротивления запрещено в запитанной модели. Сначала выключи и изолируй питание; в реальности — по регламенту.'};
  if (mode === 'OHM') {
    const readings =
      fault === 'open-mid'
        ? ['0.1 Ω', '0.2 Ω', '0.3 Ω', 'OL (∞)', 'OL (∞)']
        : fault === 'bad-ground'
          ? ['0.2 Ω', '0.2 Ω', '0.2 Ω', '0.3 Ω', '18.5 Ω']
          : ['0.1 Ω', '0.2 Ω', '0.2 Ω', '0.3 Ω', '0.4 Ω'];
    return {
      readings,
      isFaulty: readings.map((r) => r.includes('OL') || r.includes('18.5')),
      hint: 'Сопротивление измеряют только после изоляции всех источников и подтверждения безопасного состояния по процедуре. В этом упражнении флаг изоляции отдельный от выключенной нагрузки.',
    };
  }

  if (isolated) return {readings: ['0.0 В','0.0 В','0.0 В','0.0 В','0.0 В'],isFaulty:[false,false,false,false,false],hint:'Источник учебной модели изолирован. Нулевое показание само по себе не подтверждает безопасность реальной машины.'};
  if (!loadOn) {
    return {
      readings: ['12.6 В', '12.6 В', '12.6 В', fault === 'open-mid' ? '0.0 В' : '12.6 В', '0.0 В'],
      isFaulty: [false, false, false, fault === 'open-mid', false],
      hint: 'В условном режиме без рабочей нагрузки плохой контакт может не проявиться. Переключи учебную нагрузку; реальная машина требует разрешённой процедуры.',
    };
  }

  if (mode === 'mV') {
    const isBad = fault === 'bad-ground';
    return {
      readings: ['12 мВ', '25 мВ', '40 мВ', isBad ? '2400 мВ!' : '55 мВ', isBad ? '3100 мВ!' : '65 мВ'],
      isFaulty: [false, false, false, isBad, isBad],
      hint: isBad
        ? 'В учебном сценарии падение выросло на обратной ветви; локализуй сегмент, не объявляй точный контакт по одному числу.'
        : 'Падение соответствует заданному эталону этой модели.',
    };
  }

  // VDC with load
  if (fault === 'open-mid') {
    return {
      readings: ['12.4 В', '12.3 В', '12.2 В', '0.0 В', '0.0 В'],
      isFaulty: [false, false, false, true, true],
      hint: 'В линейной модели с одной неисправностью, общей опорой и режимом область между точками с 12,2 В и 0,0 В; точная причина ещё требует проверки.',
    };
  }
  if (fault === 'bad-ground') {
    return {
      readings: ['12.4 В', '12.3 В', '12.2 В', '9.8 В', '3.1 В!'],
      isFaulty: [false, false, false, true, true],
      hint: 'В модели 3,1 В на обратной ветви вместо заданного эталона указывает область повышенной потери.',
    };
  }
  return {
    readings: ['12.4 В', '12.3 В', '12.2 В', '12.1 В', '0.06 В'],
    isFaulty: [false, false, false, false, false],
    hint: 'Наблюдения совпадают с эталоном учебной ветви, другие режимы не проверены.',
  };
}

export interface ProbeTraceViewerProps {
  initialState?: Record<string, unknown>;
  compact?: boolean;
}

export const ProbeTraceViewer: React.FC<ProbeTraceViewerProps> = ({ initialState }) => {
  const initPreset =
    typeof initialState?.preset === 'string' && initialState.preset in TRACE_META
      ? (initialState.preset as ProbeTracePreset)
      : 'half-split';
  const initFault: ProbeTraceFault =
    initialState?.fault === 'open-mid' || initialState?.fault === 'bad-ground'
      ? initialState.fault
      : 'open-mid';

  const [fault, setFault] = useState<ProbeTraceFault>(initFault);
  const [loadOn, setLoadOn] = useState(true);
  const [mode, setMode] = useState<'VDC' | 'mV' | 'OHM'>('VDC');
  const [isolated, setIsolated] = useState(false);
  const [probed, setProbed] = useState<Record<number, boolean>>({});

  const meta = TRACE_META[initPreset];
  const calc = useMemo(
    () => calculateProbeTrace(initPreset, fault, loadOn, mode, isolated),
    [initPreset, fault, loadOn, mode, isolated]
  );

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-sky-600 dark:text-sky-400">
          <Wrench className="w-4 h-4" />
          <span>{meta.title}</span>
        </div>
        <button
          type="button"
          onClick={() => setProbed({})}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800"
        >
          <RotateCcw className="w-3 h-3" />
          Сбросить щуп
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <div className="flex rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700">
          {(['VDC', 'mV', 'OHM'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setProbed({});
              }}
              className={`px-2.5 py-1 font-extrabold ${
                mode === m
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {m === 'mV' ? 'mV ΔU' : m}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {if(!isolated){setLoadOn(v=>!v);setProbed({});}}} disabled={isolated}
          className={`px-2.5 py-1 rounded-lg font-extrabold border ${
            loadOn
              ? 'bg-amber-500 text-slate-950 border-amber-400'
              : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
          }`}
        >
          {loadOn ? 'Нагрузка ВКЛ' : 'Нагрузка OFF'}
        </button>

        <button type="button" onClick={()=>{setIsolated(v=>!v);setLoadOn(false);setProbed({});}} className="px-2.5 py-1 rounded-lg border font-bold">{isolated?'Источник изолирован (модель)':'Изолировать учебный источник'}</button>
        <div className="flex flex-wrap gap-1 ml-auto">
          {(
            [
              { id: 'none', label: 'Норма' },
              { id: 'open-mid', label: 'Обрыв в середине' },
              { id: 'bad-ground', label: 'Плохая масса' },
            ] as { id: ProbeTraceFault; label: string }[]
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                setFault(f.id);
                setProbed({});
              }}
              className={`px-2 py-1 rounded-lg font-bold border ${
                fault === f.id
                  ? f.id === 'none'
                    ? 'bg-emerald-600 text-white border-emerald-500'
                    : 'bg-rose-600 text-white border-rose-500'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {meta.nodes.map((label, idx) => {
          const checked = Boolean(probed[idx]);
          const bad = calc.isFaulty[idx];
          return (
            <button
              key={label}
              type="button"
              onClick={() => setProbed((p) => ({ ...p, [idx]: true }))}
              className={`p-3 rounded-xl border text-center transition-all ${
                checked
                  ? bad
                    ? 'bg-rose-500/15 border-rose-500 text-rose-700 dark:text-rose-300'
                    : 'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                  : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 hover:border-sky-500'
              }`}
            >
              <div className="text-[11px] font-bold">{label}</div>
              <div className="text-sm font-black font-mono mt-1">
                {checked ? calc.readings[idx] : 'Ткнуть ?'}
              </div>
            </button>
          );
        })}
      </div>

      <div
        className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
          fault === 'none'
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-200'
            : 'bg-amber-500/10 border-amber-500/35 text-amber-800 dark:text-amber-200'
        }`}
      >
        {fault === 'none' ? (
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
        ) : (
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        )}
        <span>{calc.hint}</span>
      </div>
    </div>
  );
};
