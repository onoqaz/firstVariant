import {signalCommand} from './vehicleCommands';
import {SCOPE_SCREEN,scopeSamplesPath} from './scopeDisplay';
import {sampleBits,type SignalCaptureRecord} from './signalCapture';
import {MentorGuidance} from './OrderEvidence';
import ScopeInstrument from './ScopeInstrument';
import MechanicalStation from './MechanicalStation';
import MotorTester from './MotorTester';
import {signalTrace,signalMotor,type SignalRecord,type ScopeChannel} from './advancedModel';
import {isSignalCase,scopeReady,hasRetest,type GameState,type Action} from './model';
import type {ReactNode} from 'react';
import {SIGNAL_CONTACTS,type SignalContact,type SignalWorkAction} from './signalWork';
import {mechanicalReady} from './mechanicalEvidence';
export const signalRecordText=(r:SignalRecord)=>r.kind==='scope'?'Двухканальная запись · '+(r.capture?'источник '+r.capture.sourcePulses+' имп. · пропущено '+r.capture.missingPulses:r.value?'в полученном сигнале отсутствует импульс':'формы сигналов совпадают'):r.kind==='motor'?'Мотортестер · минимальный относительный вклад '+r.value:'Независимый механический контроль · '+(r.mechanical?'цилиндры '+r.mechanical.rows.map(row=>row.value).join(' / ')+'; минимум ':'индекс ')+r.value+'/100';
function FrozenScope({capture:c,after}:{capture:SignalCaptureRecord;after:boolean}){
 const g=SCOPE_SCREEN,settings=c.settings,point=(p:string)=>p==='scopeSource'?'До соединения':'После соединения';
 return <details className="scope-frozen" data-testid="scope-captured-frame" data-stage={after?'after':'before'}>
  <summary>Сохранённый кадр · {settings.timeDiv} мс/дел · {settings.voltDiv} В/дел · {settings.trigger?'фронт A':'свободная'}</summary>
  <svg viewBox="0 0 320 132" className="scope-plot" aria-label="Сохранённые измеренные трассы A и B">
   <rect x={g.x} y={g.y} width={g.width} height={g.height} fill="#102127" stroke="#50706b"/>
   {Array.from({length:11},(_,i)=><line key={i} x1={g.x+i*g.width/10} x2={g.x+i*g.width/10} y1={g.y} y2={g.y+g.height} stroke="#35504f" strokeWidth=".7"/>)}
   {Array.from({length:7},(_,i)=><g key={i}><line x1={g.x} x2={g.x+g.width} y1={g.y+g.height-i*g.height/6} y2={g.y+g.height-i*g.height/6} stroke="#35504f" strokeWidth=".7"/><text x={g.x-4} y={g.y+g.height-i*g.height/6+3} textAnchor="end" fontSize="8" fill="#b1c8c3">{i*settings.voltDiv}</text></g>)}
   <path data-testid="scope-captured-A" d={scopeSamplesPath(sampleBits(c.aSamples),settings.voltDiv)} stroke="#91e8a6" strokeWidth="2" fill="none"/>
   <path data-testid="scope-captured-B" d={scopeSamplesPath(sampleBits(c.bSamples),settings.voltDiv)} stroke="#f0cb79" strokeWidth="1.9" strokeDasharray="5 3" fill="none"/>
   <text x={g.x} y="124" fontSize="9" fill="#b1c8c3">0</text><text x={g.x+g.width} y="124" textAnchor="end" fontSize="9" fill="#b1c8c3">{settings.timeDiv*10} мс</text>
  </svg>
  <small>A · {point(c.A)} · B · {point(c.B)} · опора — масса · {c.sourcePulses} полных импульсов источника, {c.missingPulses} без ответа.</small>
 </details>;
}
export function SignalService({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 if(!isSignalCase(s.variant))return null;
 if(s.phase==='done')return <div className="success"><b>✓ Заказ завершён</b><span>Двигатель работает.</span></div>;
 const command=signalCommand(s);
 const fault=s.variant,active=s.lights&&!s.isolated,working=s.phase!=='repair';
 const wiring=s.scopeWiring||{A:null,B:null,ref:null,selected:'A' as const};
 const contribution=signalMotor(fault,s.repaired);
 return <><div className="card controls signal-order"><h3>Осциллограф и мотортестер</h3>
 <div className="control-grid"><button aria-pressed={command.pressed} disabled={command.disabled} onClick={()=>run(command.action)}>{command.label}</button><button onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить питание цепи':'Отключить питание цепи'}</button></div>
 <ScopeInstrument wiring={wiring} active={active} working={working} ready={scopeReady(s)}
 readVoltage={(node,t)=>node==='scopeGround'?0:signalTrace(fault,s.repaired,t,(node==='scopeSource'?'A':'B') as ScopeChannel)}
 onSelect={lead=>run({type:'scopeSelect',lead})} onConnect={node=>run({type:'scopeProbe',node})} onClear={()=>run({type:'scopeClear'})}
 onRecord={settings=>run({type:'recordSignal',kind:'scope',settings})}/>
 <p className="tiny">Записи по желанию. Независимый механический архив доступен у профильного поста.</p>
 {working&&<MotorTester key={s.seed+'-'+s.repaired} active={active} values={contribution} onRecord={()=>run({type:'recordSignal',kind:'motor'})}/>}
 {(s.signal||[]).length>0&&<div className="journal"><h3>Сравнительные записи</h3><ol>{s.signal?.map((r,i)=><li key={i}><span>{signalRecordText(r)}</span><small>{r.afterRepair?'после':'до'} устранения причины</small>{r.capture&&<FrozenScope capture={r.capture} after={r.afterRepair}/>}</li>)}</ol></div>}
 </div>
 <SignalContacts state={s} run={run}/>
 {s.phase==='retest'&&<div className="card decision"><p data-testid="signal-issue-readiness">{hasRetest(s)?'Сигналы и работа двигателя восстановлены. Можно выдать автомобиль.':'Проверь сигнал и вклад цилиндров при работающем двигателе.'}</p><button className="primary" onClick={()=>run({type:'finish'})}>Выдать автомобиль</button><button className="secondary" onClick={()=>run({type:'retryOrder'})}>Начать заявку заново</button></div>}
 <MentorGuidance/></>;
}

function SignalContacts({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 const removed=s.signalWork?.removed,act=(action:SignalWorkAction)=>run({type:'signalWork',action});
 const node=(part:SignalContact,children:ReactNode)=><g key={part} role="button" tabIndex={0} aria-label={'Снять '+SIGNAL_CONTACTS[part].label} data-testid={'signal-contact-'+part} onClick={()=>act({type:'remove',part})} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();act({type:'remove',part});}}}>{children}</g>;
 return <div className="card harness-card" data-testid="signal-contacts"><h3>Сигнальное соединение</h3><p className="tiny">Для работы с контактами останови двигатель, сними щупы и отключи питание.</p>
 <svg className="harness-route connector-graphic" viewBox="0 0 320 154" aria-label="Сигнальный контакт и контакт сигнальной массы">
 <rect x="15" y="12" width="290" height="130" rx="8" fill="#2b4143" stroke="#9fb3ae"/>
 {(['signal','ground'] as const).map((part,i)=>{const y=i?110:48;return <g key={part}><path d={'M30 '+y+'H123M180 '+y+'H290'} stroke={i?'#839e9d':'#86b4a1'} strokeWidth="6"/><text x="30" y={y-18}>{i?'Сигнальная масса':'Сигнал · до / после'}</text>{removed===part?<rect x="126" y={y-10} width="53" height="20" fill="#18282b"/>:node(part,<><rect x="123" y={y-13} width="57" height="26" rx="4" fill="#c5ae76" stroke="#ead294" strokeWidth="2"/><path d={'M132 '+y+'H171'} stroke="#596b64" strokeWidth="4"/><rect x="105" y={y-20} width="94" height="40" fill="transparent"/></>)}</g>;})}
 </svg>
 {removed&&<div className="control-grid"><button data-testid="signal-install-new" onClick={()=>act({type:'replace'})}>{SIGNAL_CONTACTS[removed].replacement}</button><button data-testid="signal-install-old" onClick={()=>act({type:'reinstall'})}>Установить прежнюю клемму</button></div>}</div>;
}
export function MechanicalPost({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 if(!isSignalCase(s.variant))return null;
 const command=signalCommand(s);
 const mechanical=(s.signal||[]).find(r=>r.kind==='mechanical'&&r.afterRepair===s.repaired),report=s.signalWork?.mechanicalReport;
 return <div className="card controls" data-testid="mechanical-post"><h3>Независимый механический пост</h3><p>Механик проверяет цилиндры отдельным способом; работа не относится к электрическому ремонту. Передача и итог моделируются, без процедуры ремонта реального двигателя.</p>
 <div className="control-grid"><button aria-pressed={command.pressed} disabled={command.disabled} onClick={()=>run(command.action)}>{command.label}</button><button onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить питание цепи':'Отключить питание цепи'}</button></div>
 {(s.scopeWiring?.A||s.scopeWiring?.B||s.scopeWiring?.ref)&&<button onClick={()=>run({type:'scopeClear'})}>Снять щупы осциллографа</button>}
 <MechanicalStation key={s.seed+'-'+s.repaired} state={s} fault={s.variant} record={mechanical} run={run}/>
 <button data-testid="mechanical-dispatch" onClick={()=>run({type:'signalWork',action:{type:'dispatch'}})}>Передать механику на профильный пост</button>
 {report&&report!=='none'&&<p data-testid="mechanical-service-report" role="status">{report==='completed'?'Механический пост: профильная работа завершена. Доступен повторный архив.':'Механический пост: отклонений не обнаружено. Электрическая цепь не изменена.'}</p>}
 <p className="tiny">{mechanicalReady(s)?'Сравни независимые записи, затем вернись к сигнальному посту для контроля двигателя.':'Для независимого архива останови двигатель, сними приборы и отключи питание.'}</p></div>;
}
export default function SignalOrder({state:s}:{state:GameState;run?:(a:Action)=>void}){
 if(!isSignalCase(s.variant))return null;
 return <div className="card controls" data-testid="signal-summary"><h3>Осциллограф и мотортестер</h3><p>Сигналы и вклад цилиндров проверяются у контрольного блока рядом с машиной. Независимый механический архив и передача механику доступны у профильного поста. Записи по желанию.</p><MentorGuidance state={s}/></div>;
}
