import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Gauge, RotateCcw } from 'lucide-react';

export type FluidMode = 'ac' | 'common-rail' | 'evap-pcv-egr' | 'air-susp';

export interface FluidPressureState {
  mode: FluidMode;
  loadPct: number; // ambient temp / RPM / duty
  fault: 'none' | 'fault-a' | 'fault-b' | 'fault-c';
}

const MODE_META: Record<
  FluidMode,
  {
    title: string;
    sliderLabel: string;
    faultLabels: Record<FluidPressureState['fault'], string>;
  }
> = {
  ac: {
    title: 'Синтетические записи A/C (LP / HP, изб. бар)',
    sliderLabel: 'Относительная нагрузка модели',
    faultLabels: {
      none: 'Опорный сценарий',
      'fault-a': 'Недозаправка фреона',
      'fault-b': 'Перезаправка системы',
      'fault-c': 'Грязный радиатор / нет вентилятора',
    },
  },
  'common-rail': {
    title: 'Common Rail (давление рампы и обратка форсунок)',
    sliderLabel: 'Условная нагрузка (архив)',
    faultLabels: {
      none: 'Система исправна',
      'fault-a': 'Слив форсунки в обратку',
      'fault-b': 'Клин клапана SCV / регулятора',
      'fault-c': 'Износ ТНВД',
    },
  },
  'evap-pcv-egr': {
    title: 'EVAP / PCV / EGR (влияние на MAP и коррекции)',
    sliderLabel: 'Условный режим потока',
    faultLabels: {
      none: 'Клапаны герметичны',
      'fault-a': 'Клапан продувки EVAP завис откр.',
      'fault-b': 'Клапан EGR заклинил открытым',
      'fault-c': 'Забит клапан PCV',
    },
  },
  'air-susp': {
    title: 'Пневмоподвеска (баллон / ресивер / компрессор)',
    sliderLabel: 'Запрос подъёма клиренса',
    faultLabels: {
      none: 'Герметична',
      'fault-a': 'Утечка пневмобаллона',
      'fault-b': 'Устал компрессор',
      'fault-c': 'Заклинил блок клапанов',
    },
  },
};

export interface FluidPressureCalc {
  gaugeA: { label: string; value: string; pct: number };
  gaugeB: { label: string; value: string; pct: number };
  extra: string;
  status: 'ok' | 'warn' | 'fault';
  statusLabel: string;
  diagnosis: string;
}

