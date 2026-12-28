import {OrderEvidence,OrderFeedback} from './OrderEvidence';
import {useState} from 'react';
import {signalTrace,signalMotor,type SignalRecord,type ScopeChannel} from './advancedModel';
import {isSignalCase,POINTS,SCOPE_NODES,type ScopeLead,type ScopeNode,type GameState,type Action} from './model';
export const signalRecordText=(r:SignalRecord)=>r.kind==='scope'?'Двухканальная запись · '+(r.value?'в полученном сигнале отсутствует импульс':'формы сигналов совпадают'):r.kind==='motor'?'Мотортестер · минимальный относительный вклад '+r.value:'Независимый механический контроль · индекс '+r.value+'/100';
export default function SignalOrder({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 const [time,setTime]=useState(2),[two,setTwo]=useState(true);
 if(!isSignalCase(s.variant))return null;
 const fault=s.variant;
 const wiring=s.scopeWiring||{A:null,B:null,ref:null,selected:'A' as const};
 const path=(node:ScopeNode)=>{const pts=[];for(let i=0;i<=400;i++){const t=i/400*time*10;const val=s.lights&&!s.isolated&&wiring.ref==='scopeGround'&&node!=='scopeGround'?signalTrace(fault,s.repaired,t,(node==='scopeSource'?'A':'B') as ScopeChannel):0;pts.push((i?'L':'M')+(10+i/400*300).toFixed(2)+' '+(132-val*20).toFixed(2));}return pts.join(' ');};
 return <><div className="card controls signal-order"><h3>Осциллограф и мотортестер</h3><OrderEvidence state={s} testId="signal-checklist"/><p>Две точки сигнальной цепи, четыре сравнительных импульса двигателя, отдельный нормализованный контроль. Не делай механический вывод только по относительному вкладу.</p>
 <div className="control-grid"><button onClick={()=>run({type:'toggleLights'})}>{s.lights?'Остановить двигатель':'Запустить двигатель'}</button><button onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить питание цепи':'Отключить питание цепи'}</button></div>
 <div className="meter"><h4>Подключение осциллографа</h4><div className="control-grid">{(['A','B','ref'] as ScopeLead[]).map(lead=><button key={lead} data-testid={'scope-lead-'+lead} aria-pressed={wiring.selected===lead} disabled={s.phase==='repair'} onClick={()=>run({type:'scopeSelect',lead})}>{lead==='ref'?'Опора':lead}: {wiring[lead]?POINTS[wiring[lead]!]:'не подключён'}</button>)}</div>
 {s.phase!=='repair'&&<div className="control-grid">{SCOPE_NODES.map(node=><button key={node} data-testid={'scope-node-'+node} onClick={()=>run({type:'scopeProbe',node})}>{POINTS[node]}</button>)}</div>}
 <button onClick={()=>run({type:'scopeClear'})}>Снять щупы осциллографа</button></div>
 {s.phase!=='repair'&&<><div className="lab-controls"><label>Время / деление<select value={time} onChange={e=>setTime(Number(e.target.value))}><option value={.5}>0,5 мс</option><option value={2}>2 мс</option><option value={5}>5 мс</option><option value={10}>10 мс</option></select></label><button onClick={()=>setTwo(!two)}>{two?'A + B':'Только A'}</button></div>
 <svg className="scope-plot" viewBox="0 0 320 154" aria-label="Осциллограф источника и полученного сигнала">{Array.from({length:11},(_,i)=><line key={i} x1={10+i*30} x2={10+i*30} y1="12" y2="132"/>)}{wiring.A&&wiring.ref==='scopeGround'&&<path d={path(wiring.A)} stroke="#9be3a7" strokeWidth="2" fill="none"/>}{two&&wiring.B&&wiring.ref==='scopeGround'&&<path d={path(wiring.B)} stroke="#eac474" strokeWidth="1.8" fill="none" strokeDasharray="5 2"/>}<text x="12" y="146">A зелёный · B жёлтый · {time*10} мс</text></svg>
 <button className="primary" onClick={()=>run({type:'recordSignal',kind:'scope',timeDiv:time,channels:two})}>Записать два канала осциллографа</button>
 <svg className="scope-plot" viewBox="0 0 320 120" aria-label="Относительный вклад цилиндров">{signalMotor(fault,s.repaired).map((val,i)=>{const v=s.lights&&!s.isolated?val:0;return <g key={i}><path d={`M${12+i*76} 92 Q${38+i*76} ${92-v*.76} ${64+i*76} 92`} stroke="#bdd5a0" strokeWidth="3" fill="none"/><text x={38+i*76} y="111" textAnchor="middle">{i+1}: {v}</text></g>})}</svg>
 <div className="lab-options"><button onClick={()=>run({type:'recordSignal',kind:'motor'})}>Записать сравнительный вклад</button><button onClick={()=>run({type:'recordSignal',kind:'mechanical'})}>Получить независимый контроль</button></div></>}
 {(s.signal||[]).length>0&&<div className="journal"><h3>Сравнительные записи</h3><ol>{s.signal?.map((r,i)=><li key={i}><span>{signalRecordText(r)}</span><small>{r.afterRepair?'после':'до'} устранения причины</small></li>)}</ol></div>}
 </div>
 {s.phase==='diagnose'&&<div className="card decision"><h3>Вывод</h3><div className="lab-options"><button onClick={()=>run({type:'diagnose',fault:'signalDropout'})}>Непостоянный контакт сигнальной цепи</button><button onClick={()=>run({type:'diagnose',fault:'cylinderWeak'})}>Подтверждено отклонение цилиндра, нужна механическая часть</button></div></div>}
 {s.phase==='repair'&&<div className="card decision"><button className="primary" onClick={()=>run({type:'repair',fault:s.guess!})}>{s.guess==='signalDropout'?'Восстановить сигнальный контакт':'Передать механику и принять результат'}</button></div>}
 {s.phase==='retest'&&<div className="card decision"><button className="primary" onClick={()=>run({type:'finish'})}>Выдать автомобиль</button></div>}
 <OrderFeedback state={s}/><button className="hint" onClick={()=>run({type:'hint'})}>Спросить у мастера</button></>;
}
