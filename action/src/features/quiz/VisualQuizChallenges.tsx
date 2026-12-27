import React, { useMemo, useState } from 'react';
import { CheckCircle2, MousePointerClick, ShieldAlert, Sparkles } from 'lucide-react';
import { useProgress } from '../../store/useProgressStore';

export type ChallengeKind =
  | 'relay'
  | 'fuses'
  | 'trims'
  | 'can'
  | 'timing'
  | 'catalyst'
  | 'prepurchase'
  | 'voltdrop'
  | 'cop'
  | 'syringes'
  | 'ac'
  | 'pullup'
  | 'ground'
  | 'abs'
  | 'crimp'
  | 'turbo'
  | 'motor_ripple'
  | 'bldc_phases';

export interface HotspotOption {
  id: string;
  label: string;
  sub?: string;
  isCorrect: boolean;
  feedback: string;
}

export interface VisualChallenge {
  id: string;
  modules: string[];
  title: string;
  prompt: string;
  kind: ChallengeKind;
  options: HotspotOption[];
}

export const ChallengeVisualSvg: React.FC<{ kind: ChallengeKind }> = ({ kind }) => {
  switch (kind) {
    case 'relay':
      return (
        <svg viewBox="0 0 420 155" className="w-full h-auto rounded-xl bg-slate-950 border border-slate-800">
          <text x="14" y="20" fill="#94a3b8" fontSize="10" fontWeight="700">ЦЕПЬ ВЕНТИЛЯТОРА · МЕТОД ПОЛОВИННОГО ДЕЛЕНИЯ</text>
          <line x1="45" y1="80" x2="365" y2="80" stroke="#38bdf8" strokeWidth="3" />
          <rect x="20" y="58" width="52" height="44" rx="6" fill="#0f172a" stroke="#ef4444" strokeWidth="2" />
          <text x="46" y="83" fill="#fca5a5" fontSize="11" fontWeight="800" textAnchor="middle">АКБ+</text>
          <rect x="115" y="62" width="52" height="36" rx="6" fill="#0f172a" stroke="#f59e0b" strokeWidth="2" />
          <text x="141" y="84" fill="#fcd34d" fontSize="11" fontWeight="800" textAnchor="middle">F2 30A</text>
          <rect x="210" y="54" width="66" height="52" rx="6" fill="#0f172a" stroke="#10b981" strokeWidth="2" />
          <text x="243" y="76" fill="#6ee7b7" fontSize="10" fontWeight="800" textAnchor="middle">Реле K2</text>
          <text x="243" y="92" fill="#a7f3d0" fontSize="10" fontWeight="700" textAnchor="middle">пин 30 → 87</text>
          <circle cx="352" cy="80" r="24" fill="#0f172a" stroke="#64748b" strokeWidth="2" />
          <text x="352" y="84" fill="#e2e8f0" fontSize="10" fontWeight="800" textAnchor="middle">Мотор</text>
          <circle cx="46" cy="122" r="10" fill="#1e293b" stroke="#94a3b8" />
          <text x="46" y="126" fill="#f8fafc" fontSize="10" fontWeight="800" textAnchor="middle">A</text>
          <circle cx="141" cy="122" r="10" fill="#1e293b" stroke="#94a3b8" />
          <text x="141" y="126" fill="#f8fafc" fontSize="10" fontWeight="800" textAnchor="middle">B</text>
          <circle cx="268" cy="122" r="11" fill="#065f46" stroke="#34d399" strokeWidth="2" />
          <text x="268" y="126" fill="#ecfdf5" fontSize="10" fontWeight="800" textAnchor="middle">C</text>
          <circle cx="352" cy="122" r="10" fill="#1e293b" stroke="#94a3b8" />
          <text x="352" y="126" fill="#f8fafc" fontSize="10" fontWeight="800" textAnchor="middle">D</text>
          <text x="210" y="146" fill="#94a3b8" fontSize="9" textAnchor="middle">Один точный тычок отсекает 50% проводки</text>
        </svg>
      );

    case 'fuses':
      return (
        <svg viewBox="0 0 420 155" className="w-full h-auto rounded-xl bg-slate-950 border border-slate-800">
          <text x="14" y="20" fill="#94a3b8" fontSize="10" fontWeight="700">ПОИСК УТЕЧКИ ПО ШУНТУ ПРЕДОХРАНИТЕЛЯ (mVDC)</text>
          {[
            { x: 24, name: 'F1 ЭБУ', mv: '0.02 мВ', col: '#334155', txt: '#94a3b8' },
            { x: 118, name: 'F2 Свет', mv: '0.00 мВ', col: '#334155', txt: '#94a3b8' },
            { x: 212, name: 'F3 Муфта', mv: '0.01 мВ', col: '#334155', txt: '#94a3b8' },
            { x: 306, name: 'F4 BCM', mv: '2.31 мВ!', col: '#dc2626', txt: '#fca5a5' },
          ].map((f) => (
            <g key={f.name}>
              <rect x={f.x} y="42" width="84" height="68" rx="8" fill="#0f172a" stroke={f.col} strokeWidth="2" />
              <circle cx={f.x + 24} cy="56" r="4" fill="#cbd5e1" />
              <circle cx={f.x + 60} cy="56" r="4" fill="#cbd5e1" />
              <text x={f.x + 42} y="78" fill="#e2e8f0" fontSize="10" fontWeight="700" textAnchor="middle">{f.name}</text>
              <text x={f.x + 42} y="97" fill={f.txt} fontSize="11" fontWeight="800" textAnchor="middle">{f.mv}</text>
            </g>
          ))}
          <text x="210" y="138" fill="#38bdf8" fontSize="10" fontWeight="700" textAnchor="middle">АКБ подключена · Машина спит · Сброса блоков нет</text>
        </svg>
      );

    case 'trims':
      return (
        <svg viewBox="0 0 420 155" className="w-full h-auto rounded-xl bg-slate-950 border border-slate-800">
          <text x="14" y="20" fill="#94a3b8" fontSize="10" fontWeight="700">ТОПЛИВНЫЕ КОРРЕКЦИИ: ХОЛОСТОЙ ХОД VS 3000 ОБ/МИН</text>
          <line x1="30" y1="95" x2="390" y2="95" stroke="#475569" strokeWidth="1" />
          <text x="14" y="98" fill="#94a3b8" fontSize="9">0%</text>
          {/* Pair A */}
          <rect x="46" y="42" width="24" height="53" rx="3" fill="#f59e0b" />
          <rect x="76" y="88" width="24" height="7" rx="3" fill="#10b981" />
          <text x="58" y="37" fill="#fcd34d" fontSize="9" fontWeight="800" textAnchor="middle">+24%</text>
          <text x="88" y="83" fill="#6ee7b7" fontSize="9" fontWeight="800" textAnchor="middle">+3%</text>
          <text x="73" y="114" fill="#e2e8f0" fontSize="9" fontWeight="700" textAnchor="middle">Вариант A</text>
          {/* Pair B */}
          <rect x="176" y="89" width="24" height="6" rx="3" fill="#38bdf8" />
          <rect x="206" y="44" width="24" height="51" rx="3" fill="#fb7185" />
          <text x="188" y="84" fill="#7dd3fc" fontSize="9" fontWeight="800" textAnchor="middle">+2%</text>
          <text x="218" y="39" fill="#fda4af" fontSize="9" fontWeight="800" textAnchor="middle">+23%</text>
          <text x="203" y="114" fill="#e2e8f0" fontSize="9" fontWeight="700" textAnchor="middle">Вариант B</text>
          {/* Pair C */}
          <rect x="306" y="95" width="24" height="36" rx="3" fill="#a78bfa" />
          <rect x="336" y="95" width="24" height="32" rx="3" fill="#a78bfa" />
          <text x="318" y="143" fill="#c4b5fd" fontSize="9" fontWeight="800" textAnchor="middle">-18%</text>
          <text x="348" y="143" fill="#c4b5fd" fontSize="9" fontWeight="800" textAnchor="middle">-16%</text>
          <text x="333" y="88" fill="#e2e8f0" fontSize="9" fontWeight="700" textAnchor="middle">Вариант C</text>
        </svg>
      );

    case 'can':
      return (
        <svg viewBox="0 0 420 155" className="w-full h-auto rounded-xl bg-slate-950 border border-slate-800">
          <text x="14" y="20" fill="#94a3b8" fontSize="10" fontWeight="700">ОСЦИЛЛОГРАММА CAN-H (жёлт.) И CAN-L (син.)</text>
          <line x1="20" y1="88" x2="130" y2="88" stroke="#334155" strokeDasharray="3 3" />
          <polyline points="20,88 38,88 42,60 56,60 60,88 78,88 82,60 98,60 102,88 128,88" fill="none" stroke="#facc15" strokeWidth="2.5" />
          <polyline points="20,88 38,88 42,116 56,116 60,88 78,88 82,116 98,116 102,88 128,88" fill="none" stroke="#38bdf8" strokeWidth="2.5" />
          <text x="74" y="140" fill="#94a3b8" fontSize="9" textAnchor="middle">1) Норма 2.5±1В</text>

          <line x1="154" y1="120" x2="266" y2="120" stroke="#ef4444" strokeWidth="2.5" />
          <line x1="154" y1="112" x2="266" y2="112" stroke="#38bdf8" strokeWidth="2" strokeDasharray="4 2" />
          <text x="210" y="75" fill="#fca5a5" fontSize="11" fontWeight="800" textAnchor="middle">0.02 В (на массе!)</text>
          <text x="210" y="140" fill="#fca5a5" fontSize="9" fontWeight="700" textAnchor="middle">2) Лежит на 0 В</text>

          <line x1="292" y1="45" x2="402" y2="45" stroke="#fb7185" strokeWidth="2.5" />
          <line x1="292" y1="53" x2="402" y2="53" stroke="#f59e0b" strokeWidth="2" />
          <text x="347" y="80" fill="#fcd34d" fontSize="11" fontWeight="800" textAnchor="middle">12.6 В оба!</text>
          <text x="347" y="140" fill="#94a3b8" fontSize="9" textAnchor="middle">3) Замыкание на +</text>
        </svg>
      );

    case 'timing':
      return (
        <svg viewBox="0 0 420 155" className="w-full h-auto rounded-xl bg-slate-950 border border-slate-800">
          <text x="14" y="20" fill="#94a3b8" fontSize="10" fontWeight="700">СИНХРОНИЗАЦИЯ ДПКВ (60-2) + ДПРВ (РАСПРЕДВАЛ)</text>
          <polyline
            points="18,62 32,62 34,42 44,42 46,62 60,62 62,42 72,42 74,62 110,62 112,42 122,42 124,62 138,62 140,42 150,42 152,62 166,62 168,42 178,42 180,62 194,62 196,42 206,42 208,62 222,62 224,42 234,42 236,62 250,62 252,42 262,42 264,62 278,62 280,42 290,42 292,62 310,62"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="2"
          />
          <text x="90" y="34" fill="#7dd3fc" fontSize="9" fontWeight="700">пропуск 2 зубьев</text>
          <line x1="224" y1="36" x2="224" y2="128" stroke="#10b981" strokeDasharray="3 3" />
          <text x="224" y="142" fill="#6ee7b7" fontSize="9" textAnchor="middle">20-й зуб (Эталон)</text>
          <polyline points="18,120 262,120 264,90 325,90 327,120 390,120" fill="none" stroke="#fb7185" strokeWidth="2.5" />
          <line x1="262" y1="36" x2="262" y2="128" stroke="#fb7185" strokeDasharray="3 3" />
          <text x="290" y="142" fill="#fda4af" fontSize="9" fontWeight="700">23-й зуб (+10°)</text>
        </svg>
      );

    case 'catalyst':
      return (
        <svg viewBox="0 0 420 155" className="w-full h-auto rounded-xl bg-slate-950 border border-slate-800">
          <text x="14" y="20" fill="#94a3b8" fontSize="10" fontWeight="700">ДК1 (ДО КАТАЛИЗАТОРА) И ДК2 (ПОСЛЕ) · P0420</text>
          <path d="M22,62 Q40,34 58,62 T94,62 T130,62 T166,62 T202,62" fill="none" stroke="#38bdf8" strokeWidth="2.5" />
          <text x="24" y="34" fill="#38bdf8" fontSize="9" fontWeight="700">ДК1: 0.1–0.9 В (живая пила)</text>
          <line x1="22" y1="102" x2="200" y2="102" stroke="#10b981" strokeWidth="2.5" />
          <text x="22" y="138" fill="#6ee7b7" fontSize="9" fontWeight="700">Норма ДК2: ~0.70 В ровно</text>

          <path d="M228,110 Q246,80 264,110 T300,110 T336,110 T372,110" fill="none" stroke="#fb7185" strokeWidth="2.5" />
          <text x="228" y="80" fill="#fda4af" fontSize="9" fontWeight="800">Мёртвый ДК2: копирует ДК1!</text>
          <text x="228" y="138" fill="#fca5a5" fontSize="9">Нет буфера O2 → P0420</text>
        </svg>
      );

    case 'prepurchase':
      return (
        <svg viewBox="0 0 420 155" className="w-full h-auto rounded-xl bg-slate-950 border border-slate-800">
          <rect x="20" y="16" width="380" height="124" rx="10" fill="#0f172a" stroke="#334155" strokeWidth="2" />
          <text x="34" y="38" fill="#38bdf8" fontSize="11" fontWeight="800">OBD-II СКАНЕР · MODE $01 / READINESS</text>
          <text x="34" y="64" fill="#cbd5e1" fontSize="11" fontFamily="monospace">Напряжение АКБ / ген.: 14.2 В [OK]</text>
          <text x="34" y="86" fill="#cbd5e1" fontSize="11" fontFamily="monospace">Температура ОЖ: 91 °C [OK]</text>
          <rect x="30" y="96" width="360" height="32" rx="6" fill="#450a0a" stroke="#ef4444" />
          <text x="40" y="116" fill="#fca5a5" fontSize="11" fontWeight="800" fontFamily="monospace">DTC cleared: 4 км · CAT/EVAP: INCOMPLETE</text>
        </svg>
      );

    case 'voltdrop':
      return (
        <svg viewBox="0 0 420 155" className="w-full h-auto rounded-xl bg-slate-950 border border-slate-800">
          <text x="14" y="20" fill="#94a3b8" fontSize="10" fontWeight="700">ВОЛЬТМЕТР ПРИ ПРОКРУТКЕ СТАРТЕРА (220 А)</text>
          <rect x="24" y="45" width="76" height="58" rx="8" fill="#0f172a" stroke="#64748b" strokeWidth="2" />
          <text x="62" y="72" fill="#e2e8f0" fontSize="11" fontWeight="800" textAnchor="middle">АКБ 12.4В</text>
          <text x="62" y="90" fill="#94a3b8" fontSize="10" textAnchor="middle">- клемма</text>
          <rect x="296" y="45" width="96" height="58" rx="8" fill="#0f172a" stroke="#f59e0b" strokeWidth="2" />
          <text x="344" y="70" fill="#fcd34d" fontSize="11" fontWeight="800" textAnchor="middle">Стартер</text>
          <text x="344" y="88" fill="#cbd5e1" fontSize="10" textAnchor="middle">корпус ДВС</text>
          <line x1="100" y1="84" x2="296" y2="84" stroke="#ef4444" strokeWidth="3" strokeDasharray="6 3" />
          <rect x="148" y="42" width="104" height="30" rx="6" fill="#450a0a" stroke="#ef4444" strokeWidth="2" />
          <text x="200" y="61" fill="#fca5a5" fontSize="12" fontWeight="800" textAnchor="middle">ΔU = +3.90 В!</text>
          <text x="210" y="130" fill="#f87171" fontSize="10" fontWeight="700" textAnchor="middle">Измерение обратного участка, место дефекта не указано</text>
        </svg>
      );

    case 'cop':
      return (
        <svg viewBox="0 0 420 155" className="w-full h-auto rounded-xl bg-slate-950 border border-slate-800">
          <text x="14" y="20" fill="#94a3b8" fontSize="10" fontWeight="700">ВТОРИЧНАЯ ОСЦИЛЛОГРАММА КАТУШКИ COP</text>
          <line x1="20" y1="110" x2="400" y2="110" stroke="#334155" />
          {/* Good part */}
          <polyline points="20,110 45,110 45,126 95,126 97,32 103,82 152,88 158,104 164,95 170,108 176,102 184,110 205,110" fill="none" stroke="#10b981" strokeWidth="2" />
          <text x="115" y="142" fill="#6ee7b7" fontSize="9" fontWeight="700" textAnchor="middle">Эталон: есть волны затухания</text>
          {/* Faulty part */}
          <polyline points="225,110 250,110 250,126 296,126 298,38 304,82 355,88 358,110 400,110" fill="none" stroke="#fb7185" strokeWidth="2.5" />
          <circle cx="372" cy="108" r="14" fill="none" stroke="#f59e0b" strokeDasharray="3 2" />
          <text x="315" y="142" fill="#fda4af" fontSize="9" fontWeight="800" textAnchor="middle">Дефект: волн после горения 0!</text>
        </svg>
      );

    case 'syringes':
      return (
        <svg viewBox="0 0 420 155" className="w-full h-auto rounded-xl bg-slate-950 border border-slate-800">
          <text x="14" y="20" fill="#94a3b8" fontSize="10" fontWeight="700">ТЕСТ ОБРАТКИ COMMON RAIL ШПРИЦАМИ (20 СЕК ПРОКРУТКИ)</text>
          {[
            { x: 42, lbl: 'Ц1: 4мл', h: 12, col: '#10b981' },
            { x: 132, lbl: 'Ц2: 5мл', h: 14, col: '#10b981' },
            { x: 222, lbl: 'Ц3: 38мл!', h: 68, col: '#ef4444' },
            { x: 312, lbl: 'Ц4: 4мл', h: 12, col: '#10b981' },
          ].map((s) => (
            <g key={s.lbl}>
              <rect x={s.x} y="38" width="44" height="76" rx="4" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" />
              <rect x={s.x + 2} y={112 - s.h} width="40" height={s.h} rx="2" fill={s.col} />
              <text x={s.x + 22} y="136" fill={s.col === '#ef4444' ? '#fca5a5' : '#cbd5e1'} fontSize="10" fontWeight="800" textAnchor="middle">{s.lbl}</text>
            </g>
          ))}
        </svg>
      );

    case 'ac':
      return (
        <svg viewBox="0 0 420 155" className="w-full h-auto rounded-xl bg-slate-950 border border-slate-800">
          <text x="14" y="20" fill="#94a3b8" fontSize="10" fontWeight="700">МАНОМЕТРЫ A/C НА РАБОТАЮЩЕМ ДВС (+25 °C)</text>
          <circle cx="120" cy="84" r="44" fill="#0f172a" stroke="#38bdf8" strokeWidth="3" />
          <text x="120" y="66" fill="#7dd3fc" fontSize="10" fontWeight="800" textAnchor="middle">LP (Низкое)</text>
          <text x="120" y="92" fill="#f8fafc" fontSize="14" fontWeight="800" textAnchor="middle">0.2 бар</text>
          <text x="120" y="108" fill="#fca5a5" fontSize="9" fontWeight="700" textAnchor="middle">Ушло в вакуум!</text>

          <circle cx="300" cy="84" r="44" fill="#0f172a" stroke="#ef4444" strokeWidth="3" />
          <text x="300" y="66" fill="#fca5a5" fontSize="10" fontWeight="800" textAnchor="middle">HP (Высокое)</text>
          <text x="300" y="92" fill="#f8fafc" fontSize="14" fontWeight="800" textAnchor="middle">24 бар!</text>
          <text x="300" y="108" fill="#fcd34d" fontSize="9" fontWeight="700" textAnchor="middle">Зашкаливает!</text>
        </svg>
      );

    case 'pullup':
      return (
        <svg viewBox="0 0 420 155" className="w-full h-auto rounded-xl bg-slate-950 border border-slate-800">
          <text x="14" y="20" fill="#94a3b8" fontSize="10" fontWeight="700">ДЕЛИТЕЛЬ PULL-UP +5 В ДЛЯ ДТОЖ NTC (ФИШКА СНЯТА)</text>
          <rect x="24" y="42" width="170" height="86" rx="8" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
          <text x="109" y="62" fill="#7dd3fc" fontSize="10" fontWeight="800" textAnchor="middle">ВНУТРИ ЭБУ</text>
          <text x="58" y="88" fill="#facc15" fontSize="11" fontWeight="800">+5.0 В</text>
          <rect x="106" y="75" width="44" height="18" rx="3" fill="#1e293b" stroke="#94a3b8" />
          <text x="128" y="88" fill="#e2e8f0" fontSize="9" textAnchor="middle">R_pullup</text>
          <line x1="150" y1="84" x2="296" y2="84" stroke="#38bdf8" strokeWidth="2.5" />
          <circle cx="296" cy="84" r="5" fill="#10b981" />
          <text x="296" y="68" fill="#6ee7b7" fontSize="11" fontWeight="800" textAnchor="middle">Щуп: 5.00 В</text>
          <rect x="330" y="54" width="68" height="60" rx="6" fill="#1e293b" stroke="#64748b" strokeDasharray="4 3" />
          <text x="364" y="88" fill="#94a3b8" fontSize="10" textAnchor="middle">ДТОЖ снят</text>
        </svg>
      );

    case 'ground':
      return (
        <svg viewBox="0 0 420 155" className="w-full h-auto rounded-xl bg-slate-950 border border-slate-800">
          <text x="14" y="20" fill="#94a3b8" fontSize="10" fontWeight="700">ЗАДНИЙ ФОНАРЬ «ЁЛКА»: ОБЩАЯ МАССА</text>
          <rect x="26" y="44" width="120" height="84" rx="8" fill="#0f172a" stroke="#f59e0b" strokeWidth="2" />
          <text x="86" y="68" fill="#fcd34d" fontSize="10" fontWeight="800" textAnchor="middle">Лампа 21 Вт (Поворот)</text>
          <text x="86" y="92" fill="#7dd3fc" fontSize="10" fontWeight="800" textAnchor="middle">Лампа 5 Вт (Габарит)</text>
          <line x1="146" y1="84" x2="290" y2="84" stroke="#ef4444" strokeWidth="3" />
          <rect x="290" y="68" width="102" height="32" rx="6" fill="#450a0a" stroke="#ef4444" />
          <text x="341" y="88" fill="#fca5a5" fontSize="10" fontWeight="800" textAnchor="middle">Шпилька массы 4.2В!</text>
          <text x="218" y="74" fill="#fda4af" fontSize="9" fontWeight="700" textAnchor="middle">Ток лезет обратно через нити</text>
        </svg>
      );

    case 'abs':
      return (
        <svg viewBox="0 0 420 155" className="w-full h-auto rounded-xl bg-slate-950 border border-slate-800">
          <text x="14" y="20" fill="#94a3b8" fontSize="10" fontWeight="700">ТОКОВЫЙ СИГНАЛ АКТИВНОГО ДАТЧИКА ABS (DF11)</text>
          <line x1="28" y1="112" x2="392" y2="112" stroke="#334155" />
          <text x="30" y="106" fill="#94a3b8" fontSize="9">7 мА</text>
          <text x="30" y="54" fill="#6ee7b7" fontSize="9" fontWeight="800">14 мА</text>
          <polyline
            points="58,105 90,105 90,56 125,56 125,105 160,105 160,56 195,56 195,105 245,105"
            fill="none"
            stroke="#10b981"
            strokeWidth="2.5"
          />
          <line x1="255" y1="120" x2="390" y2="120" stroke="#ef4444" strokeWidth="2.5" />
          <text x="322" y="138" fill="#fca5a5" fontSize="9" fontWeight="800" textAnchor="middle">0 мА или плоская полка 7 мА</text>
        </svg>
      );

    case 'crimp':
      return (
        <svg viewBox="0 0 420 155" className="w-full h-auto rounded-xl bg-slate-950 border border-slate-800">
          <text x="14" y="20" fill="#94a3b8" fontSize="10" fontWeight="700">СРАВНЕНИЕ РЕМОНТА ПРОВОДКИ В ПОРОГЕ / ПОД КАПОТОМ</text>
          <rect x="20" y="42" width="118" height="86" rx="8" fill="#0f172a" stroke="#ef4444" strokeWidth="1.5" />
          <text x="79" y="70" fill="#fca5a5" fontSize="10" fontWeight="800" textAnchor="middle">1. Скрутка + ПВХ</text>
          <text x="79" y="92" fill="#94a3b8" fontSize="9" textAnchor="middle">Влага затекла, медь</text>
          <text x="79" y="106" fill="#94a3b8" fontSize="9" textAnchor="middle">превратилась в порошок</text>

          <rect x="151" y="42" width="118" height="86" rx="8" fill="#064e3b" stroke="#10b981" strokeWidth="2" />
          <text x="210" y="70" fill="#6ee7b7" fontSize="10" fontWeight="800" textAnchor="middle">2. Обжим гильзой</text>
          <text x="210" y="92" fill="#a7f3d0" fontSize="9" textAnchor="middle">+ клеевая термоусадка</text>
          <text x="210" y="106" fill="#a7f3d0" fontSize="9" textAnchor="middle">герметично и гибко</text>

          <rect x="282" y="42" width="118" height="86" rx="8" fill="#0f172a" stroke="#f59e0b" strokeWidth="1.5" />
          <text x="341" y="70" fill="#fcd34d" fontSize="10" fontWeight="800" textAnchor="middle">3. Кислотный флюс</text>
          <text x="341" y="92" fill="#94a3b8" fontSize="9" textAnchor="middle">Съедает жилу за</text>
          <text x="341" y="106" fill="#94a3b8" fontSize="9" textAnchor="middle">3–6 месяцев после</text>
        </svg>
      );

    case 'turbo':
      return (
        <svg viewBox="0 0 420 155" className="w-full h-auto rounded-xl bg-slate-950 border border-slate-800">
          <text x="14" y="20" fill="#94a3b8" fontSize="10" fontWeight="700">ЛОГ НАДДУВА: ЗАДАННОЕ (TARGET) VS РЕАЛЬНОЕ (ACTUAL)</text>
          <polyline points="28,118 90,118 150,64 280,64 360,64" fill="none" stroke="#38bdf8" strokeWidth="2.5" strokeDasharray="5 3" />
          <text x="280" y="54" fill="#7dd3fc" fontSize="9" fontWeight="700">Target Boost: 2.20 бар</text>
          <polyline points="28,118 90,118 145,42 205,36 245,40 245,96 360,96" fill="none" stroke="#ef4444" strokeWidth="2.5" />
          <text x="175" y="28" fill="#fca5a5" fontSize="9" fontWeight="800">Actual: 2.65 бар (передув → отсечка!)</text>
          <text x="305" y="116" fill="#f59e0b" fontSize="9" fontWeight="700">Упало в Limp Mode</text>
        </svg>
      );

    case 'motor_ripple':
      return (
        <svg viewBox="0 0 420 155" className="w-full h-auto rounded-xl bg-slate-950 border border-slate-800">
          <text x="14" y="20" fill="#94a3b8" fontSize="10" fontWeight="700">ТОКОВЫЕ КЛЕЩИ DC · ПУЛЬСАЦИИ ТОКА БЕНЗОНАСОСА (8 ЛАМЕЛЕЙ)</text>
          <line x1="18" y1="74" x2="402" y2="74" stroke="#334155" strokeDasharray="4,4" />
          <text x="18" y="42" fill="#64748b" fontSize="9">8 А</text>
          <text x="18" y="70" fill="#64748b" fontSize="9">5 А</text>
          <text x="18" y="120" fill="#64748b" fontSize="9">0 А</text>
          <path
            d="M 42 74 Q 52 50, 62 74 Q 72 50, 82 74 Q 92 50, 102 74 Q 112 50, 122 74 L 128 118 L 136 118 L 142 74 Q 152 50, 162 74 Q 172 50, 182 74 Q 192 50, 202 74 Q 212 50, 222 74 Q 232 50, 242 74 Q 252 50, 262 74 Q 272 50, 282 74 L 288 118 L 296 118 L 302 74 Q 312 50, 322 74 Q 332 50, 342 74 Q 352 50, 362 74 Q 372 50, 382 74"
            fill="none"
            stroke="#f59e0b"
            strokeWidth="2.5"
          />
          <circle cx="132" cy="118" r="5" fill="#ef4444" />
          <circle cx="292" cy="118" r="5" fill="#ef4444" />
          <line x1="132" y1="132" x2="292" y2="132" stroke="#38bdf8" strokeWidth="1.5" />
          <text x="212" y="145" fill="#38bdf8" fontSize="9" fontWeight="700" textAnchor="middle">ровно каждые 8 горбов (1 оборот = 10 мс)</text>
        </svg>
      );

    case 'bldc_phases':
      return (
        <svg viewBox="0 0 420 155" className="w-full h-auto rounded-xl bg-slate-950 border border-slate-800">
          <text x="14" y="20" fill="#94a3b8" fontSize="10" fontWeight="700">ПРОЗВОНКА 3-ФАЗНОГО BLDC (U, V, W) И ИЗОЛЯЦИИ</text>
          {[
            { x: 18, k: 'U — V', v: '0.42 Ом', col: '#10b981', txt: '#6ee7b7' },
            { x: 118, k: 'V — W', v: '0.41 Ом', col: '#10b981', txt: '#6ee7b7' },
            { x: 218, k: 'U — W', v: '0.42 Ом', col: '#10b981', txt: '#6ee7b7' },
            { x: 318, k: 'U → Корпус', v: '12 Ом!', col: '#ef4444', txt: '#fca5a5' },
          ].map((b) => (
            <g key={b.k}>
              <rect x={b.x} y="44" width="84" height="66" rx="8" fill="#0f172a" stroke={b.col} strokeWidth="2" />
              <text x={b.x + 42} y="68" fill="#cbd5e1" fontSize="10" fontWeight="700" textAnchor="middle">{b.k}</text>
              <text x={b.x + 42} y="92" fill={b.txt} fontSize="12" fontWeight="800" textAnchor="middle">{b.v}</text>
            </g>
          ))}
          <text x="210" y="136" fill="#fbbf24" fontSize="10" fontWeight="700" textAnchor="middle">Норма изоляции на корпус: &gt; 10 МОм · разброс фаз: &lt; 5%</text>
        </svg>
      );
  }
};

