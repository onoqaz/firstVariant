import ContactInspection from './ContactInspection';
import MeterPanel from './MeterPanel';
import {physicalStarterGroundWorkflow} from './orderWorkflow';
import {starterVoltage,type GameState,type Action} from './model';
export function GroundService({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 const starter=physicalStarterGroundWorkflow(s),prefix=starter?'starter-ground':'ground',status=!s.lights||s.isolated?'off':starterVoltage(s)<10.8?'weak':'normal';
 return <section data-testid={prefix+'-service'}>
 {starter&&<div className="task" data-testid="starter-ground-output" data-state={status}><b>{status==='off'?'Пуск остановлен':status==='weak'?'Стартер крутит вяло':'Пусковая цепь работает'}</b></div>}
 <div className="control-grid"><button data-testid={prefix+'-load'} disabled={!!s.isolated} onClick={()=>run({type:'toggleLights'})}>{starter?(s.lights?'Остановить пуск':'Включить пусковую нагрузку'):(s.lights?'Выключить фары':'Включить фары')}</button>
 <button data-testid={prefix+'-power'} disabled={!!(s.lights||s.red||s.black||s.clampWire)} onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить питание цепи':'Отключить питание цепи'}</button>
 {(s.red||s.black||s.clampWire)&&<button data-testid={prefix+'-clear'} onClick={()=>run({type:'clearProbes'})}>Снять приборы</button>}</div>
 {starter&&(s.phase==='diagnose'||s.phase==='retest')&&<MeterPanel state={s} run={run}/>}
 {(s.phase==='diagnose'||s.phase==='repair'&&!s.contactWork)&&<div className="task"><p>{starter?'Крепление массы двигателя в пусковой цепи.':'Крепление массы правой фары.'} Перед разъединением обесточь цепь.</p><button data-testid={prefix+'-detach'} onClick={()=>run({type:'groundDetach'})}>{starter?'Разъединить контакт массы двигателя':'Разъединить контакт массы'}</button></div>}
 {s.phase==='repair'&&s.contactWork&&<ContactInspection state={s} run={run}/>}
 {s.phase==='retest'&&<><p>{starter?'Контакт собран. Проверь пусковую цепь после подключения питания.':'Контакт собран. Проверь свет после подключения питания.'}</p><button data-testid={prefix+'-finish'} className="primary" onClick={()=>run({type:'finish'})}>Выдать автомобиль</button></>}
 {s.phase==='done'&&<p>Заказ выдан.</p>}
 <div role="status" className="message" data-testid="message">{s.message}</div>
 {s.phase!=='done'&&<button data-testid={prefix+'-retry'} onClick={()=>run({type:'retryOrder'})}>Начать заявку заново</button>}
 </section>;
}
