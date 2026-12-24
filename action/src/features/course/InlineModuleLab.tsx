import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Box, CheckCircle2, ExternalLink, Microscope, Sliders, Wrench } from 'lucide-react';
import { OhmKirchhoffInfographic } from './OhmKirchhoffInfographic';
import { BatteryWinterInfographic } from './infographics/BatteryWinterInfographic';
import { EngineAirFuelInfographic } from './infographics/EngineAirFuelInfographic';
import { AcManifoldInfographic } from './infographics/AcManifoldInfographic';
import { CanAndKeysInfographic } from './infographics/CanAndKeysInfographic';
import { TurboAndPxInfographic } from './infographics/TurboAndPxInfographic';
import { PrePurchaseXrayInfographic } from './infographics/PrePurchaseXrayInfographic';
import { IgnitionSparkInfographic } from './infographics/IgnitionSparkInfographic';
import { LightingAndBodyInfographic } from './infographics/LightingAndBodyInfographic';
import { SpecialSystemsInfographic } from './infographics/SpecialSystemsInfographic';
import { SecurityAndSteeringInfographic } from './infographics/SecurityAndSteeringInfographic';
import { TransmissionAwdInfographic } from './infographics/TransmissionAwdInfographic';
import { AdvancedNetsInfographic } from './infographics/AdvancedNetsInfographic';
import { WiringRepairSafetyInfographic } from './infographics/WiringRepairSafetyInfographic';
import { ThreeSchoolTranslatorInfographic } from './infographics/ThreeSchoolTranslatorInfographic';
import { DiagFlowAndProjectInfographic } from './infographics/DiagFlowAndProjectInfographic';
import { LifehacksAndMistakesInfographic } from './infographics/LifehacksAndMistakesInfographic';
import { TsbAndBusinessInfographic } from './infographics/TsbAndBusinessInfographic';
import { ElectricMotorsInfographic } from './infographics/ElectricMotorsInfographic';

interface InlineModuleLabProps {
  moduleId: string;
}

const CONTEXT_CTA: Record<
  string,
  { title: string; desc: string; to: string; ctaLabel: string }
