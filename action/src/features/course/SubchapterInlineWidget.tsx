import React, { lazy, Suspense, useState } from 'react';
import { Box, CheckCircle2, ExternalLink, Microscope, Sliders, Wrench } from 'lucide-react';
import { CurrentRampArchiveWidget, EcuStrategyArchiveWidget, MechNvhArchiveWidget, MisfireArchiveWidget, ModernSystemsArchiveWidget, SentUdsArchiveWidget, TimingArchiveWidget, TrimArchiveWidget, VeLogArchiveWidget, VvtArchiveWidget } from './EngineEvidenceWidgets';
import type { InfographicTab } from './OhmKirchhoffInfographic';

const OhmKirchhoffInfographic = lazy(() =>
  import('./OhmKirchhoffInfographic').then((m) => ({ default: m.OhmKirchhoffInfographic }))
);
const BatteryWinterInfographic = lazy(() =>
  import('./infographics/BatteryWinterInfographic').then((m) => ({
    default: m.BatteryWinterInfographic,
  }))
);
const EngineAirFuelInfographic = lazy(() =>
  import('./infographics/EngineAirFuelInfographic').then((m) => ({
    default: m.EngineAirFuelInfographic,
  }))
);
const AcManifoldInfographic = lazy(() =>
  import('./infographics/AcManifoldInfographic').then((m) => ({
    default: m.AcManifoldInfographic,
  }))
);
const CanAndKeysInfographic = lazy(() =>
  import('./infographics/CanAndKeysInfographic').then((m) => ({
    default: m.CanAndKeysInfographic,
  }))
);
const TurboAndPxInfographic = lazy(() =>
  import('./infographics/TurboAndPxInfographic').then((m) => ({
    default: m.TurboAndPxInfographic,
  }))
);
const PrePurchaseXrayInfographic = lazy(() =>
  import('./infographics/PrePurchaseXrayInfographic').then((m) => ({
    default: m.PrePurchaseXrayInfographic,
  }))
);
const IgnitionSparkInfographic = lazy(() =>
  import('./infographics/IgnitionSparkInfographic').then((m) => ({
    default: m.IgnitionSparkInfographic,
  }))
);
const LightingAndBodyInfographic = lazy(() =>
  import('./infographics/LightingAndBodyInfographic').then((m) => ({
    default: m.LightingAndBodyInfographic,
  }))
);
const SpecialSystemsInfographic = lazy(() =>
  import('./infographics/SpecialSystemsInfographic').then((m) => ({
    default: m.SpecialSystemsInfographic,
  }))
);
const SecurityAndSteeringInfographic = lazy(() =>
  import('./infographics/SecurityAndSteeringInfographic').then((m) => ({
    default: m.SecurityAndSteeringInfographic,
  }))
);
const TransmissionAwdInfographic = lazy(() =>
  import('./infographics/TransmissionAwdInfographic').then((m) => ({
    default: m.TransmissionAwdInfographic,
  }))
);
const AdvancedNetsInfographic = lazy(() =>
  import('./infographics/AdvancedNetsInfographic').then((m) => ({
    default: m.AdvancedNetsInfographic,
  }))
);
const WiringRepairSafetyInfographic = lazy(() =>
  import('./infographics/WiringRepairSafetyInfographic').then((m) => ({
    default: m.WiringRepairSafetyInfographic,
  }))
);
const ThreeSchoolTranslatorInfographic = lazy(() =>
  import('./infographics/ThreeSchoolTranslatorInfographic').then((m) => ({
    default: m.ThreeSchoolTranslatorInfographic,
  }))
);
const DiagFlowAndProjectInfographic = lazy(() =>
  import('./infographics/DiagFlowAndProjectInfographic').then((m) => ({
    default: m.DiagFlowAndProjectInfographic,
  }))
);
const LifehacksAndMistakesInfographic = lazy(() =>
  import('./infographics/LifehacksAndMistakesInfographic').then((m) => ({
    default: m.LifehacksAndMistakesInfographic,
  }))
);
const TsbAndBusinessInfographic = lazy(() =>
  import('./infographics/TsbAndBusinessInfographic').then((m) => ({
    default: m.TsbAndBusinessInfographic,
  }))
);
const ElectricMotorsInfographic = lazy(() =>
  import('./infographics/ElectricMotorsInfographic').then((m) => ({
    default: m.ElectricMotorsInfographic,
  }))
);

interface Cutaway3DCardProps {
  title: string;
  description: string;
  src: string;
  iframeTitle: string;
}