export const VISUAL_CHALLENGES: VisualChallenge[] = [
  {
    id: 'v1-relay-split',
    modules: ['01', '25', '39', '27'],
    title: 'Половинное деление: вентилятор молчит',
    prompt: 'В учебной последовательной ветви условия источника, команды и опоры подтверждены. Где разделить цепь, если ищем один обрыв между АКБ, F2, K2 и вентилятором?',
    kind: 'relay',
    options: [
      {
        id: 'bat',
        label: 'A: Клемма АКБ (+)',
        sub: 'Самое начало',
        isCorrect: false,
        feedback: 'Источник уже подтверждён в условиях задачи. Этот замер не разделяет оставшийся интервал.',
      },
      {
        id: 'fuse',
        label: 'B: Вход F2 (30А)',
        sub: 'Первая четверть',
        isCorrect: false,
        feedback: 'Логично, только если нет схемы реле — но вы по-прежнему оставите 75% цепи впереди непроверенной.',
      },
      {
        id: 'k87',
        label: 'C: Контакт 87 реле K2',
        sub: 'Ровно середина цепи',
        isCorrect: true,
        feedback: 'В заданной топологии середина уменьшает область поиска. Напряжение без достаточной нагрузки не доказывает исправность контактов или реле; сравните падения в рабочем режиме.',
      },
      {
        id: 'motor',
        label: 'D: Щётки мотора',
        sub: 'Самый конец',
        isCorrect: false,
        feedback: 'Если там 0 В, вы всё равно не знаете: сгорел пред, не сработало реле, сгнил провод или нет массы на самом реле.',
      },
    ],
  },
  {
    id: 'v2-mv-leak',
    modules: ['05', '25', '15', '14'],
    title: 'Утечка тока по милливольтам (АКБ подключена)',
    prompt: 'Машина «спит» 30 минут. Кликни предохранитель, через который утекает ~420 мА, не вынимая ни одного преда:',
    kind: 'fuses',
    options: [
      {
        id: 'f1',
        label: 'F1 ЭБУ (30A)',
        sub: 'ΔU = 0.02 мВ',
        isCorrect: false,
        feedback: '0.02 мВ на шунте 30 А — это штатный микроток памяти ЭБУ (~10–15 мА). Машина спокойно проспит месяц.',
      },
      {
        id: 'f2',
        label: 'F2 Свет (15A)',
        sub: 'ΔU = 0.00 мВ',
        isCorrect: false,
        feedback: '0.00 мВ означает полный ноль тока — потребители на этой ветви обесточены.',
      },
      {
        id: 'f3',
        label: 'F3 Муфта A/C',
        sub: 'ΔU = 0.01 мВ',
        isCorrect: false,
        feedback: 'Следовое значение в пределах погрешности щупов мультиметра — утечки здесь нет.',
      },
      {
        id: 'f4',
        label: 'F4 BCM / Салон (15A)',
        sub: 'ΔU = 2.31 мВ',
        isCorrect: true,
        feedback: 'В точку! По таблице шунтов Mini 15A падение 2.31 мВ ≈ 420 мА. Там зависла подсветка бардачка, нештатный GPS или не уснул блок.',
      },
    ],
  },
  {
    id: 'v3-stft-vac',
    modules: ['23', '28'],
    title: 'Подсос воздуха (ВКГ / впуск) на Live Data',
    prompt: 'Какой снимок коррекций STFT+LTFT указывает именно на ПОДСОС воздуха после ДМРВ (например, рваная мембрана ВКГ)?',
    kind: 'trims',
    options: [
      {
        id: 'a',
        label: 'Вариант A: ХХ +24% | 3000 об +3%',
        sub: 'Бедная на ХХ, норма на оборотах',
        isCorrect: true,
        feedback: 'Идеально! На холостом ходу разрежение максимально и неучтённый воздух сильно беднит смесь (+24%). На 3000 об/мин поток через дроссель огромный и утечка тонет (+3%).',
      },
      {
        id: 'b',
        label: 'Вариант B: ХХ +2% | 3000 об +23%',
        sub: 'Бедная под нагрузкой',
        isCorrect: false,
        feedback: 'Наоборот: такой график даёт умирающий бензонасос, забитый фильтр или занижающий MAF — на ХХ топлива хватает, а на оборотах рампе не хватает литража.',
      },
      {
        id: 'c',
        label: 'Вариант C: ХХ -18% | 3000 об -16%',
        sub: 'Богатая во всех режимах',
        isCorrect: false,
        feedback: 'Это богатая смесь (P0172): залипающий клапан EVAP, текущая форсунка, завышенное давление топлива или врущий в «мороз» ДТОЖ.',
      },
    ],
  },
  {
    id: 'v4-can-short',
    modules: ['21', '25', '35'],
    title: 'Осциллограмма CAN-шины: найди КЗ CAN-H на массу',
    prompt: 'Кликни карточку осциллограммы, где CAN-High замкнут на массу (0 В):',
    kind: 'can',
    options: [
      {
        id: 'ok',
        label: '1) CAN-H: 2.5↔3.5В · CAN-L: 2.5↔1.5В',
        sub: 'Зеркальная симметрия',
        isCorrect: false,
        feedback: 'Это абсолютно исправная высокоскоростная шина High-Speed CAN — дифференциальные импульсы симметрично расходятся от 2.5 В.',
      },
      {
        id: 'short',
        label: '2) CAN-H: 0.02 В · CAN-L: 0.10 В',
        sub: 'Линия притянута к 0 В',
        isCorrect: true,
        feedback: 'Верно! Провод CAN-High сидит на кузове (0 В), дифференциальная разница обнулилась, блоки теряют связь и сыпят ошибки U0xxx.',
      },
      {
        id: 'plus',
        label: '3) Питание 12.6 В на обоих проводах',
        sub: 'КЗ на +12 В',
        isCorrect: false,
        feedback: 'Такая картина возникает при попадании перетёртого жгута CAN на силовой +12 В или при пробое приёмопередатчика в одном из ЭБУ на плюс.',
      },
    ],
  },
  {
    id: 'v5-timing-p0016',
    modules: ['29', '14'],
    title: 'Скрипт ДПКВ + ДПРВ: растянутая цепь ГРМ',
    prompt: 'На эталоне фронт ДПРВ совпадает с 20-м зубом ДПКВ. Кликни дефект, где цепь растянута на +10° (P0016):',
    kind: 'timing',
    options: [
      {
        id: 'norm',
        label: 'Эталон: фронт ДПРВ точно на 20-м зубе',
        sub: 'Сдвиг 0°',
        isCorrect: false,
        feedback: 'Здесь фазы выставлены по меткам: угол синхронизации эталонный, P0016 не возникнет.',
      },
      {
        id: 'late',
        label: 'Запоздание: фронт ДПРВ ушёл на 23-й зуб (+10°)',
        sub: 'Вытянута цепь → P0016',
        isCorrect: true,
        feedback: 'Верно! Вытянутая цепь запаздывает распредвал по вращению коленвала — импульс ДПРВ сдвигается вправо (к большим зубьям).',
      },
      {
        id: 'early',
        label: 'Опережение: фронт на 16-м зубе (-10°)',
        sub: 'Ранний впуск',
        isCorrect: false,
        feedback: 'Растяжение цепи физически НЕ может сделать вал раньше! Опережение на 1–2 зуба — ошибка моториста при сборке ГРМ или заклинивший в раннем угле фазорегулятор.',
      },
    ],
  },
  {
    id: 'v6-p0420',
    modules: ['30'],
    title: 'Графики ДК1 и ДК2: мёртвый катализатор (P0420)',
    prompt: 'Кликни график, который доказывает, что катализатор потерял кислородную ёмкость:',
    kind: 'catalyst',
    options: [
      {
        id: 'healthy',
        label: 'ДК1: синус 0.1–0.9В · ДК2: ровная линия 0.70В',
        sub: 'Кислород запасается',
        isCorrect: false,
        feedback: 'Это эталон живого катализатора: весь лишний кислород догорает внутри сотового блока, поэтому после него на ДК2 штиль около 0.70 В.',
      },
      {
        id: 'dead',
        label: 'ДК1: синус 0.1–0.9В · ДК2: копирует синус 0.1–0.85В',
        sub: 'Сквозной пролёт O2',
        isCorrect: true,
        feedback: 'Точно! Как только ДК2 начинает повторять колебания ДК1 без сглаживания — соты осыпались или выгорели (P0420).',
      },
      {
        id: 'lean',
        label: 'ДК1 и ДК2 оба лежат в 0.05 В',
        sub: 'Обе зоны в бедной смеси',
        isCorrect: false,
        feedback: 'Это не смерть катализатора, а постоянная бедная смесь (сильный подсос, дырявый выпуск до ДК2 или нехватка топлива).',
      },
    ],
  },
  {
    id: 'v7-prepurchase',
    modules: ['35', '37'],
    title: 'Осмотр авто перед покупкой: следы перекупов',
    prompt: 'Кликни параметр сканера, который прямо выдаёт сброс ошибок прямо перед вашим приездом:',
    kind: 'prepurchase',
    options: [
      {
        id: 'bat',
        label: 'Напряжение генератора: 14.2 В',
        sub: 'Заряд в норме',
        isCorrect: false,
        feedback: 'Это штатная работа генератора под нагрузкой — никаких признаков обмана здесь нет.',
      },
      {
        id: 'dtc',
        label: 'DTC cleared: 4 км · Readiness: Incomplete',
        sub: 'Свежий сброс памяти!',
        isCorrect: true,
        feedback: 'В точку! Ошибки стёрли 4 км назад, а экологические мониторы ещё не успели завершиться (или в прошивке затёрты маски DTC).',
      },
      {
        id: 'temp',
        label: 'Температура ОЖ: 91 °C · АКБ в покое: 12.6 В',
        sub: 'Рабочий прогрев',
        isCorrect: false,
        feedback: 'Нормальный прогретый мотор и заряженный аккумулятор.',
      },
    ],
  },
  {
    id: 'v8-voltdrop',
    modules: ['01', '05', '15'],
    title: 'Стартер еле крутит: где прячется падение напряжения?',
    prompt: 'В условной модели при одном режиме: АКБ 12,4 В, между выводами стартера 8,4 В, на обратном участке 3,9 В, ток 220 А. Какой участок исследовать первым?',
    kind: 'voltdrop',
    options: [
      {
        id: 'bat',
        label: 'Сразу заменить АКБ',
        sub: 'Батарея под подозрением',
        isCorrect: false,
        feedback: 'Сначала учитывать 3,9 В на обратном участке. Состояние батареи требует отдельной проверки; необходимость замены не доказана.',
      },
      {
        id: 'plus',
        label: 'Тянуть новый силовой плюс к стартеру',
        sub: 'Долгая прокладка кабеля',
        isCorrect: false,
        feedback: 'В модели положительная ветвь теряет 12,4−8,4−3,9=0,1 В. Это не подтверждает универсальную норму, но основная потеря находится на обратном пути.',
      },
      {
        id: 'gnd',
        label: 'Локализовать потерю обратного участка (3,9 В)',
        sub: 'Почти 4 вольта в тепле!',
        isCorrect: true,
        feedback: 'Верно. Измеренная потеря 3,9 В при 220 А соответствует 858 Вт на всём обратном участке в заданном режиме. Конкретное соединение ещё нужно локализовать.',
      },
    ],
  },
  {
    id: 'v9-cop-decay',
    modules: ['22', '29'],
    title: 'Осциллограмма катушки зажигания (COP)',
    prompt: 'На осциллограмме пробой 12 кВ есть, полка горения ровная, но ПОСЛЕ полки полностью исчезли затухающие колебания. Что сгорело?',
    kind: 'cop',
    options: [
      {
        id: 'plug',
        label: 'Пробита свеча / увеличен зазор',
        sub: 'Высокое пробивное',
        isCorrect: false,
        feedback: 'При увеличенном зазоре взлетает пик пробоя и укорачивается время горения, но остаточная энергия всё равно даст затухающие колебания.',
      },
      {
        id: 'shorted',
        label: 'Межвитковое замыкание первички/вторички катушки',
        sub: 'Нет остаточной энергии!',
        isCorrect: true,
        feedback: 'Точно! Затухающие волны в конце — признак целого колебательного контура катушки. Если их нет (плоский спад) — катушка замкнута внутри и под замену.',
      },
      {
        id: 'lean',
        label: 'Бедная смесь в цилиндре',
        sub: 'Турбулентность горения',
        isCorrect: false,
        feedback: 'Бедная смесь делает полку горения «заборчиком» и высоко задранной к концу, но колебания после закрытия искры остаются.',
      },
    ],
  },
  {
    id: 'v10-cr-leakback',
    modules: ['23', '36'],
    title: 'Common Rail: долгий запуск на горячую (4 шприца)',
    prompt: 'Подключили 4 шприца на обратку форсунок на 20 секунд прокрутки. Почему мотор НЕ заводится вообще, хотя остальные 3 форсунки в норме?',
    kind: 'syringes',
    options: [
      {
        id: 'air',
        label: 'Завоздушена подача перед ТНВД',
        sub: 'Нет солярки в насосе',
        isCorrect: false,
        feedback: 'При пустом контуре низкого давления в шприцах всех 4 форсунок было бы сухо, а не 38 мл в третьей!',
      },
      {
        id: 'inj3',
        label: 'Форсунка Ц3 (38 мл) сбрасывает давление всей рампы ниже 250 бар',
        sub: 'Общая магистраль (Common)',
        isCorrect: true,
        feedback: 'Точно! Рампа общая на все цилиндры: один сливающий клапан в форсунке Ц3 не даёт набрать пусковые 200–250 бар, и ЭБУ запрещает импульсы всем.',
      },
      {
        id: 'glow',
        label: 'Сгорели свечи накала',
        sub: 'Холодный пуск',
        isCorrect: false,
        feedback: 'На горячем моторе свечи не нужны для запуска, да и на гидроутечку 38 мл в обратку они никак не влияют.',
      },
    ],
  },
  {
    id: 'v11-ac-ice',
    modules: ['09'],
    title: 'Манометры кондиционера A/C: LP = 0.2 бар, HP = 24 бар',
    prompt: 'Компрессор молотит, трубка до ТРВ раскалённая, а в салоне тепло. Что показывает такое сочетание манометров?',
    kind: 'ac',
    options: [
      {
        id: 'empty',
        label: 'Мало фреона (утечка в системе)',
        sub: 'Недозаправка',
        isCorrect: false,
        feedback: 'При нехватке фреона ПАДАЮТ оба давления: и низкое LP, и высокое HP (например LP 0.8 / HP 7 бар). Здесь же высокое зашкаливает на 24 бар!',
      },
      {
        id: 'blocked',
        label: 'Засор ТРВ / осушителя (непроходимость на границе высокого и низкого)',
        sub: 'Вакуум до компрессора, затык после',
        isCorrect: true,
        feedback: 'В точку! Компрессор выкачивает весь хладагент из низкого контура (LP падает к 0.2 бар) и упирает его в забитый ТРВ/осушитель (HP взлетает к 24 бар).',
      },
      {
        id: 'fan',
        label: 'Не включился вентилятор радиатора A/C',
        sub: 'Перегрев конденсатора',
        isCorrect: false,
        feedback: 'При отказе вентилятора высокое HP действительно лезет вверх, но низкое LP при этом тоже ПОВЫШЕНО (3–4 бар), а не падает в вакуум.',
      },
    ],
  },
  {
    id: 'v12-pullup',
    modules: ['01', '21', '02'],
    title: 'Диагностика ДТОЖ по схеме Pull-Up (+5 В)',
    prompt: 'В условной схеме Pull-Up открыт нижний путь, вольтметр показывает 5,00 В. Что можно заключить при встрече с похожим показанием в реальной машине?',
    kind: 'pullup',
    options: [
      {
        id: 'short',
        label: 'Сигнальный провод замкнут на массу',
        sub: 'Пробита изоляция',
        isCorrect: false,
        feedback: 'В идеальной заданной топологии нулевое нижнее сопротивление даёт около 0 В, но у реальной цепи возможны другие причины и схемы.',
      },
      {
        id: 'wire_ok',
        label: 'Показание совместимо с подтяжкой; причину ещё нужно доказать',
        sub: 'Нужны дополнительные факты',
        isCorrect: true,
        feedback: 'Верно: в заданной схеме это нормальное напряжение открытого входа. Для реального диагноза нужны точная топология, опора, масса и предусмотренная проверка; не замыкать контакты.',
      },
      {
        id: 'ecu_dead',
        label: 'Сгорел стабилизатор 5 В в ЭБУ',
        sub: 'Нет опорного питания',
        isCorrect: false,
        feedback: 'Одно измерение не доказывает поломку стабилизатора: результат обрыва зависит от топологии и состояния.',
      },
    ],
  },
  {
    id: 'v13-tail-ground',
    modules: ['06', '07'],
    title: 'Задний фонарь работает «светомузыкой»',
    prompt: 'Включили правый поворотник + габариты — габарит тускло мигает в противофазе со стопом. В чём виноват общий провод фонаря?',
    kind: 'ground',
    options: [
      {
        id: 'bcm',
        label: 'Сгорел драйвер габаритов в блоке BCM',
        sub: 'Пробой ключей блока',
        isCorrect: false,
        feedback: 'Драйверы габарита и поворотника физически независимы. Единственная точка, где сходятся все лампы фонаря — общий пин массы!',
      },
      {
        id: 'ground',
        label: 'Подгорел пин общей массы в фишке фонаря или болт на крыле',
        sub: 'Ток пошёл обратно через соседние нити',
        isCorrect: true,
        feedback: 'Абсолютно верно! Не найдя выхода на кузов через гнилую массу, ток 21 Вт поворотника «проталкивается» обратно через нити габарита/стопа в цепь других ламп.',
      },
      {
        id: 'fuse',
        label: 'Подгорел предохранитель поворотников',
        sub: 'Потеря по плюсу',
        isCorrect: false,
        feedback: 'Предохранитель поворотников никак не влияет на цепь габаритов, и при плохом преде мигание просто станет тусклым без перетекания на другие лампы.',
      },
    ],
  },
  {
    id: 'v14-abs-active',
    modules: ['32', '18'],
    title: 'Осциллограмма токового датчика ABS (7 мА / 14 мА)',
    prompt: 'Переднее левое колесо даёт ошибку по датчику скорости. При прокрутке ступицы на сигнальном проводе ровная линия 7 мА без скачков к 14 мА. Что это?',
    kind: 'abs',
    options: [
      {
        id: 'open',
        label: 'Полный обрыв провода по дороге к блоку ABS',
        sub: 'Разрыв цепи',
        isCorrect: false,
        feedback: 'При физическом обрыве провода ток в цепи равен 0 мА! А наличие ровно 7 мА значит, что сам датчик запитан и провод цел.',
      },
      {
        id: 'ring',
        label: 'Датчик цел (7 мА есть), но нет считывания с магнитного кольца/зазора',
        sub: 'Грязь, рваное кольцо или огромный зазор',
        isCorrect: true,
        feedback: 'Точно! 7 мА — дежурный ток живого датчика Холла. Нет импульсов 14 мА — значит мимо него не проходят полюса магнитной мишени (сгнило кольцо или поставили подшипник наоборот).',
      },
      {
        id: 'short_gnd',
        label: 'Замыкание провода на массу',
        sub: 'Уход тока',
        isCorrect: false,
        feedback: 'При КЗ сигнального провода на массу ток резко подскакивает выше порога (> 20–30 мА) и блок ABS отключает питание ветви по токовой ошибке.',
      },
    ],
  },
  {
    id: 'v15-crimp-fail',
    modules: ['03', '04'],
    title: 'Ремонт сгнившего жгута в пороге',
    prompt: 'Для данного вымышленного ремонтируемого жгута производитель разрешил подходящий герметичный обжимной соединитель с клеевой трубкой. Какой вариант соответствует этому заданию?',
    kind: 'crimp',
    options: [
      {
        id: 'twist',
        label: '1. Плотная скрутка + синяя ПВХ-изолента',
        sub: 'Быстрый колхоз',
        isCorrect: false,
        feedback: 'Этот вариант не соответствует указанному допуску и не подтверждает требуемую влагозащиту и ресурс.',
      },
      {
        id: 'crimp',
        label: '2. Обжим неизолированной гильзой + клеевая термоусадка',
        sub: 'По заданному допуску',
        isCorrect: true,
        feedback: 'В рамках задания это предусмотренный способ. Состояние проверяется по технологии монтажа, удержанию и электрическим свойствам; герметичность и ресурс не гарантируются одной операцией.',
      },
      {
        id: 'acid',
        label: '3. Пайка с кислотным флюсом без отмывки',
        sub: 'Удобно лудить окислы',
        isCorrect: false,
        feedback: 'Не соответствует заданной технологии; агрессивные остатки могут вызывать коррозию, срок отказа заранее неизвестен.',
      },
    ],
  },
  {
    id: 'v16-turbo-vnt',
    modules: ['28', '31'],
    title: 'График передува турбины (Target vs Actual Boost)',
    prompt: 'При разгоне «в пол» реальный наддув взлетает до 2.65 бар при норме 2.20 бар, затем мотор резко тупеет (Limp Mode). Причина?',
    kind: 'turbo',
    options: [
      {
        id: 'hole',
        label: 'Лопнул патрубок интеркулера после турбины',
        sub: 'Дыра на впуске',
        isCorrect: false,
        feedback: 'При дырявом пайпе реальное давление НИЖЕ заданного (недодув P0299), сопровождается чёрным дымом и шипением. Здесь же передув 2.65 бар!',
      },
      {
        id: 'vnt',
        label: 'Заклинили лопатки геометрии VNT в «закрытом» положении или клапан N75',
        sub: 'Турбина не может сбросить давление',
        isCorrect: true,
        feedback: 'В точку! Закисшая от сажи геометрия (или порванный вакуум/клапан N75) оставляет лопатки на максимальную раскрутку — срабатывает защита по передуву (P0234).',
      },
      {
        id: 'filter',
        label: 'Забит воздушный фильтр до турбины',
        sub: 'Нехватка входа',
        isCorrect: false,
        feedback: 'Забитый воздушный фильтр душит компрессор и снижает реальный наддув на высоких оборотах, передув он вызвать не может.',
      },
    ],
  },
  {
    id: 'v17-motor-ripple',
    modules: ['08', '07', '09', '21'],
    title: 'Осциллограмма тока бензонасоса (Current Ripple)',
    prompt: 'Машина иногда глохнет и не заводится, пока не стукнешь по баку. На графике тока — чёткий провал до 0 А ровно на каждом 8-м горбе. Диагноз?',
    kind: 'motor_ripple',
    options: [
      {
        id: 'filter',
        label: 'Забитый топливный фильтр / сетка в баке',
        sub: 'Механическое сопротивление',
        isCorrect: false,
        feedback: 'Забитый фильтр даёт общий сдвиг графика ВВЕРХ (например, 9–11 А вместо 5.8 А) при ровных горбах без провалов до 0 А.',
      },
      {
        id: 'bar',
        label: 'Выгоревшая ламель коллектора или обрыв 1 секции якоря',
        sub: 'Мёртвая точка на каждом обороте',
        isCorrect: true,
        feedback: 'Точно! 8 горбов = 8 ламелей коллектора. Один глубокий провал за оборот означает обрыв/прогар одной ламели — насос «встанет» именно на ней.',
      },
      {
        id: 'short_turn',
        label: 'Межвитковое КЗ в одной секции обмотки',
        sub: 'Замыкание витков',
        isCorrect: false,
        feedback: 'Межвитковое КЗ даёт резкий всплеск тока ВВЕРХ раз за оборот (падает сопротивление секции и противо-ЭДС), а не провал до 0 А.',
      },
    ],
  },
  {
    id: 'v18-bldc-phases',
    modules: ['08', '32', '18'],
    title: 'Ловушка прозвонки 3-фазного BLDC-мотора',
    prompt: 'Все три фазы звонятся почти идеально (0.42 / 0.41 / 0.42 Ом), но между фазой U и корпусом прибор показал 12 Ом. Можно ли ставить мотор?',
    kind: 'bldc_phases',
    options: [
      {
        id: 'ok',
        label: 'Да, баланс фаз отличный (разброс меньше 5%)',
        sub: 'Смело ставим на авто',
        isCorrect: false,
        feedback: 'Опаснейшая ошибка! Даже идеальное равенство между U–V–W не спасает, если провод обмотки лёг на корпус — инвертор уйдёт в защиту или сгорит.',
      },
      {
        id: 'ground',
        label: 'Нет — пробой изоляции обмотки на корпус',
        sub: 'Вместо > 10 МОм всего 12 Ом',
        isCorrect: true,
        feedback: 'В точку! Изоляция фаз относительно корпуса обязана быть > 10 МОм (для EV — ещё выше). 12 Ом на массу — гарантированный приговор мотору.',
      },
      {
        id: 'open',
        label: 'Оборвана фаза W',
        sub: 'Разрыв обмотки',
        isCorrect: false,
        feedback: 'При обрыве фазы W пары V–W и U–W показали бы бесконечность (OL). Здесь все пары между собой целы.',
      },
    ],
  },
];

