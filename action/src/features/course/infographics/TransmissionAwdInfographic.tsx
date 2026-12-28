import React, { useState } from 'react';
import { Gauge } from 'lucide-react';

// Архивы вымышлены; переключение записи не активирует реальный привод.
export const TransmissionAwdInfographic: React.FC = () => {
  const [tab, setTab] = useState<'haldex' | 'at'>('haldex');
  const [record, setRecord] = useState<'A' | 'B'>('A');
  const [atSlip, setAtSlip] = useState(true);
  return (
    <div className="bg-slate-900 text-slate-100 border border-sky-500/40 rounded-2xl p-4 md:p-5 space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Gauge className="w-4 h-4" /><strong>Архивы АКПП и AWD · Модель</strong>
        <button type="button" onClick={() => setTab('haldex')} className="px-3 py-2 rounded-xl bg-slate-800">Архив AWD</button>
        <button type="button" onClick={() => setTab('at')} className="px-3 py-2 rounded-xl bg-slate-800">ISS / OSS</button>
      </div>
      <p className="text-xs text-slate-300">Все значения синтетические. Команда, ток, давление и механический отклик — независимые наблюдения. Это не реальная активация и не допуск.</p>
      {tab === 'haldex' ? <div className="space-y-3">
        <div className="flex gap-2">
          <button type="button" aria-pressed={record==='A'} onClick={() => setRecord('A')} className="p-2 rounded bg-slate-800">Запись A</button>
          <button type="button" aria-pressed={record==='B'} onClick={() => setRecord('B')} className="p-2 rounded bg-slate-800">Запись B</button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div className="p-3 bg-slate-950 rounded"><span>Запрос / разрешение</span><strong className="block">{record==='A'?'Есть / неизвестно':'Есть / подтверждено'}</strong></div>
          <div className="p-3 bg-slate-950 rounded"><span>Ток в записи</span><strong className="block">{record==='A'?'0,0 А':'5,0 А (раньше 2,0 А)'}</strong></div>
          <div className="p-3 bg-slate-950 rounded"><span>Механический отклик</span><strong className="block">Не подтверждён</strong></div>
        </div>
        <p>{record==='A'?'Не приговаривать насос: сначала разрешение, питание и фактический выход.':'Не объявлять забитую сетку: сопоставить режим, электрическую запись и независимый механический или гидравлический отклик.'}</p>
      </div> : <div className="space-y-3">
        <button type="button" onClick={() => setAtSlip(v=>!v)} className="px-3 py-2 rounded-xl bg-slate-800">Сменить архив валов</button>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div className="p-3 rounded bg-slate-950">ISS: 1800 об/мин</div>
          <div className="p-3 rounded bg-slate-950">OSS: {atSlip?'900':'600'} об/мин</div>
          <div className="p-3 rounded bg-slate-950">Отношение: {atSlip?'2:1':'3:1'}</div>
        </div>
        <p>Без заданной передачи и сопоставимого режима причина не доказана. Совпадение отношения также не удостоверяет всю систему.</p>
      </div>}
    </div>
  );
};
