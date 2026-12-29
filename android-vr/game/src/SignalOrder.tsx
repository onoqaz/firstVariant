import {OrderEvidence,OrderFeedback} from './OrderEvidence';
import ScopeInstrument from './ScopeInstrument';
import {signalTrace,signalMotor,type SignalRecord,type ScopeChannel} from './advancedModel';
import {isSignalCase,scopeReady,type GameState,type Action} from './model';
export const signalRecordText=(r:SignalRecord)=>r.kind==='scope'?'Двухканальная запись · '+(r.value?'в полученном сигнале отсутствует импульс':'формы сигналов совпадают'):r.kind==='motor'?'Мотортестер · минимальный относительный вклад '+r.value:'Независимый механический контроль · индекс '+r.value+'/100';
export default function SignalOrder({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 if(!isSignalCase(s.variant))return null;
 const fault=s.variant,active=s.lights&&!s.isolated,working=s.phase!=='repair';
 const wiring=s.scopeWiring||{A:null,B:null,ref:null,selected:'A' as const};
 const contribution=signalMotor(fault,s.repaired),mechanical=(s.signal||[]).find(r=>r.kind==='mechanical'&&r.afterRepair===s.repaired);
 return <><div className="card controls signal-order"><h3>Осциллограф и мотортестер</h3>
 <div className="control-grid"><button onClick={()=>run({type:'toggleLights'})}>{s.lights?'Остановить двигатель':'Запустить двигатель'}</button><button onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить питание цепи':'Отключить питание цепи'}</button></div>
 <ScopeInstrument wiring={wiring} active={active} working={working} ready={scopeReady(s)}
 readVoltage={(node,t)=>node==='scopeGround'?0:signalTrace(fault,s.repaired,t,(node==='scopeSource'?'A':'B') as ScopeChannel)}
 onSelect={lead=>run({type:'scopeSelect',lead})} onConnect={node=>run({type:'scopeProbe',node})} onClear={()=>run({type:'scopeClear'})}
 onRecord={(timeDiv,channels)=>run({type:'recordSignal',kind:'scope',timeDiv,channels})}/>
 <OrderEvidence state={s} testId="signal-checklist"/>
 {working&&<><section className="scope-secondary"><h4>Мотортестер · относительный вклад</h4><p>Сравни вклад четырёх цилиндров. Индекс около 100 — условная база этой модели, не давление компрессии и не абсолютная мощность.</p>
 <svg className="scope-plot motor-display" viewBox="0 0 320 124" role="img" aria-label="Относительный вклад цилиндров, модельный индекс"><line x1="10" x2="310" y1="26" y2="26" strokeDasharray="4 3"/><text x="308" y="18" textAnchor="end">База 100</text>{contribution.map((val,i)=>{const v=active?val:0;return <g key={i}><rect x={21+i*76} y={96-v*.7} width="34" height={v*.7} rx="3" fill="#9dc3ad"/><text x={38+i*76} y={active?Math.max(11,90-v*.7):85} textAnchor="middle">{active?v:'—'}</text><text x={38+i*76} y="112" textAnchor="middle">Цил. {i+1}</text></g>})}</svg>
 <button onClick={()=>run({type:'recordSignal',kind:'motor'})}>Записать сравнительный вклад</button></section>
 <section className="scope-secondary"><h4>Независимый механический контроль</h4><p>Отдельный модельный тест состояния цилиндра, не вывод по осциллограмме. Сопоставь результат с относительным вкладом и сигналом.</p><div className="scope-mechanical-value" data-testid="mechanical-control-value">{mechanical?'Записанный индекс: '+mechanical.value+'/100':'Пока нет записи независимой проверки'}</div><button onClick={()=>run({type:'recordSignal',kind:'mechanical'})}>Получить независимый контроль</button></section></>}
 {(s.signal||[]).length>0&&<div className="journal"><h3>Сравнительные записи</h3><ol>{s.signal?.map((r,i)=><li key={i}><span>{signalRecordText(r)}</span><small>{r.afterRepair?'после':'до'} устранения причины</small></li>)}</ol></div>}
 </div>
 {s.phase==='diagnose'&&<div className="card decision"><h3>Вывод</h3><div className="lab-options"><button onClick={()=>run({type:'diagnose',fault:'signalDropout'})}>Непостоянный контакт сигнальной цепи</button><button onClick={()=>run({type:'diagnose',fault:'cylinderWeak'})}>Подтверждено отклонение цилиндра, нужна механическая часть</button></div></div>}
 {s.phase==='repair'&&<div className="card decision"><button className="primary" onClick={()=>run({type:'repair',fault:s.guess!})}>{s.guess==='signalDropout'?'Восстановить сигнальный контакт':'Передать механику и принять результат'}</button></div>}
 {s.phase==='retest'&&<div className="card decision"><button className="primary" onClick={()=>run({type:'finish'})}>Выдать автомобиль</button></div>}
 <OrderFeedback state={s}/><button className="hint" aria-describedby={s.phase==='diagnose'||s.phase==='retest'?'mentor-hint-state':undefined} onClick={()=>run({type:'hint'})}>Спросить у мастера</button></>;
}
