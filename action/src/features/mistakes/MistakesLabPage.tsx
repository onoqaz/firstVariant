import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Flame,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Skull,
  Wallet,
  Wrench,
} from 'lucide-react';
import { useProgress } from '../../store/useProgressStore';
import { CarSoundEngine } from '../car3d/soundEngine';

type CardStatus = 'idle' | 'disaster' | 'safe';

interface MistakeScenario {
  id: string;
  title: string;
  subtitle: string;
  cost: number;
  damageReceipt: string;
  riskActionLabel: string;
  safeActionLabel: string;
  whatWentWrong: string;
  safeProtocol: string[];
}

const SCENARIOS: MistakeScenario[] = [
  {
    id: 'srs-ohmmeter',
    title: '1. Омметр в разъёме подушки безопасности SRS',
    subtitle: 'Проверка цепи пиропатрона пассажирской подушки мультиметром в режиме Ом (Ω)',
    cost: 45000,
    damageReceipt: '-45 000 ₽ (торпедо, подушка безопасности и блок/шлейф SRS)',
    riskActionLabel: 'Рискнуть: ткнуть щупами омметра',
    safeActionLabel: 'Выполнить безопасный протокол',
    whatWentWrong:
      'Мультиметр в режиме измерения сопротивления подаёт на щупы измерительный ток от внутренней батарейки (обычно 0.5–3 В и до 10–30 мА на дешёвых тестерах). Сопротивление пиропатрона SRS составляет всего 1.8–2.5 Ом — этого тока хватило для нагрева нити воспламенителя. Произошёл выстрел подушки прямо в лобовое стекло/потолок!',
    safeProtocol: [
      'Снять минусовую клемму АКБ и выждать 10–15 минут для разряда конденсаторов блока SRS.',
      'Для проверки жгута использовать только сканер (текущее сопротивление в Live Data) либо отключать пиропатрон и ставить в разъём жгута имитатор-резистор 2.2 Ом.',
      'Прозванивать саму проводку только при полностью отсоединённом блоке SRS и отключённом пиропатроне.',
    ],
  },
  {
    id: 'piezo-unplug',
    title: '2. Снятие разъёма пьезофорсунки на работающем Common Rail',
    subtitle: 'Попытка «поймать» троящий цилиндр отключением фишки на заведённом дизеле',
    cost: 180000,
    damageReceipt: '-180 000 ₽ (гидроудар / прогар поршня, капремонт ДВС)',
    riskActionLabel: 'Рискнуть: сдёрнуть фишку на ХХ',
    safeActionLabel: 'Выполнить безопасный протокол',
    whatWentWrong:
      'Пьезофорсунка (Bosch/Siemens VDO) работает как конденсатор: чтобы игла закрылась, ЭБУ должен разрядить пьезопакет импульсом обратной полярности (+110…140 В → 0 В). Если сдернуть разъём в момент, когда пьезоэлемент заряжен (игла поднята), заряд остаётся внутри пакета, а игла остаётся открытой! При давлении в рампе 300–1600 бар топливо непрерывной струёй льёт в цилиндр, вызывая детонацию, прогар поршня или гидроудар.',
    safeProtocol: [
      'Никогда не отключать разъёмы пьезофорсунок при работающем двигателе!',
      'Проверку баланса цилиндров и отключение форсунок делать строго программно через диагностический сканер.',
      'Перед любым касанием разъёмов заглушить мотор и подождать 1–2 минуты падения давления в рампе и разряда высоковольтного каскада ЭБУ.',
    ],
  },
  {
    id: 'fuse-30a',
    title: '3. Установка предохранителя 30 А вместо 10 А',
    subtitle: '«Десятка постоянно горит — поставлю тридцатку, чтобы держала!»',
    cost: 55000,
    damageReceipt: '-55 000 ₽ (оплавленный салонный жгут и сгоревший блок BCM)',
    riskActionLabel: 'Рискнуть: воткнуть 30 А',
    safeActionLabel: 'Выполнить безопасный протокол',
    whatWentWrong:
      'Предохранитель защищает не прибор, а проводку от пожара. Штатный провод сечением 0.75 мм² рассчитан максимум на 12–15 А. При токе утечки/КЗ в 24 А предохранитель на 30 А даже не подумал перегорать — вместо него раскалилась и потекла изоляция жгута под торпедо, сплавив соседние провода и выжигая дорожки в блоке BCM.',
    safeProtocol: [
      'Строго соблюдать номинал предохранителя по крышке/схеме (10 А → только 10 А).',
      'Вместо сгоревшего предохранителя подключить контрольную лампу 21 Вт (или H4 55 Вт): если горит в полный накал — в цепи глухое КЗ.',
      'Последовательно отключать разъёмы потребителей, пока лампа не погаснет, и только затем устранять перетёртый провод.',
    ],
  },
  {
    id: 'truck-24v',
    title: '4. Подключение 12 В автономки/магнитолы к одной АКБ на 24 В грузовике',
    subtitle: 'Взяли «полпитания» перемычкой с первого аккумулятора 12 В вместо DC-DC преобразователя',
    cost: 28000,
    damageReceipt: '-28 000 ₽ (комплект из двух грузовых АКБ 190 А·ч)',
    riskActionLabel: 'Рискнуть: запитать от одной АКБ',
    safeActionLabel: 'Выполнить безопасный протокол',
    whatWentWrong:
      'Две АКБ на грузовике соединены последовательно, и генератор 28 В заряжает их общим током. Из-за отбора тока 12 В потребителем одна батарея постоянно разряжена сильнее (в итоге падает до 11.1 В и сульфатируется). Реле-регулятор видит общее падение и поднимает напряжение, загоняя вторую «здоровую» АКБ в перезаряд до 15.8 В — она выкипает и осыпается!',
    safeProtocol: [
      'Никогда не подключать 12-вольтовые нагрузки к средней точке между двумя последовательными АКБ.',
      'Устанавливать качественный DC-DC преобразователь (инвертор 24 В → 12 В) с запасом по току и защитой от КЗ.',
      'Запитывать преобразователь от общей шины 24 В через отдельный предохранитель соответствующего номинала.',
    ],
  },
  {
    id: 'clockspring-rack',
    title: '5. Снятие руля/рейки без фиксации вала и паузы 15 мин',
    subtitle: 'Слесарь открутил рулевой карданчик, а руль крутанулся на два оборота',
    cost: 22000,
    damageReceipt: '-22 000 ₽ (новый подрулевой шлейф Clockspring + адаптация SAS)',
    riskActionLabel: 'Рискнуть: снять без фиксации и паузы',
    safeActionLabel: 'Выполнить безопасный протокол',
    whatWentWrong:
      'Внутри подрулевой улитки (Clockspring) находится плоский ленточный шлейф ограниченной длины (±2.5 оборота от центра). Без фиксации руля вал проворачивается, и при первом же повороте руля после сборки шлейф натягивается и рвётся с треском. Одновременно выскакивает ошибка SRS, сбивается ноль датчика угла поворота руля (SAS) и отключается ESP.',
    safeProtocol: [
      'Выставить колёса и руль строго прямо; зафиксировать руль ремнём безопасности или штатным фиксатором.',
      'Снять клемму АКБ и выдержать паузу 15 минут перед отсоединением разъёмов SRS.',
      'После ремонта проверить центральное положение шлейфа, подключить АКБ и выполнить калибровку датчика угла руля (SAS) сканером.',
    ],
  },
  {
    id: 'glowplug-12v',
    title: '6. Проверка свечи накаливания 4.4 В подачей +12 В напрямую от АКБ',
    subtitle: '«Сейчас кинем провод с плюса на свечу — посмотрим, как заискрит!»',
    cost: 35000,
    damageReceipt: '-35 000 ₽ (сгоревшая керамическая свеча + высверливание обломка из ГБЦ)',
    riskActionLabel: 'Рискнуть: кинуть +12 В на свечу',
    safeActionLabel: 'Выполнить безопасный протокол',
    whatWentWrong:
      'Современные быстроразогревающиеся свечи (Bosch Duraterm / керамические 4.4 В, 5 В, 7 В) питаются от блока управления ШИМ-сигналом (PWM) с пониженным действующим напряжением! Подача прямых +12.6 В вызывает мгновенный перекал (мощность растёт в 8 раз: P = U²/R), спираль взрывается, а керамический кончик трескается и остаётся в головке блока цилиндров.',
    safeProtocol: [
      'Проверить маркировку напряжения на корпусе свечи или в каталоге (4.4 В / 5 В / 7 В / 11 В).',
      'Измерять сопротивление свечи мультиметром (обычно 0.4–1.2 Ом в холодном состоянии) или проверять токовыми клещами на проводе от блока накала.',
      'При стендовой проверке использовать регулируемый лабораторный БП с ограничением напряжения 4.4 В и тока.',
    ],
  },
];