interface VisualQuizChallengesProps {
  moduleId: string;
}

export const VisualQuizChallenges: React.FC<VisualQuizChallengesProps> = ({ moduleId }) => {
  const { state, completeMission } = useProgress();
  const [picked, setPicked] = useState<Record<string, string>>({});

  const ordered = useMemo(() => {
    const matching = VISUAL_CHALLENGES.filter((c) => c.modules.includes(moduleId));
    const rest = VISUAL_CHALLENGES.filter((c) => !c.modules.includes(moduleId));
    return [...matching, ...rest];
  }, [moduleId]);

  const solvedCount = useMemo(
    () =>
      VISUAL_CHALLENGES.filter((c) =>
        state.completedMissions.includes(`visual-quiz-${c.id}`)
      ).length,
    [state.completedMissions]
  );

  const handlePick = (challenge: VisualChallenge, option: HotspotOption) => {
    setPicked((prev) => ({ ...prev, [challenge.id]: option.id }));
    if (option.isCorrect) {
      completeMission(`visual-quiz-${challenge.id}`, 25);
    }
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-sky-500/10 border border-sky-500/30 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
        <div className="flex items-center gap-3">
          <MousePointerClick className="w-5 h-5 text-sky-500 shrink-0" />
          <span>
            <strong>Режим «Ткни в дефект»:</strong> разбери инфографику и выбери точный диагноз. Ошибочный клик покажет,{' '}
            <em>какая реальная поломка</em> дала бы такую картину (+25 XP за верный).
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-extrabold shrink-0">
          <Sparkles className="w-3.5 h-3.5" />
          Решено {solvedCount} / {VISUAL_CHALLENGES.length}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5">
        {ordered.map((ch) => {
          const chosenId = picked[ch.id];
          const chosenOpt = ch.options.find((o) => o.id === chosenId);
          const solved = state.completedMissions.includes(`visual-quiz-${ch.id}`);
          const matchesThisModule = ch.modules.includes(moduleId);

          return (
            <div
              key={ch.id}
              className={`bg-white dark:bg-slate-900 border rounded-2xl p-5 space-y-4 ${
                chosenOpt?.isCorrect
                  ? 'border-emerald-500/60'
                  : chosenOpt
                    ? 'border-rose-500/60'
                    : matchesThisModule
                      ? 'border-sky-500/50'
                      : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {matchesThisModule && (
                    <span className="px-2 py-0.5 rounded-md bg-sky-500/15 text-sky-500 text-[11px] font-extrabold uppercase">
                      К модулю {moduleId}
                    </span>
                  )}
                  <h3 className="text-sm sm:text-base font-extrabold">{ch.title}</h3>
                </div>
                {solved && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-500 text-xs font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    +25 XP
                  </span>
                )}
              </div>

              <ChallengeVisualSvg kind={ch.kind} />

              <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300">
                {ch.prompt}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {ch.options.map((opt) => {
                  const isPicked = chosenId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handlePick(ch, opt)}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        isPicked
                          ? opt.isCorrect
                            ? 'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                            : 'bg-rose-500/15 border-rose-500 text-rose-700 dark:text-rose-300'
                          : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-sky-500'
                      }`}
                    >
                      <div className="text-xs font-extrabold">{opt.label}</div>
                      {opt.sub && (
                        <div className="text-[12px] font-mono opacity-80 mt-0.5">{opt.sub}</div>
                      )}
                    </button>
                  );
                })}
              </div>

              {chosenOpt && (
                <div
                  className={`p-3.5 rounded-xl text-xs sm:text-sm border flex items-start gap-2.5 ${
                    chosenOpt.isCorrect
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-200'
                      : 'bg-rose-500/10 border-rose-500/30 text-rose-800 dark:text-rose-200'
                  }`}
                >
                  {chosenOpt.isCorrect ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-500" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                  )}
                  <div>
                    <strong className="mr-1">
                      {chosenOpt.isCorrect
                        ? 'Верный диагноз!'
                        : 'Разбор этой ловушки:'}
                    </strong>
                    {chosenOpt.feedback}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
