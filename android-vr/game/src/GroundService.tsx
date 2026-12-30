import ContactInspection from './ContactInspection';
import type {GameState,Action} from './model';
export function GroundService({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 return <section data-testid="ground-service">
 <div className="control-grid"><button data-testid="ground-load" disabled={!!s.isolated} onClick={()=>run({type:'toggleLights'})}>{s.lights?'Выключить фары':'Включить фары'}</button>
 <button data-testid="ground-power" disabled={!!(s.lights||s.red||s.black||s.clampWire)} onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить питание цепи':'Отключить питание цепи'}</button>
 {(s.red||s.black||s.clampWire)&&<button data-testid="ground-clear" onClick={()=>run({type:'clearProbes'})}>Снять приборы</button>}</div>
 {(s.phase==='diagnose'||s.phase==='repair'&&!s.contactWork)&&<div className="task"><p>Крепление массы правой фары. Перед разъединением обесточь цепь.</p><button data-testid="ground-detach" onClick={()=>run({type:'groundDetach'})}>Разъединить контакт массы</button></div>}
 {s.phase==='repair'&&s.contactWork&&<ContactInspection state={s} run={run}/>}
 {s.phase==='retest'&&<><p>Контакт собран. Проверь свет после подключения питания.</p><button data-testid="ground-finish" className="primary" onClick={()=>run({type:'finish'})}>Выдать автомобиль</button></>}
 {s.phase==='done'&&<p>Заказ выдан.</p>}
 <div role="status" className="message" data-testid="message">{s.message}</div>
 {s.phase!=='done'&&<button data-testid="ground-retry" onClick={()=>run({type:'retryOrder'})}>Начать заявку заново</button>}
 </section>;
}
