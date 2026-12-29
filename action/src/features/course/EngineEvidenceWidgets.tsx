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

export function misfireRatePercent(misfireCount: number, rpm: number, windowSec: number, validWindow: boolean): number | null {
  if (!validWindow || !Number.isFinite(misfireCount) || misfireCount < 0 || !Number.isFinite(rpm) || rpm <= 0 || !Number.isFinite(windowSec) || windowSec <= 0) {
    return null;
  }
  const events = (rpm / 120) * windowSec;
  if (!Number.isInteger(misfireCount) || misfireCount > events) return null;
  return Math.round((misfireCount / events) * 10000) / 100;
}

export function crankDegFromCamDeg(camDeg: number): number | null {
  return Number.isFinite(camDeg) ? Math.round(camDeg * 2 * 100) / 100 : null;
}

export function vvtTrackingError(targetDeg: number, actualDeg: number, ocvLogged: boolean): number | null {
  if (!ocvLogged || !Number.isFinite(targetDeg) || !Number.isFinite(actualDeg)) return null;
  return Math.round((actualDeg - targetDeg) * 100) / 100;
}

export function MisfireArchiveWidget(){
 const [scenario,setScenario]=useState<'coil'|'mech'>('coil');
 const [step,setStep]=useState<'before'|'after'>('before');
 const [mode,setMode]=useState<'same'|'other'>('same');
 const [mil,setMil]=useState<'solid'|'blink'>('solid');
 const [windowType,setWindowType]=useState<'completed'|'unknown'>('completed');
 const [entries,setEntries]=useState<Partial<Record<'before'|'after',boolean>>>({});
 const [archive,setArchive]=useState(false);
 const [feedback,setFeedback]=useState('');
 const counts=step==='before'
  ?{c2:scenario==='coil'?6:8,c3:0}
  :scenario==='coil'?{c2:0,c3:5}:{c2:7,c3:0};
 const validWindow=mode==='same'&&mil==='solid'&&windowType==='completed';
 const rate2=misfireRatePercent(counts.c2,1200,10,validWindow);
 const rate3=misfireRatePercent(counts.c3,1200,10,validWindow);
 const change=(s:'coil'|'mech')=>{setScenario(s);setStep('before');setMode('same');setMil('solid');setWindowType('completed');setEntries({});setArchive(false);setFeedback('');};
 const record=()=>{
  if(mil==='blink'){setFeedback('Стоп-фактор: при мигающем MIL продолжать нагрузку нельзя.');return;}
  if(mode!=='same'){setFeedback('Нужен сопоставимый режим до и после перестановки.');return;}
  if(windowType!=='completed'){setFeedback('Не подтверждено завершение окна и тип счётчика. Ноль/неизвестное не доказательство.');return;}
  setEntries(x=>({...x,[step]:true}));setFeedback('Запись Mode $06 сохранена ('+(step==='before'?'до swap':'после swap')+').');
 };
 const ready=Boolean(entries.before&&entries.after&&archive&&mil==='solid');
 const answer=(guess:'coil'|'mech')=>setFeedback(!ready?'Сначала сохрани записи до/после в одном режиме и открой независимый отчёт.':guess===scenario?'Верно: локализована ветвь, не внутренний дефект. В контрольном архиве повторить валидное окно; 0/0 — только цель модели.':'Сверь перенос счётчика после одиночного swap и независимый отчёт.');
 return <section className={shell} aria-label="Архив пропусков воспламенения">
  <h3 className="font-extrabold">Интерактив · пропуски воспламенения и swap-тест</h3>
  <p className="text-xs text-slate-300">Синтетический архив необработанных событий модели: 1200 об/мин, 10 с, 100 потенциальных рабочих событий на цилиндр. Не EWMA и не порог MIL.</p>
  <div className="flex gap-2 flex-wrap"><button className={button+(scenario==='coil'?selected:'')} onClick={()=>change('coil')}>Архив 1</button><button className={button+(scenario==='mech'?selected:'')} onClick={()=>change('mech')}>Архив 2</button></div>
  <div className="flex gap-2 flex-wrap"><button className={button+(step==='before'?selected:'')} onClick={()=>setStep('before')}>До одиночного swap</button><button className={button+(step==='after'?selected:'')} onClick={()=>setStep('after')}>После swap катушки 2↔3</button></div>
  <label className="block text-xs">Режим наблюдения<select aria-label="Режим наблюдения" className="block w-full rounded bg-slate-800 p-2" value={mode} onChange={e=>setMode(e.target.value==='same'?'same':'other')}><option value="same">Тот же режим (нагрузка, прогрет)</option><option value="other">Другой режим / неизвестно</option></select></label>
  <label className="block text-xs">Статус MIL<select aria-label="Статус MIL" className="block w-full rounded bg-slate-800 p-2" value={mil} onChange={e=>setMil(e.target.value==='solid'?'solid':'blink')}><option value="solid">Горит постоянно (архив; не разрешение продолжать)</option><option value="blink">Мигает (стоп-фактор)</option></select></label>
  <label className="block text-xs">Тип и состояние окна<select aria-label="Тип и состояние окна" className="block w-full rounded bg-slate-800 p-2" value={windowType} onChange={e=>setWindowType(e.target.value==='completed'?'completed':'unknown')}><option value="completed">Сопоставимое завершённое окно, сырые события</option><option value="unknown">EWMA / монитор не завершён / неизвестно</option></select></label>
  <p className="font-mono" aria-live="polite">{`Цил.2 = ${counts.c2} · доля ${rate2===null?'невалидно':rate2.toLocaleString('ru-RU')+'%'}; Цил.3 = ${counts.c3} · доля ${rate3===null?'невалидно':rate3.toLocaleString('ru-RU')+'%'}`}</p>
  <button className={button} onClick={record}>Записать валидное окно архива</button>
  <p>Записи: {Object.keys(entries).length}/2</p>
  <button className={button} onClick={()=>setArchive(true)}>Открыть независимый отчёт</button>
  {archive&&<p className="text-sm">{scenario==='coil'?'Отчёт: переставлена одна сборка катушки 2↔3 в разрешённом режиме; Fuel Cut не активен, относительные вклады сопоставимы. Внутренний дефект сборки не измерен.':'Отчёт: после отдельных переносов катушки и свечи симптом остался на цил. 2; относительная компрессия просажена. Абсолютное давление/механический узел не доказаны.'}</p>}
  <div className="flex flex-wrap gap-2"><button className={button} onClick={()=>answer('coil')}>Ветвь катушки цилиндра 2</button><button className={button} onClick={()=>answer('mech')}>Механическая гипотеза цилиндра 2</button></div>
  {feedback&&<p role="status" className="text-sm text-amber-300">{feedback}</p>}
 </section>;
}

