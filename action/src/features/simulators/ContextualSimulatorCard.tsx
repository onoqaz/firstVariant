import React, { lazy, Suspense, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronUp, ExternalLink, Gauge, Sliders, ToggleRight, Zap } from 'lucide-react';
import type { CircuitState } from './AutomotiveCircuitSimulator';
import type { MotorState } from './ElectricMotorSimulator';
import type { RelayState } from './RelaySimulator';

const LazyCircuitSim = lazy(() =>
  import('./AutomotiveCircuitSimulator').then((m) => ({ default: m.AutomotiveCircuitSimulator }))
);
const LazyMotorSim = lazy(() =>
  import('./ElectricMotorSimulator').then((m) => ({ default: m.ElectricMotorSimulator }))
);
const LazyRelaySim = lazy(() =>
  import('./RelaySimulator').then((m) => ({ default: m.RelaySimulator }))
);

export type ContextualSimTab = 'circuit' | 'motor' | 'relay';

export interface ContextualSimulatorMatch {
  tab: ContextualSimTab;
  title: string;
  task: string;
  buttonLabel: string;
  initialCircuit?: Partial<CircuitState>;
  initialMotor?: Partial<MotorState>;
  initialRelay?: Partial<RelayState>;
}

export function matchContextualSimulator(
  moduleId: string,
  chapterTitle: string,
  _chapterContent?: string
): ContextualSimulatorMatch | null {
  const title = chapterTitle.toLowerCase();

  // Модуль 01: Основы электричества
  if (moduleId === '01') {
    if (/кирхгоф|падени|соединен/.test(title)) {
      return {
        tab: 'circuit',
        title: 'Симулятор автомобильной цепи — падение напряжения ΔU',
        task: 'Увеличь длину провода до 6 м и снизь сечение до 0.5 мм²: увидишь, сколько вольт «съедает» тонкий провод до лампы.',
        buttonLabel: 'Запустить цепь',
        initialCircuit: { wireLengthM: 6, wireAreaMm2: 0.75 },
      };
    }
    if (/компонент|реле/.test(title)) {
      return {
        tab: 'relay',
        title: 'Симулятор реле — катушка 85–86 и контакт 30–87',
        task: 'Опусти напряжение катушки ниже 9 В и посмотри, почему реле не щёлкает, хотя на обмотке ещё течёт ток.',
        buttonLabel: 'Запустить реле',
      };
    }
  }

  // Модуль 05: Система освещения
  if (moduleId === '06' && /мерцан|масс/.test(title)) {
    return {
      tab: 'circuit',
      title: 'Симулятор автомобильной цепи — падение ΔU на лампах фар',
      task: 'Проверь, как тонкий провод или лишняя длина просаживают напряжение на фаре (и вызывают тусклый свет).',
      buttonLabel: 'Запустить цепь',
      initialCircuit: { loadResistanceOhm: 2.6, wireLengthM: 4, wireAreaMm2: 0.75 },
    };
  }

  // Модуль 06: Электрооборудование кузова (обогрев заднего стекла)
  if (moduleId === '07' && /обогрев.*стекл/.test(title)) {
    return {
      tab: 'relay',
      title: 'Симулятор реле — цепь обогрева заднего стекла',
      task: 'Проверь разделение слаботочной кнопки (85–86) и мощной силовой нагрузки обогрева (30–87).',
      buttonLabel: 'Запустить реле',
      initialRelay: { loadResistanceOhm: 1.8 },
    };
  }

  // Модуль 09: Диагностика (падение напряжения и утечка)
  if (moduleId === '25' && /утечк|падени/.test(title)) {
    return {
      tab: 'circuit',
      title: 'Симулятор автомобильной цепи — проверка падения ΔU',
      task: 'Сравни потери при разных токах условной модели. Проверка предохранителя реальной цепи требует применимых времятоковых характеристик.',
      buttonLabel: 'Запустить цепь',
      initialCircuit: { wireLengthM: 5, wireAreaMm2: 1.0 },
    };
  }

  // Модуль 10: Специальные системы (гибриды и EV)
  if (moduleId === '32' && /гибрид|\bev\b|высоковольт|инвертор/.test(title)) {
    return {
      tab: 'motor',
      title: 'Симулятор трёхфазного электродвигателя (P_вх, P_вала, момент)',
      task: 'Поменяй ток, КПД и обороты вала — посмотри, как рассчитываются крутящий момент и скольжение.',
      buttonLabel: 'Запустить двигатель',
    };
  }

  // Модуль 12: Сигнализации (подключение и реле блокировки)
  if (moduleId === '20' && /блокировк|подключен/.test(title)) {
    return {
      tab: 'relay',
      title: 'Симулятор реле — логика реле блокировки',
      task: 'Сымитируй обрыв управления, просадку ниже порога срабатывания (9 В) и КЗ в цепи нагрузки.',
      buttonLabel: 'Запустить реле',
    };
  }

  // Модуль 15: Практические навыки (стандарты монтажа)
  if (moduleId === '03' && /монтаж|стандарт/.test(title)) {
    return {
      tab: 'circuit',
      title: 'Симулятор автомобильной цепи — подбор сечения провода',
      task: 'Проверь нагрев (потери Вт) и падение напряжения на тонком проводе 0.5 мм² против 1.5–2.5 мм².',
      buttonLabel: 'Запустить цепь',
      initialCircuit: { wireLengthM: 5, wireAreaMm2: 0.5 },
    };
  }

  // Модуль 18: Работа со схемами (DIN 72552)
  if (moduleId === '10' && /din\s*72552|обозначен/.test(title)) {
    return {
      tab: 'relay',
      title: 'Симулятор реле — клеммы DIN 72552 (85, 86, 30, 87)',
      task: 'Закрепи наглядно разницу между выводами обмотки управления (85–86) и силовым контактом (30–87).',
      buttonLabel: 'Запустить реле',
    };
  }

  // Модуль 21: Домашний стенд и лабораторные работы
  if (moduleId === '02' && /лабораторн/.test(title)) {
    return {
      tab: 'circuit',
      title: 'Симулятор автомобильной цепи — виртуальный аналог лаб. работ',
      task: 'Проверь расчёты падения ΔU и загрузки предохранителя до сборки реальной цепи на столе.',
      buttonLabel: 'Запустить цепь',
    };
  }

  // Модуль 34: Электродвигатели в автомобиле
  if (moduleId === '08' && /классифик/.test(title)) {
    return {
      tab: 'motor',
      title: 'Симулятор трёхфазного электродвигателя — мощность, момент и клин',
      task: 'Попробуй пресет «Заклинивание (0 об/мин)» и сравни мощность на валу, момент и скольжение с номиналом.',
      buttonLabel: 'Запустить двигатель',
    };
  }

  // Модуль 33: Грузовая автоэлектрика 24 В
  if (moduleId === '33' && /архитектур|24\s*в/.test(title)) {
    return {
      tab: 'circuit',
      title: 'Симулятор автомобильной цепи — преднастройка сети 24 В',
      task: 'Изолированная расчётная модель 25.4 В, 6 м, резистивная нагрузка. Сравни потери и ток; это не монтажный расчёт тягача.',
      buttonLabel: 'Запустить цепь 24 В',
      initialCircuit: {
        batteryV: 25.4,
        fuseRatingA: 15,
        loadResistanceOhm: 4.8,
        wireLengthM: 6,
        wireAreaMm2: 1.5,
      },
    };
  }

  // Модуль 34: Автономные отопители и системы подогрева
  if (moduleId === '34') {
    if (/циклограмм|питани/.test(title)) {
      return {
        tab: 'circuit',
        title: 'Симулятор автомобильной цепи — просадка на розжиге автономки',
        task: 'Сравни падение на двух участках условной резистивной модели. Она не имитирует горение, реальные пороги и подбор проводки отопителя.',
        buttonLabel: 'Проверить просадку',
        initialCircuit: {
          batteryV: 12.6,
          fuseRatingA: 20,
          loadResistanceOhm: 1.5,
          wireLengthM: 5,
          wireAreaMm2: 0.75,
        },
      };
    }
    if (/систем.*зимн|подогрев.*дизел/.test(title)) {
      return {
        tab: 'relay',
        title: 'Симулятор реле — условная резистивная нагрузка',
        task: 'Условный резистор 2 Ом при 12 В даёт 6 А в идеальной модели. Сравни состояние контакта и путь тока; не подключать реальный нагреватель.',
        buttonLabel: 'Запустить реле',
        initialRelay: { loadResistanceOhm: 2.0 },
      };
    }
  }

  return null;
}

