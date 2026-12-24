import React from 'react';
import type { RestorationArtworkId } from '../types';

interface Props {
  artworkId: RestorationArtworkId;
  cleanPct: number;
  powered: boolean;
}

export const RestorationArtwork: React.FC<Props> = ({ artworkId, cleanPct, powered }) => {
  const shiny = cleanPct >= 88;
  const copper = shiny ? '#f59e0b' : '#b45309';
  const steel = shiny ? '#e2e8f0' : '#94a3b8';

  switch (artworkId) {
    case 'ground-strap':
      return (
        <svg viewBox="0 0 720 340" className="w-full h-full block select-none">
          <defs>
            <linearGradient id="bg-gs" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#1e293b" />
            </linearGradient>
            <linearGradient id="braid-gs" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={copper} />
              <stop offset="50%" stopColor={shiny ? '#fde68a' : '#d97706'} />
              <stop offset="100%" stopColor={copper} />
            </linearGradient>
          </defs>
          <rect width="720" height="340" fill="url(#bg-gs)" />
          {/* Car rail left & engine block right */}
          <rect x="28" y="70" width="150" height="200" rx="14" fill="#334155" stroke="#475569" strokeWidth="3" />
          <text x="103" y="106" fill="#cbd5e1" fontSize="13" fontWeight="800" textAnchor="middle">ЛОНЖЕРОН</text>
          <text x="103" y="126" fill="#94a3b8" fontSize="11" textAnchor="middle">Масса кузова G100</text>
          <rect x="542" y="55" width="150" height="230" rx="14" fill="#1e293b" stroke="#64748b" strokeWidth="3" />
          <text x="617" y="96" fill="#e2e8f0" fontSize="13" fontWeight="800" textAnchor="middle">БЛОК ДВС</text>
          <text x="617" y="116" fill="#94a3b8" fontSize="11" textAnchor="middle">Шпилька G102</text>
          {/* Braided copper strap */}
          <path d="M 155 170 Q 360 220 565 170" fill="none" stroke="url(#braid-gs)" strokeWidth="40" strokeLinecap="round" />
          <path d="M 155 170 Q 360 220 565 170" fill="none" stroke="#451a03" strokeWidth="3" strokeDasharray="10 10" opacity="0.45" />
          {/* Lugs & bolts */}
          <circle cx="150" cy="170" r="32" fill={copper} stroke={steel} strokeWidth="5" />
          <polygon points="150,152 165,161 165,179 150,188 135,179 135,161" fill={steel} stroke="#334155" strokeWidth="2" />
          <circle cx="570" cy="170" r="32" fill={copper} stroke={steel} strokeWidth="5" />
          <polygon points="570,152 585,161 585,179 570,188 555,179 555,161" fill={steel} stroke="#334155" strokeWidth="2" />
          {/* Glow when powered & clean */}
          {powered && (
            <path
              d="M 150 170 Q 360 220 570 170"
              fill="none"
              stroke={shiny ? '#34d399' : '#f59e0b'}
              strokeWidth="6"
              strokeDasharray="14 14"
            />
          )}
          <text x="360" y="310" fill={shiny ? '#6ee7b7' : '#fcd34d'} fontSize="13" fontWeight="800" textAnchor="middle">
            {powered ? 'ПРОКРУТКА СТАРТЕРА 220 А: ' + (shiny ? 'НОРМА ΔU = 0.08 В!' : 'СИЛЬНЫЙ НАГРЕВ!') : 'Косичка массы: кузов ↔ двигатель'}
          </text>
        </svg>
      );

    case 'battery-terminals':
      return (
        <svg viewBox="0 0 720 340" className="w-full h-full block select-none">
          <rect width="720" height="340" fill="#0f172a" />
          {/* Battery body */}
          <rect x="110" y="72" width="500" height="215" rx="18" fill="#1e293b" stroke="#475569" strokeWidth="4" />
          <rect x="110" y="72" width="500" height="44" rx="14" fill="#334155" />
          <text x="360" y="100" fill="#e2e8f0" fontSize="14" fontWeight="800" textAnchor="middle">АКБ 12V 65Ah 600CCA (ЗИМА −25 °C)</text>
          {/* Left (-) terminal */}
          <rect x="155" y="148" width="145" height="90" rx="12" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.5" />
          <circle cx="228" cy="193" r="30" fill={steel} stroke="#64748b" strokeWidth="4" />
          <text x="228" y="199" fill="#0f172a" fontSize="22" fontWeight="900" textAnchor="middle">−</text>
          <text x="228" y="256" fill="#7dd3fc" fontSize="11" fontWeight="700" textAnchor="middle">Минусовая клемма</text>
          {/* Right (+) terminal */}
          <rect x="420" y="148" width="145" height="90" rx="12" fill="#0f172a" stroke="#ef4444" strokeWidth="2.5" />
          <circle cx="492" cy="193" r="30" fill={copper} stroke="#991b1b" strokeWidth="4" />
          <text x="492" y="199" fill="#fff" fontSize="22" fontWeight="900" textAnchor="middle">+</text>
          <text x="492" y="256" fill="#fca5a5" fontSize="11" fontWeight="700" textAnchor="middle">Плюсовая + пятак реле</text>
          {/* Center starter relay contact preview */}
          <circle cx="360" cy="193" r="24" fill={shiny ? '#fbbf24' : '#78350f'} stroke="#e2e8f0" strokeWidth="3" />
          <text x="360" y="197" fill="#0f172a" fontSize="9" fontWeight="900" textAnchor="middle">ПЯТАК</text>
          {powered && (
            <rect x="104" y="66" width="512" height="227" rx="22" fill="none" stroke="#10b981" strokeWidth="4" strokeDasharray="10 8" />
          )}
          <text x="360" y="318" fill={shiny ? '#6ee7b7' : '#cbd5e1'} fontSize="13" fontWeight="800" textAnchor="middle">
            {powered ? 'ЗАРЯД 14.3 В · УВЕРЕННЫЙ ПУСК В −25 °C!' : 'Токосъёмные свинцовые штыри и медные пятаки втягивающего'}
          </text>
        </svg>
      );

    case 'taillight-board':
      return (
        <svg viewBox="0 0 720 340" className="w-full h-full block select-none">
          <rect width="720" height="340" fill="#111827" />
          <rect x="85" y="45" width="550" height="250" rx="24" fill="#1f2937" stroke="#64748b" strokeWidth="4" />
          {/* Copper PCB tracks */}
          <path d="M 140 120 H 560 M 140 175 H 560 M 140 230 H 560" stroke={copper} strokeWidth="14" strokeLinecap="round" />
          {/* Bulbs */}
          {[
            { cx: 220, cy: 120, r: 34, fill: powered ? '#f59e0b' : '#451a03', lbl: 'Поворот 21Вт' },
            { cx: 360, cy: 175, r: 36, fill: powered ? '#ef4444' : '#450a0a', lbl: 'Стоп/Габ. 21/5Вт' },
            { cx: 500, cy: 230, r: 32, fill: powered ? '#f8fafc' : '#334155', lbl: 'Задний ход 21Вт' },
          ].map((b) => (
            <g key={b.lbl}>
              <circle cx={b.cx} cy={b.cy} r={b.r} fill={b.fill} stroke={steel} strokeWidth="4" />
              <text x={b.cx} y={b.cy + 4} fill={powered && b.lbl.includes('Задний') ? '#0f172a' : '#fff'} fontSize="10" fontWeight="800" textAnchor="middle">
                {b.lbl}
              </text>
            </g>
          ))}
          {/* Connector pin 1 = ground */}
          <rect x="112" y="102" width="46" height="146" rx="8" fill="#0f172a" stroke="#94a3b8" strokeWidth="2.5" />
          <text x="135" y="142" fill={shiny ? '#6ee7b7' : '#fca5a5'} fontSize="9" fontWeight="900" textAnchor="middle">PIN 1</text>
          <text x="135" y="156" fill={shiny ? '#6ee7b7' : '#fca5a5'} fontSize="9" fontWeight="900" textAnchor="middle">GND</text>
          <text x="360" y="320" fill={shiny ? '#6ee7b7' : '#fcd34d'} fontSize="13" fontWeight="800" textAnchor="middle">
            {powered ? 'ВСЕ ЛАМПЫ ГОРЯТ ЧЁТКО — «НОВОГОДНЕЙ ЁЛКИ» НЕТ!' : 'Контактная плата заднего фонаря и общая дорожка массы'}
          </text>
        </svg>
      );

    case 'harness-sill':
      return (
        <svg viewBox="0 0 720 340" className="w-full h-full block select-none">
          <rect width="720" height="340" fill="#0f172a" />
          {/* Sill metal tray */}
          <rect x="20" y="60" width="680" height="220" rx="16" fill="#1e293b" stroke="#475569" strokeWidth="3" />
          {/* Corrugated loom ends */}
          <rect x="20" y="110" width="115" height="120" fill="#0f172a" stroke="#334155" strokeWidth="3" />
          <rect x="585" y="110" width="115" height="120" fill="#0f172a" stroke="#334155" strokeWidth="3" />
          {/* Wires */}
          {[
            { y: 132, color: '#ef4444', label: '+12V 2.5 мм²' },
            { y: 170, color: '#eab308', label: 'CAN-H 0.5 мм²' },
            { y: 208, color: '#38bdf8', label: 'CAN-L 0.5 мм²' },
          ].map((w) => (
            <g key={w.label}>
              <line x1="130" y1={w.y} x2="590" y2={w.y} stroke={w.color} strokeWidth="14" />
              {/* Butt splice sleeve in the center */}
              <rect x="305" y={w.y - 12} width="110" height="24" rx="10" fill={shiny ? '#10b981' : '#b45309'} stroke={steel} strokeWidth="2.5" />
              <text x="360" y={w.y + 4} fill="#0f172a" fontSize="10" fontWeight="900" textAnchor="middle">
                {shiny ? 'ГМЛ + КЛЕЙ' : 'СПАЙКА'}
              </text>
              <text x="145" y={w.y - 12} fill="#cbd5e1" fontSize="10" fontWeight="700">{w.label}</text>
            </g>
          ))}
          <text x="360" y="314" fill={shiny ? '#6ee7b7' : '#fcd34d'} fontSize="13" fontWeight="800" textAnchor="middle">
            {powered ? 'ГЕРМЕТИЧНЫЙ ОБЖИМ ГМЛ + КЛЕЕВАЯ ТЕРМОУСАДКА ГОТОВ!' : 'Жгут проводки в пороге под ковром (зона зимней влаги)'}
          </text>
        </svg>
      );

    case 'haldex-mesh':
      return (
        <svg viewBox="0 0 720 340" className="w-full h-full block select-none">
          <rect width="720" height="340" fill="#0f172a" />
          <rect x="115" y="42" width="490" height="245" rx="22" fill="#1e293b" stroke="#64748b" strokeWidth="4" />
          {/* Pump body */}
          <rect x="150" y="95" width="160" height="135" rx="16" fill="#334155" stroke="#94a3b8" strokeWidth="3" />
          <text x="230" y="156" fill="#f8fafc" fontSize="14" fontWeight="800" textAnchor="middle">НАСОС</text>
          <text x="230" y="176" fill="#94a3b8" fontSize="11" textAnchor="middle">Haldex Gen 4/5</text>
          {/* Fine mesh screen */}
          <rect x="330" y="78" width="235" height="170" rx="14" fill={shiny ? '#064e3b' : '#1c1917'} stroke={steel} strokeWidth="4" />
          {Array.from({ length: 9 }).map((_, i) => (
            <line key={`v-${i}`} x1={350 + i * 24} y1="84" x2={350 + i * 24} y2="242" stroke={steel} strokeWidth="1.5" opacity="0.55" />
          ))}
          {Array.from({ length: 7 }).map((_, i) => (
            <line key={`h-${i}`} x1="336" y1={96 + i * 22} x2="559" y2={96 + i * 22} stroke={steel} strokeWidth="1.5" opacity="0.55" />
          ))}
          <text x="448" y="168" fill={shiny ? '#6ee7b7' : '#fcd34d'} fontSize="13" fontWeight="900" textAnchor="middle">
            {shiny ? 'СЕТКА ЧИСТАЯ!' : 'ФИЛЬТР-СЕТКА'}
          </text>
          <text x="360" y="318" fill={shiny ? '#6ee7b7' : '#cbd5e1'} fontSize="13" fontWeight="800" textAnchor="middle">
            {powered ? 'ТОК НАСОСА 2.1 А · ПОЛНЫЙ ПРИВОД РАБОТАЕТ БЕЗ ОШИБОК!' : 'Заборная сетка подкачивающего насоса муфты полного привода'}
          </text>
        </svg>
      );

    case 'cowl-drain':
      return (
        <svg viewBox="0 0 720 340" className="w-full h-full block select-none">
          <rect width="720" height="340" fill="#0f172a" />
          {/* Cowl plenum tray */}
          <rect x="55" y="55" width="610" height="225" rx="20" fill="#1e293b" stroke="#475569" strokeWidth="4" />
          {/* Windshield edge */}
          <rect x="75" y="65" width="570" height="34" rx="8" fill="#0ea5e9" opacity="0.28" />
          <text x="360" y="87" fill="#bae6fd" fontSize="12" fontWeight="800" textAnchor="middle">НИЖНЯЯ КРОМКА ЛОБОВОГО СТЕКЛА (ЖАБО)</text>
          {/* ECU enclosure */}
          <rect x="115" y="130" width="160" height="110" rx="12" fill="#334155" stroke={shiny ? '#10b981' : '#ef4444'} strokeWidth="3" />
          <text x="195" y="178" fill="#f8fafc" fontSize="14" fontWeight="800" textAnchor="middle">ЭБУ / БЛОК</text>
          <text x="195" y="198" fill={shiny ? '#6ee7b7' : '#fca5a5'} fontSize="11" fontWeight="700" textAnchor="middle">
            {shiny ? 'СУХО И ЧИСТО' : 'РИСК ЗАЛИТИЯ!'}
          </text>
          {/* Drain holes */}
          {[400, 545].map((cx, idx) => (
            <g key={cx}>
              <circle cx={cx} cy="186" r="46" fill="#0f172a" stroke={shiny ? '#38bdf8' : '#78350f'} strokeWidth="5" />
              <circle cx={cx} cy="186" r="24" fill={shiny ? '#0284c7' : '#292524'} />
              <text x={cx} y="252" fill="#cbd5e1" fontSize="11" fontWeight="700" textAnchor="middle">
                Дренаж #{idx + 1}
              </text>
            </g>
          ))}
          <text x="360" y="315" fill={shiny ? '#6ee7b7' : '#fcd34d'} fontSize="13" fontWeight="800" textAnchor="middle">
            {powered ? 'ВОДА УХОДИТ СВОБОДНО · УТЕЧКА УСТРАНЕНА!' : 'Дренажные каналы жабо рядом с электронным блоком'}
          </text>
        </svg>
      );

    case 'radiator-sandwich':
      return (
        <svg viewBox="0 0 720 340" className="w-full h-full block select-none">
          <rect width="720" height="340" fill="#0f172a" />
          {/* Radiator frame */}
          <rect x="85" y="42" width="550" height="245" rx="18" fill="#1e293b" stroke={steel} strokeWidth="5" />
          {/* Aluminum cooling fins */}
          {Array.from({ length: 24 }).map((_, i) => (
            <line key={`fin-${i}`} x1={115 + i * 21} y1="54" x2={115 + i * 21} y2="275" stroke={shiny ? '#cbd5e1' : '#64748b'} strokeWidth="2.5" />
          ))}
          {Array.from({ length: 10 }).map((_, i) => (
            <line key={`row-${i}`} x1="96" y1={66 + i * 22} x2="624" y2={66 + i * 22} stroke="#475569" strokeWidth="1.5" opacity="0.6" />
          ))}
          {/* Right corner battery terminal icon */}
          <rect x="520" y="198" width="94" height="68" rx="10" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.5" />
          <text x="567" y="228" fill="#7dd3fc" fontSize="11" fontWeight="800" textAnchor="middle">SOH АКБ</text>
          <text x="567" y="248" fill={shiny ? '#6ee7b7' : '#fcd34d'} fontSize="14" fontWeight="900" textAnchor="middle">
            {shiny ? '92%' : '68%'}
          </text>
          <text x="360" y="318" fill={shiny ? '#6ee7b7' : '#fcd34d'} fontSize="13" fontWeight="800" textAnchor="middle">
            {powered ? 'ПРОДУВКА ОТЛИЧНАЯ · ДВС ДЕРЖИТ СТАБИЛЬНЫЕ 90 °C!' : '«Сэндвич» радиаторов кондиционера и охлаждения ДВС'}
          </text>
        </svg>
      );

    case 'motor-commutator':
      return (
        <svg viewBox="0 0 720 340" className="w-full h-full block select-none">
          <rect width="720" height="340" fill="#0f172a" />
          {/* Brush holders */}
          <rect x="58" y="128" width="95" height="84" rx="10" fill="#334155" stroke="#94a3b8" strokeWidth="3" />
          <rect x="135" y="144" width="42" height="52" rx="4" fill={shiny ? '#64748b' : '#1f2937'} stroke="#cbd5e1" strokeWidth="2" />
          <text x="105" y="175" fill="#e2e8f0" fontSize="11" fontWeight="800" textAnchor="middle">Щётка +</text>
          <rect x="567" y="128" width="95" height="84" rx="10" fill="#334155" stroke="#94a3b8" strokeWidth="3" />
          <rect x="543" y="144" width="42" height="52" rx="4" fill={shiny ? '#64748b' : '#1f2937'} stroke="#cbd5e1" strokeWidth="2" />
          <text x="614" y="175" fill="#e2e8f0" fontSize="11" fontWeight="800" textAnchor="middle">Щётка −</text>
          {/* Copper commutator cylinder (8 bars) */}
          <rect x="180" y="76" width="360" height="188" rx="16" fill="#0f172a" stroke={steel} strokeWidth="3" />
          {Array.from({ length: 8 }).map((_, i) => (
            <g key={`bar-${i}`}>
              <rect
                x={194 + i * 42}
                y="88"
                width="34"
                height="164"
                rx="5"
                fill={i === 3 && !shiny ? '#451a03' : copper}
                stroke="#1e293b"
                strokeWidth="2"
              />
              <text x={211 + i * 42} y="174" fill="#0f172a" fontSize="12" fontWeight="900" textAnchor="middle">
                L{i + 1}
              </text>
            </g>
          ))}
          {/* Live ripple preview strip at bottom */}
          <rect x="180" y="274" width="360" height="44" rx="8" fill="#020617" stroke="#334155" />
          <path
            d={
              shiny
                ? 'M 192 296 Q 214 282, 236 296 T 280 296 T 324 296 T 368 296 T 412 296 T 456 296 T 500 296 T 528 296'
                : 'M 192 296 Q 214 282, 236 296 T 280 296 L 298 312 L 320 312 L 332 296 T 376 296 T 420 296 T 464 296 T 528 296'
            }
            fill="none"
            stroke={shiny ? '#10b981' : '#f59e0b'}
            strokeWidth="2.5"
          />
          <text x="360" y="334" fill={shiny ? '#6ee7b7' : '#fcd34d'} fontSize="11" fontWeight="800" textAnchor="middle">
            {shiny ? 'ОСЦИЛЛОГРАММА ТОКА: 8 РОВНЫХ ГОРБОВ БЕЗ ПРОВАЛОВ!' : 'Ламель L4 подгорела — на токе виден провал до 0 А'}
          </text>
        </svg>
      );
  }
};