export function VvtArchiveWidget(){
 const [scenario,setScenario]=useState<'hydraulic'|'mechanical'>('hydraulic');
 const [point,setPoint]=useState<'base'|'active'>('base');
 const [ocv,setOcv]=useState<'logged'|'missing'>('logged');
 const [baseProof,setBaseProof]=useState<'confirmed'|'command-only'>('command-only');
 const [entries,setEntries]=useState<Partial<Record<'base'|'active',number>>>({});
 const [archive,setArchive]=useState(false);
 const [feedback,setFeedback]=useState('');
 const row=point==='base'
  ?scenario==='hydraulic'?{target:0,actual:0,duty:0}:{target:0,actual:14,duty:0}
  :scenario==='hydraulic'?{target:20,actual:8,duty:75}:{target:20,actual:34,duty:60};
 const err=vvtTrackingError(row.target,row.actual,ocv==='logged');
 const change=(s:'hydraulic'|'mechanical')=>{setScenario(s);setPoint('base');setOcv('logged');setBaseProof('command-only');setEntries({});setArchive(false);setFeedback('');};
 const record=()=>{
  if(err===null){setFeedback('Без фиксации команды OCV оценка цепи и отклика недопустима.');return;}
  if(point==='base'&&(!archive||baseProof!=='confirmed')){setFeedback('OCV = 0% — команда, а не физическая парковка. Открой независимый отчёт и подтвердившую базу запись.');return;}
  setEntries(x=>({...x,[point]:err}));setFeedback('Точка VVT зафиксирована ('+(point==='base'?'база независимо подтверждена':'активный режим')+').');
 };
 const ready=entries.base!==undefined&&entries.active!==undefined&&archive;
 const answer=(guess:'hydraulic'|'mechanical')=>setFeedback(!ready?'Сначала открой независимый отчёт, подтверди физическую базу и сохрани обе точки с OCV.':guess===scenario?'Верно: вывод относится к учебной модели. Повторить обе точки после ремонта.':'Сопоставь отдельно подтверждённую базовую точку, ошибку Error = Actual − Target и отчёт.');
 return <section className={shell} aria-label="Архив фазорегулятора VVT">
  <h3 className="font-extrabold">Интерактив · CKP + CMP + команда OCV</h3>
  <p className="text-xs text-slate-300">Вымышленная модель (градусы коленвала, 1° CMP = 2° CKP).</p>
  <div className="flex gap-2 flex-wrap"><button className={button+(scenario==='hydraulic'?selected:'')} onClick={()=>change('hydraulic')}>Архив 1</button><button className={button+(scenario==='mechanical'?selected:'')} onClick={()=>change('mechanical')}>Архив 2</button></div>
  <div className="flex gap-2 flex-wrap"><button className={button+(point==='base'?selected:'')} onClick={()=>setPoint('base')}>Базовая точка (команда 0% в модели)</button><button className={button+(point==='active'?selected:'')} onClick={()=>setPoint('active')}>Активный режим</button></div>
  <label className="block text-xs">Запись команды OCV<select aria-label="Запись команды OCV" className="block w-full rounded bg-slate-800 p-2" value={ocv} onChange={e=>setOcv(e.target.value==='logged'?'logged':'missing')}><option value="logged">OCV записан в том же архиве</option><option value="missing">OCV не записан (неизвестно)</option></select></label>
  {point==='base'&&<label className="block text-xs">Физическая база<select aria-label="Физическая база" className="block w-full rounded bg-slate-800 p-2" value={baseProof} onChange={e=>setBaseProof(e.target.value==='confirmed'?'confirmed':'command-only')}><option value="command-only">Только команда OCV = 0%</option><option value="confirmed">Фактический упор и режим подтверждены отчётом</option></select></label>}
  <p className="font-mono" aria-live="polite">{err===null?'Нет записи OCV — данных недостаточно':`Target ${signed(row.target)}° · Actual ${signed(row.actual)}° · OCV ${row.duty}% · Error: ${signed(err)}° КВ`}</p>
  <button className={button} onClick={record}>Записать точку VVT</button>
  <p>Записи: {Object.keys(entries).length}/2</p>
  <button className={button} onClick={()=>setArchive(true)}>Открыть независимый отчёт</button>
  {archive&&<p className="text-sm">{scenario==='hydraulic'?'Профильный отчёт: фактический упор подтверждён независимо; угловая опора совпала. В активном режиме отдельно выявлено снижение давления подачи, внутренний дефект OCV не доказан.':'Профильный отчёт: физический упор подтверждён отдельно, команда 0%. Корреляция отличается на 7° РВ (14° КВ); крепление мишени и механика ещё требуют проверки.'}</p>}
  <div className="flex flex-wrap gap-2"><button className={button} onClick={()=>answer('hydraulic')}>Гидравлический / исполнительный отклик</button><button className={button} onClick={()=>answer('mechanical')}>Несоответствие базовой корреляции</button></div>
  {feedback&&<p role="status" className="text-sm text-amber-300">{feedback}</p>}
 </section>;
}

