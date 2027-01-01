import type {ReactNode,KeyboardEvent} from 'react';
import {RELAY_SERVICE,relayServiceBlockers,type RelayTarget} from './relayWork';
import {relayRetestStatus,type GameState,type Action} from './model';
export function RelayOrderControls({state:s,run,resume,onResume}:{state:GameState;run:(a:Action)=>void;resume?:RelayTarget;onResume?:()=>void}){
 const blockers=relayServiceBlockers(s),canResume=s.phase==='retest'||blockers.length===0,retest=relayRetestStatus(s);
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
  {s.phase==='retest'&&<div className="task" data-testid="relay-retest-status" data-state={retest}>
   <b>{retest==='lit'?'Фары горят':retest==='dark'?'Фары не горят после ремонта':'Проверь работу после сборки'}</b>
   {retest==='lit'?<button data-testid="relay-finish" className="primary" onClick={()=>run({type:'finish'})}>Выдать автомобиль</button>:retest==='dark'?<><p>Эта замена не устранила неисправность. Продолжай поиск.</p><button data-testid="relay-continue" className="primary" onClick={()=>run({type:'relayContinue'})}>Продолжить диагностику</button></>:<span>{retest==='jumper'?'Убери перемычку для проверки штатной цепи.':retest==='powerOff'?'Подключи питание и включи фары.':'Включи фары.'}</span>}
  </div>}
  <button data-testid="relay-retry" className="secondary" onClick={()=>run({type:'retryOrder'})}>Начать заявку заново</button>
 </section>;
}
export function RelayService({state:s,target,run,feedback}:{state:GameState;target:RelayTarget;run:(a:Action)=>void;feedback:ReactNode}){
 const spec=RELAY_SERVICE.targets[target],work=s.relayWork,stage=work?.stage,blockers=relayServiceBlockers(s),locked=blockers.length>0,other=work&&work.target!==target,same=!other;
 const send=(type:'detach'|'inspect'|'connect')=>run({type:'relayWork',action:{type,target}});
 const fit=(part:'compatible'|'other')=>run({type:'relayWork',action:{type:'fit',target,part}});
 const working=same&&['diagnose','repair'].includes(s.phase),physicalStep=!locked&&working?(!work?'detach':stage==='detached'?'inspect':stage==='fitted'?'connect':null):null;
 const physicalLabel=physicalStep?spec[physicalStep]:'';
 const step=!work?1:stage==='detached'?2:stage==='inspected'?3:4;
 const stepName=step===1?'Снятие':step===2?'Осмотр':step===3?'Подбор детали':'Сборка';
 const activate=()=>{if(physicalStep)send(physicalStep);};
 const physicalProps=physicalStep?{role:'button' as const,tabIndex:0,'aria-label':physicalLabel,'data-testid':'relay-'+physicalStep,onClick:activate,onKeyDown:(e:KeyboardEvent)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activate();}}}:{};
 const removed=same&&stage&&stage!=='ready',fitted=same&&(stage==='fitted'||stage==='ready');
 return <section className="card" data-testid="relay-service" aria-label={spec.dialog}>
  {working&&!locked&&<div data-testid="relay-service-step" data-step={step}><h3>Шаг {step} из 4 · {stepName}</h3>{physicalStep?<p data-testid="relay-physical-action">Нажми на выделенную деталь: {physicalLabel}.</p>:<p>Сравни снятую деталь с паспортом и выбери подходящую.</p>}</div>}
  {working&&locked&&<div className="message" role="status" data-testid="relay-live-blockers"><b>Ремонт пока недоступен:</b><ul>{blockers.map(b=><li key={b}>{b}</li>)}</ul><p>Нажми «К заказу», устрани перечисленное и вернись сюда.</p></div>}
  <svg className="harness-route" viewBox={physicalStep?'0 0 340 210':'0 0 340 176'} aria-label={target==='K1'?'Реле K1 в гнезде':'Фишка S1 и сменная клемма'}>
   <rect x="6" y="6" width="328" height={physicalStep?198:164} rx="9" fill="#172a30" stroke="#657e82"/>
   <g {...physicalProps} style={physicalStep?{cursor:'pointer',touchAction:'manipulation'}:undefined}>
    {physicalStep&&<rect x="16" y="12" width="308" height="147" rx="8" fill="transparent" stroke="#e9bb68" strokeWidth="2" pointerEvents="all"/>}
    {target==='K1'?<>
     <rect x="32" y="92" width="276" height="62" rx="9" fill="#475859" stroke="#819f9d"/>
     {[95,245].flatMap(x=>[100,130].map(y=><rect key={x+":"+y} x={x-8} y={y-8} width="16" height="17" rx="3" fill="#16252b" stroke="#c2ad73"/>))}
     <g transform={removed?'translate(0,-15)':'translate(0,32)'}><rect x="88" y="30" width="164" height="50" rx="7" fill={fitted?'#3f6e5e':'#42494c'} stroke={physicalStep?'#e9bb68':'#a0b4b1'} strokeWidth={physicalStep?2.5:1.5}/><text x="170" y="59" textAnchor="middle" fill="#e4eadf" fontSize="13">K1 · 12 В</text></g>
     {removed&&<text x="170" y="83" textAnchor="middle" fill="#c9dad1" fontSize="11">{fitted?'Реле выбрано — колодка свободна':'Реле снято — видны гнёзда'}</text>}
    </>:<>
     <path d="M24 85H123 M217 85H312" stroke="#9c7257" strokeWidth="9"/>
     <rect x={removed?86:118} y="57" width="78" height="55" rx="7" fill="#4b6267" stroke="#a9c4bf"/>
     <rect x={removed?212:164} y="57" width="78" height="55" rx="7" fill="#4b6267" stroke="#a9c4bf"/>
     {removed&&<rect x="155" y="77" width="32" height="15" rx="2" fill={fitted?'#b8d799':'#beac68'}/>}
     <text x="170" y="146" fill="#e1e7dd" textAnchor="middle" fontSize="13">{removed?(fitted?'Клемма установлена — фишка разъединена':'Фишка разъединена — клемма доступна'):'S1 · командная цепь'}</text>
    </>}
    {physicalStep&&<><rect x="17" y="167" width="306" height="30" rx="6" fill="#e9bb68"/><text x="170" y="186" textAnchor="middle" fill="#16252b" fontSize="12" fontWeight="700">{physicalLabel}</text></>}
   </g>
  </svg>
  {s.phase==='done'?<p>Заказ выдан.</p>:s.phase==='retest'?<><h3>Узел собран</h3><p>В заказе восстанови питание и проверь свет.</p>{feedback}</>:locked?null:other?<><p>Сначала собери {work?.target}.</p>{feedback}</>:<>
   <p>Паспорт этой машины: {spec.part}.</p>
   {stage==='inspected'&&<><p>{spec.observation}</p><div className="control-grid"><button data-testid="relay-fit-other" onClick={()=>fit('other')}>{spec.wrong}</button><button data-testid="relay-fit-compatible" onClick={()=>fit('compatible')}>{spec.part}</button></div></>}
   {feedback}
  </>}
 </section>;
}