export function calculateFluidPressure(state: FluidPressureState): FluidPressureCalc {
  const l = Math.max(0, Math.min(100, state.loadPct));

  if (state.mode === 'ac') {
    let lp = 2.1 + (l / 100) * 0.5;
    let hp = 12.0 + (l / 100) * 5.0;
    let ventC = 6;
    let status: 'ok' | 'warn' | 'fault' = 'ok';
    let statusLabel = 'Опора условной модели';
    let diagnosis = 'Задана опорная запись; цифры синтетические, не нормы давления и не измерение массы.';
    if (state.fault === 'fault-a') {
      lp = 0.8; hp = 7.5; ventC = 17; status = 'fault';
      statusLabel = 'Мало фреона (низкое LP и HP)';
      diagnosis = 'В выбранном сценарии малая масса. В реальной записи низкие LP и HP не доказывают утечку; необходимы условия и отчёт специалиста.';
    } else if (state.fault === 'fault-b') {
      lp = 3.5; hp = 23.0; ventC = 13; status = 'fault';
      statusLabel = 'Перезаправка системы (высокие LP и HP)';
      diagnosis = 'В выбранном сценарии избыток вещества. Высокие давления могут иметь другие причины; пороги защиты по OEM.';
    } else if (state.fault === 'fault-c') {
      lp = 2.9; hp = 26.5; ventC = 15; status = 'fault';
      statusLabel = 'Нет теплоотдачи конденсора (перегрев)';
      diagnosis = 'Сопоставь запрос и отклик вентилятора и внешний осмотр. Вмешательство в контур только специалисту.';
    }
    return {
      gaugeA: { label: 'LP (низкое)', value: `${lp.toFixed(1)} бар`, pct: Math.min(100, lp * 22) },
      gaugeB: { label: 'HP (высокое)', value: `${hp.toFixed(1)} бар`, pct: Math.min(100, hp * 3.2) },
      extra: `Из дефлекторов: +${ventC} °C`,
      status, statusLabel, diagnosis,
    };
  }

  if (state.mode === 'common-rail') {
    const targetBar = Math.round(300 + (l / 100) * 1300);
    let railBar = targetBar;
    let leakMl = 12;
    let status: 'ok' | 'warn' | 'fault' = 'ok';
    let statusLabel = 'Факт совпадает с запросом модели';
    let diagnosis = 'Это синтетические записи, не пусковые пороги. Совпадение давления не подтверждает пуск или все форсунки.';
    if (state.fault === 'fault-a') {
      railBar = Math.round(railBar * 0.42); leakMl = 85; status = 'fault';
      statusLabel = 'В модели повышен обратный поток';
      diagnosis = 'Сравни отдельный архив обратного потока и запрос/факт. Реальный тест только специалисту; не предполагай причину из одной записи.';
    } else if (state.fault === 'fault-b') {
      railBar = Math.round(railBar * 0.65); leakMl = 18; status = 'warn';
      statusLabel = 'В модели снижен ответ регулятора';
      diagnosis = 'Команда, фактический отклик, достоверность датчика и другие ветви — разные наблюдения.';
    } else if (state.fault === 'fault-c') {
      railBar = Math.round(railBar * 0.58); leakMl = 14; status = 'fault';
      statusLabel = 'В модели ограничена подача';
      diagnosis = 'Отличие давления от запроса не доказывает ТНВД. Сравни исходную подачу и независимый отчёт.';
    }
    return {
      gaugeA: { label: 'Рампа (архив)', value: `${railBar} бар`, pct: Math.min(100, railBar / 18) },
      gaugeB: { label: 'Обратный поток (архив)', value: `${leakMl} мл/мин`, pct: Math.min(100, leakMl) },
      extra: `Запрос ${targetBar} бар; разрешение пуска не моделируется`,
      status, statusLabel, diagnosis,
    };
  }

  if (state.mode === 'evap-pcv-egr') {
    let mapKpa = 33 + Math.round((l / 100) * 18);
    let stft = 0;
    let status: 'ok' | 'warn' | 'fault' = 'ok';
    let statusLabel = 'Эталонная запись модели';
    let diagnosis = 'MAP и STFT — наблюдения, не доказательство всех клапанов.';
    if (state.fault === 'fault-a') {
      mapKpa = 46; stft = -22; status = 'fault';
      statusLabel = 'В этом сценарии непредусмотренный поток EVAP';
      diagnosis = 'Смесь насыщенных паров в модели даёт отрицательную поправку; другой состав может изменить знак. Нужен независимый отчёт потока.';
    } else if (state.fault === 'fault-b') {
      mapKpa = 58; stft = 18; status = 'fault';
      statusLabel = 'В модели неожиданный поток EGR';
      diagnosis = 'Изменение MAP/STFT не доказывает клапан. Сравни запрос и отклик, проверь достоверность записи.';
    } else if (state.fault === 'fault-c') {
      mapKpa = 39; stft = 11; status = 'warn';
      statusLabel = 'В модели ограничена вентиляция картера';
      diagnosis = 'Ограничение PCV может повысить картерное давление. Данных MAP/STFT недостаточно для локализации.';
    }
    return {
      gaugeA: { label: 'MAP (впуск)', value: `${mapKpa} кПа`, pct: Math.min(100, mapKpa) },
      gaugeB: { label: 'STFT (%)', value: `${stft > 0 ? '+' : ''}${stft}%`, pct: Math.min(100, Math.abs(stft) * 3) },
      extra: 'Синтетическая запись, не норматив',
      status, statusLabel, diagnosis,
    };
  }

  // air-susp
  let bar = 10.5 + (l / 100) * 4.5;
  let heightMm = Math.round((l - 50) * 0.6);
  let status: 'ok' | 'warn' | 'fault' = 'ok';
  let statusLabel = 'Пневмоподвеска в норме';
  let diagnosis = 'Ресивер держит 10–15 бар, компрессор работает короткими циклами.';
  if (state.fault === 'fault-a') {
    bar = 4.2; heightMm = -38; status = 'fault';
    statusLabel = 'Утечка пневмобаллона — падение за ночь';
    diagnosis = 'Стойка проседает на один угол, компрессор перегревается от постоянной подкачки.';
  } else if (state.fault === 'fault-b') {
    bar = 5.5; heightMm = -22; status = 'warn';
    statusLabel = 'Изношен компрессор (не докачивает)';
    diagnosis = 'Давление ниже 8 бар при долгой работе — проверьте кольцо поршня и осушитель.';
  } else if (state.fault === 'fault-c') {
    bar = 14.5; heightMm = 28; status = 'fault';
    statusLabel = 'Заклинил клапан спуска / распределения';
    diagnosis = 'Одна сторона перекошена и не реагирует на команду опускания.';
  }
  return {
    gaugeA: { label: 'Ресивер', value: `${bar.toFixed(1)} бар`, pct: Math.min(100, bar * 6) },
    gaugeB: { label: 'Высота стойки', value: `${heightMm >= 0 ? `+${heightMm}` : heightMm} мм`, pct: Math.min(100, Math.abs(heightMm) * 2) },
    extra: status === 'ok' ? 'Компрессор отдыхает' : 'Риск перегрева компрессора',
    status, statusLabel, diagnosis,
  };
}

