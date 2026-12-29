import { useState } from 'react';

export function angleFromTime(rpm: number, signedMsBeforeTdc: number, independentTdc: boolean): number | null {
  return independentTdc && Number.isFinite(rpm) && rpm>0 && Number.isFinite(signedMsBeforeTdc)
    ? Math.round(0.006*rpm*signedMsBeforeTdc*100)/100 : null;
}
export function combinedTrim(stft: number, ltft: number, active: boolean, supported: boolean): number | null {
  if(!active||!supported||!Number.isFinite(stft)||!Number.isFinite(ltft))return null;
  return Math.round(((1+stft/100)*(1+ltft/100)-1)*10000)/100;
}
type Sample={rpm:number;ms:number;command:number;uncertainty:number};
const TIMING: Record<'input'|'reference',readonly [Sample,Sample]> = {
 input:[{rpm:1000,ms:2,command:12,uncertainty:1.5},{rpm:1500,ms:1,command:9,uncertainty:1.8}],
 reference:[{rpm:1000,ms:1,command:12,uncertainty:1.5},{rpm:1500,ms:0.5,command:14,uncertainty:1.8}],
};
const TRIMS = {
 intake:[{stft:18,ltft:8},{stft:3,ltft:4}],
 supply:[{stft:4,ltft:3},{stft:17,ltft:9}],
} as const;
const shell='rounded-2xl border border-sky-500/40 bg-slate-900 p-4 md:p-5 text-slate-100 space-y-3';
const button='rounded-lg border border-slate-600 px-3 py-2 text-xs font-bold hover:border-sky-400 disabled:opacity-40';
const selected=' bg-sky-700 border-sky-400';
const signed=(n:number)=>n>0?'+'+n.toLocaleString('ru-RU'):n.toLocaleString('ru-RU');

export function TimingArchiveWidget(){
 const [scenario,setScenario]=useState<'input'|'reference'>('input');
 const [mode,setMode]=useState<0|1>(0);
 const [source,setSource]=useState<'unknown'|'independent'>('unknown');
 const [cursor,setCursor]=useState('');
 const [entries,setEntries]=useState<Partial<Record<0|1,number>>>({});
 const [archive,setArchive]=useState(false);
 const [feedback,setFeedback]=useState('');
 const row=TIMING[scenario][mode];
 const computed=cursor===''?null:angleFromTime(row.rpm,Number(cursor),source==='independent');
 const change=(s:'input'|'reference')=>{setScenario(s);setMode(0);setSource('unknown');setCursor('');setEntries({});setArchive(false);setFeedback('');};
 const record=()=>{
  const expected=angleFromTime(row.rpm,row.ms,true)!;
  if(computed===null){setFeedback('Нужна подтверждённая независимая ВМТ и курсор.');return;}
  if(Math.abs(computed-expected)>0.01){setFeedback('Курсор не на событии. Сверь архивные отметки.');return;}
  setEntries(x=>({...x,[mode]:computed}));setFeedback('Запись зафиксирована в режиме '+(mode===0?'A':'B')+'.');
 };
 const ready=entries[0]!==undefined&&entries[1]!==undefined&&archive;
 const answer=(guess:'input'|'reference')=>setFeedback(!ready?'Сначала две сопоставимые записи и независимый архив.':guess===scenario?'Верно. Вывод относится к учебной модели; требуется контроль после согласованного восстановления.':'Сверь цель, вычисленное событие, неопределённость и независимый отчёт.');
 return <section className={shell} aria-label="Архив момента искры">
  <h3 className="font-extrabold">Интерактив · отсчёт момента искры</h3>
  <p className="text-xs text-slate-300">Только вымышленные записи. Мы не изменяем момент или RPM реального двигателя.</p>
  <div className="flex gap-2 flex-wrap"><button className={button+(scenario==='input'?selected:'')} onClick={()=>change('input')}>Архив 1</button><button className={button+(scenario==='reference'?selected:'')} onClick={()=>change('reference')}>Архив 2</button></div>
  <div className="flex flex-wrap gap-2">{([0,1] as const).map(i=><button key={i} className={button+(mode===i?selected:'')} onClick={()=>{setMode(i);setCursor('');setSource('unknown');setFeedback('');}}>Режим {i===0?'A':'B'}</button>)}</div>
  <p>Скорость: {row.rpm} об/мин; команда: {row.command}° BTDC; неопределённость: ±{row.uncertainty}°.</p>
  <svg viewBox="0 0 320 98" className="w-full h-auto rounded bg-slate-950" aria-label="Условная запись момента"><path d="M15 65H305" stroke="#94a3b8"/><path d={`M${240-row.ms*50} 65V26`} stroke="#fbbf24" strokeWidth="3"/><path d="M240 15V78" stroke="#f87171" strokeDasharray="5 3"/><text x={240-row.ms*50} y="20" textAnchor="middle" fill="#fbbf24" fontSize="11">Искра</text><text x="240" y="91" textAnchor="middle" fill="#f87171" fontSize="11">ВМТ (архив)</text><text x="16" y="90" fill="#cbd5e1" fontSize="11">Интервал {row.ms} мс до ВМТ</text></svg>
  <label className="block text-xs">Опора<select aria-label="Выбор угловой опоры" className="block w-full p-2 bg-slate-800 rounded" value={source} onChange={e=>setSource(e.target.value==='independent'?'independent':'unknown')}><option value="unknown">Неизвестный индекс зубьев</option><option value="independent">Независимо подтверждённая ВМТ</option></select></label>
  <label className="block text-xs">Курсор: мс до ВМТ<input aria-label="Курсор в мс" className="block w-full rounded bg-slate-800 p-2" type="number" step="0.1" value={cursor} onChange={e=>setCursor(e.target.value)}/></label>
  <p aria-live="polite" className="font-mono">Угол: {computed===null?'не определён':signed(computed)+'°'}</p>
  <button className={button} onClick={record}>Записать событие</button>
  <p>Записи: {Object.keys(entries).length}/2</p>
  <button className={button} onClick={()=>setArchive(true)}>Открыть независимый отчёт</button>
  {archive&&<p className="text-sm">{scenario==='input'?'Температурный вход расходится с независимым эталоном; ограничение активно в обоих режимах.':'Подтверждён сдвиг угловой опоры CKP/CMP относительно эталонной записи; условия совпадают.'}</p>}
  <div className="flex flex-wrap gap-2"><button className={button} onClick={()=>answer('input')}>Исследовать причину ограничения</button><button className={button} onClick={()=>answer('reference')}>Локализовать угловую опору</button></div>
  {feedback&&<p role="status" className="text-sm text-amber-300">{feedback}</p>}
 </section>;
}