const Cutaway3DCard: React.FC<Cutaway3DCardProps> = ({
  title,
  description,
  src,
  iframeTitle,
}) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="bg-slate-900 text-slate-100 border border-amber-500/40 rounded-2xl p-4 md:p-5 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase text-amber-400">
            <Microscope className="w-4 h-4" />
            3D-разрез узла прямо к этой подглаве
          </div>
          <div className="text-sm font-extrabold">{title}</div>
          <p className="text-xs text-slate-400">{description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors"
          >
            <Box className="w-3.5 h-3.5" />
            <span>{open ? 'Свернуть 3D-разрез' : 'Открыть 3D-разрез здесь'}</span>
          </button>
          <a
            href={src}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 transition-colors"
          >
            <span>На весь экран</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
      {open && (
        <iframe
          src={src}
          className="w-full h-[640px] rounded-xl border border-slate-700 bg-slate-950"
          title={iframeTitle}
        />
      )}
    </div>
  );
};

interface SubchapterInlineWidgetProps {
  moduleId: string;
  chapterIndex: number; // 1-based
  chapterTitle: string;
  chapterContent: string;
}

const NODE_VOLTAGES_M09: Record<string, string> = {
  A: '12.6 В',
  B: '12.6 В',
  C: '12.5 В',
  D: '0.0 В',
  E: '0.0 В',
};