export interface FluidPressureViewerProps {
  initialState?: Record<string, unknown>;
  compact?: boolean;
}

export const FluidPressureViewer: React.FC<FluidPressureViewerProps> = ({ initialState }) => {
  const initMode: FluidMode =
    typeof initialState?.mode === 'string' && initialState.mode in MODE_META
      ? (initialState.mode as FluidMode)
      : 'ac';
  const [state, setState] = useState<FluidPressureState>({
    mode: initMode,
    loadPct: typeof initialState?.loadPct === 'number' ? initialState.loadPct : 45,
    fault:
      initialState?.fault === 'fault-a' ||
      initialState?.fault === 'fault-b' ||
      initialState?.fault === 'fault-c'
        ? initialState.fault
        : 'none',
  });

  const meta = MODE_META[state.mode];
  const calc = useMemo(() => calculateFluidPressure(state), [state]);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-sky-600 dark:text-sky-400">
          <Gauge className="w-4 h-4" />
          <span>{meta.title}</span>
        </div>
        <button
          type="button"
          onClick={() => setState({ mode: initMode, loadPct: 45, fault: 'none' })}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800"
        >
          <RotateCcw className="w-3 h-3" />
          Сброс
        </button>
      </div>

      {(state.mode === 'common-rail' || state.mode === 'evap-pcv-egr') && <p className="text-xs font-bold">Архивная модель. Не вскрывать топливный контур, не отключать дозатор и не подавать питание напрямую.</p>}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        <div className="md:col-span-6 space-y-3">
          <label className="block space-y-1">
            <div className="flex justify-between text-xs font-bold">
              <span>{meta.sliderLabel}</span>
              <span className="font-mono text-sky-500">{state.loadPct}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={state.loadPct}
              onChange={(e) => setState((s) => ({ ...s, loadPct: Number(e.target.value) }))}
              className="w-full accent-sky-500"
            />
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            {(['none', 'fault-a', 'fault-b', 'fault-c'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setState((s) => ({ ...s, fault: f }))}
                className={`px-2.5 py-2 rounded-lg text-xs font-bold border text-left ${
                  state.fault === f
                    ? f === 'none'
                      ? 'bg-emerald-600 text-white border-emerald-500'
                      : 'bg-rose-600 text-white border-rose-500'
                    : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-700'
                }`}
              >
                {meta.faultLabels[f]}
              </button>
            ))}
          </div>
        </div>

        <div className="md:col-span-6 space-y-2.5">
          {[calc.gaugeA, calc.gaugeB].map((g) => (
            <div key={g.label} className="p-2.5 rounded-xl bg-slate-950 text-slate-100 border border-slate-800 space-y-1.5">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-slate-400">{g.label}</span>
                <span className="font-mono text-amber-400">{g.value}</span>
              </div>
              <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 via-amber-400 to-rose-500 transition-all duration-300"
                  style={{ width: `${g.pct}%` }}
                />
              </div>
            </div>
          ))}
          <div className="text-xs font-mono font-bold text-slate-600 dark:text-slate-300 px-1">
            Статус: {calc.extra}
          </div>
        </div>
      </div>

      <div
        className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
          calc.status === 'ok'
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-200'
            : calc.status === 'warn'
              ? 'bg-amber-500/10 border-amber-500/35 text-amber-800 dark:text-amber-200'
              : 'bg-rose-500/10 border-rose-500/35 text-rose-800 dark:text-rose-200'
        }`}
      >
        {calc.status === 'ok' ? (
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
        ) : (
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        )}
        <div>
          <div className="font-extrabold">{calc.statusLabel}</div>
          <div className="mt-0.5 leading-relaxed">{calc.diagnosis}</div>
        </div>
      </div>
    </div>
  );
};
