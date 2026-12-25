import React, { useState } from 'react';
import { Activity, Cpu, Flame, Gauge, Zap } from 'lucide-react';

type Tab = 'ripple' | 'backemf' | 'tester';
type RippleFault = 'ok' | 'dead-bar' | 'stall' | 'stuck-brush';
type MotorKind = 'bldc' | 'stepper';
type TesterFault = 'ok' | 'short-phase' | 'ground-fault' | 'open-coil';

const RIPPLE_MODES: Record<
  RippleFault,
  {
    label: string;
    avgA: string;
    rpm: string;
    badge: string;
    badgeClass: string;
    stroke: string;
    verdict: string;
    action: string;
    path: string;
  }
> = {
  ok: {
    label: 'Норма (8 ламелей)',
    avgA: '5.8 А',
    rpm: '6000 об/мин',
    badge: 'ИСПРАВЕН',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    stroke: '#22c55e',
    verdict: 'Все 8 горбов за один оборот (10 мс) одинаковой высоты и формы.',
    action: 'Щётки, коллектор и секции якоря в отличном состоянии. Мотор не виноват.',
    path: 'M 20 82 Q 36 52, 52 82 Q 68 52, 84 82 Q 100 52, 116 82 Q 132 52, 148 82 Q 164 52, 180 82 Q 196 52, 212 82 Q 228 52, 244 82 Q 260 52, 276 82 Q 292 52, 308 82 Q 324 52, 340 82 Q 356 52, 372 82 Q 388 52, 404 82 Q 420 52, 436 82 Q 452 52, 468 82 Q 484 52, 500 82',
  },
  'dead-bar': {
    label: 'Выгорела 1 ламель',
    avgA: '4.9 А',
    rpm: '5750 об/мин',
    badge: 'ОБРЫВ СЕКЦИИ',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    stroke: '#f59e0b',
    verdict: 'Чёткий провал почти до 0 А ровно на каждой 8-й пульсации (раз за оборот)!',
    action: 'Как только якорь остановится на этой «мёртвой точке», мотор больше не запустится (помогает только удар). Бензонасос менять в сборе.',
    path: 'M 20 84 Q 36 54, 52 84 Q 68 54, 84 84 Q 100 54, 116 84 Q 132 54, 148 84 L 158 118 L 170 118 L 180 84 Q 196 54, 212 84 Q 228 54, 244 84 Q 260 54, 276 84 Q 292 54, 308 84 Q 324 54, 340 84 Q 356 54, 372 84 Q 388 54, 404 84 L 414 118 L 426 118 L 436 84 Q 452 54, 468 84 Q 484 54, 500 84',
  },
  stall: {
    label: 'Клин втулок / перегрузка',
    avgA: '10.6 А',
    rpm: '3800 об/мин',
    badge: 'ПЕРЕГРУЗКА 1.8×',
    badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    stroke: '#ef4444',
    verdict: 'Весь график равномерно поднят вверх почти вдвое, форма горбов ровная.',
    action: 'Проверить механику: высохшие бронзовые втулки, закисшую трапецию или забитый топливный фильтр. Именно это жжёт резистор печки и предохранитель.',
    path: 'M 20 42 Q 36 18, 52 42 Q 68 18, 84 42 Q 100 18, 116 42 Q 132 18, 148 42 Q 164 18, 180 42 Q 196 18, 212 42 Q 228 18, 244 42 Q 260 18, 276 42 Q 292 18, 308 42 Q 324 18, 340 42 Q 356 18, 372 42 Q 388 18, 404 42 Q 420 18, 436 42 Q 452 18, 468 42 Q 484 18, 500 42',
  },
  'stuck-brush': {
    label: 'Зависают / искрят щётки',
    avgA: '3.6 А',
    rpm: 'плавает',
    badge: 'ДРЕБЕЗГ ЩЁТОК',
    badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
    stroke: '#38bdf8',
    verdict: 'Хаотичная «волосатая» пила и случайные провалы без чёткого периода.',
    action: 'Пружина не прижимает щётку (износ или пыль в направляющей). Замена на медно-графитовые щётки 12 В и чистка пазов коллектора.',
    path: 'M 20 96 L 34 70 L 44 108 L 58 64 L 72 95 L 86 112 L 100 58 L 118 90 L 130 68 L 146 115 L 160 72 L 176 92 L 190 60 L 204 104 L 222 76 L 238 112 L 254 64 L 272 98 L 288 68 L 304 114 L 320 66 L 336 96 L 352 72 L 370 110 L 386 60 L 402 92 L 418 76 L 434 116 L 450 66 L 468 94 L 484 74 L 500 100',
  },
};