export function TrimArchiveWidget(){
 const [scenario,setScenario]=useState<'intake'|'supply'>('intake');
 const [mode,setMode]=useState<0|1>(0);
 const [loop,setLoop]=useState<'active'|'open'|'missing'>('active');
 const [bank,setBank]=useState<'1'|'2'>('1');
 const [entries,setEntries]=useState<Partial<Record<0|1,number>>>({});
 const [archive,setArchive]=useState(false);
 const [feedback,setFeedback]=useState('');
 const row=TRIMS[scenario][mode];const combined=combinedTrim(row.stft,row.ltft,loop==='active',loop!=='missing'&&bank==='1');
 const change=(s:'intake'|'supply')=>{setScenario(s);setMode(0);setLoop('active');setBank('1');setEntries({});setArchive(false);setFeedback('');};
 const record=()=>{if(combined===null){setFeedback('Нет валидной записи: проверь контур и поддерживаемый банк.');return;}setEntries(x=>({...x,[mode]:combined}));setFeedback('Сопоставимая запись сохранена.');};
 const answer=(guess:'intake'|'supply')=>setFeedback(entries[0]===undefined||entries[1]===undefined||!archive?'Нужны две валидные записи и независимое наблюдение.':guess===scenario?'Верно: подтверждена ветвь в условном архиве. Повторить проверку после ремонта.':'Сопоставь режимы и содержание независимого отчёта.');
 return <section className={shell} aria-label="Архив топливных коррекций">
  <h3 className="font-extrabold">Интерактив · STFT/LTFT и условия записи</h3>
  <p className="text-xs text-slate-300">Вымышленная модель, один банк, выбранная формула множителей; не универсальный предел.</p>
  <div className="flex flex-wrap gap-2"><button className={button+(scenario==='intake'?selected:'')} onClick={()=>change('intake')}>Архив 1</button><button className={button+(scenario==='supply'?selected:'')} onClick={()=>change('supply')}>Архив 2</button></div>
  <div className="flex gap-2">{([0,1] as const).map(i=><button key={i} className={button+(mode===i?selected:'')} onClick={()=>{setMode(i);setFeedback('');}}>{i===0?'Режим A: ХХ':'Режим B: больший расход'}</button>)}</div>
  <label className="block text-xs">Статус контура<select aria-label="Статус контура" className="block w-full rounded bg-slate-800 p-2" value={loop} onChange={e=>setLoop(e.target.value==='active'?'active':e.target.value==='open'?'open':'missing')}><option value="active">Closed loop (валиден)</option><option value="open">Open loop (не обновляется)</option><option value="missing">PID недоступен</option></select></label>
  <label className="block text-xs">Банк<select aria-label="Банк" className="block w-full rounded bg-slate-800 p-2" value={bank} onChange={e=>setBank(e.target.value==='1'?'1':'2')}><option value="1">B1 (поддерживается)</option><option value="2">B2 (не поддерживается моделью)</option></select></label>
  <p className="font-mono" aria-live="polite">{combined===null?'Поправки невалидны для сравнения':`STFT ${signed(row.stft)}% · LTFT ${signed(row.ltft)}% · множители: ${signed(combined)}%`}</p>
  <button className={button} onClick={record}>Записать режим</button><p>Записи: {Object.keys(entries).length}/2</p>
  <button className={button} onClick={()=>setArchive(true)}>Открыть независимый отчёт</button>
  {archive&&<p className="text-sm">{scenario==='intake'?'Локализован поток воздуха после MAF; запрос и факт подачи согласованы.':'Проверенная зона впуска без отклонений; фактическая подача отстаёт от запроса в B.'}</p>}
  <div className="flex flex-wrap gap-2"><button className={button} onClick={()=>answer('intake')}>Локализован поток впуска</button><button className={button} onClick={()=>answer('supply')}>Локализована ветвь подачи</button></div>
  {feedback&&<p role="status" className="text-sm text-amber-300">{feedback}</p>}
 </section>;
}