export function volumetricEfficiency(
  mafGs: number,
  displacementL: number,
  rpm: number,
  baroKpa: number,
  iatC: number,
  validLog: boolean
): number | null {
  if (
    !validLog ||
    ![mafGs, displacementL, rpm, baroKpa, iatC].every(Number.isFinite) ||
    mafGs < 0 ||
    displacementL <= 0 ||
    rpm <= 0 ||
    baroKpa <= 0 ||
    iatC + 273.15 <= 0
  ) {
    return null;
  }
  const rho = baroKpa / (0.28705 * (iatC + 273.15));
  const theoreticalGs = (displacementL * rpm * rho) / 120;
  return Math.round((mafGs / theoreticalGs) * 1000) / 10;
}

export function fuelPumpRpmFromPeriodMs(revPeriodMs: number, singleWireClamp: boolean): number | null {
  if (!singleWireClamp || !Number.isFinite(revPeriodMs) || revPeriodMs <= 0) return null;
  return Math.round(60000 / revPeriodMs);
}

export function coilRampSlopeApMs(supplyV: number, inductanceMh: number): number | null {
  if (!Number.isFinite(supplyV) || !Number.isFinite(inductanceMh) || supplyV <= 0 || inductanceMh <= 0) {
    return null;
  }
  return Math.round((supplyV / inductanceMh) * 100) / 100;
}