> = {
  '01': {
    title: 'Закрепи падение напряжения и закон Ома в 3D',
    desc: 'Померяй просадку ΔU на окисленной массе двигателя прямо на 3D-машине.',
    to: '/car-3d?mission=m1-engine-ground',
    ctaLabel: 'Открыть Кейс 1 в 3D',
  },
  '02': {
    title: 'Поймай паразитную утечку по мВ на 3D-машине',
    desc: 'Переключи мультиметр в mV DC и найди утечку 420 мА на предохранителе F4 без снятия клеммы.',
    to: '/car-3d?mission=m4-parasitic-bcm',
    ctaLabel: 'Открыть Кейс 4 в 3D',
  },
  '03': {
    title: 'Посмотри живые осциллограммы зажигания COP и искры',
    desc: 'Сравни пробой, время горения и затухающие колебания на веб-осциллографе.',
    to: '/scope',
    ctaLabel: 'Открыть веб-осциллограф',
  },
  '04': {
    title: 'Покрути подсос, ВКГ и EGR на тренажёре STFT/LTFT',
    desc: 'Посмотри, как коррекции ведут себя на холостом ходу против 3000 об/мин.',
    to: '/fuel-trims',
    ctaLabel: 'Открыть тренажёр STFT / LTFT',
  },
  '05': {
    title: 'Проверь падение яркости фар от плохой массы в 3D',
    desc: 'Включи фары на 3D-стенде и имитируй окисел болта массы кузова G100.',
    to: '/car-3d?mission=free',
    ctaLabel: 'Эксперимент в 3D',
  },
  '08': {
    title: 'Положи CAN-шину и сними сигнал осциллографом',
    desc: 'Найди замыкание CAN-H / обрыв терминатора в симуляторе охоты и на осциллографе.',
    to: '/hunt',
    ctaLabel: 'Открыть «Охота: Утечка и CAN»',
  },
  '09': {
    title: 'Примени алгоритм 6 шагов на сгоревшем бензонасосе в 3D',
    desc: 'Стартер крутит бодро, мотор не схватывает — локализуй цепь за 3 замера.',
    to: '/car-3d?mission=m2-fuel-fuse',
    ctaLabel: 'Решить Кейс 2 в 3D',
  },
  '19': {
    title: 'Испытай каждый факап на безопасном 2D-стенде',
    desc: 'Посмотри, что реально происходит при воткнутом преде 30 А или омметре в SRS.',
    to: '/mistakes',
    ctaLabel: 'Открыть Полигон факапов',
  },
  '20': {
    title: 'Реши все 15 «слепых» диагностических кейсов',
    desc: 'Замеры стоят времени, детали стоят денег — уложись в бюджет без угадывания.',
    to: '/garage-sim',
    ctaLabel: 'Открыть Симулятор бокса',
  },
  '21': {
    title: 'Собери 10 лабораторных работ на домашнем стенде',
    desc: 'Проверяй теорию практикой: шунты, реле, Pull-Up и ШИМ.',
    to: '/workbench',
    ctaLabel: 'Открыть Домашний стенд',
  },
  '22': {
    title: 'Сравни немецкую, японскую и американскую школы на одной цепи',
    desc: 'Интерактивный рентген схем с зеркальным разворотом разъёмов.',
    to: '/xray',
    ctaLabel: 'Открыть Схемы X-Ray',
  },
  '23': {
    title: 'Сравни распиновку пинов Toyota/Hyundai с VAG и Ford',
    desc: 'Переключай нотации и переворачивай разъёмы «со стороны проводов / со стороны пинов».',
    to: '/xray',
    ctaLabel: 'Открыть Схемы X-Ray',
  },
  '24': {
    title: 'Потренируй чтение Power Distribution Ford/GM/Chrysler',
    desc: 'Сравни американскую нотацию с DIN и японской школой в одном окне.',
    to: '/xray',
    ctaLabel: 'Открыть Схемы X-Ray',
  },
  '26': {
    title: 'Загрузи пресет Px и ДПКВ+ДПРВ в веб-осциллограф',
    desc: 'Покрути курсоры времени и найди забитый катализатор и сдвиг фаз.',
    to: '/scope',
    ctaLabel: 'Открыть веб-осциллограф',
  },
  '27': {
    title: 'Сравни графики ДК1 + ДК2 на живом и мёртвом катализаторе',
    desc: 'Включи режим 2-канального осциллографа с пресетом P0420.',
    to: '/scope',
    ctaLabel: 'Открыть ДК1+ДК2 в осциллографе',
  },
  '31': {
    title: 'Возьми чек-лист осмотра перед покупкой в гараж',
    desc: 'Готовый интерактивный протокол из 8 пунктов + полевой режим PWA.',
    to: '/tools',
    ctaLabel: 'Открыть Полевой режим',
  },
  '32': {
    title: 'Отмечай ревизию авто после покупки прямо у капота',
    desc: 'Интерактивный чек-лист замеров масс, утечки и адаптаций.',
    to: '/tools',
    ctaLabel: 'Открыть чек-лист в Полевом режиме',
  },
  '33': {
    title: 'Запусти сезонную профилактику зима/лето',
    desc: 'Полевой чек-лист подготовки АКБ, радиаторов и гибридов.',
    to: '/tools',
    ctaLabel: 'Открыть Полевой режим',
  },
  '34': {
    title: 'Закрепи пульсации тока и прозвонку BLDC в квизе',
    desc: '20 вопросов с 4 якорями памяти и 2 интерактивные SVG-задачи по электродвигателям.',
    to: '/quiz/34',
    ctaLabel: 'Открыть Тест 34',
  },
};