export const SubchapterInlineWidget: React.FC<SubchapterInlineWidgetProps> = ({
  moduleId,
  chapterIndex,
  chapterTitle,
  chapterContent,
}) => {
  const [probedNodes, setProbedNodes] = useState<Record<string, boolean>>({});
  const [catHealth, setCatHealth] = useState(25);

  const title = chapterTitle.toLowerCase();
  const sample = `${chapterTitle} ${chapterContent.slice(0, 600)}`.toLowerCase();

  const renderContent = (): React.ReactNode => {
    if (moduleId === '43') return chapterIndex===1 || /угол, задержка|фазов.*опор|практик/.test(title) ? <TimingArchiveWidget/> : null;
    if (moduleId === '44') return chapterIndex===1 || /проценты|практик/.test(title) ? <TrimArchiveWidget/> : null;
    if (moduleId === '45') return chapterIndex===1 || /mode \$06|практик/.test(title) ? <MisfireArchiveWidget/> : null;
    if (moduleId === '46') return chapterIndex===1 || /синхронизац|практик/.test(title) ? <VvtArchiveWidget/> : null;
    if (moduleId === '47') return chapterIndex===1 || /лог|практик/.test(title) ? <VeLogArchiveWidget/> : null;
    if (moduleId === '48') return chapterIndex===1 || /рампиров|бензонасос|практик/.test(title) ? <CurrentRampArchiveWidget/> : null;
    if (moduleId === '49') return chapterIndex===1 || /mode \$06|подмен|практик/.test(title) ? <EcuStrategyArchiveWidget/> : null;
    if (moduleId === '50') return chapterIndex===1 || /структура кадра|uds|практик/.test(title) ? <SentUdsArchiveWidget/> : null;
    if (moduleId === '51') return chapterIndex===1 || /nvh|практик/.test(title) ? <MechNvhArchiveWidget/> : null;
    if (moduleId === '52') return chapterIndex===1 || /гбо|48 в|практик/.test(title) ? <ModernSystemsArchiveWidget/> : null;
    // Module 01: pick exact Ohm/Kirchhoff/Relay/PWM/NTC tab for each subchapter
    if (moduleId === '01') {
      let tab: InfographicTab | null = null;
      if (/основные величины|закон ома/.test(title)) tab = 'ohm';
      else if (/математик|шим|мощност/.test(title)) tab = 'pwm';
      else if (/кирхгоф|падение|соединени/.test(title)) tab = 'k2';
      else if (/электронные компоненты|реле|pull-up|сигнал/.test(title)) tab = 'ntc';
      else if (/мультиметр/.test(title)) tab = 'relay';
      if (!tab) return null;
      return <OhmKirchhoffInfographic defaultTab={tab} />;
    }

    // Module 02 (id '05'): battery winter vs parasitic mV vs 3D cutaways
    if (moduleId === '05') {
      if (/пуск|стартер/.test(title)) {
        return (
          <Cutaway3DCard
            title="Стартер и двухобмоточное втягивающее реле"
            description="Покрути 3D-разрез и сравни исправный пуск с «пулемётными щелчками» при севшей АКБ."
            src="/models-3d/automotive-starter.html"
            iframeTitle="3D-разрез стартера и втягивающего реле"
          />
        );
      }
      if (/генератор|система зарядки|регулятор/.test(title)) {
        return (
          <Cutaway3DCard
            title="Генератор 12 В, диодный мост и LIN-регулятор"
            description="Покрути 3D-разрез и сравни норму, пробой диода (пульсации AC) и режим «умного» LIN-регулятора."
            src="/models-3d/automotive-alternator.html"
            iframeTitle="3D-разрез генератора, диодного моста и LIN-регулятора"
          />
        );
      }
      if (/утечк|диагностик.*заряд/.test(title)) {
        return <BatteryWinterInfographic defaultTab="mv" />;
      }
      if (chapterIndex === 1) {
        return <BatteryWinterInfographic defaultTab="winter" />;
      }
      return null;
    }

    // Module 09 (id '25'): interactive half-split widget on first or troubleshooting subchapter
    if (moduleId === '25') {
      if (chapterIndex === 1 || /6 шагов|половин/.test(sample)) {
        return (
          <div className="bg-slate-900 text-slate-100 border border-sky-500/40 rounded-2xl p-4 md:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase text-sky-400">
                <Wrench className="w-4 h-4" />
                Интерактив · Один дефект в последовательной модели
              </div>
              <button
                type="button"
                onClick={() => setProbedNodes({})}
                className="px-2.5 py-1 rounded-lg bg-slate-800 text-xs font-bold hover:bg-slate-700"
              >
                Сбросить щуп
              </button>
            </div>
            <p className="text-xs text-slate-400">
              В условной линейной цепи источник и опора заданы; нагрузка E не получает питание. Сравни точки в одном режиме:
            </p>
            <div className="grid grid-cols-5 gap-2">
              {(['A', 'B', 'C', 'D', 'E'] as const).map((pt, i) => {
                const checked = probedNodes[pt];
                const isDead = pt === 'D' || pt === 'E';
                const labels = ['Пред F3', 'Разъём X1', 'Середина C', 'Точка X2', 'Насос E'];
                return (
                  <button
                    key={pt}
                    type="button"
                    onClick={() => setProbedNodes((p) => ({ ...p, [pt]: true }))}
                    className={`p-2.5 rounded-xl border text-center transition-all ${
                      checked
                        ? isDead
                          ? 'bg-rose-500/20 border-rose-500 text-rose-300'
                          : 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                        : 'bg-slate-950 border-slate-800 hover:border-sky-500'
                    }`}
                  >
                    <div className="text-[12px] font-bold">{labels[i]}</div>
                    <div className="text-sm font-black font-mono mt-1">
                      {checked ? NODE_VOLTAGES_M09[pt] : 'Ткнуть ?'}
                    </div>
                  </button>
                );
              })}
            </div>
            {probedNodes.C && probedNodes.D && (
              <div className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                C = 12,5 В, D = 0,0 В: локализован участок C–D модели. Точный контакт потребует отдельного наблюдения и проверки после восстановления.
              </div>
            )}
          </div>
        );
      }
      if (/утечк/.test(title)) {
        return <BatteryWinterInfographic defaultTab="mv" />;
      }
      return null;
    }

    // Module 27 (id '30'): Catalyst oxygen capacity slider
    if (moduleId === '30') {
      if (chapterIndex === 1 || /катализатор|p0420/.test(title)) {
        return (
          <div className="bg-slate-900 text-slate-100 border border-cyan-500/40 rounded-2xl p-4 md:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase text-cyan-400">
                <Sliders className="w-4 h-4" />
                Живой тест P0420 · Ёмкость катализатора на графиках ДК1 и ДК2
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-lg text-xs font-mono font-bold ${
                  catHealth < 45 ? 'bg-rose-500 text-white' : 'bg-emerald-500/20 text-emerald-300'
                }`}
              >
                Катализатор: {catHealth}% {catHealth < 45 ? '· P0420!' : '· Живой'}
              </span>
            </div>
            <input
              type="range"
              min="10"
              max="100"
              step="5"
              value={catHealth}
              onChange={(e) => setCatHealth(Number(e.target.value))}
              className="w-full accent-cyan-500"
              aria-label="Здоровье катализатора"
            />
            <svg viewBox="0 0 420 95" className="w-full h-auto bg-slate-950 rounded-xl border border-slate-800">
              <text x="10" y="18" fill="#38bdf8" fontSize="10" fontWeight="bold">
                ДК1 (0.1–0.9 В)
              </text>
              <path
                d="M 10 38 Q 35 12, 60 38 T 110 38 T 160 38 T 210 38 T 260 38 T 310 38 T 360 38 T 410 38"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2"
              />
              <text x="10" y="64" fill="#22c55e" fontSize="10" fontWeight="bold">
                ДК2 (после ката)
              </text>
              {(() => {
                const amp = Math.round(((100 - catHealth) / 100) * 16);
                return (
                  <path
                    d={`M 10 72 Q 35 ${72 - amp}, 60 72 T 110 72 T 160 72 T 210 72 T 260 72 T 310 72 T 360 72 T 410 72`}
                    fill="none"
                    stroke={catHealth < 45 ? '#ef4444' : '#22c55e'}
                    strokeWidth="2.5"
                  />
                );
              })()}
            </svg>
          </div>
        );
      }
      return null;
    }

    // Remaining modules: place each infographic precisely on its matching subchapter
    const isFirst = chapterIndex === 1;
    switch (moduleId) {
      case '22':
        return /диагностик|осциллограмм|катуш/.test(title) ? <IgnitionSparkInfographic /> : null;
      case '23':
        return /коррекц|вкг|pcv|впрыск/.test(title) || isFirst ? <EngineAirFuelInfographic /> : null;
      case '06':
        return /диагностик|мерцан|масс|схем/.test(title) || isFirst ? <LightingAndBodyInfographic defaultTab="lighting" /> : null;
      case '07':
        return /стеклоочистит|двер|гофр/.test(title) || isFirst ? <LightingAndBodyInfographic defaultTab="body" /> : null;
      case '09':
        return /диагностик.*кондиц|манометр|работает кондиц/.test(title) ? <AcManifoldInfographic /> : null;
      case '21':
        return /эбу|актуатор|can|исполнитель/.test(title) || isFirst ? <CanAndKeysInfographic /> : null;
      case '32':
        return /гибрид|hv|abs|тормоз/.test(title) || isFirst ? <SpecialSystemsInfographic /> : null;
      case '19':
      case '20':
        return isFirst || /диагностик|иммобилайзер/.test(title) ? <SecurityAndSteeringInfographic defaultTab="immo" /> : null;
      case '17':
      case '18':
        return /мультирул|кнопк|шлейф|подключен/.test(title) || isFirst ? <SecurityAndSteeringInfographic defaultTab="steering" /> : null;
      case '03':
        return isFirst || /монтаж|стандарт/.test(title) ? <WiringRepairSafetyInfographic /> : null;
      case '39':
        return isFirst ? <DiagFlowAndProjectInfographic defaultTab="project" /> : null;
      case '16':
      case '36':
        return isFirst ? <LifehacksAndMistakesInfographic defaultTab="hacks" /> : null;
      case '10':
      case '11':
        return isFirst || /din|дорожек|схем/.test(title) ? <ThreeSchoolTranslatorInfographic defaultSchool="de" /> : null;
      case '12':
        return isFirst || /junction|цвет|toyota/.test(title) ? <ThreeSchoolTranslatorInfographic defaultSchool="jp" /> : null;
      case '13':
      case '14':
        return moduleId === '14'
          ? isFirst || /зим/.test(title)
            ? <BatteryWinterInfographic defaultTab="winter" />
            : null
          : isFirst || /power distribution|анатомия/.test(title)
            ? <ThreeSchoolTranslatorInfographic defaultSchool="us" />
            : null;
      case '04':
        return isFirst || /правил/.test(title) ? <LifehacksAndMistakesInfographic defaultTab="rule3" /> : null;
      case '27':
        return isFirst ? <DiagFlowAndProjectInfographic defaultTab="algo" /> : null;
      case '02':
        return isFirst ? <DiagFlowAndProjectInfographic defaultTab="bench" /> : null;
      case '28':
        return isFirst || /p0299|наддув|опрессов/.test(title) ? <TurboAndPxInfographic mode="turbo" /> : null;
      case '29':
        return isFirst || /px|давлен|цеп/.test(title) ? <TurboAndPxInfographic mode="px" /> : null;
      case '31':
        return isFirst || /haldex|полного привода/.test(title) ? <TransmissionAwdInfographic /> : null;
      case '35':
        return isFirst || /сети|прошив/.test(title) ? <AdvancedNetsInfographic /> : null;
      case '38':
        return isFirst || /плавающ|tsb/.test(title) ? <TsbAndBusinessInfographic /> : null;
      case '37':
      case '15':
        return isFirst || /часть 2|аудит/.test(title) ? <PrePurchaseXrayInfographic /> : null;
      case '08':
        return /физик|износ|диагностик/.test(title) ? <ElectricMotorsInfographic /> : null;
      default:
        return null;
    }
  };

  const node = renderContent();
  if (!node) return null;

  return <Suspense fallback={null}>{node}</Suspense>;
};