export function VeLogArchiveWidget(){
 const [scenario,setScenario]=useState<'maf'|'exhaust'>('maf');
 const [sampling,setSampling]=useState<'fast'|'slow'>('fast');
 const [meta,setMeta]=useState<'present'|'missing'>('present');
 const [context,setContext]=useState<'verified'|'unknown'>('unknown');
 const [logged,setLogged]=useState(false);
 const [archive,setArchive]=useState(false);
 const [feedback,setFeedback]=useState('');
 const ve=volumetricEfficiency(33,2.0,3000,101.3,20,sampling==='fast'&&meta==='present'&&context==='verified');
 const change=(s:'maf'|'exhaust')=>{setScenario(s);setSampling('fast');setMeta('present');setContext('unknown');setLogged(false);setArchive(false);setFeedback('');};
 const record=()=>{
  if(ve===null){setFeedback('Нужны достаточный шаг для данного режима, записанные параметры и согласованная опорная плотность/closed loop B1.');return;}
  setLogged(true);setFeedback('Короткий лог VE зафиксирован.');
 };
 const answer=(guess:'maf'|'exhaust')=>setFeedback(!logged||!archive?'Сначала зафиксируй валидный короткий лог и открой независимый отчёт.':guess===scenario?'Верно: в архиве локализована ветвь, не конкретная деталь. Повторить сопоставимый режим и независимый отчёт.':'Сверь коррекции STFT/LTFT и независимый отчёт выпуска.');
 return <section className={shell} aria-label="Архив объёмной эффективности VE">
  <h3 className="font-extrabold">Интерактив · расчёт VE и частота опроса лога</h3>
  <p className="text-xs text-slate-300">Вымышленный 2,0 л ДВС: 3000 об/мин, опорные BARO 101,3 кПа и IAT 20 °C, MAF = 33 г/с. Это устойчивое окно 1 с; событие 150 мс шаг 200 мс не гарантирует.</p>
  <div className="flex gap-2 flex-wrap"><button className={button+(scenario==='maf'?selected:'')} onClick={()=>change('maf')}>Архив 1</button><button className={button+(scenario==='exhaust'?selected:'')} onClick={()=>change('exhaust')}>Архив 2</button></div>
  <label className="block text-xs">Список PID<select aria-label="Список PID" className="block w-full rounded bg-slate-800 p-2" value={sampling} onChange={e=>setSampling(e.target.value==='fast'?'fast':'slow')}><option value="fast">Сопоставимый устойчивый лог (факт шаг 200 мс)</option><option value="slow">Редкие несопоставимые точки (факт 1200 мс)</option></select></label>
  <label className="block text-xs">TPS и BARO в логе<select aria-label="TPS и BARO" className="block w-full rounded bg-slate-800 p-2" value={meta} onChange={e=>setMeta(e.target.value==='present'?'present':'missing')}><option value="present">Записаны</option><option value="missing">Отсутствуют</option></select></label>
  <label className="block text-xs">Контекст архива<select aria-label="Контекст архива VE" className="block w-full rounded bg-slate-800 p-2" value={context} onChange={e=>setContext(e.target.value==='verified'?'verified':'unknown')}><option value="unknown">Опора/контур/единицы не подтверждены</option><option value="verified">BARO и IAT одной опорной области, MAF г/с; closed loop B1</option></select></label>
  <p className="font-mono" aria-live="polite">{ve===null?'Лог невалиден для оценки VE':`Расчётная VE ≈ ${ve.toLocaleString('ru-RU')}% · STFT под нагрузкой: ${scenario==='maf'?'+18% / LTFT +9%':'≈ 0% / LTFT +1%'}`}</p>
  <button className={button} onClick={record}>Зафиксировать короткий лог</button>
  <button className={button} onClick={()=>setArchive(true)}>Открыть независимый отчёт</button>
  {archive&&<p className="text-sm">{scenario==='maf'?'Независимый отчёт: выпуск в пределах модели. Подача/герметичность и MAF ещё не разделены.':'Независимый профильный отчёт локализовал ограничение выпуска; конкретная деталь требует отдельного подтверждения.'}</p>}
  <div className="flex flex-wrap gap-2"><button className={button} onClick={()=>answer('maf')}>Учёт воздуха/смесь/подача — гипотеза</button><button className={button} onClick={()=>answer('exhaust')}>Ограничение выпуска</button></div>
  {feedback&&<p role="status" className="text-sm text-amber-300">{feedback}</p>}
 </section>;
}