export const InlineModuleLab: React.FC<InlineModuleLabProps> = ({ moduleId }) => {
  // M09 half-split wire break at segment C-D
  const [probedNodes, setProbedNodes] = useState<Record<string, boolean>>({});

  // M27 catalyst health %
  const [catHealth, setCatHealth] = useState(25);

  // M02 Visualize Studio 3D starter cutaway toggle
  const [showStarter3D, setShowStarter3D] = useState(false);

  const cta = CONTEXT_CTA[moduleId];

  // Computed M09 values
  const nodeVoltagesM09: Record<string, string> = {
    A: '12.6 В',
    B: '12.6 В',
    C: '12.5 В',
    D: '0.0 В',
    E: '0.0 В',
  };

  return (
    <div className="space-y-4">
      {/* MODULE 01: Ohm's Law + Kirchhoff + Relay + PWM + Pull-Up/NTC */}
      {moduleId === '01' && <OhmKirchhoffInfographic />}

      {/* MODULE 02 & 33: Battery Winter Physics & Fuse mV Parasitic Leak */}
      {moduleId === '02' && (
        <>
          <div className="bg-slate-900 text-slate-100 border border-amber-500/40 rounded-2xl p-4 md:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase text-amber-400">
                  <Microscope className="w-4 h-4" />
                  3D-разрез узла (Studio) · Проверено
                </div>
                <div className="text-sm font-extrabold">
                  Стартер и двухобмоточное втягивающее реле
                </div>
                <p className="text-xs text-slate-400">
                  Крутите 3D-разрез, сравните исправный пуск, «пулемётные щелчки» при севшей АКБ и зачистите окисленную массу в панели Tune.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowStarter3D((v) => !v)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors"
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>{showStarter3D ? 'Свернуть 3D-разрез' : 'Открыть 3D-разрез здесь'}</span>
                </button>
                <a
                  href="/studio-labs/automotive-starter.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 transition-colors"
                >
                  <span>На весь экран</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
            {showStarter3D && (
              <iframe
                src="/studio-labs/automotive-starter.html"
                className="w-full h-[680px] rounded-xl border border-slate-700 bg-slate-950"
                title="3D-разрез стартера и втягивающего реле"
              />
            )}
          </div>
          <BatteryWinterInfographic defaultTab="mv" />
        </>
      )}
      {moduleId === '33' && <BatteryWinterInfographic defaultTab="winter" />}

      {/* MODULE 03: Ignition Waveform & COP 2/3/4-pin */}
      {moduleId === '03' && <IgnitionSparkInfographic />}

      {/* MODULE 04: PCV / EGR Cutaway & Mixture Scale 14.7:1 */}
      {moduleId === '04' && <EngineAirFuelInfographic />}

      {/* MODULE 05 & 06: Taillight Ground "Christmas Tree" & Wiper Park / Door Boot */}
      {moduleId === '05' && <LightingAndBodyInfographic defaultTab="lighting" />}
      {moduleId === '06' && <LightingAndBodyInfographic defaultTab="body" />}

      {/* MODULE 07: A/C LP/HP Manifold Pressures */}
      {moduleId === '07' && <AcManifoldInfographic />}

      {/* MODULE 08: CAN Noise Cancellation & Low-Side / H-Bridge */}
      {moduleId === '08' && <CanAndKeysInfographic />}

      {/* MODULE 10: HV Safety Disconnect & Active ABS 7/14 mA */}
      {moduleId === '10' && <SpecialSystemsInfographic />}

      {/* MODULE 11–14: Immobilizer Handshake & KEY1 Steering Matrix */}
      {(moduleId === '11' || moduleId === '12') && <SecurityAndSteeringInfographic defaultTab="immo" />}
      {(moduleId === '13' || moduleId === '14') && <SecurityAndSteeringInfographic defaultTab="steering" />}

      {/* MODULE 15: Wiring Repair & Workshop Safety */}
      {moduleId === '15' && <WiringRepairSafetyInfographic />}

      {/* MODULE 16, 20, 21: Project Structure, Diagnostic Algorithms, Safe Bench PSU */}
      {moduleId === '16' && <DiagFlowAndProjectInfographic defaultTab="project" />}
      {moduleId === '20' && <DiagFlowAndProjectInfographic defaultTab="algo" />}
      {moduleId === '21' && <DiagFlowAndProjectInfographic defaultTab="bench" />}

      {/* MODULE 17, 17b, 19: Field Lifehacks & Rule of 3 Checks Before Replacing ECU */}
      {(moduleId === '17' || moduleId === '17b') && <LifehacksAndMistakesInfographic defaultTab="hacks" />}
      {moduleId === '19' && <LifehacksAndMistakesInfographic defaultTab="rule3" />}

      {/* MODULE 18, 22, 23, 24: 3-School Schematic Translator & Pin Mirror */}
      {(moduleId === '18' || moduleId === '22') && <ThreeSchoolTranslatorInfographic defaultSchool="de" />}
      {moduleId === '23' && <ThreeSchoolTranslatorInfographic defaultSchool="jp" />}
      {moduleId === '24' && <ThreeSchoolTranslatorInfographic defaultSchool="us" />}

      {/* MODULE 25 & 26: Turbo Boost/Wastegate/DV & Motor-Tester Px/Chain */}
      {moduleId === '25' && <TurboAndPxInfographic mode="turbo" />}
      {moduleId === '26' && <TurboAndPxInfographic mode="px" />}

      {/* MODULE 28: Haldex Mesh/Current & AT/DSG Shafts */}
      {moduleId === '28' && <TransmissionAwdInfographic />}

      {/* MODULE 29: MOST Fiber Ring & DTC Off Detection */}
      {moduleId === '29' && <AdvancedNetsInfographic />}

      {/* MODULE 30: Intermittent Fault Provocation & Business Tiering */}
      {moduleId === '30' && <TsbAndBusinessInfographic />}

      {/* MODULE 31 & 32: Pre-purchase & Post-purchase Car X-Ray */}
      {(moduleId === '31' || moduleId === '32') && <PrePurchaseXrayInfographic />}

      {/* MODULE 34: Electric Motors — Current Ripple, Back-EMF & BLDC/Stepper Tester */}
      {moduleId === '34' && <ElectricMotorsInfographic />}

      {/* MODULE 09: Half-Split Method Clicker */}
      {moduleId === '09' && (
        <div className="bg-slate-900 text-slate-100 border border-sky-500/40 rounded-2xl p-4 md:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase text-sky-400">
              <Wrench className="w-4 h-4" />
              Метод половинного деления · Найди скрытый обрыв за 2 клика!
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
            На насос (точка E) не приходит +12 В. Кликни в середину жгута (точку C), а потом в нужную половину:
          </p>
          <div className="grid grid-cols-5 gap-2">
            {(['A', 'B', 'C', 'D', 'E'] as const).map((pt, i) => {
              const checked = probedNodes[pt];
              const isDead = pt === 'D' || pt === 'E';
              const labels = ['Пред F3', 'Разъём X1', 'Середина C', 'Порог X2', 'Насос E'];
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
                  <div className="text-[11px] font-bold">{labels[i]}</div>
                  <div className="text-sm font-black font-mono mt-1">
                    {checked ? nodeVoltagesM09[pt] : 'Ткнуть ?'}
                  </div>
                </button>
              );
            })}
          </div>
          {probedNodes.C && probedNodes.D && (
            <div className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              Точно! Между точкой C (12.5 В) и D (0.0 В) — обрыв жгута в левом пороге.
            </div>
          )}
        </div>
      )}

      {/* MODULE 27: Catalyst Oxygen Capacity Slider */}
      {moduleId === '27' && (
        <div className="bg-slate-900 text-slate-100 border border-cyan-500/40 rounded-2xl p-4 md:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase text-cyan-400">
              <Sliders className="w-4 h-4" />
              Живой тест P0420 · Ёмкость катализатора на графиках ДК1 и ДК2
            </div>
            <span className={`px-2.5 py-0.5 rounded-lg text-xs font-mono font-bold ${catHealth < 45 ? 'bg-rose-500 text-white' : 'bg-emerald-500/20 text-emerald-300'}`}>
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
          />
          <svg viewBox="0 0 420 95" className="w-full h-auto bg-slate-950 rounded-xl border border-slate-800">
            <text x="10" y="18" fill="#38bdf8" fontSize="10" fontWeight="bold">ДК1 (0.1–0.9 В)</text>
            <path
              d="M 10 38 Q 35 12, 60 38 T 110 38 T 160 38 T 210 38 T 260 38 T 310 38 T 360 38 T 410 38"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="2"
            />
            <text x="10" y="64" fill="#22c55e" fontSize="10" fontWeight="bold">ДК2 (после ката)</text>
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
      )}

      {/* Contextual Deep Link Banner into Simulator */}
      {cta && (
        <div className="bg-gradient-to-r from-sky-500/10 via-amber-500/10 to-emerald-500/10 border border-sky-500/30 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="text-sm font-extrabold flex items-center gap-1.5">
              <Box className="w-4 h-4 text-sky-500" />
              {cta.title}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">{cta.desc}</p>
          </div>
          <Link
            to={cta.to}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-sky-600 hover:bg-sky-500 text-white shrink-0 transition-colors"
          >
            <span>{cta.ctaLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
};
