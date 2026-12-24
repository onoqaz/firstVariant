import React from 'react';
import type { SceneId } from '../types';

interface Props {
  sceneId: SceneId;
  activeTags: string[];
}

export const PointAndClickSceneBackground: React.FC<Props> = ({ sceneId, activeTags }) => {
  const has = (tag: string) => activeTags.includes(tag);

  switch (sceneId) {
    case 'cop-engine':
      return (
        <g>
          <rect width="720" height="400" fill="#0f172a" />
          {/* Valve cover */}
          <rect x="70" y="68" width="580" height="230" rx="20" fill="#1e293b" stroke="#475569" strokeWidth="4" />
          <text x="360" y="96" fill="#cbd5e1" fontSize="13" fontWeight="800" textAnchor="middle">
            КЛАПАННАЯ КРЫШКА ДВС · 4 ЦИЛИНДРА (COP)
          </text>
          {/* 4 cylinder coil wells */}
          {[110, 245, 380, 515].map((x, idx) => (
            <g key={x}>
              <rect
                x={x}
                y="128"
                width="96"
                height="112"
                rx="14"
                fill={idx === 2 && has('oil-well') ? '#451a03' : '#0f172a'}
                stroke={idx === 2 && has('oil-well') ? '#f59e0b' : '#64748b'}
                strokeWidth="3"
              />
              <circle cx={x + 48} cy="184" r="24" fill="#334155" stroke="#94a3b8" strokeWidth="2.5" />
              <text x={x + 48} y="189" fill="#f8fafc" fontSize="13" fontWeight="900" textAnchor="middle">
                Ц{idx + 1}
              </text>
            </g>
          ))}
          {/* Fuel rail / harness bottom */}
          <rect x="95" y="318" width="530" height="48" rx="10" fill="#1e293b" stroke="#334155" strokeWidth="2" />
          <text x="360" y="347" fill="#94a3b8" fontSize="11" fontWeight="700" textAnchor="middle">
            Топливная рампа / коса зажигания / ЭБУ
          </text>
        </g>
      );

    case 'door-harness':
      return (
        <g>
          <rect width="720" height="400" fill="#0f172a" />
          {/* A-pillar left */}
          <rect x="30" y="30" width="135" height="340" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="3" />
          <text x="97" y="64" fill="#cbd5e1" fontSize="12" fontWeight="800" textAnchor="middle">СТОЙКА A</text>
          {/* Door body right */}
          <rect x="275" y="40" width="415" height="320" rx="22" fill="#1e293b" stroke="#64748b" strokeWidth="4" />
          <text x="482" y="72" fill="#cbd5e1" fontSize="13" fontWeight="800" textAnchor="middle">ВОДИТЕЛЬСКАЯ ДВЕРЬ</text>
          {/* Rubber boot connecting pillar and door */}
          <rect
            x="160"
            y="148"
            width="120"
            height="68"
            rx="10"
            fill={has('torn-boot') ? '#450a0a' : '#0f172a'}
            stroke={has('torn-boot') ? '#ef4444' : '#94a3b8'}
            strokeWidth="3"
          />
          <text x="220" y="186" fill="#e2e8f0" fontSize="11" fontWeight="800" textAnchor="middle">ГОФРА</text>
          {/* Door modules */}
          <rect x="315" y="102" width="145" height="90" rx="12" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.5" />
          <text x="387" y="152" fill="#7dd3fc" fontSize="11" fontWeight="800" textAnchor="middle">Блок кнопок</text>
          <rect x="505" y="102" width="145" height="90" rx="12" fill="#0f172a" stroke="#94a3b8" strokeWidth="2.5" />
          <text x="577" y="152" fill="#e2e8f0" fontSize="11" fontWeight="800" textAnchor="middle">Мотор ЭСП</text>
          <rect x="315" y="230" width="335" height="92" rx="12" fill="#0f172a" stroke="#f59e0b" strokeWidth="2.5" />
          <text x="482" y="280" fill="#fcd34d" fontSize="12" fontWeight="800" textAnchor="middle">Редуктор дворников (контакт парковки)</text>
        </g>
      );

    case 'dash-alarm':
      return (
        <g>
          <rect width="720" height="400" fill="#0f172a" />
          <rect x="40" y="34" width="640" height="332" rx="22" fill="#1e293b" stroke="#475569" strokeWidth="4" />
          <text x="360" y="68" fill="#cbd5e1" fontSize="14" fontWeight="800" textAnchor="middle">ПРОСТРАНСТВО ПОД ТОРПЕДО (НЕШТАТНАЯ ОХРАНА)</text>
          {/* Messy colored alarm wires */}
          <path d="M 110 140 C 220 260, 440 80, 600 260" fill="none" stroke="#ef4444" strokeWidth="3" strokeDasharray="8 4" />
          <path d="M 130 280 C 290 120, 420 310, 590 150" fill="none" stroke="#38bdf8" strokeWidth="3" strokeDasharray="6 4" />
          <path d="M 160 200 C 310 210, 380 120, 550 220" fill="none" stroke="#eab308" strokeWidth="3" />
          {/* Fusebox, Relay, Tracker, Key slot, Fuel wire */}
          <rect x="76" y="106" width="136" height="92" rx="12" fill="#0f172a" stroke="#64748b" strokeWidth="2.5" />
          <rect x="284" y="102" width="152" height="92" rx="12" fill={has('relay-found') ? '#450a0a' : '#0f172a'} stroke={has('relay-found') ? '#ef4444' : '#64748b'} strokeWidth="2.5" />
          <rect x="504" y="108" width="142" height="92" rx="12" fill="#0f172a" stroke="#64748b" strokeWidth="2.5" />
          <rect x="140" y="242" width="185" height="90" rx="12" fill="#0f172a" stroke="#64748b" strokeWidth="2.5" />
          <rect x="396" y="242" width="190" height="90" rx="12" fill="#0f172a" stroke="#64748b" strokeWidth="2.5" />
        </g>
      );

    case 'field-hacks':
      return (
        <g>
          <rect width="720" height="400" fill="#0f172a" />
          <rect x="36" y="34" width="648" height="332" rx="22" fill="#1e293b" stroke="#475569" strokeWidth="4" />
          <text x="360" y="68" fill="#cbd5e1" fontSize="14" fontWeight="800" textAnchor="middle">ПОЛЕВОЙ ГАРАЖ: КОРОТКОЕ ЗАМЫКАНИЕ И ГРЕЮЩЕЕСЯ РЕЛЕ</text>
          <rect x="72" y="110" width="170" height="104" rx="12" fill="#0f172a" stroke="#f59e0b" strokeWidth="2.5" />
          <rect x="275" y="110" width="170" height="104" rx="12" fill={has('hot-relay') ? '#450a0a' : '#0f172a'} stroke={has('hot-relay') ? '#ef4444' : '#64748b'} strokeWidth="2.5" />
          <rect x="478" y="110" width="170" height="104" rx="12" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.5" />
          <rect x="120" y="246" width="215" height="92" rx="12" fill="#0f172a" stroke="#64748b" strokeWidth="2.5" />
          <rect x="385" y="246" width="215" height="92" rx="12" fill="#0f172a" stroke="#64748b" strokeWidth="2.5" />
        </g>
      );

    case 'diesel-syringes':
      return (
        <g>
          <rect width="720" height="400" fill="#0f172a" />
          <rect x="44" y="42" width="632" height="316" rx="22" fill="#1e293b" stroke="#475569" strokeWidth="4" />
          <text x="360" y="76" fill="#cbd5e1" fontSize="14" fontWeight="800" textAnchor="middle">ДИЗЕЛЬ COMMON RAIL · ТЕСТ ОБРАТКИ И СВЕЧЕЙ НАКАЛА</text>
          {/* High pressure rail */}
          <rect x="96" y="102" width="528" height="32" rx="12" fill="#64748b" stroke="#e2e8f0" strokeWidth="2" />
          <text x="360" y="122" fill="#0f172a" fontSize="11" fontWeight="900" textAnchor="middle">ОБЩАЯ РАМПА 1600 БАР</text>
          {/* 4 injectors with syringe tubes */}
          {[118, 250, 382, 514].map((x, idx) => (
            <g key={x}>
              <rect x={x} y="156" width="84" height="122" rx="10" fill="#0f172a" stroke={idx === 2 && has('inj3-leak') ? '#ef4444' : '#64748b'} strokeWidth="2.5" />
              {has('syringes-on') && (
                <rect
                  x={x + 18}
                  y={idx === 2 ? 174 : 244}
                  width="48"
                  height={idx === 2 ? 96 : 26}
                  rx="4"
                  fill={idx === 2 ? '#ef4444' : '#10b981'}
                  opacity="0.85"
                />
              )}
              <text x={x + 42} y="294" fill="#cbd5e1" fontSize="11" fontWeight="800" textAnchor="middle">
                Форс. Ц{idx + 1}
              </text>
            </g>
          ))}
        </g>
      );

    case 'turbo-smoke':
      return (
        <g>
          <rect width="720" height="400" fill="#0f172a" />
          <rect x="36" y="34" width="648" height="332" rx="22" fill="#1e293b" stroke="#475569" strokeWidth="4" />
          <text x="360" y="68" fill="#cbd5e1" fontSize="14" fontWeight="800" textAnchor="middle">ТРАКТ НАДДУВА · ОПРЕССОВКА ДЫМОМ И КЛАПАН N75</text>
          {/* Air pipe path */}
          <path d="M 120 175 H 310 L 385 268 H 585" fill="none" stroke="#475569" strokeWidth="30" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 120 175 H 310 L 385 268 H 585" fill="none" stroke="#1e293b" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" />
          {/* Smoke cloud at boost hose crack */}
          {has('smoke-leak') && (
            <g opacity="0.85">
              <circle cx="385" cy="242" r="24" fill="#cbd5e1" />
              <circle cx="412" cy="222" r="30" fill="#e2e8f0" />
              <circle cx="362" cy="214" r="18" fill="#94a3b8" />
            </g>
          )}
          <text x="360" y="345" fill="#94a3b8" fontSize="11" fontWeight="700" textAnchor="middle">
            Подайте дым на впуск и найдите свистящую трещину патрубка
          </text>
        </g>
      );

    case 'used-car':
      return (
        <g>
          <rect width="720" height="400" fill="#0f172a" />
          {/* Ground lot */}
          <rect x="0" y="295" width="720" height="105" fill="#1e293b" />
          {/* Stylized sedan profile */}
          <path
            d="M 80 260 L 105 190 L 220 165 L 330 105 L 515 105 L 605 170 L 650 185 L 655 260 Z"
            fill="#334155"
            stroke="#94a3b8"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          {/* Windows */}
          <path d="M 245 162 L 336 116 L 420 116 L 420 162 Z" fill="#0f172a" stroke="#64748b" strokeWidth="2" />
          <path d="M 432 116 L 508 116 L 575 162 L 432 162 Z" fill="#0f172a" stroke="#64748b" strokeWidth="2" />
          {/* Wheels */}
          <circle cx="195" cy="268" r="42" fill="#0f172a" stroke="#cbd5e1" strokeWidth="5" />
          <circle cx="195" cy="268" r="18" fill="#475569" />
          <circle cx="535" cy="268" r="42" fill="#0f172a" stroke="#cbd5e1" strokeWidth="5" />
          <circle cx="535" cy="268" r="18" fill="#475569" />
          <text x="360" y="48" fill="#fcd34d" fontSize="14" fontWeight="900" textAnchor="middle">
            ОСМОТР Б/У АВТОМОБИЛЯ: «НЕ БИТ, НЕ КРАШЕН, СЕЛ И ПОЕХАЛ!»
          </text>
          <text x="360" y="346" fill="#cbd5e1" fontSize="12" fontWeight="700" textAnchor="middle">
            Проверь кузов, OBD-II, VIN/лонжероны, АКБ и фары всеми приборами!
          </text>
        </g>
      );
  }
};