export function CurrentRampArchiveWidget(){
 const [scenario,setScenario]=useState<'pump'|'coil'>('pump');
 const [wires,setWires]=useState<'one'|'two'>('one');
 const [zeroed,setZeroed]=useState<'yes'|'no'>('yes');
 const [scopeCheck,setScopeCheck]=useState<'verified'|'unknown'>('unknown');
 const [recorded,setRecorded]=useState(false);
 const [archive,setArchive]=useState(false);
 const [feedback,setFeedback]=useState('');
 const valid=wires==='one'&&zeroed==='yes'&&scopeCheck==='verified';
 const pumpRpm=fuelPumpRpmFromPeriodMs(10,valid);
 const coilSlope=coilRampSlopeApMs(12,scenario==='coil'?2:4);
 const change=(s:'pump'|'coil')=>{setScenario(s);setWires('one');setZeroed('yes');setScopeCheck('unknown');setRecorded(false);setArchive(false);setFeedback('');};
 const record=()=>{
  if(wires==='two'){setFeedback('Суммарный охват двух встречных токов даёт около нуля, отдельный ток неизвестен.');return;}
  if(zeroed!=='yes'){setFeedback('Сначала выполни обнуление (Zero) DC-клещей.');return;}
  if(scopeCheck!=='verified'){setFeedback('Сначала подтверди масштаб, разрешение и опору полного оборота или сопоставимое напряжение и начальный фронт.');return;}
  setRecorded(true);setFeedback('Токограмма зафиксирована на одном проводе с обнулением.');
 };
 const answer=(guess:'pump'|'coil')=>setFeedback(!recorded||!archive?'Сначала зафиксируй валидный замер клещами и открой независимый отчёт.':guess===scenario?'Верно: ветвь сужена, конкретный дефект не доказан. Нужен независимый контроль после согласованного решения.':'Сверь период/форму пульсаций и наклон dI/dt с отчётом.');
 return <section className={shell} aria-label="Архив токового рампирования">
  <h3 className="font-extrabold">Интерактив · токовые клещи DC и форма тока</h3>
  <p className="text-xs text-slate-300">Готовый синтетический архив, не реальное подключение к топливу/зажиганию. Диапазон/полоса по паспорту; 20/60 А лишь пример.</p>
  <div className="flex gap-2 flex-wrap"><button className={button+(scenario==='pump'?selected:'')} onClick={()=>change('pump')}>Архив 1</button><button className={button+(scenario==='coil'?selected:'')} onClick={()=>change('coil')}>Архив 2</button></div>
  <label className="block text-xs">Охват проводников<select aria-label="Охват проводников" className="block w-full rounded bg-slate-800 p-2" value={wires} onChange={e=>setWires(e.target.value==='one'?'one':'two')}><option value="one">Один выбранный проводник</option><option value="two">Оба провода (+ и −)</option></select></label>
  <label className="block text-xs">Обнуление клещей<select aria-label="Обнуление клещей" className="block w-full rounded bg-slate-800 p-2" value={zeroed} onChange={e=>setZeroed(e.target.value==='yes'?'yes':'no')}><option value="yes">Выполнено (Zero)</option><option value="no">Не выполнено</option></select></label>
  <label className="block text-xs">Проверка записи<select aria-label="Проверка записи тока" className="block w-full rounded bg-slate-800 p-2" value={scopeCheck} onChange={e=>setScopeCheck(e.target.value==='verified'?'verified':'unknown')}><option value="unknown">Шкала, полоса или опора неизвестны</option><option value="verified">{scenario==='pump'?'Шкала и полный оборот подтверждены':'Шкала и одинаковые U / начальный участок подтверждены'}</option></select></label>
  <p className="font-mono" aria-live="polite">{!valid?(wires==='two'?'Суммарный ток около нуля; ток ветви неизвестен':'Требуются обнуление и проверка записи'):scenario==='pump'?`В модели подтверждён полный T_об = 10 мс → ${pumpRpm} об/мин · провал 2 горбов раз за оборот`:`Катушка цил. 2: dI/dt = ${coilSlope?.toLocaleString('ru-RU')} А/мс (соседние: 3,0 А/мс)`}</p>
  <button className={button} onClick={record}>Зафиксировать токограмму</button>
  <button className={button} onClick={()=>setArchive(true)}>Открыть независимый отчёт</button>
  {archive&&<p className="text-sm">{scenario==='pump'?'Внешний отчёт: вход/возврат насоса устойчивы, независимая опора оборота известна; повторяющийся провал усиливает гипотезу внутреннего пути. Подача пока отдельно не подтверждена.':'Отчёт: одинаковые U, режим, масштаб, соседние начальные фронты 3 А/мс; 6 А/мс у цилиндра 2 усиливают гипотезу эффективной L, внутренний дефект не локализован.'}</p>}
  <div className="flex flex-wrap gap-2"><button className={button} onClick={()=>answer('pump')}>Гипотеза внутреннего пути насоса</button><button className={button} onClick={()=>answer('coil')}>Аномальный наклон первичной цепи</button></div>
  {feedback&&<p role="status" className="text-sm text-amber-300">{feedback}</p>}
 </section>;
}

export function mode06UsagePercent(value: number, maxLimit: number, monitorCompleted: boolean): number | null {
  if (!monitorCompleted || !Number.isFinite(value) || !Number.isFinite(maxLimit) || maxLimit <= 0 || value < 0) {
    return null;
  }
  return Math.round((value / maxLimit) * 1000) / 10;
}

export function sentTickUs(syncPulseUs: number): number | null {
  if (!Number.isFinite(syncPulseUs) || syncPulseUs <= 0) return null;
  const tick=syncPulseUs/56;
  // Documented model range; not an automatic physical layer validator.
  return tick>=3 && tick<=90 ? Math.round(tick * 100) / 100 : null;
}

export function sentNibbleFromPulseUs(pulseUs: number, tickUs: number): number | null {
  if (!Number.isFinite(pulseUs) || !Number.isFinite(tickUs) || pulseUs<=0 || tickUs<=0) return null;
  const ticks=pulseUs/tickUs;
  const rounded=Math.round(ticks);
  // Exact synthetic intervals with floating-point tolerance, not SAE timing tolerances.
  if(Math.abs(ticks-rounded)>1e-6) return null;
  const val=rounded-12;
  return val>=0&&val<=15?val:null;
}

