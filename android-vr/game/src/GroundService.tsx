import {batteryInitial,type BatteryLead} from './batteryWork';
import ContactInspection from './ContactInspection';
import MeterPanel from './MeterPanel';
import {isContactFault,contactProfile} from './contactInspection';
import {starterVoltage,type GameState,type Action} from './model';
import {starterCommand} from './vehicleCommands';
export function GroundService({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 const battery=s.variant==='battery';if(!battery&&!isContactFault(s.variant))return null;
 const profile=isContactFault(s.variant)?contactProfile(s.variant):null,starter=battery||profile?.load==='starter',prefix=battery?'starter-battery':profile!.prefix,status=!s.lights||s.isolated?'off':starterVoltage(s)<10.8?'weak':'normal';
 const command=starterCommand(s);
 return <section data-testid={prefix+'-service'}>
 {starter&&<div className="task" data-testid={prefix+'-output'} data-state={status}><b>{status==='off'?'Пуск остановлен':status==='weak'?'Стартер крутит вяло':'Пусковая цепь работает'}</b></div>}
 <div className="control-grid"><button data-testid={prefix+'-load'} disabled={command.disabled} aria-pressed={s.lights} onClick={()=>run(command.action)}>{starter?command.label:(s.lights?'Выключить фары':'Включить фары')}</button>
 <button data-testid={prefix+'-power'} disabled={!!(s.lights||s.red||s.black||s.clampWire)} onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить питание цепи':'Отключить питание цепи'}</button>
 {(s.red||s.black||s.clampWire)&&<button data-testid={prefix+'-clear'} onClick={()=>run({type:'clearProbes'})}>Снять приборы</button>}</div>
 {starter&&(s.phase==='diagnose'||s.phase==='retest')&&<MeterPanel state={s} run={run}/>}
 {battery&&['diagnose','repair','retest'].includes(s.phase)&&<BatteryCharger state={s} run={run}/>}
 {!battery&&profile&&(s.phase==='diagnose'||s.phase==='repair'&&!s.contactWork)&&<div className="task"><p>{profile.unit} Перед разъединением обесточь цепь.</p><button data-testid={prefix+'-detach'} onClick={()=>run({type:starter?'contactDetach':'groundDetach'})}>{profile.detach}</button></div>}
 {!battery&&s.phase==='repair'&&s.contactWork&&<ContactInspection state={s} run={run}/>}
 {s.phase==='retest'&&<><p>{starter?(battery?'АКБ подключена. Проверь пуск после подключения питания.':'Контакт собран. Проверь пусковую цепь после подключения питания.'):'Контакт собран. Проверь свет после подключения питания.'}</p><button data-testid={prefix+'-finish'} className="primary" onClick={()=>run({type:'finish'})}>Выдать автомобиль</button></>}
 {s.phase==='done'&&<p>Заказ выдан.</p>}
 <div role="status" className="message" data-testid="message">{s.message}</div>
 {s.phase!=='done'&&<button data-testid={prefix+'-retry'} onClick={()=>run({type:'retryOrder'})}>Начать заявку заново</button>}
 </section>;
}

function BatteryCharger({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 const w=s.batteryWork??{...batteryInitial(),charged:s.repaired},send=(action:Extract<Action,{type:'batteryWork'}>['action'])=>run({type:'batteryWork',action});
 return <div className="task" data-testid="battery-charger">
 <b>АКБ и защищённое ЗУ</b><p>{w.detached?'АКБ отделена от бортовой цепи.':'АКБ соединена с автомобилем.'}</p>
 {!w.detached?<button data-testid="starter-battery-detach" onClick={()=>send({type:'detach'})}>Отсоединить АКБ от цепи</button>:<>
 <div className="control-grid">{(['red','black'] as BatteryLead[]).map(lead=><button key={lead} data-testid={'battery-lead-'+lead} aria-pressed={w.selected===lead} onClick={()=>send({type:'select',lead})}>{lead==='red'?'Красный зажим':'Чёрный зажим'}</button>)}</div>
 <svg viewBox="0 0 280 126" role="img" aria-label="АКБ и зарядное устройство" style={{width:'100%',maxHeight:160}}>
 <rect x="90" y="4" width="100" height="35" rx="5" fill="#344d51" stroke="#a0bab2"/><text x="140" y="25" fill="#dce8df" textAnchor="middle" fontSize="13">ЗУ</text>
 <rect x="37" y="67" width="205" height="53" rx="6" fill="#283c3d" stroke="#9bb0a8"/><text x="140" y="106" fill="#dce8df" textAnchor="middle" fontSize="16">АКБ</text>
 <circle cx="75" cy="66" r="12" fill="#933d39"/><circle cx="205" cy="66" r="12" fill="#344b50"/><text x="75" y="71" fill="#fff" textAnchor="middle" fontSize="16">+</text><text x="205" y="71" fill="#fff" textAnchor="middle" fontSize="16">−</text>
 {(['red','black'] as BatteryLead[]).map(lead=>w[lead]&&<path key={lead} d={`M ${lead==='red'?110:170} 39 Q 140 49 ${w[lead]==='plus'?75:205} 54`} fill="none" stroke={lead==='red'?'#f27965':'#a7b3b0'} strokeWidth="5"/>)}
 </svg>
 <div className="control-grid"><button data-testid="battery-terminal-plus" onClick={()=>send({type:'connect',terminal:'plus'})}>Вывод АКБ +</button><button data-testid="battery-terminal-minus" onClick={()=>send({type:'connect',terminal:'minus'})}>Вывод АКБ −</button></div>
 <span data-testid="battery-charger-status">{w.charged?'Цикл завершён':'ЗУ в ожидании'} · Красный: {w.red==='plus'?'+':w.red==='minus'?'−':'снят'} · Чёрный: {w.black==='plus'?'+':w.black==='minus'?'−':'снят'}</span>
 <button data-testid="battery-cycle" onClick={()=>send({type:'cycle'})}>Выполнить условный цикл зарядки</button>
 <div className="control-grid">{(['red','black'] as BatteryLead[]).map(lead=><button key={lead} disabled={!w[lead]} data-testid={'battery-remove-'+lead} onClick={()=>send({type:'remove',lead})}>{lead==='red'?'Снять красный':'Снять чёрный'}</button>)}</div>
 <button data-testid="battery-reconnect" onClick={()=>send({type:'reconnect'})}>Подключить АКБ к цепи</button>
 <small>Ускоренная безопасная модель; не инструкция по зарядке реальной АКБ.</small></>}
 </div>;
}
