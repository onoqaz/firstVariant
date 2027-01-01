import type {ReactNode,KeyboardEvent} from 'react';
import {RELAY_SERVICE,type RelayTarget} from './relayWork';
import type {GameState,Action} from './model';
/** Read-only socket mapping from the same points as the world. No live test or repair surface. */
export function RelayOrderControls({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 const points=Object.entries(RELAY_SERVICE.probes);
 return <section className="card" data-testid="relay-world-info">
  <h3>Управление цепью фар</h3>
  <div className="control-grid" data-testid="relay-order-controls">
   <button data-testid="relay-load" aria-pressed={s.lights} disabled={!!s.isolated} onClick={()=>run({type:'toggleLights'})}>{s.lights?'Выключить фары':'Включить фары'}</button>
   <button data-testid="relay-power" aria-pressed={!s.isolated} disabled={!!(s.lights||s.red||s.black||s.clampWire)} onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить питание цепи':'Отключить питание цепи'}</button>
   {(s.red||s.black||s.clampWire)&&<button data-testid="relay-clear" onClick={()=>run({type:'clearProbes'})}>Снять щупы и клещи</button>}
  </div>
  <p className="tiny" data-testid="relay-power-status">{s.isolated?'Питание отключено':'Питание подключено'} · команда фар {s.lights?'вкл.':'выкл.'}</p>
  <h3>Колодка реле K1</h3>
  <svg className="harness-route" viewBox="0 0 340 142" role="img" aria-label="Колодка реле K1, вид в игре" data-testid="relay-socket-reference">
   <rect x="7" y="7" width="326" height="128" rx="9" fill="#172a30" stroke="#657e82"/>
   {points.map(([id,point])=>{const x=point.position[0]<-.8?88:252,y=point.position[1]>1.45?43:101;return <g key={id} data-terminal={id}>
    <rect x={x-64} y={y-20} width="128" height="43" rx="6" fill="#34494d" stroke="#819f9d"/>
    <rect x={x-6} y={y-13} width="12" height="15" rx="2" fill="#16252b" stroke="#c2ad73"/>
    <text x={x} y={y+16} fontSize="11" textAnchor="middle" fill="#e5e8db">{point.label}</text>
   </g>;})}
  </svg>
  <p className="tiny">Вид в игре. 30–87 — силовая цепь, 86–85 — управление. Щупы и работа с деталью под капотом, приборы в сумке.</p>
  {s.phase==='retest'&&<button data-testid="relay-finish" className="primary" onClick={()=>run({type:'finish'})}>Выдать автомобиль</button>}
  <button data-testid="relay-retry" className="secondary" onClick={()=>run({type:'retryOrder'})}>Начать заявку заново</button>
 </section>;
}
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
  <svg className="harness-route" viewBox="0 0 340 176" aria-label={target==='K1'?'Реле K1 в гнезде':'Фишка S1 и сменная клемма'}>
   <rect x="6" y="6" width="328" height="164" rx="9" fill="#172a30" stroke="#657e82"/>
   {target==='K1'?<>
    <rect x="32" y="92" width="276" height="62" rx="9" fill="#475859" stroke="#819f9d"/>
    {[95,245].flatMap(x=>[100,130].map(y=><rect key={x+":"+y} x={x-8} y={y-8} width="16" height="17" rx="3" fill="#16252b" stroke="#c2ad73"/>))}
    <g {...physicalProps} transform={removed?'translate(0,-15)':'translate(0,32)'}><rect x="88" y="30" width="164" height="50" rx="7" fill={fitted?'#3f6e5e':'#42494c'} stroke="#a0b4b1"/><text x="170" y="59" textAnchor="middle" fill="#e4eadf" fontSize="13">K1 · 12 В</text></g>
   </>:<>
    <path d="M24 85H123 M217 85H312" stroke="#9c7257" strokeWidth="9"/><g {...physicalProps}><rect x="84" y="55" width="208" height="59" fill="transparent"/><rect x={removed?86:118} y="57" width="78" height="55" rx="7" fill="#4b6267" stroke="#a9c4bf"/><rect x={removed?212:164} y="57" width="78" height="55" rx="7" fill="#4b6267" stroke="#a9c4bf"/>
    {removed&&<rect x="155" y="77" width="32" height="15" rx="2" fill={fitted?'#b8d799':'#beac68'}/>}</g><text x="170" y="146" fill="#e1e7dd" textAnchor="middle" fontSize="13">S1 · командная цепь</text>
   </>}
  </svg>
  {s.phase==='done'?<p>Заказ выдан.</p>:s.phase==='retest'?<><p>Узел собран. В заказе восстанови питание и проверь свет.</p>{feedback}</>:locked?<><p>Перед разъединением убери перемычку, сними щупы и отключи питание в заказе.</p>{feedback}</>:other?<><p>Сначала собери {work?.target}.</p>{feedback}</>:<>
   <p>Паспорт этой машины: {spec.part}.</p>
   {physicalStep&&<p>Коснись детали на рисунке: {physicalLabel}.</p>}
   {stage==='inspected'&&<><p>{spec.observation}</p><div className="control-grid"><button data-testid="relay-fit-other" onClick={()=>fit('other')}>{spec.wrong}</button><button data-testid="relay-fit-compatible" onClick={()=>fit('compatible')}>{spec.part}</button></div></>}
   {feedback}
  </>}
 </section>;
}