export function EcuStrategyArchiveWidget(){
 const [scenario,setScenario]=useState<'substituted'|'permanent'|'limit'>('substituted');
 const [independent,setIndependent]=useState<'no'|'yes'>('no');
 const [readinessChecked,setReadinessChecked]=useState(false);
 const [monitor,setMonitor]=useState<'valid'|'unknown'>('unknown');
 const [feedback,setFeedback]=useState('');
 const usage=mode06UsagePercent(0.42,0.45,monitor==='valid'&&readinessChecked);
 const change=(s:'substituted'|'permanent'|'limit')=>{setScenario(s);setIndependent('no');setReadinessChecked(false);setMonitor('unknown');setFeedback('');};
 const answer=(guess:'substituted'|'permanent'|'limit')=>{
  if(independent!=='yes'||!readinessChecked||(scenario==='limit'&&usage===null)){setFeedback('Сначала открой статус/условия конкретного монитора и независимый отчёт; для доли подтвердить результат и положительный верхний предел.');return;}
  setFeedback(guess===scenario?'Верно: вывод ограничен данным архивом; не маскировать ошибки и не объявлять неполный монитор успешным.':'Сверь тип поля, статус монитора и независимый отчёт.');
 };
 return <section className={shell} aria-label="Архив стратегий ЭБУ и OBD-II">
  <h3 className="font-extrabold">Интерактив · стратегии ЭБУ, Mode $06 и $0A</h3>
  <p className="text-xs text-slate-300">Вымышленные записи, не реальные команды очистки или управление блоком.</p>
  <div className="flex gap-2 flex-wrap"><button className={button+(scenario==='substituted'?selected:'')} onClick={()=>change('substituted')}>Архив 1 · ECT</button><button className={button+(scenario==='permanent'?selected:'')} onClick={()=>change('permanent')}>Архив 2 · PDTC</button><button className={button+(scenario==='limit'?selected:'')} onClick={()=>change('limit')}>Архив 3 · предел</button></div>
  <p className="font-mono text-xs">{scenario==='substituted'?'Расчётный расширенный ECT: 85 °C · вентилятор MAX · активен код цепи':scenario==='permanent'?'Mode $0A: P0420 · $03/$07 пусты · CAT INCOMPLETE':usage===null?'Value 0,42 · Max 0,45 · статус/единицы не подтверждены':`Доля от верхней границы: ${usage}% · абсолютный запас 0,03. Не вероятность отказа.`}</p>
  <button className={button+(readinessChecked?selected:'')} onClick={()=>setReadinessChecked(true)}>Открыть статус монитора и условия</button>
  {readinessChecked&&<p className="text-sm">{scenario==='substituted'?'Поле расчётное, монитор цепи сообщает отклонение. Это не обычный generic PID.':scenario==='permanent'?'Документ модели: CAT не выполнен, зарегистрированное условие разрешения температуры не достигнуто. Наличие PDTC не доказывает повторный отказ.':'Документ модели: данный выполненный тест имеет положительный верхний предел и общие единицы результата/границы.'}</p>}
  {scenario==='limit'&&<label className="block text-xs">Валидность теста<select aria-label="Валидность результата Mode 06" className="block w-full rounded bg-slate-800 p-2" value={monitor} onChange={e=>setMonitor(e.target.value==='valid'?'valid':'unknown')}><option value="unknown">Статус/граница неизвестны</option><option value="valid">Результат выполнен, Max положительный, единицы одинаковы</option></select></label>}
  <label className="block text-xs">Независимый отчёт<select aria-label="Независимая проверка" className="block w-full rounded bg-slate-800 p-2" value={independent} onChange={e=>setIndependent(e.target.value==='yes'?'yes':'no')}><option value="no">Не открыт</option><option value="yes">Открыт</option></select></label>
  {independent==='yes'&&<p className="text-sm">{scenario==='substituted'?'В модели известная подтяжка: вход 5,00 В к опоре; термометр 25 °C; отдельная проверка изолированной модели подтвердила разрыв X1.':scenario==='permanent'?'Отчёт ремонта сохранён, но проверка CAT ещё не завершилась. Не обещать дату удаления PDTC и не повторять сброс.':'В архиве пока нет независимого признака отказа, 0,03 — расстояние до границы в единицах теста. Повторить сопоставимую проверку по документации.'}</p>}
  <div className="flex flex-wrap gap-2"><button className={button} onClick={()=>answer('substituted')}>Расчётное значение и подтверждённый разрыв X1</button><button className={button} onClick={()=>answer('permanent')}>Незавершённый CAT и PDTC</button><button className={button} onClick={()=>answer('limit')}>Доля от предела, не прогноз ресурса</button></div>
  {feedback&&<p role="status" className="text-sm text-amber-300">{feedback}</p>}
 </section>;
}

