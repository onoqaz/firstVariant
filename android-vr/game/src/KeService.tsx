import type {ReactNode} from 'react';
import type {Action,GameState} from './model';
import {KE_SERVICE,keParts,kePressure,keResultText,type KeAction,type KeWork} from './keWork';
import {keCommand} from './vehicleCommands';
// Schematic is reference only. No live status, repair actions, or hidden fault coloring.
export function KeReference(){return <svg viewBox="0 0 340 285" className="harness-route" role="img" aria-label="KE-Jetronic · условная схема подачи и удержания давления">
 <rect x="5" y="5" width="330" height="275" rx="12" fill="#172d32" stroke="#748a86"/>
 <g stroke="#a7c3bc" strokeWidth="2" fill="none"><path d="M89 51H112M228 51H254M291 70V113H171V137M171 175V203M85 203H255M85 203V225M142 203V225M198 203V225M255 203V225"/><path d="M171 112H58V143" strokeDasharray="4 4"/></g>
 <g fill="#2d4548" stroke="#748a86"><rect x="17" y="32" width="72" height="38" rx="5"/><rect x="112" y="32" width="116" height="38" rx="5"/><rect x="254" y="32" width="73" height="38" rx="5"/><rect x="12" y="143" width="91" height="43" rx="6"/><rect x="116" y="137" width="109" height="38" rx="6"/>{[85,142,198,255].map(x=><rect key={x} x={x-9} y="225" width="18" height="24" rx="3"/>)}</g>
 <g textAnchor="middle" fontSize="12" fill="#e0ebe1"><text x="53" y="47">Насос<tspan x="53" dy="14">от бака</tspan></text><text x="170" y="47">Обратный<tspan x="170" dy="14">клапан</tspan></text><text x="291" y="47">Подающая<tspan x="291" dy="14">ветвь</tspan></text><text x="57" y="159">Аккумулятор<tspan x="57" dy="14">давления</tspan></text><text x="170" y="160">Дозатор KE</text><text x="170" y="269">Механические форсунки · 4</text></g>
 </svg>}
export function KeService({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 const w=s.keWork;if(!w)return null;
 const send=(action:KeAction)=>run({type:'keWork',action}),cmd=keCommand(s);
 return <KeWorkView work={w} send={send} commands={<div className="control-grid"><button data-testid="ke-crank" disabled={cmd.disabled} aria-pressed={cmd.pressed} onClick={()=>run(cmd.action)}>{cmd.label}</button><button data-testid="ke-power" disabled={w.engine==='running'||w.connected||!!w.removed} onClick={()=>run({type:'isolate'})}>{s.isolated?'Вернуть рабочий режим':'Сервисный режим'}</button></div>} feedback={<div role="status" className="message" data-testid="message">{s.message}</div>}/>;
}
export function KeWorkView({work:w,send,commands,feedback,showEngine=true,busy=false,embedded=false}:{work:KeWork;send:(a:KeAction)=>void;commands?:ReactNode;feedback?:ReactNode;showEngine?:boolean;busy?:boolean;embedded?:boolean}){
 const reading=w.connected?kePressure(w):null;
 return <section className={embedded?"ke-work":"card"} data-testid="ke-service">
 <div className="task">{showEngine&&<strong data-testid="ke-output" data-state={w.engine}>{keResultText[w.engine]}</strong>}<span data-testid="ke-temp">{w.temperature==='warm'?'Прогрет':'Холодный'} · {w.soak?'после тёплой стоянки':'без выдержки'}</span></div>
 {commands}

 <div className="control-grid">
 {w.engine==='running'&&w.temperature==='cold'?<button data-testid="ke-warm" onClick={()=>send({type:'warm'})}>Прогреть</button>:null}
 {!busy&&w.engine!=='running'&&!w.removed? <><button data-testid="ke-cool" disabled={w.temperature==='cold'} onClick={()=>send({type:'cool'})}>Дать остыть</button><button data-testid="ke-soak" disabled={w.temperature!=='warm'||!w.charged||!!w.soak} onClick={()=>send({type:'soak'})}>Тёплая стоянка</button></>:null}
 </div>
 <div className="task" data-testid="ke-gauge"><b>{KE_SERVICE.tool}</b>{w.held&&<span className="tiny"> · {w.removed?"удержание снятой детали":w.engine==="running"?"рабочая подача":"остаточное давление"}</span>}
 {w.held?<><svg viewBox="0 0 220 132" role="img" aria-label="Условный манометр" className="scope-plot"><path d="M27 105 A83 83 0 0 1 193 105" stroke="#6e8d81" strokeWidth="12" fill="none"/>{[0,25,50,75,100].map(n=>{const angle=Math.PI*(1-n/100),x=110+Math.cos(angle)*72,y=105-Math.sin(angle)*72;return <circle key={n} cx={x} cy={y} r="2.5" fill="#dce9df"/>;})}<path d={`M110 105L${110+Math.cos(Math.PI*(1-(reading??0)/100))*63} ${105-Math.sin(Math.PI*(1-(reading??0)/100))*63}`} fill="none" stroke="#e1bb73" strokeWidth="5" strokeLinecap="round"/><circle cx="110" cy="105" r="6" fill="#e1bb73"/><text x="22" y="125" fill="#dce9df" fontSize="12">0</text><text x="179" y="125" fill="#dce9df" fontSize="12">100</text></svg>
 <div className="lcd" data-testid="ke-reading">{reading===null?'— —':reading}<small> % эталона модели</small></div>
 <button data-testid="ke-gauge-connect" aria-pressed={w.connected} onClick={()=>send({type:w.connected?'detach':'attach'})}>{w.connected?'Снять манометр':w.removed?'Подключить к макету детали':'Подключить к стенду'}</button></>:<p>Манометр в сумке.</p>}
 <p className="tiny">Условный индекс, не реальное давление и не допуск Mercedes.</p></div>
 <div className="task"><h3>Сухой макет узла подачи</h3>
 <div className="control-grid">{keParts.map(part=><button key={part} data-testid={'ke-part-'+part} disabled={!!w.removed} onClick={()=>send({type:'remove',part})}><svg viewBox="0 0 130 62" role="img" aria-label={KE_SERVICE.parts[part].label}><g stroke="#aac0b6" strokeWidth="2" fill="#526967">{part==='accumulator'?<><rect x="30" y="12" width="70" height="38" rx="17"/><path d="M17 31h13m70 0h13M49 14v34M73 15v32" fill="none"/></>:<><path d="M15 27h28v-12h47v32H43V35H15z"/><path d="M90 27h25v8H90M50 31h30" fill="none"/><circle cx="70" cy="31" r="7" fill="#d2b372"/></>}</g></svg><span>{KE_SERVICE.parts[part].label}</span><br/><small>{w.removed===part?'Снят':'Снять'}</small></button>)}</div>
 {w.removed?<div className="task"><strong>{KE_SERVICE.parts[w.removed].label} снят</strong><div className="control-grid"><button data-testid="ke-replace" disabled={w.connected} onClick={()=>send({type:'replace'})}>Установить совместимую деталь</button><button data-testid="ke-reinstall" disabled={w.connected} onClick={()=>send({type:'reinstall'})}>Вернуть прежнюю</button></div></div>:<p className="tiny">Для снятия: останови мотор, сними манометр, включи сервисный режим.</p>}
 {feedback}<p className="tiny">Виртуальная работа без топлива и реального давления; не инструкция для автомобиля.</p></div></section>;
}
