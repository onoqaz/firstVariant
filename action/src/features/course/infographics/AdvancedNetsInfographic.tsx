import React, { useState } from 'react';
import { Cpu } from 'lucide-react';

// All states are predefined fictional reports, not commands to a vehicle.
export const AdvancedNetsInfographic: React.FC = () => {
  const [tab, setTab] = useState<'most' | 'records'>('most');
  const [evidence, setEvidence] = useState(false);
  const [report, setReport] = useState<'incomplete'|'reference'>('incomplete');
  return <div className="bg-slate-900 text-slate-100 border border-violet-500/40 rounded-2xl p-4 space-y-4">
    <div className="font-extrabold text-violet-400 flex items-center gap-2"><Cpu className="w-4 h-4"/>М35 · Учебные сетевые логи и данные диагностики</div>
    <p className="text-xs text-slate-300">Заранее записанные вымышленные наблюдения, не команды, разъединение, прошивка или реальные нормативы.</p>
    <div className="flex gap-2 flex-wrap"><button type="button" className={'px-3 py-2 rounded '+(tab==='most'?'bg-violet-600':'bg-slate-800')} onClick={()=>setTab('most')}>MOST: область отказа</button><button type="button" className={'px-3 py-2 rounded '+(tab==='records'?'bg-violet-600':'bg-slate-800')} onClick={()=>setTab('records')}>DTC, Readiness, CVN</button></div>
    {tab==='most'?<div className="space-y-3 text-xs">
      <svg className="w-full bg-slate-950 rounded-xl" viewBox="0 0 420 160" role="img" aria-label="Вымышленное кольцо A B C D">
        <path d="M60 36H360V124H60Z" fill="none" stroke="#748b9c" strokeWidth="4"/>
        <path d="M360 66V94" stroke="#f87171" strokeWidth="8" strokeDasharray="8 5"/>
        {[['A',60,36],['B',360,36],['C',360,124],['D',60,124]].map(([id,x,y])=><g key={id}><rect x={Number(x)-30} y={Number(y)-15} width="60" height="30" rx="7" fill="#273849" stroke={id==='C'?'#fbbf24':'#7dd3fc'} strokeWidth="2"/><text x={x} y={Number(y)+5} textAnchor="middle" fill="white" fontSize="14">{id}</text></g>)}
        <text x="210" y="80" textAnchor="middle" fill="#eab86d" fontSize="13">Потеря обмена в области C</text>
      </svg>
      <button type="button" className="bg-slate-800 rounded p-2" onClick={()=>setEvidence(v=>!v)}>{evidence?'Скрыть независимую запись':'Открыть независимую запись питания C'}</button>
      <div role="status" className="p-3 bg-slate-950 rounded">{evidence?'Учебный отдельный лог: питание C отсутствует. Это уточняет гипотезу, но не доказывает дефект самого C.':'Отсутствие обмена не доказывает поломку C: питание, соединитель, кабель и конфигурация пока не исключены.'}</div>
    </div>:<div className="space-y-3 text-xs">
      <div className="flex gap-2 flex-wrap"><button type="button" className="bg-slate-800 rounded p-2" onClick={()=>setReport('incomplete')}>Лог A · данных мало</button><button type="button" className="bg-slate-800 rounded p-2" onClick={()=>setReport('reference')}>Лог B · добавить сравнение</button></div>
      <div className="p-3 bg-slate-950 rounded space-y-2"><p>DTC: 0 · Readiness: incomplete</p>{report==='reference'&&<p>Cal ID/CVN X3/Y3, доступный условный эталон X1/Y1, X2/Y2. История ПО неизвестна.</p>}
        <p role="status" className="text-amber-200">{report==='reference'?'Обнаружено расхождение; проверяем применимость эталона и официальные обновления. Изменение ПО и умысел не доказаны.':'Пустая память не означает исправность; самопроверка не завершилась, нужны условия и независимые наблюдения.'}</p>
      </div>
    </div>}
  </div>;
};