export function SentUdsArchiveWidget(){
 const [scenario,setScenario]=useState<'sent'|'uds'|'denied'>('sent');
 const [tool,setTool]=useState<'dmm'|'dso'>('dmm');
 const [profile,setProfile]=useState<'unknown'|'confirmed'>('unknown');
 const [checked,setChecked]=useState(false);
 const [feedback,setFeedback]=useState('');
 const tick=sentTickUs(168);
 const nibble=tick===null?null:sentNibbleFromPulseUs(51,tick);
 const change=(s:'sent'|'uds'|'denied')=>{setScenario(s);setTool('dmm');setProfile('unknown');setChecked(false);setFeedback('');};
 const answer=(guess:'sent'|'uds'|'denied')=>{
  if(scenario==='sent'&&(tool!=='dso'||profile!=='confirmed')){setFeedback('DC-среднее не кодирует ниббл. Нужна архивная DSO запись, подтверждённая калибровка и профиль.');return;}
  if(!checked){setFeedback('Сначала открой архивный отчёт CRC или NRC.');return;}
  setFeedback(guess===scenario?'Верно: вывод по данной записи, не доказательство общего здоровья блока/датчика. При отказе доступа — остановка.':'Сверь профиль и независимый факт либо значение NRC.');
 };
 return <section className={shell} aria-label="Архив SENT и UDS">
  <h3 className="font-extrabold">Интерактив · архив SENT и отрицательные ответы UDS</h3>
  <p className="text-xs text-slate-300">Только готовые вымышленные записи; не подключаются к автомобилю, не отправляют команды, не обходят защиту.</p>
  <div className="flex gap-2 flex-wrap"><button className={button+(scenario==='sent'?selected:'')} onClick={()=>change('sent')}>Архив 1 · SENT</button><button className={button+(scenario==='uds'?selected:'')} onClick={()=>change('uds')}>Архив 2 · NRC 22</button><button className={button+(scenario==='denied'?selected:'')} onClick={()=>change('denied')}>Архив 3 · NRC 33</button></div>
  {scenario==='sent'&&<><label className="block text-xs">Запись прибора<select aria-label="Выбор прибора" className="block w-full rounded bg-slate-800 p-2" value={tool} onChange={e=>{setTool(e.target.value==='dso'?'dso':'dmm');setChecked(false);}}><option value="dmm">Мультиметр DC (среднее)</option><option value="dso">Готовый DSO архив</option></select></label><label className="block text-xs">Профиль записи<select aria-label="Профиль SENT" className="block w-full rounded bg-slate-800 p-2" value={profile} onChange={e=>{setProfile(e.target.value==='confirmed'?'confirmed':'unknown');setChecked(false);}}><option value="unknown">Sync/формат неизвестны</option><option value="confirmed">Калибровка/падающие фронты и формат подтверждены</option></select></label></>}
  <p className="font-mono text-xs">{scenario==='sent'?(tool==='dmm'?'DC: в модели около 2,5 В; физический смысл не установлен':profile==='confirmed'?`Sync 168 мкс → ${tick} мкс/тик · 51 мкс между фронтами → ниббл ${nibble}`:'Интервалы видны, но профиль не подтверждён'):scenario==='uds'?'Ответ архива: 0x7F 31 22':'Ответ архива: 0x7F 31 33'}</p>
  <button className={button+(checked?selected:'')} onClick={()=>setChecked(true)}>Открыть отчёт CRC / NRC</button>
  {checked&&<p className="text-sm">{scenario==='sent'?'Декодер фиксирует CRC-ошибки. Нужны сверка профиля, фронтов, опоры и независимое наблюдение. EMI — гипотеза, не доказанная деталь.':scenario==='uds'?'NRC 0x22: условия не выполнены; отчёт модели показывает недостающее разрешённое условие. Не доказывает исправность блока.':'NRC 0x33: запрошенный доступ не разрешён. Конкретный шлюз не установлен; остановка, только штатный авторизованный сервис.'}</p>}
  <div className="flex flex-wrap gap-2"><button className={button} onClick={()=>answer('sent')}>Проверить профиль и сигнал при CRC-ошибках</button><button className={button} onClick={()=>answer('uds')}>NRC 22 — сверить предусмотренные условия</button><button className={button} onClick={()=>answer('denied')}>NRC 33 — остановить неразрешённое действие</button></div>
  {feedback&&<p role="status" className="text-sm text-amber-300">{feedback}</p>}
 </section>;
}

export function leakDownPercent(inputBar: number, cylinderBar: number, tdcCompressionConfirmed: boolean): number | null {
  if (!tdcCompressionConfirmed || !Number.isFinite(inputBar) || !Number.isFinite(cylinderBar) || inputBar <= 0 || cylinderBar < 0 || cylinderBar > inputBar) {
    return null;
  }
  return Math.round(((inputBar - cylinderBar) / inputBar) * 1000) / 10;
}

export function orderFrequencyHz(rpm: number, order: number): number | null {
  if (!Number.isFinite(rpm) || !Number.isFinite(order) || rpm <= 0 || order <= 0) return null;
  return Math.round((rpm / 60) * order * 100) / 100;
}

export function busCurrentAmps(powerW: number, voltageV: number): number | null {
  if (!Number.isFinite(powerW) || !Number.isFinite(voltageV) || powerW < 0 || voltageV <= 0) return null;
  return Math.round((powerW / voltageV) * 100) / 100;
}

