import type {ReactNode} from 'react';
import type {GameState,Action} from './model';
import {ShortWorkPanel} from './ShortWorkPanel';
export function FuseService({state:s,run,feedback}:{state:GameState;run:(a:Action)=>void;feedback:ReactNode}){
 const active=s.phase==='diagnose'||s.phase==='repair',w=s.shortWork;
 return <section className="card" data-testid="fuse-service">
 <div className="control-grid"><button data-testid="fuse-load" disabled={!!s.isolated} onClick={()=>run({type:'toggleLights'})}>{s.lights?'Выключить фары':'Включить фары'}</button>
 <button data-testid="fuse-power" disabled={!!(s.lights||s.red||s.black||s.clampWire)} onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить питание цепи':'Отключить питание цепи'}</button>
 {(s.red||s.black||s.clampWire)&&<button data-testid="fuse-clear" onClick={()=>run({type:'clearProbes'})}>Снять приборы</button>}</div>
 {active&&<ShortWorkPanel state={s} run={run}/>}
 {s.phase==='retest'&&<><p data-testid="fuse-result">{w?.fuse==='tripped'?'F1 снова сработал.':'F1 установлен. Проверь свет при включённых фарах.'}</p><button data-testid="fuse-finish" className="primary" onClick={()=>run({type:'finish'})}>Выдать автомобиль</button></>}
 {s.phase==='done'&&<p>Заказ выдан.</p>}{feedback}
 {s.phase!=='done'&&<button data-testid="fuse-retry" onClick={()=>run({type:'retryOrder'})}>Начать заявку заново</button>}
 </section>;
}