const ScenarioSvg: React.FC<{ id: string; status: CardStatus; animSeed: number }> = ({
  id,
  status,
  animSeed,
}) => {
  const isDisaster = status === 'disaster';
  const isSafe = status === 'safe';
  const [t, setT] = useState(0);

  useEffect(() => {
    if (!isDisaster) {
      setT(0);
      return;
    }
    let rafId = 0;
    const start = performance.now();
    const duration = 2200;
    const tick = (now: number) => {
      const next = Math.min(1, (now - start) / duration);
      setT(next);
      if (next < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    setT(0);
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isDisaster, animSeed]);

  return (
    <div className="relative rounded-xl bg-slate-100 dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800 overflow-hidden p-2">
      <svg viewBox="0 0 360 155" className="w-full h-auto select-none">
        {/* Background subtle grid */}
        <defs>
          <pattern id={`grid-${id}`} width="18" height="18" patternUnits="userSpaceOnUse">
            <path d="M 18 0 L 0 0 0 18" fill="none" stroke="currentColor" className="text-slate-200/70 dark:text-slate-800/70" strokeWidth="0.7" />
          </pattern>
        </defs>
        <rect width="360" height="155" fill={`url(#grid-${id})`} />

        {/* Scenario 1: SRS */}
        {id === 'srs-ohmmeter' && (
          <g>
            {/* Dashboard / Steering hub */}
            <rect x="35" y="48" width="95" height="62" rx="12" className="fill-slate-300 dark:fill-slate-800 stroke-slate-500" strokeWidth="2" />
            <text x="82" y="83" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-bold">
              SRS Модуль
            </text>
            {/* Wires */}
            <path d="M 130 70 L 205 70 M 130 90 L 205 90" stroke={isDisaster ? '#ef4444' : '#eab308'} strokeWidth="3.5" />
            {/* Multimeter */}
            <rect x="215" y="42" width="105" height="74" rx="10" className="fill-amber-500/20 stroke-amber-500" strokeWidth="2" />
            <rect x="228" y="52" width="79" height="24" rx="4" className="fill-slate-900" />
            <text x="267" y="68" textAnchor="middle" className="fill-emerald-400 text-[11px] font-mono font-bold">
              {isDisaster ? (t > 0.45 ? 'BOOM!' : `${Math.round(t * 62)} мА!`) : isSafe ? 'SCAN OK' : 'Ω  2.2'}
            </text>
            <text x="267" y="99" textAnchor="middle" className="fill-slate-700 dark:fill-slate-300 text-[10px] font-bold">
              {isSafe ? 'Имитатор 2.2 Ω' : 'Омметр (Ω)'}
            </text>
            {isDisaster && t > 0.35 && (
              <g>
                <circle
                  cx="82"
                  cy="44"
                  r={12 + Math.min(1, (t - 0.35) / 0.65) * 30}
                  fill="#f97316"
                  fillOpacity={0.55 * (1 - (t - 0.35) * 0.4)}
                />
                <path
                  d={`M ${82 - 28 * Math.min(1, (t - 0.35) * 2)} 46 Q 82 ${46 - 42 * Math.min(1, (t - 0.35) * 2)} ${82 + 28 * Math.min(1, (t - 0.35) * 2)} 46 Z`}
                  fill="#f8fafc"
                  stroke="#ef4444"
                  strokeWidth="2.5"
                />
                <text x="82" y="34" textAnchor="middle" className="fill-rose-600 text-[11px] font-black">
                  БАХ!
                </text>
              </g>
            )}
          </g>
        )}

        {/* Scenario 2: Piezo */}
        {id === 'piezo-unplug' && (
          <g>
            {/* Fuel Rail */}
            <rect x="30" y="24" width="190" height="22" rx="6" className="fill-slate-400 dark:fill-slate-700 stroke-slate-500" strokeWidth="2" />
            <text x="125" y="39" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[10px] font-bold">
              Common Rail: 1200 BAR
            </text>
            {/* Injector body */}
            <rect x="108" y="46" width="34" height="58" rx="4" className="fill-slate-300 dark:fill-slate-800 stroke-slate-500" strokeWidth="2" />
            <rect x="142" y="54" width="26" height="16" rx="3" className={isDisaster ? 'fill-rose-500' : 'fill-sky-500'} />
            {/* Connector sliding off smoothly */}
            <rect
              x={isDisaster ? 168 + Math.min(1, t * 2) * 38 : 168}
              y="52"
              width="44"
              height="20"
              rx="4"
              className="fill-amber-500/80 stroke-amber-600"
              strokeWidth="1.5"
            />
            <path d={isDisaster ? `M ${212 + Math.min(1, t * 2) * 38} 62 L 320 62` : 'M 212 62 L 320 62'} stroke="#38bdf8" strokeWidth="3" />
            <text x="280" y="52" textAnchor="middle" className="fill-slate-700 dark:fill-slate-300 text-[10px] font-bold">
              ЭБУ 130 В
            </text>
            {/* Piston cylinder */}
            <rect x="92" y="108" width="66" height="36" rx="4" className="fill-slate-200 dark:fill-slate-900 stroke-slate-500" strokeWidth="1.5" />
            {isDisaster && t > 0.3 && (
              <g>
                <path
                  d={`M 125 104 L ${125 - 18 * Math.min(1, (t - 0.3) * 2)} ${104 + 34 * Math.min(1, (t - 0.3) * 2)} L ${125 + 18 * Math.min(1, (t - 0.3) * 2)} ${104 + 34 * Math.min(1, (t - 0.3) * 2)} Z`}
                  fill="#ef4444"
                  fillOpacity="0.85"
                />
                <text x="242" y="125" textAnchor="middle" className="fill-rose-500 text-[11px] font-black">
                  ИГЛА ЗАВИСЛА ОТКРЫТОЙ!
                </text>
              </g>
            )}
            {isSafe && (
              <text x="245" y="125" textAnchor="middle" className="fill-emerald-500 text-[11px] font-bold">
                Мотор заглушен · Баланс со сканера
              </text>
            )}
          </g>
        )}

        {/* Scenario 3: Fuse 30A */}
        {id === 'fuse-30a' && (
          <g>
            {/* Battery + */}
            <rect x="24" y="48" width="60" height="58" rx="8" className="fill-slate-300 dark:fill-slate-800 stroke-slate-500" strokeWidth="2" />
            <text x="54" y="75" textAnchor="middle" className="fill-rose-500 text-[12px] font-black">
              +12В
            </text>
            <text x="54" y="92" textAnchor="middle" className="fill-amber-400 text-[10px] font-mono font-bold">
              {isDisaster ? `${Math.round(8 + t * 18)} А` : '0.8 А'}
            </text>
            {/* Wire to fuse */}
            <path d="M 84 77 L 135 77" stroke={isDisaster && t > 0.35 ? '#ef4444' : '#f59e0b'} strokeWidth={isDisaster ? 3 + t * 4 : 4} />
            {/* Fuse block */}
            <rect
              x="135"
              y="52"
              width="66"
              height="50"
              rx="8"
              className={isDisaster ? 'fill-emerald-500/20 stroke-emerald-500' : 'fill-sky-500/20 stroke-sky-500'}
              strokeWidth="2"
            />
            <text x="168" y="76" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[12px] font-black">
              {isDisaster ? '30 А' : isSafe ? 'Лампа H4' : '10 А → ?'}
            </text>
            {isDisaster && (
              <text x="168" y="92" textAnchor="middle" className="fill-emerald-400 text-[9px] font-bold">
                НЕ ГОРИТ!
              </text>
            )}
            {/* Overheated wire to BCM */}
            <path
              d="M 201 77 L 265 77"
              stroke={isDisaster ? (t > 0.5 ? '#ef4444' : '#f97316') : '#38bdf8'}
              strokeWidth={isDisaster ? 3 + t * 5 : 3}
            />
            {/* BCM */}
            <rect x="265" y="45" width="72" height="64" rx="8" className={isDisaster && t > 0.7 ? 'fill-rose-500/30 stroke-rose-500' : 'fill-slate-300 dark:fill-slate-800 stroke-slate-500'} strokeWidth="2" />
            <text x="301" y="81" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-[12px] font-bold">
              BCM
            </text>
            {isDisaster && t > 0.3 && (
              <g>
                <circle cx="222" cy={64 - t * 28} r={6 + t * 10} fill="#94a3b8" fillOpacity={0.65 - t * 0.25} />
                <circle cx="242" cy={58 - t * 22} r={8 + t * 11} fill="#64748b" fillOpacity={0.7 - t * 0.2} />
                {t > 0.65 && <circle cx="295" cy="40" r={10 + (t - 0.65) * 30} fill="#ef4444" fillOpacity="0.55" />}
                <text x="232" y="135" textAnchor="middle" className="fill-rose-500 text-[11px] font-black">
                  {t > 0.7 ? 'ДЫМ! СГОРЕЛ ЖГУТ 0.75 мм² И BCM' : 'НАГРЕВ ИЗОЛЯЦИИ...'}
                </text>
              </g>
            )}
          </g>
        )}

        {/* Scenario 4: 24V Truck */}
        {id === 'truck-24v' && (
          <g>
            {/* Batt 1 */}
            <rect x="28" y="38" width="90" height="62" rx="8" className={isDisaster && t > 0.5 ? 'fill-rose-500/25 stroke-rose-500' : 'fill-slate-300 dark:fill-slate-800 stroke-slate-500'} strokeWidth="2" />
            <text x="73" y="64" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-bold">
              АКБ №1
            </text>
            <text x="73" y="84" textAnchor="middle" className={`text-[13px] font-black ${isDisaster ? 'fill-rose-500' : 'fill-emerald-500'}`}>
              {isDisaster ? `${(14.0 + t * 1.8).toFixed(1)} В!` : '14.0 В'}
            </text>

            {/* Series link */}
            <path d="M 118 69 L 154 69" stroke="#f59e0b" strokeWidth="4" />

            {/* Batt 2 */}
            <rect x="154" y="38" width="90" height="62" rx="8" className={isDisaster && t > 0.5 ? 'fill-amber-500/25 stroke-amber-500' : 'fill-slate-300 dark:fill-slate-800 stroke-slate-500'} strokeWidth="2" />
            <text x="199" y="64" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-bold">
              АКБ №2
            </text>
            <text x="199" y="84" textAnchor="middle" className={`text-[13px] font-black ${isDisaster ? 'fill-amber-500' : 'fill-emerald-500'}`}>
              {isDisaster ? `${(12.6 - t * 1.5).toFixed(1)} В!` : '14.0 В'}
            </text>

            {/* Load or DC-DC */}
            <rect x="266" y="42" width="76" height="54" rx="8" className={isSafe ? 'fill-emerald-500/20 stroke-emerald-500' : 'fill-sky-500/20 stroke-sky-500'} strokeWidth="2" />
            <text x="304" y="66" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-[10px] font-bold">
              {isSafe ? 'DC-DC' : 'Печка 12В'}
            </text>
            <text x="304" y="82" textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[10px]">
              {isSafe ? '24→12 В' : 'Перекос'}
            </text>
            {isDisaster && (
              <g>
                <circle cx="52" cy={40 - ((t * 45) % 24)} r="4" fill="#f97316" fillOpacity="0.8" />
                <circle cx="88" cy={42 - ((t * 60 + 10) % 24)} r="5" fill="#ef4444" fillOpacity="0.7" />
                <text x="180" y="128" textAnchor="middle" className="fill-rose-500 text-[11px] font-black">
                  АКБ №1 КИПИТ · АКБ №2 СУЛЬФАТИРУЕТСЯ
                </text>
              </g>
            )}
          </g>
        )}

        {/* Scenario 5: Clockspring */}
        {id === 'clockspring-rack' && (
          <g>
            {/* Clockspring spiral */}
            <g transform={`rotate(${isDisaster ? Math.round(t * 540) : 0} 115 76)`}>
              <circle
                cx="115"
                cy="76"
                r="46"
                fill="none"
                className={isDisaster && t > 0.6 ? 'stroke-rose-500' : 'stroke-sky-500'}
                strokeWidth="4"
                strokeDasharray={isDisaster && t > 0.6 ? '10 6' : undefined}
              />
              <circle cx="115" cy="76" r="28" fill="none" className="stroke-amber-500" strokeWidth="3" />
              <line x1="115" y1="30" x2="115" y2="76" stroke="#94a3b8" strokeWidth="3" />
            </g>
            <circle cx="115" cy="76" r="12" className="fill-slate-400 dark:fill-slate-700" />
            <text x="115" y="139" textAnchor="middle" className="fill-slate-700 dark:fill-slate-300 text-[10px] font-bold">
              Шлейф Clockspring + SAS
            </text>

            {/* Status Box */}
            <rect x="190" y="38" width="145" height="76" rx="10" className="fill-slate-200 dark:fill-slate-900 stroke-slate-500" strokeWidth="1.5" />
            <text x="262" y="65" textAnchor="middle" className={`text-[12px] font-black ${isDisaster ? 'fill-rose-500' : isSafe ? 'fill-emerald-500' : 'fill-amber-500'}`}>
              {isDisaster ? (t > 0.65 ? 'ОБРЫВ ЛЕНТЫ!' : `КРУТИТ: ${Math.round(t * 720)}°`) : isSafe ? 'РУЛЬ ЗАФИКСИРОВАН' : 'ПРОВЕРЬ 0°'}
            </text>
            <text x="262" y="86" textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[10px]">
              {isDisaster ? 'SRS + ESP Error' : isSafe ? 'Пауза 15 мин + SAS 0°' : 'Не вращать вал!'}
            </text>
          </g>
        )}

        {/* Scenario 6: Glow plug 4.4V */}
        {id === 'glowplug-12v' && (
          <g>
            {/* Battery 12V */}
            <rect x="26" y="45" width="76" height="60" rx="8" className="fill-slate-300 dark:fill-slate-800 stroke-slate-500" strokeWidth="2" />
            <text x="64" y="75" textAnchor="middle" className="fill-rose-500 text-[12px] font-black">
              +12.6 В
            </text>
            <text x="64" y="92" textAnchor="middle" className="fill-amber-400 text-[10px] font-mono font-bold">
              {isDisaster ? `P = ${(1 + t * 7).toFixed(1)}×` : 'ШИМ 4.4В'}
            </text>
            <path d="M 102 75 L 185 75" stroke={isDisaster ? '#ef4444' : isSafe ? '#22c55e' : '#eab308'} strokeWidth="4" strokeDasharray={isSafe ? '6 4' : undefined} />
            {/* Glow plug */}
            <rect x="185" y="62" width="78" height="26" rx="4" className="fill-slate-400 dark:fill-slate-700 stroke-slate-500" strokeWidth="2" />
            <rect
              x="263"
              y="68"
              width={isDisaster && t > 0.72 ? 32 : 52}
              height="14"
              rx="6"
              fill={isDisaster ? (t > 0.45 ? '#fef08a' : '#f97316') : isSafe ? '#fbbf24' : '#64748b'}
            />
            {/* Falling broken ceramic tip */}
            {isDisaster && t > 0.72 && (
              <rect
                x="300"
                y={72 + (t - 0.72) * 140}
                width="16"
                height="10"
                rx="3"
                fill="#ef4444"
              />
            )}
            <text x="224" y="50" textAnchor="middle" className="fill-slate-700 dark:fill-slate-300 text-[11px] font-bold">
              Свеча 4.4 В (Керамика)
            </text>
            <text x="180" y="130" textAnchor="middle" className={`text-[11px] font-black ${isDisaster ? 'fill-rose-500' : isSafe ? 'fill-emerald-500' : 'fill-slate-500'}`}>
              {isDisaster
                ? (t > 0.72 ? 'ПЕРЕКАЛ ×8! ОБЛОМОК УПАЛ В ГБЦ' : 'ТЕМПЕРАТУРА > 1400 °C!')
                : isSafe
                ? 'Замер Ом + токовые клещи на ШИМ'
                : 'ШИМ 4.4 В ≠ 12 В напрямую'}
            </text>
          </g>
        )}

        {/* Safe checkmark badge overlay */}
        {isSafe && (
          <g transform="translate(320, 8)">
            <circle cx="14" cy="14" r="13" fill="#10b981" />
            <path d="M 8 14 L 12 18 L 20 10" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}
      </svg>
    </div>
  );
};

export const MistakesLabPage: React.FC = () => {
  const { state, completeMission } = useProgress();
  const soundRef = useRef<CarSoundEngine | null>(null);

  useEffect(() => {
    soundRef.current = new CarSoundEngine();
    return () => {
      soundRef.current?.dispose();
      soundRef.current = null;
    };
  }, []);

  // Initialize from completedMissions so saved progress stays visible
  const [statuses, setStatuses] = useState<Record<string, CardStatus>>(() => {
    const initial: Record<string, CardStatus> = {};
    for (const s of SCENARIOS) {
      initial[s.id] = state.completedMissions.includes(`mistake-${s.id}`) ? 'safe' : 'idle';
    }
    return initial;
  });

  const [disasterHistory, setDisasterHistory] = useState<Record<string, boolean>>({});
  const [animSeeds, setAnimSeeds] = useState<Record<string, number>>({});

  const handleRisk = (scenario: MistakeScenario) => {
    soundRef.current?.playDisasterPop();
    setStatuses((prev) => ({ ...prev, [scenario.id]: 'disaster' }));
    setDisasterHistory((prev) => ({ ...prev, [scenario.id]: true }));
    setAnimSeeds((prev) => ({ ...prev, [scenario.id]: (prev[scenario.id] ?? 0) + 1 }));
  };

  const handleSafe = (scenario: MistakeScenario) => {
    setStatuses((prev) => ({ ...prev, [scenario.id]: 'safe' }));
    completeMission(`mistake-${scenario.id}`, 30);
  };

  const handleReset = (id: string) => {
    setStatuses((prev) => ({ ...prev, [id]: 'idle' }));
  };

  const stats = useMemo(() => {
    let savedBudget = 0;
    let virtualDamage = 0;
    let safeCount = 0;

    for (const s of SCENARIOS) {
      const missionDone = state.completedMissions.includes(`mistake-${s.id}`) || statuses[s.id] === 'safe';
      if (missionDone) {
        savedBudget += s.cost;
        safeCount += 1;
      }
      if (disasterHistory[s.id] || statuses[s.id] === 'disaster') {
        virtualDamage += s.cost;
      }
    }
    return { savedBudget, virtualDamage, safeCount };
  }, [statuses, disasterHistory, state.completedMissions]);

  return (
    <div className="space-y-6">
      {/* Header + Budget Summary */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-bold mb-2">
              <ShieldAlert className="w-4 h-4" />
              Модуль 19 · Краш-тест без реального ущерба
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight">Полигон безопасных факапов</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Проверьте на виртуальном стенде, во сколько обходится спешка в автосервисе, и отработайте правильные протоколы (+30 XP за каждый).
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 shrink-0">
            <div className="px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-emerald-600 dark:text-emerald-400">
                <Wallet className="w-3.5 h-3.5" />
                Спасённый бюджет
              </div>
              <div className="text-lg font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
                {stats.savedBudget.toLocaleString('ru-RU')} ₽
              </div>
            </div>

            <div className="px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/30">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-rose-600 dark:text-rose-400">
                <Flame className="w-3.5 h-3.5" />
                Виртуальный ущерб
              </div>
              <div className="text-lg font-black text-rose-600 dark:text-rose-400 mt-0.5">
                -{stats.virtualDamage.toLocaleString('ru-RU')} ₽
              </div>
            </div>

            <div className="px-4 py-3 rounded-xl bg-sky-500/10 border border-sky-500/30">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-sky-600 dark:text-sky-400">
                <ShieldCheck className="w-3.5 h-3.5" />
                Протоколов сдано
              </div>
              <div className="text-lg font-black text-sky-600 dark:text-sky-400 mt-0.5">
                {stats.safeCount} / {SCENARIOS.length}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 6 Scenario Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {SCENARIOS.map((scenario) => {
          const status = statuses[scenario.id] ?? 'idle';
          const isMissionCompleted = state.completedMissions.includes(`mistake-${scenario.id}`);

          return (
            <div
              key={scenario.id}
              className={`bg-white dark:bg-slate-900 border rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all ${
                status === 'disaster'
                  ? 'border-rose-500/70 shadow-lg shadow-rose-500/10'
                  : status === 'safe'
                  ? 'border-emerald-500/60'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="space-y-3.5">
                {/* Title row */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base sm:text-lg font-extrabold leading-snug">
                      {scenario.title}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {scenario.subtitle}
                    </p>
                  </div>

                  {isMissionCompleted && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      +30 XP
                    </span>
                  )}
                </div>

                {/* Animated SVG scene */}
                <ScenarioSvg id={scenario.id} status={status} animSeed={animSeeds[scenario.id] ?? 0} />

                {/* Outcome panel */}
                {status === 'disaster' && (
                  <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/40 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase text-rose-600 dark:text-rose-400">
                        <Skull className="w-4 h-4" />
                        Авария! Чек за ремонт:
                      </span>
                      <span className="px-2.5 py-0.5 rounded-md bg-rose-600 text-white text-xs font-black">
                        -{scenario.cost.toLocaleString('ru-RU')} ₽
                      </span>
                    </div>
                    <div className="text-xs font-bold text-rose-700 dark:text-rose-300">
                      {scenario.damageReceipt}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed pt-1 border-t border-rose-500/20">
                      <strong>Что пошло не так:</strong> {scenario.whatWentWrong}
                    </p>
                  </div>
                )}

                {status === 'safe' && (
                  <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/40 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-black uppercase text-emerald-600 dark:text-emerald-400">
                      <ShieldCheck className="w-4 h-4" />
                      Безопасный протокол выполнен · Сэкономлено {scenario.cost.toLocaleString('ru-RU')} ₽
                    </div>
                    <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                      {scenario.safeProtocol.map((step, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                            {idx + 1}
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => handleRisk(scenario)}
                  className={`flex-1 min-w-[175px] inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                    status === 'disaster'
                      ? 'bg-rose-600 text-white'
                      : 'bg-rose-500/15 hover:bg-rose-600 text-rose-600 dark:text-rose-400 hover:text-white border border-rose-500/40'
                  }`}
                >
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  {scenario.riskActionLabel}
                </button>

                <button
                  type="button"
                  onClick={() => handleSafe(scenario)}
                  className={`flex-1 min-w-[175px] inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                    status === 'safe'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-emerald-500/15 hover:bg-emerald-600 text-emerald-700 dark:text-emerald-400 hover:text-white border border-emerald-500/40'
                  }`}
                >
                  <Wrench className="w-4 h-4 shrink-0" />
                  {scenario.safeActionLabel}
                </button>

                {status === 'disaster' && (
                  <button
                    type="button"
                    onClick={() => handleRisk(scenario)}
                    title="Повторить анимацию аварии"
                    className="inline-flex items-center gap-1 px-2.5 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-500 text-xs font-bold"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Повтор
                  </button>
                )}

                {status !== 'idle' && (
                  <button
                    type="button"
                    onClick={() => handleReset(scenario.id)}
                    title="Сбросить состояние карточки"
                    className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