export function MechNvhArchiveWidget(){
 const [scenario,setScenario]=useState<'leakdown'|'nvh'>('leakdown');
 const [check,setCheck]=useState<'none'|'valid'>('none');
 const [report,setReport]=useState(false);
 const [feedback,setFeedback]=useState('');
 const leak=leakDownPercent(6.0,4.2,check==='valid');
 const t1=orderFrequencyHz(600,1);
 const e2=orderFrequencyHz(1800,2);
 const change=(s:'leakdown'|'nvh')=>{setScenario(s);setCheck('none');setReport(false);setFeedback('');};
 const answer=(guess:'leakdown'|'nvh')=>{
  if(check!=='valid'||!report){setFeedback('Сначала подтверди параметры готового архива и открой отдельный отчёт.');return;}
  setFeedback(guess===scenario?'Верно: приоритет ветви подтверждён в этом архиве; деталь не доказана.':'Сверь направление утечки и привязку частоты к скорости/оборотам.');
 };
 return <section className={shell} aria-label="Архив механики и NVH">
  <h3 className="font-extrabold">Интерактив · Leak-Down и частотный NVH</h3>
  <p className="text-xs text-slate-300">Безразборная диагностика до снятия ГБЦ или замены подушек ДВС.</p>
  <div className="flex gap-2 flex-wrap"><button className={button+(scenario==='leakdown'?selected:'')} onClick={()=>change('leakdown')}>Архив 1 (Leak-Down)</button><button className={button+(scenario==='nvh'?selected:'')} onClick={()=>change('nvh')}>Архив 2 (NVH)</button></div>
  <label className="block text-xs">{scenario==='leakdown'?'Условия готового отчёта':'Два готовых интервала при 80 км/ч'}<select aria-label="Условие проверки" className="block w-full rounded bg-slate-800 p-2" value={check} onChange={e=>setCheck(e.target.value==='valid'?'valid':'none')}><option value="none">Не подтверждено</option><option value="valid">{scenario==='leakdown'?'Калиброванный архив, ВМТ сжатия':'Два интервала, различные RPM'}</option></select></label>
  <p className="font-mono text-xs">{scenario==='leakdown'?(leak===null?'Нужен валидный архив':`Относительный отступ: 6,0 → 4,2 бар = ${leak}%`):`Пик вибрации: 10 Гц · T1 колеса (600 об/мин): ${t1} Гц · E2 (1800): ${e2} Гц`}</p>
  <button className={button+(report?selected:'')} onClick={()=>setReport(true)}>Открыть независимый отчёт</button>
  {report&&<p className="text-sm">{scenario==='leakdown'?'В отчёте выпускной путь, а причина конкретной детали ещё не установлена.':'Пик 10 Гц стабилен при смене передачи и совпадает с T1 вращения колеса.'}</p>}
  <div className="flex flex-wrap gap-2"><button className={button} onClick={()=>answer('leakdown')}>Приоритет выпускной ветви</button><button className={button} onClick={()=>answer('nvh')}>Приоритет скорости колеса T1</button></div>
  {feedback&&<p role="status" className="text-sm text-amber-300">{feedback}</p>}
 </section>;
}

export function ModernSystemsArchiveWidget(){
 const [scenario,setScenario]=useState<'lpg'|'mhev'>('lpg');
 const [step,setStep]=useState<'no'|'yes'>('no');
 const [report,setReport]=useState(false);
 const [feedback,setFeedback]=useState('');
 const i48=busCurrentAmps(2400,48);
 const i12=busCurrentAmps(2400,12);
 const change=(s:'lpg'|'mhev')=>{setScenario(s);setStep('no');setReport(false);setFeedback('');};
 const answer=(guess:'lpg'|'mhev')=>{
  if(step!=='yes'||!report){setFeedback('Сначала сопоставь готовые записи и открой отдельный отчёт.');return;}
  setFeedback(guess===scenario?'Верно: приоритет ветви подтверждён в этом архиве; деталь не доказана.':'Сверь архивы топлива и разрешение DC-DC.');
 };
 return <section className={shell} aria-label="Архив ГБО и 48 В MHEV">
  <h3 className="font-extrabold">Интерактив · ГБО и 48 В MHEV</h3>
  <p className="text-xs text-slate-300">Вымышленный архив: отделение газовой системы и расчёт токов 48 В vs 12 В.</p>
  <div className="flex gap-2 flex-wrap"><button className={button+(scenario==='lpg'?selected:'')} onClick={()=>change('lpg')}>Архив 1 (ГБО)</button><button className={button+(scenario==='mhev'?selected:'')} onClick={()=>change('mhev')}>Архив 2 (48 В)</button></div>
  <p className="font-mono text-xs">{scenario==='lpg'?'LTFT: −20% · жалобы на утренний и горячий пуск':`P = 2400 Вт → 48 В: ${i48} А · 12 В: ${i12} А (равное R, идеальная модель: I²R ниже в 16×)`}</p>
  <button className={button+(step==='yes'?selected:'')} onClick={()=>setStep('yes')}>{scenario==='lpg'?'Сопоставить готовые логи бензин/газ':'Открыть сервисный журнал DC-DC'}</button>
  <button className={button+(report?selected:'')} onClick={()=>setReport(true)}>Открыть независимый отчёт</button>
  {report&&<p className="text-sm">{scenario==='lpg'?'Сопоставимые режимы; профильный отчёт подтвердил утечку в LPG ветви этой модели.':'48 В ветвь работает; в журнале 12 В ток отсутствует, разрешение DC-DC не установлено.'}</p>}
  <div className="flex flex-wrap gap-2"><button className={button} onClick={()=>answer('lpg')}>Ветвь ГБО (утечка редуктора)</button><button className={button} onClick={()=>answer('mhev')}>Ветвь DC-DC: требуется проверить разрешение</button></div>
  {feedback&&<p role="status" className="text-sm text-amber-300">{feedback}</p>}
 </section>;
}
