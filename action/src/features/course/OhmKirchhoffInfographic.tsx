import React, { useEffect, useState } from 'react';
import { Sliders, Zap } from 'lucide-react';

export type InfographicTab = 'ohm' | 'k1' | 'k2' | 'relay' | 'pwm' | 'ntc';

interface OhmKirchhoffInfographicProps {
  defaultTab?: InfographicTab;
}

export const OhmKirchhoffInfographic: React.FC<OhmKirchhoffInfographicProps> = ({
  defaultTab = 'ohm',
}) => {
  const [tab, setTab] = useState<InfographicTab>(defaultTab);

  useEffect(() => {
    setTab(defaultTab);
  }, [defaultTab]);

  // Tab 1: Ohm's law
  const [voltage, setVoltage] = useState(12.0);
  const [resistance, setResistance] = useState(2.5);
  const [triTarget, setTriTarget] = useState<'U' | 'I' | 'R'>('I');

  // Tab 2: Kirchhoff 1st (junction)
  const [swLights, setSwLights] = useState(true);
  const [swBlower, setSwBlower] = useState(true);
  const [swDefrost, setSwDefrost] = useState(false);

  // Tab 3: Kirchhoff 2nd (12.6V wallet / Voltage Drop)
  const [groundOxide, setGroundOxide] = useState(0.05);

  // Tab 4: 3-state relay diagram
  const [relayMode, setRelayMode] = useState<'off' | 'on' | 'open-gnd'>('on');

  // Tab 5: PWM
  const [dutyPct, setDutyPct] = useState(50);

  // Tab 6: Pull-Up / NTC
  const [ntcTemp, setNtcTemp] = useState(20);
  const [ntcFault, setNtcFault] = useState<'ok' | 'open' | 'short'>('ok');

  // NTC voltage calculation: Vref = 5.0V, Rpullup = 2000 Ohm; R_ntc drops from ~14000 (-20C) to ~200 (+100C)
  const rNtc = Math.round(14000 * Math.exp(-0.036 * (ntcTemp + 20)));
  const vSignal =
    ntcFault === 'open'
      ? 5.0
      : ntcFault === 'short'
        ? 0.0
        : Number((5.0 * (rNtc / (2000 + rNtc))).toFixed(2));
  const ecuReadsTemp = ntcFault === 'open' ? 'Обрыв (модель)' : ntcFault === 'short' ? 'Низкий вход (модель)' : `${ntcTemp} °C`;

  // Ohm math
  const current = voltage / resistance;
  const power = voltage * current;
  const squeeze = Math.min(16, (resistance / 10) * 15);
  const bulbGlow = Math.max(0.15, Math.min(0.95, power / 120));

  // Kirchhoff 1 math
  const i1 = swLights ? 4.5 : 0;
  const i2 = swBlower ? 8.0 : 0;
  const i3 = swDefrost ? 12.0 : 0;
  const k1Total = i1 + i2 + i3;
  const k1Blown = k1Total > 20;

  // Kirchhoff 2 math
  const uBat = 12.6;
  const rWire = 0.08;
  const rLamp = 2.6;
  const k2I = uBat / (rWire + rLamp + groundOxide);
  const uWire = k2I * rWire;
  const uLamp = k2I * rLamp;
  const uGnd = uBat - uWire - uLamp;
  const pctWire = (uWire / uBat) * 100;
  const pctLamp = (uLamp / uBat) * 100;
  const pctGnd = (uGnd / uBat) * 100;

  return (
    <div className="bg-slate-900 text-slate-100 border border-sky-500/40 rounded-2xl p-4 md:p-5 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-sky-400">
            <Sliders className="w-4 h-4" />
            Интерактивная учебная модель · Предскажи и проверь
          </div>
          <div className="text-sm sm:text-base font-extrabold mt-0.5">
            Водопровод (Закон Ома), Перекрёсток (Кирхгоф 1) и Кошелёк 12.6 В (Кирхгоф 2)
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'ohm', label: '1. Закон Ома' },
              { id: 'k1', label: '2. 1-й Кирхгофа (Токи)' },
              { id: 'k2', label: '3. 2-й Кирхгофа (12.6 В)' },
              { id: 'relay', label: '4. Схема реле' },
              { id: 'pwm', label: '5. ШИМ (PWM)' },
              { id: 'ntc', label: '6. Pull-Up / NTC' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                tab === t.id
                  ? 'bg-sky-500 text-white'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: OHM'S LAW */}
      {tab === 'ohm' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              <strong className="text-rose-400">U (Вольты) = Напор насоса</strong>
              <p className="text-slate-400 mt-0.5">Разность двух потенциалов; 12,6 В в заданной модели.</p>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              <strong className="text-sky-400">I (Амперы) = Поток воды</strong>
              <p className="text-slate-400 mt-0.5">Количество заряда за единицу времени.</p>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              <strong className="text-amber-400">R (Омы) = Узкий кран</strong>
              <p className="text-slate-400 mt-0.5">Нагрузка или зелёный окисел на клемме.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <div className="flex justify-between font-bold">
                    <span className="text-rose-400">Напор АКБ (U):</span>
                    <span className="font-mono">{voltage.toFixed(1)} В</span>
                  </div>
                  <input
                    type="range"
                    min="6"
                    max="24"
                    step="0.5"
                    value={voltage}
                    onChange={(e) => setVoltage(Number(e.target.value))}
                    className="w-full accent-rose-500"
                  />
                </label>

                <label className="space-y-1">
                  <div className="flex justify-between font-bold">
                    <span className="text-amber-400">Зажим крана (R):</span>
                    <span className="font-mono">{resistance.toFixed(1)} Ом</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="10"
                    step="0.5"
                    value={resistance}
                    onChange={(e) => setResistance(Number(e.target.value))}
                    className="w-full accent-amber-500"
                  />
                </label>
              </div>

              <svg viewBox="0 0 460 155" className="w-full h-auto bg-slate-900 rounded-xl border border-slate-800 select-none">
                <rect x="14" y="30" width="90" height="90" rx="10" fill="#1e293b" stroke="#ef4444" strokeWidth="2.5" />
                <text x="59" y="58" textAnchor="middle" fill="#f87171" fontSize="12" fontWeight="800">НАСОС</text>
                <text x="59" y="80" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="900">{voltage.toFixed(1)} В</text>
                <text x="59" y="102" textAnchor="middle" fill="#94a3b8" fontSize="12">АКБ</text>

                <path d="M 104 56 L 348 56" stroke="#334155" strokeWidth="22" strokeLinecap="round" />
                <path
                  d="M 104 56 L 348 56"
                  stroke="#38bdf8"
                  strokeWidth={Math.max(4, Math.min(18, current * 1.4))}
                  strokeLinecap="round"
                />

                <rect x="200" y={36 + squeeze * 0.45} width="44" height="14" rx="4" fill="#f59e0b" />
                <rect x="200" y={62 - squeeze * 0.45} width="44" height="14" rx="4" fill="#f59e0b" />
                <text x="222" y="25" textAnchor="middle" fill="#fbbf24" fontSize="12" fontWeight="800">
                  Кран: {resistance.toFixed(1)} Ом
                </text>

                <circle cx="390" cy="76" r="34" fill="#facc15" fillOpacity={bulbGlow} stroke="#facc15" strokeWidth="2.5" />
                <text x="390" y="72" textAnchor="middle" fill="#0f172a" fontSize="13" fontWeight="900">
                  {current.toFixed(1)} А
                </text>
                <text x="390" y="90" textAnchor="middle" fill="#1e293b" fontSize="12" fontWeight="700">
                  {Math.round(power)} Вт
                </text>

                <path d="M 390 110 L 390 136 L 59 136 L 59 120" fill="none" stroke="#64748b" strokeWidth="5" />
                <text x="222" y="130" textAnchor="middle" fill="#94a3b8" fontSize="12">Обратка на минус кузова</text>
              </svg>
            </div>

            {/* Треугольник закона Ома */}
            <div className="lg:col-span-5 p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-2.5">
              <div>
                <div className="text-xs font-extrabold">Треугольник закона Ома — нажми нужную величину:</div>
              </div>
              <div className="flex justify-center">
                <svg viewBox="0 0 260 175" className="w-56 h-auto select-none">
                  <polygon points="130,10 245,165 15,165" fill="none" stroke="#475569" strokeWidth="3" strokeLinejoin="round" />
                  <line x1="66" y1="98" x2="194" y2="98" stroke="#475569" strokeWidth="2.5" />
                  <line x1="130" y1="98" x2="130" y2="165" stroke="#475569" strokeWidth="2.5" />

                  <g className="cursor-pointer" style={{ opacity: triTarget === 'U' ? 0.35 : 1 }} onClick={() => setTriTarget('U')}>
                    <circle cx="130" cy="60" r="24" fill="#ef4444" fillOpacity="0.2" stroke="#ef4444" strokeWidth="2" />
                    <text x="130" y="67" textAnchor="middle" fill="#f87171" fontSize="20" fontWeight="900">U</text>
                  </g>

                  <g className="cursor-pointer" style={{ opacity: triTarget === 'I' ? 0.35 : 1 }} onClick={() => setTriTarget('I')}>
                    <circle cx="88" cy="134" r="22" fill="#38bdf8" fillOpacity="0.2" stroke="#38bdf8" strokeWidth="2" />
                    <text x="88" y="141" textAnchor="middle" fill="#38bdf8" fontSize="20" fontWeight="900">I</text>
                  </g>

                  <g className="cursor-pointer" style={{ opacity: triTarget === 'R' ? 0.35 : 1 }} onClick={() => setTriTarget('R')}>
                    <circle cx="172" cy="134" r="22" fill="#f59e0b" fillOpacity="0.2" stroke="#f59e0b" strokeWidth="2" />
                    <text x="172" y="141" textAnchor="middle" fill="#fbbf24" fontSize="20" fontWeight="900">R</text>
                  </g>
                  <text x="130" y="140" textAnchor="middle" fill="#94a3b8" fontSize="14" fontWeight="800">×</text>
                </svg>
              </div>
              <div className="p-2.5 rounded-xl bg-sky-500/15 border border-sky-500/40 text-center">
                <div className="text-[12px] text-sky-300 font-bold">
                  {triTarget === 'U'
                    ? 'Ищем U: перемножаем I × R'
                    : triTarget === 'I'
                      ? 'Ищем I: делим U ÷ R'
                      : 'Ищем R: делим U ÷ I'}
                </div>
                <div className="font-mono text-sm font-black mt-0.5">
                  {triTarget === 'U'
                    ? `U = ${current.toFixed(2)} × ${resistance.toFixed(1)} = ${voltage.toFixed(1)} В`
                    : triTarget === 'I'
                      ? `I = ${voltage.toFixed(1)} ÷ ${resistance.toFixed(1)} = ${current.toFixed(2)} А`
                      : `R = ${voltage.toFixed(1)} ÷ ${current.toFixed(2)} = ${resistance.toFixed(1)} Ом`}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: KIRCHHOFF 1ST LAW */}
      {tab === 'k1' && (
        <div className="space-y-3">
          <p className="text-xs sm:text-sm text-slate-300">
            <strong>Правило перекрёстка:</strong> сколько ампер вошло в скрутку жгута — ровно столько же вышло в ветки. Включите обогрев: в модели используется условный мгновенный порог 20 А. Реальный предохранитель имеет времятоковую характеристику.
          </p>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            <div className="lg:col-span-8 p-3.5 rounded-xl bg-slate-950 border border-slate-800">
              <svg viewBox="0 0 480 175" className="w-full h-auto select-none">
                <rect x="12" y="60" width="76" height="54" rx="10" fill="#1e293b" stroke="#ef4444" strokeWidth="2.5" />
                <text x="50" y="83" textAnchor="middle" fill="#f87171" fontSize="12" fontWeight="900">АКБ +</text>
                <text x="50" y="102" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="900">{k1Total.toFixed(1)} А</text>

                <path d="M 88 87 L 128 87" stroke="#ef4444" strokeWidth="5" />
                <rect
                  x="128"
                  y="65"
                  width="74"
                  height="44"
                  rx="8"
                  fill={k1Blown ? '#7f1d1d' : '#064e3b'}
                  stroke={k1Blown ? '#ef4444' : '#22c55e'}
                  strokeWidth="2.5"
                />
                <text x="165" y="85" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="900">Пред 20 А</text>
                <text x="165" y="101" textAnchor="middle" fill={k1Blown ? '#fca5a5' : '#6ee7b7'} fontSize="12" fontWeight="800">
                  {k1Blown ? 'СГОРЕЛ!' : 'ДЕРЖИТ'}
                </text>

                <path d="M 202 87 L 258 87" stroke={k1Blown ? '#64748b' : '#ef4444'} strokeWidth="5" />
                <circle cx="258" cy="87" r="10" fill="#38bdf8" />
                <text x="258" y="66" textAnchor="middle" fill="#38bdf8" fontSize="12" fontWeight="800">Узел жгута</text>

                <path d="M 258 87 L 316 34 L 366 34" fill="none" stroke={swLights && !k1Blown ? '#38bdf8' : '#475569'} strokeWidth="4" />
                <rect x="366" y="16" width="100" height="36" rx="8" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
                <text x="416" y="38" textAnchor="middle" fill="#e2e8f0" fontSize="12" fontWeight="800">Фары: {i1.toFixed(1)} А</text>

                <path d="M 258 87 L 366 87" fill="none" stroke={swBlower && !k1Blown ? '#a855f7' : '#475569'} strokeWidth="4" />
                <rect x="366" y="69" width="100" height="36" rx="8" fill="#0f172a" stroke="#a855f7" strokeWidth="2" />
                <text x="416" y="91" textAnchor="middle" fill="#e2e8f0" fontSize="12" fontWeight="800">Печка: {i2.toFixed(1)} А</text>

                <path d="M 258 87 L 316 140 L 366 140" fill="none" stroke={swDefrost && !k1Blown ? '#f59e0b' : '#475569'} strokeWidth="4" />
                <rect x="366" y="122" width="100" height="36" rx="8" fill="#0f172a" stroke="#f59e0b" strokeWidth="2" />
                <text x="416" y="144" textAnchor="middle" fill="#e2e8f0" fontSize="12" fontWeight="800">Обогрев: {i3.toFixed(0)} А</text>
              </svg>
            </div>

            <div className="lg:col-span-4 space-y-2 text-xs">
              <label className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer font-bold">
                <span>Фары (4.5 А)</span>
                <input type="checkbox" checked={swLights} onChange={(e) => setSwLights(e.target.checked)} className="w-4 h-4 accent-sky-500" />
              </label>
              <label className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer font-bold">
                <span>Мотор печки (8.0 А)</span>
                <input type="checkbox" checked={swBlower} onChange={(e) => setSwBlower(e.target.checked)} className="w-4 h-4 accent-sky-500" />
              </label>
              <label className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer font-bold">
                <span>Обогрев стекла (12.0 А)</span>
                <input type="checkbox" checked={swDefrost} onChange={(e) => setSwDefrost(e.target.checked)} className="w-4 h-4 accent-amber-500" />
              </label>
              <div
                className={`p-3 rounded-xl border font-bold ${
                  k1Blown
                    ? 'bg-rose-500/15 border-rose-500/50 text-rose-300'
                    : 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                }`}
              >
                {k1Blown
                  ? `Перегруз! ${i1.toFixed(1)} + ${i2.toFixed(1)} + ${i3.toFixed(1)} = ${k1Total.toFixed(1)} А (> 20 А). Защита модели сработала.`
                  : `Сумма: ${i1.toFixed(1)} + ${i2.toFixed(1)} + ${i3.toFixed(1)} = ${k1Total.toFixed(1)} А (учебный предел 20 А).`}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: KIRCHHOFF 2ND LAW (12.6V WALLET / VOLTAGE DROP) */}
      {tab === 'k2' && (
        <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-4">
          <p className="text-xs sm:text-sm text-slate-300">
            <strong>Правило кошелька на 12.6 В:</strong> сумма падений в условной резистивной петле равна 12,6 В. Сопоставьте падения на питающем, нагрузочном и обратном участках; увеличение сопротивления обратного пути меняет и ток, и напряжение на нагрузке.
          </p>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex-1 min-w-[220px] space-y-1 text-xs">
              <div className="flex justify-between font-bold">
                <span className="text-amber-400">Окисел на болте массы:</span>
                <span className="font-mono">{groundOxide.toFixed(2)} Ом</span>
              </div>
              <input
                type="range"
                min="0.05"
                max="3.0"
                step="0.05"
                value={groundOxide}
                onChange={(e) => setGroundOxide(Number(e.target.value))}
                className="w-full accent-amber-500"
              />
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setGroundOxide(0.05)}
                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
              >
                Зачистить (0.05 Ом)
              </button>
              <button
                type="button"
                onClick={() => setGroundOxide(2.2)}
                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40"
              >
                Сгноить массу (2.2 Ом)
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs font-bold">
              <span>Распределение всех 12.60 В в цепи:</span>
              <span className="font-mono text-emerald-300">Сумма = 12.60 В</span>
            </div>
            <div className="w-full h-9 rounded-xl overflow-hidden flex border border-slate-700 font-mono text-xs font-black">
              <div className="h-full bg-sky-600 flex items-center justify-center text-white transition-all" style={{ width: `${pctWire}%` }}>
                {pctWire > 9 ? `${uWire.toFixed(1)}В` : ''}
              </div>
              <div className="h-full bg-emerald-600 flex items-center justify-center text-white transition-all" style={{ width: `${pctLamp}%` }}>
                Фара: {uLamp.toFixed(1)} В
              </div>
              <div className="h-full bg-rose-600 flex items-center justify-center text-white transition-all" style={{ width: `${pctGnd}%` }}>
                {pctGnd > 10 ? `Окисел: ${uGnd.toFixed(1)} В` : ''}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-mono">
              <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex justify-between">
                <span className="text-slate-400 font-sans">Провод + (0.08 Ом):</span>
                <strong className="text-sky-400">{uWire.toFixed(2)} В</strong>
              </div>
              <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex justify-between">
                <span className="text-slate-400 font-sans">Лампа (2.6 Ом):</span>
                <strong className="text-emerald-400">{uLamp.toFixed(2)} В</strong>
              </div>
              <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex justify-between">
                <span className="text-slate-400 font-sans">Масса (ΔU):</span>
                <strong className="text-rose-400">{uGnd.toFixed(2)} В</strong>
              </div>
            </div>
          </div>

          <div
            className={`p-3 rounded-xl text-xs font-bold border ${
              uGnd >= 1.0
                ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
            }`}
          >
            {uGnd >= 1.0
              ? `Окисел на массе ворует ${uGnd.toFixed(2)} В! Лампа получает только ${uLamp.toFixed(2)} В (яркость зависит от нелинейной нити).`
              : `В модели на обратном участке теряется ${uGnd.toFixed(2)} В, фара получает ${uLamp.toFixed(2)} В.`}
          </div>
        </div>
      )}

      {/* TAB 4: 3-STATE LIVE RELAY */}
      {tab === 'relay' && (
        <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold inline-flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-amber-400" />
              3-режимная схема реле (30/85/86/87):
            </span>
            <div className="flex gap-1.5">
              {(
                [
                  { id: 'off', label: 'Ключ OFF' },
                  { id: 'on', label: 'Работа' },
                  { id: 'open-gnd', label: 'Обрыв 85' },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setRelayMode(st.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                    relayMode === st.id
                      ? 'bg-sky-500 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>
          <svg viewBox="0 0 360 120" className="w-full h-auto bg-slate-900 rounded-lg border border-slate-800">
            <path d="M 25 32 L 135 32" stroke="#ef4444" strokeWidth="3.5" />
            <text x="28" y="23" fill="#f87171" fontSize="12" fontWeight="bold">30 (+12.6В)</text>
            <line
              x1="135"
              y1="32"
              x2={relayMode === 'on' ? 195 : 185}
              y2={relayMode === 'on' ? 32 : 14}
              stroke={relayMode === 'on' ? '#ef4444' : '#94a3b8'}
              strokeWidth="4"
            />
            <path
              d="M 195 32 L 295 32"
              stroke={relayMode === 'on' ? '#ef4444' : '#475569'}
              strokeWidth="3.5"
            />
            <text x="215" y="23" fill="#94a3b8" fontSize="12" fontWeight="bold">87</text>
            <circle
              cx="315"
              cy="32"
              r="14"
              fill={relayMode === 'on' ? '#fef08a' : '#1e293b'}
              stroke="#facc15"
              strokeWidth="2"
            />
            <path
              d="M 25 88 L 130 88"
              stroke={relayMode === 'off' ? '#475569' : '#38bdf8'}
              strokeWidth="3"
            />
            <text x="28" y="79" fill="#38bdf8" fontSize="12" fontWeight="bold">
              86 ({relayMode === 'off' ? '0В' : '+12В IGN'})
            </text>
            <rect x="130" y="75" width="52" height="24" rx="4" fill="#1e293b" stroke="#38bdf8" />
            <text x="156" y="91" textAnchor="middle" fill="#e2e8f0" fontSize="12">Обмотка</text>
            <path
              d={relayMode === 'open-gnd' ? 'M 182 88 L 225 88 M 242 88 L 275 88' : 'M 182 88 L 275 88'}
              stroke={relayMode === 'open-gnd' ? '#f43f5e' : '#64748b'}
              strokeWidth="3"
            />
            <text x="255" y="112" textAnchor="middle" fill={relayMode === 'open-gnd' ? '#f43f5e' : '#94a3b8'} fontSize="12" fontWeight="bold">
              {relayMode === 'open-gnd' ? '85: ОБРЫВ МАССЫ! (12В висит)' : '85 → Масса'}
            </text>
          </svg>
        </div>
      )}

      {/* TAB 5: PWM DUTY CYCLE */}
      {tab === 'pwm' && (
        <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs sm:text-sm text-slate-300">
              <strong>ШИМ (PWM) — быстрый выключатель:</strong> идеальный сигнал 0–12 В, 200 Гц. Среднее и RMS различаются; ток мотора зависит от индуктивности и режима.
            </div>
          </div>

          <label className="block space-y-1 text-xs">
            <div className="flex justify-between font-bold">
              <span className="text-sky-300">Заполнение (Duty Cycle):</span>
              <span className="font-mono text-amber-300">
                {dutyPct}% → среднее {(12 * (dutyPct / 100)).toFixed(1)} В · RMS {(12 * Math.sqrt(dutyPct / 100)).toFixed(1)} В
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={dutyPct}
              onChange={(e) => setDutyPct(Number(e.target.value))}
              className="w-full accent-sky-500"
            />
          </label>

          <svg viewBox="0 0 420 95" className="w-full h-auto bg-slate-900 rounded-xl border border-slate-800">
            <text x="10" y="20" fill="#94a3b8" fontSize="12">+12 В</text>
            <text x="10" y="78" fill="#94a3b8" fontSize="12">0 В</text>
            {[0, 1, 2, 3].map((cycle) => {
              const x0 = 56 + cycle * 88;
              const onW = Math.round((88 * dutyPct) / 100);
              return (
                <g key={cycle}>
                  {dutyPct === 0 ? (
                    <line x1={x0} y1="74" x2={x0 + 88} y2="74" stroke="#38bdf8" strokeWidth="3" />
                  ) : dutyPct === 100 ? (
                    <line x1={x0} y1="22" x2={x0 + 88} y2="22" stroke="#38bdf8" strokeWidth="3" />
                  ) : (
                    <path
                      d={`M ${x0} 74 L ${x0} 22 L ${x0 + onW} 22 L ${x0 + onW} 74 L ${x0 + 88} 74`}
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="3"
                    />
                  )}
                </g>
              );
            })}
            <line
              x1="56"
              y1={74 - (52 * dutyPct) / 100}
              x2="408"
              y2={74 - (52 * dutyPct) / 100}
              stroke="#f59e0b"
              strokeDasharray="5 4"
              strokeWidth="2"
            />
          </svg>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40">
              <strong className="text-rose-300">Старый способ (резистор печки):</strong>
              <div className="text-slate-300 mt-0.5">Мощность на резисторе выделяется как тепло; температура зависит от тока и теплоотвода.</div>
            </div>
            <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40">
              <strong className="text-emerald-300">ШИМ-ключ MOSFET (PWM):</strong>
              <div className="text-slate-300 mt-0.5">Ключ уменьшает потери, но есть сопротивление и коммутационные потери. КПД и нагрев зависят от схемы.</div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: PULL-UP & NTC DIVIDER */}
      {tab === 'ntc' && (
        <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-4">
          <div className="text-xs sm:text-sm text-slate-300">
            <strong>Откуда на снятой фишке 5.0 Вольт?</strong> В этой учебной модели резистор 2 кОм подтягивает вход к 5 В. Кривая NTC синтетическая; реальная схема и реакция сканера зависят от ЭБУ.
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex-1 min-w-[200px] space-y-1 text-xs">
              <div className="flex justify-between font-bold">
                <span className="text-amber-300">Условная температура (NTC):</span>
                <span className="font-mono">{ntcTemp} °C ({rNtc} Ом)</span>
              </div>
              <input
                type="range"
                min="-20"
                max="100"
                step="5"
                value={ntcTemp}
                onChange={(e) => {
                  setNtcFault('ok');
                  setNtcTemp(Number(e.target.value));
                }}
                className="w-full accent-amber-500"
              />
            </label>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'ok', label: 'Норма' },
                  { id: 'open', label: 'Обрыв (модель)' },
                  { id: 'short', label: 'Нижнее плечо 0 Ом' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setNtcFault(f.id)}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-bold ${
                    ntcFault === f.id ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
              <span className="font-sans text-slate-400">Вольтметр на сигнальном пине:</span>
              <strong className={`text-lg font-black ${ntcFault !== 'ok' ? 'text-rose-400' : 'text-sky-400'}`}>
                {vSignal.toFixed(2)} В
              </strong>
            </div>
            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
              <span className="font-sans text-slate-400">Состояние учебного входа:</span>
              <strong className={`text-lg font-black ${ntcFault !== 'ok' ? 'text-rose-400' : 'text-emerald-400'}`}>
                {ecuReadsTemp}
              </strong>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
