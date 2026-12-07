import React, { useState } from 'react';
import { Eye, ShieldAlert } from 'lucide-react';

interface XrayZone {
  id: string;
  label: string;
  x: number;
  y: number;
  title: string;
  trap: string;
  howToCatch: string;
}

const XRAY_ZONES: XrayZone[] = [
  {
    id: 'mileage',
    label: 'Пробег',
    x: 205,
    y: 44,
    title: 'Приборка 95 тыс. км vs DSG / ECU / ABS',
    trap: 'На одометре рисуют красивые 95 000 км, забывая почистить дубли пробега в коробке или историю прожигов сажевого.',
    howToCatch: 'Считайте моточасы ЭБУ (умножьте на 30–35 км/ч), пробег сцеплений DSG/АКПП и дату замены АКБ в BMS.',
  },
  {
    id: 'srs',
    label: 'SRS 2.2 Ом',
    x: 185,
    y: 66,
    title: 'Резистор-обманка 2.2 Ом или запараллеленная лампа',
    trap: 'После ДТП вместо дорогой подушки в разъём суют резистор 2.2 Ом, а лампу Airbag вешают на чек/давление масла.',
    howToCatch: 'Следите за РАЗДЕЛЬНЫМ погасанием Check, ABS и SRS при зажигании + проверьте Crash Data и год блока SRS.',
  },
  {
    id: 'obd',
    label: 'OBD / DTC Off',
    x: 158,
    y: 88,
    title: 'Сброс ошибок за 5 км до показа и маска DTC Off',
    trap: 'Чтобы погасить Check перед вашим приездом, ошибки трут у ворот или вырезают их маску в кривой прошивке.',
    howToCatch: 'Смотрите OBD PID «Distance since DTCs cleared» (< 50 км = свежий сброс!) и мониторы Readiness = Incomplete.',
  },
  {
    id: 'drains',
    label: 'Дренажи ЭБУ',
    x: 120,
    y: 62,
    title: 'Забитые стоки жабо и люка заливают ЭБУ / BCM',
    trap: 'Осенняя листва и пух запирают водосток под лобовым стеклом — в первый ливень вода поднимается прямо в нишу ЭБУ и под ковёр.',
    howToCatch: 'При ТО после покупки обязательно пролейте водой и прочистите дренажные клапаны жабо, люка и порогов.',
  },
  {
    id: 'flood',
    label: 'Пороги / Пол',
    x: 245,
    y: 112,
    title: 'Скрытые следы «утопленника» под ковролином',
    trap: 'Сверху салон отмыт химчисткой, но в порогах и под сиденьем зелёный купорос разъедает жгуты CAN и усилитель.',
    howToCatch: 'Отстегните пластик порога, посмотрите на ржавчину болтов сидений и белый/зелёный налёт внутри нижних разъёмов.',
  },
  {
    id: 'immo',
    label: 'Ключи ИММО',
    x: 280,
    y: 58,
    title: 'Лишний ключ в памяти иммобилайзера',
    trap: 'Продавец отдал 2 ключа, но третий спрятан в обходчике под торпедо или остался у предыдущего хозяина.',
    howToCatch: 'Сразу после покупки зайдите сканером в блок IMMO, сверьте число прописанных ключей и сотрите все лишние.',
  },
];

export const PrePurchaseXrayInfographic: React.FC = () => {
  const [activeId, setActiveId] = useState<string>('obd');
  const active = XRAY_ZONES.find((z) => z.id === activeId) ?? XRAY_ZONES[0];

  return (
    <div className="bg-slate-900 text-slate-100 border border-amber-500/40 rounded-2xl p-4 md:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-400">
            <Eye className="w-4 h-4" />
            Инфографика · Рентген б/у автомобиля
          </div>
          <div className="text-sm sm:text-base font-extrabold mt-0.5">
            Нажмите на любую красную точку — где прячут обман перед продажей и как спасать авто после покупки
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-7 p-3 rounded-xl bg-slate-950 border border-slate-800">
          <svg viewBox="0 0 420 155" className="w-full h-auto select-none">
            {/* Stylized car X-Ray outline */}
            <path
              d="M 42 108 L 42 82 Q 48 64, 96 58 L 154 32 Q 192 22, 268 24 L 336 56 L 378 66 Q 388 84, 384 108 Z"
              fill="#0f172a"
              stroke="#38bdf8"
              strokeWidth="2.5"
            />
            {/* Wheels */}
            <circle cx="105" cy="112" r="24" fill="#1e293b" stroke="#64748b" strokeWidth="3" />
            <circle cx="320" cy="112" r="24" fill="#1e293b" stroke="#64748b" strokeWidth="3" />

            {/* Clickable Risk Hotspots */}
            {XRAY_ZONES.map((z) => {
              const isSelected = z.id === active.id;
              return (
                <g key={z.id} className="cursor-pointer" onClick={() => setActiveId(z.id)}>
                  <circle
                    cx={z.x}
                    cy={z.y}
                    r={isSelected ? 13 : 9}
                    fill={isSelected ? '#f59e0b' : '#ef4444'}
                    fillOpacity="0.9"
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                  <text
                    x={z.x}
                    y={z.y - 14}
                    textAnchor="middle"
                    fill={isSelected ? '#fef08a' : '#cbd5e1'}
                    fontSize="11"
                    fontWeight="800"
                  >
                    {z.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="lg:col-span-5 p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5 text-xs">
          <div className="inline-flex items-center gap-1.5 font-extrabold text-amber-400">
            <ShieldAlert className="w-4 h-4" />
            {active.title}
          </div>
          <div>
            <strong className="text-rose-400">В чём подвох: </strong>
            <span className="text-slate-300">{active.trap}</span>
          </div>
          <div>
            <strong className="text-emerald-400">Как поймать / защититься: </strong>
            <span className="text-slate-200">{active.howToCatch}</span>
          </div>
          <div className="pt-2 border-t border-slate-800 flex flex-wrap gap-1.5">
            {XRAY_ZONES.map((z) => (
              <button
                key={z.id}
                type="button"
                onClick={() => setActiveId(z.id)}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold ${
                  z.id === active.id ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {z.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
