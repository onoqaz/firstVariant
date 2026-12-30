import type {ReactNode,KeyboardEvent} from 'react';
import {RELAY_SERVICE,type RelayTarget} from './relayWork';
import type {GameState,Action} from './model';
export function RelayService({state:s,target,run,feedback}:{state:GameState;target:RelayTarget;run:(a:Action)=>void;feedback:ReactNode}){
 const spec=RELAY_SERVICE.targets[target],work=s.relayWork,stage=work?.stage,locked=!!s.jumper||!s.isolated||!!(s.lights||s.red||s.black||s.clampWire),other=work&&work.target!==target,same=!other;
 const send=(type:'detach'|'inspect'|'connect')=>run({type:'relayWork',action:{type,target}});
 const fit=(part:'compatible'|'other')=>run({type:'relayWork',action:{type:'fit',target,part}});
 const physicalStep=!locked&&same&&['diagnose','repair'].includes(s.phase)?!work?'detach':stage==='detached'?'inspect':stage==='fitted'?'connect':null:null;
 const physicalLabel=physicalStep?spec[physicalStep]:'';
 const activate=()=>{if(physicalStep)send(physicalStep);};
 const physicalProps=physicalStep?{role:'button' as const,tabIndex:0,'aria-label':physicalLabel,'data-testid':'relay-'+physicalStep,onClick:activate,onKeyDown:(e:KeyboardEvent)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activate();}}}:{};
 const removed=same&&stage&&stage!=='ready',fitted=same&&(stage==='fitted'||stage==='ready');
 return <section className="card" data-testid="relay-service" aria-label={spec.dialog}>
  <h3>{spec.dialog}</h3>
  <svg className="harness-route" viewBox="0 0 340 176" aria-label={target==='K1'?'Колодка реле K1: 30, 87, 86, 85':'Фишка S1 и сменная клемма'}>
   <rect x="6" y="6" width="328" height="164" rx="9" fill="#172a30" stroke="#657e82"/>
   {target==='K1'?<>
    <rect x="32" y="92" width="276" height="62" rx="9" fill="#475859" stroke="#819f9d"/>
    {[['30',78],['87',139],['86',201],['85',262]].map(([code,x])=><g key={code}><rect x={Number(x)-8} y="105" width="16" height="25" rx="3" fill="#16252b" stroke="#c2ad73"/><text x={x} y="145" fontSize="13" textAnchor="middle" fill="#e5e8db">{code}</text></g>)}
    <g {...physicalProps} transform={removed?'translate(0,-15)':'translate(0,32)'}><rect x="88" y="30" width="164" height="50" rx="7" fill={fitted?'#3f6e5e':'#42494c'} stroke="#a0b4b1"/><text x="170" y="49" textAnchor="middle" fill="#e4eadf" fontSize="13">K1 · 12 В</text><text x="170" y="66" textAnchor="middle" fill="#e4eadf" fontSize="12">30 / 87 / 86 / 85</text></g>
   </>:<>
    <path d="M24 85H123 M217 85H312" stroke="#9c7257" strokeWidth="9"/><g {...physicalProps}><rect x="84" y="55" width="208" height="59" fill="transparent"/><rect x={removed?86:118} y="57" width="78" height="55" rx="7" fill="#4b6267" stroke="#a9c4bf"/><rect x={removed?212:164} y="57" width="78" height="55" rx="7" fill="#4b6267" stroke="#a9c4bf"/>
    {removed&&<rect x="155" y="77" width="32" height="15" rx="2" fill={fitted?'#b8d799':'#beac68'}/>}</g><text x="170" y="146" fill="#e1e7dd" textAnchor="middle" fontSize="13">S1 · командная цепь</text>
   </>}
  </svg>
  <div className="control-grid">
   <button data-testid="relay-load" disabled={!!s.isolated} onClick={()=>run({type:'toggleLights'})}>{s.lights?'Выключить фары':'Включить фары'}</button>
   <button data-testid="relay-power" disabled={!!(s.lights||s.red||s.black||s.clampWire)} onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить питание цепи':'Отключить питание цепи'}</button>
   {(s.red||s.black||s.clampWire)&&<button data-testid="relay-clear" onClick={()=>run({type:'clearProbes'})}>Снять приборы</button>}
  </div>
  {s.phase==='done'?<p>Заказ выдан.</p>:s.phase==='retest'?<><p>Узел собран. Включи фары; оценивать нужно сам свет, а не заполненный журнал.</p>{feedback}<button data-testid="relay-finish" className="primary" onClick={()=>run({type:'finish'})}>Выдать автомобиль</button></>:locked?<><p>Выключи фары, убери приборы и перемычку, отключи питание перед разъединением.</p>{feedback}</>:other?<><p>Сначала собери {work?.target}.</p>{feedback}</>:<>
   <p>Паспорт этой машины: {spec.part}.</p>
   {physicalStep&&<p>Коснись детали на рисунке: {physicalLabel}.</p>}
   {stage==='inspected'&&<><p>{spec.observation}</p><div className="control-grid"><button data-testid="relay-fit-other" onClick={()=>fit('other')}>{spec.wrong}</button><button data-testid="relay-fit-compatible" onClick={()=>fit('compatible')}>{spec.part}</button></div></>}
   {feedback}
  </>}
  {s.phase!=='done'&&<button data-testid="relay-retry" onClick={()=>run({type:'retryOrder'})}>Начать заявку заново</button>}
 </section>;
}