export const ElectricMotorsInfographic: React.FC = () => {
  const [tab, setTab] = useState<Tab>('ripple');
  const [rippleFault, setRippleFault] = useState<RippleFault>('dead-bar');
  const [loadPct, setLoadPct] = useState(25);
  const [motorKind, setMotorKind] = useState<MotorKind>('bldc');
  const [testerFault, setTesterFault] = useState<TesterFault>('ground-fault');

  const r = RIPPLE_MODES[rippleFault];

  // Back-EMF physics model (12.6 V supply, R = 0.5 Ohm, max free-spin E_back = 7.6 V)
  const uSupply = 12.6;
  const rOhm = 0.5;
  const eBack = Number((((100 - loadPct) / 100) * 7.6).toFixed(1));
  const currentA = Number(((uSupply - eBack) / rOhm).toFixed(1));
  const heatW = Math.round(currentA * currentA * rOhm);
  const isDanger = currentA >= 20;
  const isWarn = currentA >= 14 && currentA < 20;

  // Tester readings
  const bldcReadings =
    testerFault === 'ok'
      ? { uv: '0.42 Ом', vw: '0.41 Ом', uw: '0.42 Ом', gnd: '> 10 МОм', ok: true, msg: 'Все 3 фазы сбалансированы (разброс < 3%), изоляция на корпус отличная.' }
      : testerFault === 'short-phase'
        ? { uv: '0.42 Ом', vw: '0.18 Ом!', uw: '0.39 Ом', gnd: '> 10 МОм', ok: false, msg: 'Межвитковое КЗ в фазе V–W: разброс сопротивлений > 50%! Мотор греется и уходит в защиту.' }
        : testerFault === 'ground-fault'
          ? { uv: '0.42 Ом', vw: '0.41 Ом', uw: '0.42 Ом', gnd: '12 Ом!', ok: false, msg: 'Ловушка! Баланс фаз идеальный, но пробой изоляции на корпус (12 Ом вместо > 10 МОм) — инвертор сгорит/отключится.' }
          : { uv: 'OL!', vw: '0.41 Ом', uw: 'OL!', gnd: '> 10 МОм', ok: false, msg: 'Обрыв фазы U: две пары показывают бесконечность (OL). Мотор дёргается или не стартует.' };

  const stepperReadings =
    testerFault === 'ok'
      ? { a: '48 Ом', b: '49 Ом', ab: 'OL', gnd: 'OL', ok: true, msg: 'Обе независимые катушки A и B равны (норма 20–80 Ом), замыканий между ними и на корпус нет.' }
      : testerFault === 'short-phase'
        ? { a: '48 Ом', b: '14 Ом!', ab: 'OL', gnd: 'OL', ok: false, msg: 'Межвитковое КЗ в катушке B (14 Ом вместо ~48 Ом) — драйвер перегревается и теряет шаги.' }
        : testerFault === 'ground-fault'
          ? { a: '48 Ом', b: '49 Ом', ab: 'OL', gnd: '9 Ом!', ok: false, msg: 'Пробой обмотки на металлический корпус (9 Ом вместо OL) — риск выбить драйвер ЭБУ.' }
          : { a: '48 Ом', b: 'OL!', ab: 'OL', gnd: 'OL', ok: false, msg: 'Обрыв катушки B (OL): мотор дёргается на месте, РХХ не регулирует холостой ход.' };

  return (
    <div className="bg-slate-900 text-slate-100 border border-sky-500/40 rounded-2xl p-4 md:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-sky-400">
            <Cpu className="w-4 h-4" />
            Интерактивная лаборатория · Электродвигатели авто (Модуль 08)
          </div>
          <div className="text-sm sm:text-base font-extrabold mt-0.5">
            Осциллограмма пульсаций тока, физика клина (Back-EMF) и тестер BLDC / шагового
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'ripple', label: '1. Пульсации тока', icon: Activity },
            { id: 'backemf', label: '2. Back-EMF и клин', icon: Flame },
            { id: 'tester', label: '3. BLDC / Шаговый', icon: Zap },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id as Tab)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition-colors ${
                tab === id
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: Current Ripple Oscilloscope */}
      {tab === 'ripple' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(RIPPLE_MODES) as RippleFault[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setRippleFault(key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                  rippleFault === key
                    ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600'
                }`}
              >
                {RIPPLE_MODES[key].label}
              </button>
            ))}
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-mono text-slate-400">Токовые клещи DC · 2 мс/дел · 8 ламелей</span>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono font-bold text-slate-200">Средний ток: {r.avgA}</span>
                <span className="font-mono font-bold text-sky-300">{r.rpm}</span>
                <span className={`px-2 py-0.5 rounded-md border text-[11px] font-extrabold ${r.badgeClass}`}>
                  {r.badge}
                </span>
              </div>
            </div>
            <svg viewBox="0 0 520 132" className="w-full h-auto rounded-lg bg-slate-950">
              <line x1="16" y1="30" x2="504" y2="30" stroke="#1e293b" strokeDasharray="4,4" />
              <line x1="16" y1="68" x2="504" y2="68" stroke="#1e293b" strokeDasharray="4,4" />
              <line x1="16" y1="106" x2="504" y2="106" stroke="#1e293b" strokeDasharray="4,4" />
              <text x="16" y="25" fill="#64748b" fontSize="9">12 А</text>
              <text x="16" y="63" fill="#64748b" fontSize="9">6 А</text>
              <text x="16" y="102" fill="#64748b" fontSize="9">0 А</text>
              <path d={r.path} fill="none" stroke={r.stroke} strokeWidth="2.8" strokeLinejoin="round" />
            </svg>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="font-extrabold text-slate-200 mb-1">Что видно на экране:</div>
              <p className="text-slate-400">{r.verdict}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="font-extrabold text-emerald-400 mb-1">Решение диагноста:</div>
              <p className="text-slate-300">{r.action}</p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Back-EMF & Stall Physics */}
      {tab === 'backemf' && (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold inline-flex items-center gap-1.5">
                <Gauge className="w-4 h-4 text-amber-400" />
                Торможение ротора (от свободного хода до полного клина втулок)
              </span>
              <span className="font-mono font-extrabold text-amber-300">
                Нагрузка: {loadPct}% {loadPct === 100 ? '· ПОЛНЫЙ КЛИН!' : ''}
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={loadPct}
              onChange={(e) => setLoadPct(Number(e.target.value))}
              className="w-full accent-amber-500"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-[12px] text-slate-400">Питание АКБ</div>
              <div className="text-lg font-black font-mono text-sky-400">{uSupply.toFixed(1)} В</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-[12px] text-slate-400">Противо-ЭДС (E_прот)</div>
              <div className="text-lg font-black font-mono text-emerald-400">{eBack.toFixed(1)} В</div>
            </div>
            <div
              className={`p-3 rounded-xl border ${
                isDanger
                  ? 'bg-rose-500/20 border-rose-500 text-rose-200'
                  : isWarn
                    ? 'bg-amber-500/20 border-amber-500 text-amber-200'
                    : 'bg-slate-950 border-slate-800 text-slate-100'
              }`}
            >
              <div className="text-[12px] opacity-80">Ток I = (U − E) / 0.5Ω</div>
              <div className="text-lg font-black font-mono">{currentA.toFixed(1)} А</div>
            </div>
            <div
              className={`p-3 rounded-xl border ${
                isDanger
                  ? 'bg-rose-500/20 border-rose-500 text-rose-200'
                  : isWarn
                    ? 'bg-amber-500/20 border-amber-500 text-amber-200'
                    : 'bg-slate-950 border-slate-800 text-slate-100'
              }`}
            >
              <div className="text-[12px] opacity-80">Нагрев P = I² · R</div>
              <div className="text-lg font-black font-mono">{heatW} Вт</div>
            </div>
          </div>

          <div
            className={`p-3 rounded-xl border text-xs ${
              isDanger
                ? 'bg-rose-500/15 border-rose-500/50 text-rose-200'
                : isWarn
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
                  : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
            }`}
          >
            {isDanger
              ? 'Критическая перегрузка! Противо-ЭДС почти исчезла — ток и тепло (I²·R) взлетели, сейчас сгорит предохранитель, термопред резистора или MOSFET в «ёжике»!'
              : isWarn
                ? 'Повышенная нагрузка (например, тугие бронзовые втулки или перекос стекла). Мотор сильно греется и быстро сожжёт щётки.'
                : 'Нормальный рабочий режим: вращающийся якорь генерирует противо-ЭДС и сам ограничивает ток.'}
          </div>
        </div>
      )}

      {/* TAB 3: BLDC & Stepper Tester */}
      {tab === 'tester' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setMotorKind('bldc')}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold ${
                  motorKind === 'bldc' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}
              >
                BLDC (3 фазы U–V–W)
              </button>
              <button
                type="button"
                onClick={() => setMotorKind('stepper')}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold ${
                  motorKind === 'stepper' ? 'bg-orange-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}
              >
                Шаговый (4 pin)
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'ok', label: 'Норма' },
                { id: 'short-phase', label: 'Межвитковое КЗ' },
                { id: 'ground-fault', label: 'Пробой на корпус' },
                { id: 'open-coil', label: 'Обрыв' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTesterFault(opt.id as TesterFault)}
                  className={`px-2.5 py-1 rounded-lg text-[12px] font-bold border ${
                    testerFault === opt.id
                      ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {motorKind === 'bldc' ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center font-mono">
              {[
                { k: 'U — V', v: bldcReadings.uv },
                { k: 'V — W', v: bldcReadings.vw },
                { k: 'U — W', v: bldcReadings.uw },
                { k: 'U → Корпус', v: bldcReadings.gnd },
              ].map((item) => (
                <div
                  key={item.k}
                  className={`p-3 rounded-xl border ${
                    item.v.includes('!')
                      ? 'bg-rose-500/20 border-rose-500 text-rose-200'
                      : 'bg-slate-950 border-slate-800 text-emerald-300'
                  }`}
                >
                  <div className="text-[12px] text-slate-400 font-sans">{item.k}</div>
                  <div className="text-base font-black mt-0.5">{item.v}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center font-mono">
              {[
                { k: 'Катушка A (1–2)', v: stepperReadings.a },
                { k: 'Катушка B (3–4)', v: stepperReadings.b },
                { k: 'Между A и B', v: stepperReadings.ab },
                { k: 'На корпус', v: stepperReadings.gnd },
              ].map((item) => (
                <div
                  key={item.k}
                  className={`p-3 rounded-xl border ${
                    item.v.includes('!')
                      ? 'bg-rose-500/20 border-rose-500 text-rose-200'
                      : 'bg-slate-950 border-slate-800 text-orange-300'
                  }`}
                >
                  <div className="text-[12px] text-slate-400 font-sans">{item.k}</div>
                  <div className="text-base font-black mt-0.5">{item.v}</div>
                </div>
              ))}
            </div>
          )}

          <div
            className={`p-3 rounded-xl border text-xs ${
              (motorKind === 'bldc' ? bldcReadings.ok : stepperReadings.ok)
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                : 'bg-rose-500/15 border-rose-500/40 text-rose-200'
            }`}
          >
            <strong>Вердикт омметра / мегаомметра:</strong>{' '}
            {motorKind === 'bldc' ? bldcReadings.msg : stepperReadings.msg}
          </div>
        </div>
      )}
    </div>
  );
};