export interface ContextualSimulatorCardProps {
  moduleId: string;
  chapterIndex: number;
  chapterTitle: string;
  chapterContent: string;
}

export const ContextualSimulatorCard: React.FC<ContextualSimulatorCardProps> = ({
  moduleId,
  chapterTitle,
  chapterContent,
}) => {
  const [expanded, setExpanded] = useState(false);

  const match = useMemo(
    () => matchContextualSimulator(moduleId, chapterTitle, chapterContent),
    [moduleId, chapterTitle, chapterContent]
  );

  if (!match) return null;

  const Icon =
    match.tab === 'circuit' ? Zap : match.tab === 'motor' ? Gauge : ToggleRight;

  return (
    <div className="rounded-2xl border border-amber-500/40 bg-amber-50/70 dark:bg-slate-950/70 p-4 md:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400">
            <Sliders className="w-3.5 h-3.5" />
            Интерактивный симулятор к подглаве
          </div>
          <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-slate-100">
            <Icon className="w-4 h-4 text-amber-500 shrink-0" />
            <span>{match.title}</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            <span className="font-bold text-slate-800 dark:text-slate-200">
              Попробуй прямо сейчас:
            </span>{' '}
            {match.task}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors"
          >
            {expanded ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Свернуть</span>
              </>
            ) : (
              <>
                <Sliders className="w-3.5 h-3.5" />
                <span>Открыть здесь</span>
              </>
            )}
          </button>
          <Link
            to={`/simulators?tab=${match.tab}&fromModule=${encodeURIComponent(moduleId)}`}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 transition-colors"
          >
            <span>На весь экран</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {expanded && (
        <div className="pt-2">
          <Suspense
            fallback={<div className="p-4 text-xs text-slate-500">Загрузка симулятора...</div>}
          >
            {match.tab === 'circuit' && <LazyCircuitSim initialState={match.initialCircuit} />}
            {match.tab === 'motor' && <LazyMotorSim initialState={match.initialMotor} />}
            {match.tab === 'relay' && <LazyRelaySim initialState={match.initialRelay} />}
          </Suspense>
        </div>
      )}
    </div>
  );
};
