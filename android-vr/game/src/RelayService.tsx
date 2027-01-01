import type {ReactNode,KeyboardEvent} from 'react';
import {RELAY_SERVICE,RELAY_COMPONENT_POINTS,relayServiceBlockers,relayComponentExposed,type RelayTarget,type RelayComponentPoint} from './relayWork';
import {meterText,type GameState,type Action} from './model';
export function RelayOrderControls({state:s,run,resume,onResume}:{state:GameState;run:(a:Action)=>void;resume?:RelayTarget;onResume?:()=>void}){
 const blockers=relayServiceBlockers(s),componentProbes=resume===s.relayWork?.target&&[s.red,s.black].every(p=>p===null||relayComponentExposed(s,p)),canResume=blockers.length===0||!!componentProbes&&s.isolated&&!s.lights&&!s.jumper&&!s.clampWire;
 return <section className="card" data-testid="relay-world-info">
  <h3>Управление цепью фар</h3>
  <div className="control-grid" data-testid="relay-order-controls">
   <button data-testid="relay-load" aria-pressed={s.lights} disabled={!!s.isolated} onClick={()=>run({type:'toggleLights'})}>{s.lights?'Выключить фары':'Включить фары'}</button>
   <button data-testid="relay-power" aria-pressed={!s.isolated} disabled={!!(s.lights||s.red||s.black||s.clampWire)} onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить питание цепи':'Отключить питание цепи'}</button>
   {(s.red||s.black||s.clampWire)&&<button data-testid="relay-clear" onClick={()=>run({type:'clearProbes'})}>Снять щупы и клещи</button>}
  </div>
  <p className="tiny" data-testid="relay-location-guide">Под капотом найди бирюзовую табличку «Реле K1» или «Разъём команды S1». Коснись названия или метки, чтобы открыть саму деталь.</p>
  <p className="tiny" data-testid="relay-power-status">{s.isolated?'Питание отключено':'Питание подключено'} · команда фар {s.lights?'вкл.':'выкл.'}</p>
  {resume&&onResume&&<><button className="primary" data-testid="relay-resume-part" disabled={!canResume} onClick={onResume}>Вернуться к детали · {RELAY_SERVICE.targets[resume].dialog}</button>{!canResume&&<ul className="tiny" data-testid="relay-order-blockers">{blockers.map(b=><li key={b}>{b}</li>)}</ul>}</>}
  <button data-testid="relay-retry" className="secondary" onClick={()=>run({type:'retryOrder'})}>Начать заявку заново</button>
 </section>;
}
const componentPins:Record<RelayTarget,{point:RelayComponentPoint;label:string;x:number;y:number}[]>={
 K1:[{point:'relayPart30',label:'30',x:84,y:76},{point:'relayPart87',label:'87',x:256,y:76},{point:'relayPart85',label:'85',x:84,y:132},{point:'relayPart86',label:'86',x:256,y:132}],
 S1:[{point:'relayS1Wire',label:'Жила',x:64,y:100},{point:'relayS1Contact',label:'Клемма',x:276,y:100}]
};
function ComponentMeter({state:s,target,run}:{state:GameState;target:RelayTarget;run:(a:Action)=>void}){
 const selected=s.tool&&s.mode==='ohm',pins=componentPins[target],probe=(p:RelayComponentPoint)=>run({type:'probe',point:p}),bench=!!s.relayWork?.benchOn,lead=(p:RelayComponentPoint)=>s.red===p?'#f27965':s.black===p?'#d3e3df':'#b9a66e';
 const contactLeads=[s.red,s.black].every(p=>p===null||p==='relayPart30'||p==='relayPart87');
 return <div className="task" data-testid="relay-component-test">
  <div className="control-grid"><b>Снятый {target==='K1'?'K1':'контакт S1'}</b>{s.tool?<button data-testid="relay-component-ohm" aria-pressed={selected} onClick={()=>run({type:'mode',mode:'ohm'})}>Ω</button>:<span>Мультиметр в сумке</span>}</div>
  {s.tool&&<div className="meter" data-testid="relay-component-reading"><div className="lcd">{meterText(s)} <small>{s.mode==='ohm'?'Ω':'В'}</small></div><small>{selected?(s.next==='red'?'Красный щуп':'Чёрный щуп'):'Выбери режим Ω'}</small></div>}
  <svg className="harness-route" viewBox="0 0 340 166" role="group" aria-label="Контакты снятой детали">
   <rect x="6" y="6" width="328" height="154" rx="9" fill="#172a30" stroke="#657e82"/>
   {target==='K1'?<><rect x="43" y="40" width="254" height="112" rx="10" fill="#42494c" stroke="#a0b4b1"/><text x="170" y="28" textAnchor="middle" fill="#e4eadf" fontSize="14">K1 · 12 В</text></>:<><path d="M27 100H136" stroke="#a77958" strokeWidth="17"/><rect x="132" y="83" width="144" height="34" rx="6" fill="#b9a66e" stroke="#d9c794"/><rect x="232" y="86" width="18" height="28" rx="2" fill="#776b46"/></>}
   {pins.map(p=><g key={p.point} role={selected?'button':undefined} tabIndex={selected?0:undefined} aria-label={RELAY_COMPONENT_POINTS[p.point]} data-testid={'relay-pin-'+p.point} onClick={()=>{if(selected)probe(p.point)}} onKeyDown={(e:KeyboardEvent)=>{if(selected&&(e.key==='Enter'||e.key===' ')){e.preventDefault();probe(p.point);}}} style={{cursor:selected?'pointer':'default',touchAction:'manipulation'}}>
    <rect x={p.x-(p.x<170?23:target==='K1'?55:95)} y={p.y-23} width={target==='K1'?78:118} height="46" rx="7" fill="transparent" pointerEvents="all"/><circle cx={p.x} cy={p.y} r="11" fill="#172a30" stroke={lead(p.point)} strokeWidth={s.red===p.point||s.black===p.point?5:2}/><text x={p.x===84||p.x===64?p.x+27:p.x-27} y={p.y+4} textAnchor={p.x===84||p.x===64?'start':'end'} fill="#e4eadf" fontSize="13">{p.label}</text>
   </g>)}
  </svg>
  {target==='K1'&&<button data-testid="relay-component-bench" aria-pressed={bench} disabled={!contactLeads||!bench&&(!s.tool||!selected)} onClick={()=>run({type:'relayWork',action:{type:'bench',target}})}>{bench?'Снять команду стенда':'Подать команду стенда'}</button>}
  {s.tool&&(s.red||s.black)&&<div className="control-grid"><button data-testid="relay-component-record" disabled={!selected} onClick={()=>run({type:'measure'})}>Записать</button><button data-testid="relay-component-clear" onClick={()=>run({type:'clearProbes'})}>Снять щупы</button></div>}
  {target==='K1'&&<small>Учебная модель OL/0. Обмотку измеряют без команды; переключение сухого контакта здесь условное. Исправность реального контакта проверяют под нагрузкой по паспорту.</small>}
 </div>;
}
export function RelayService({state:s,target,run,feedback}:{state:GameState;target:RelayTarget;run:(a:Action)=>void;feedback:ReactNode}){
 const spec=RELAY_SERVICE.targets[target],work=s.relayWork,openWork=work&&work.stage!=='ready'?work:undefined,stage=openWork?.stage,other=openWork&&openWork.target!==target,removed=!!openWork&&!other&&stage!=='fitted',fitted=!!openWork&&!other&&stage==='fitted';
 const componentProbes=removed&&[s.red,s.black].every(p=>p===null||relayComponentExposed(s,p)),blockers=relayServiceBlockers(s).filter(b=>!(componentProbes&&b.startsWith('Щупы'))),locked=blockers.length>0,working=!other&&['diagnose','repair','retest'].includes(s.phase);
 const send=(type:'detach'|'connect'|'reinstall')=>run({type:'relayWork',action:{type,target}});
 const fit=(part:'compatible'|'other')=>run({type:'relayWork',action:{type:'fit',target,part}});
 const assemblyBlocked=!!(s.red||s.black||s.clampWire||work?.benchOn);
 const physicalStep=!locked&&working?(!openWork?'detach':fitted?'connect':null):null,physicalLabel=physicalStep?spec[physicalStep]:'';
 const activate=()=>{if(physicalStep)send(physicalStep);};
 const physicalProps=physicalStep?{role:'button' as const,tabIndex:0,'aria-label':physicalLabel,'data-testid':'relay-'+physicalStep,onClick:activate,onKeyDown:(e:KeyboardEvent)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activate();}}}:{};
 return <section className="card" data-testid="relay-service" aria-label={spec.dialog}>
  {working&&!locked&&<div data-testid="relay-service-step" data-step={!openWork?1:removed?2:4}><h3>{removed?'Деталь снята':fitted?'Деталь установлена':work?.stage==='ready'&&work.target===target?'Узел собран':'Узел установлен'}</h3>{physicalStep&&<p data-testid="relay-physical-action">{physicalLabel}.</p>}</div>}
  {working&&locked&&<div className="message" role="status" data-testid="relay-live-blockers"><b>Узел нельзя разъединить:</b><ul>{blockers.map(b=><li key={b}>{b}</li>)}</ul><p>Питание и фары переключаются в заказе.</p></div>}
  {removed&&!locked?<ComponentMeter state={s} target={target} run={run}/>:<svg className="harness-route" viewBox={physicalStep?'0 0 340 210':'0 0 340 176'} aria-label={target==='K1'?'Реле K1 в гнезде':'Фишка S1 и сменная клемма'}>
   <rect x="6" y="6" width="328" height={physicalStep?198:164} rx="9" fill="#172a30" stroke="#657e82"/>
   <g {...physicalProps} style={physicalStep?{cursor:'pointer',touchAction:'manipulation'}:undefined}>
    {physicalStep&&<rect x="16" y="12" width="308" height="147" rx="8" fill="transparent" stroke="#e9bb68" strokeWidth="2" pointerEvents="all"/>}
    {target==='K1'?<>
     <rect x="32" y="92" width="276" height="62" rx="9" fill="#475859" stroke="#819f9d"/>
     {[95,245].flatMap(x=>[100,130].map(y=><rect key={x+":"+y} x={x-8} y={y-8} width="16" height="17" rx="3" fill="#16252b" stroke="#c2ad73"/>))}
     <g transform={fitted?'translate(0,-15)':'translate(0,32)'}><rect x="88" y="30" width="164" height="50" rx="7" fill="#42494c" stroke={physicalStep?'#e9bb68':'#a0b4b1'} strokeWidth={physicalStep?2.5:1.5}/><text x="170" y="59" textAnchor="middle" fill="#e4eadf" fontSize="13">K1 · 12 В</text></g>
    </>:<>
     <path d="M24 85H123 M217 85H312" stroke="#9c7257" strokeWidth="9"/>
     <rect x={fitted?86:118} y="57" width="78" height="55" rx="7" fill="#4b6267" stroke="#a9c4bf"/>
     <rect x={fitted?212:164} y="57" width="78" height="55" rx="7" fill="#4b6267" stroke="#a9c4bf"/>
     <text x="170" y="146" fill="#e1e7dd" textAnchor="middle" fontSize="13">S1 · командная цепь</text>
    </>}
    {physicalStep&&<><rect x="17" y="167" width="306" height="30" rx="6" fill="#e9bb68"/><text x="170" y="186" textAnchor="middle" fill="#16252b" fontSize="12" fontWeight="700">{physicalLabel}</text></>}
   </g>
  </svg>}
  {s.phase==='done'?<p>Заказ выдан.</p>:locked?null:other?<><p>Сначала собери {work?.target}.</p>{feedback}</>:<>
   {removed&&<><p>Паспорт: {spec.part}.</p>{assemblyBlocked&&<p className="tiny">Перед сборкой сними щупы и команду стенда.</p>}<div className="control-grid"><button data-testid="relay-fit-other" disabled={assemblyBlocked} onClick={()=>fit('other')}>{spec.wrong}</button><button data-testid="relay-fit-compatible" disabled={assemblyBlocked} onClick={()=>fit('compatible')}>Установить · {spec.part}</button></div><button data-testid="relay-reinstall" disabled={assemblyBlocked} onClick={()=>send('reinstall')}>Поставить прежнюю деталь</button></>}
   {feedback}
  </>}
 </section>;
}
