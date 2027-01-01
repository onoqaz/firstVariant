import type {Action,GameState,Fault} from './model';
import {driveProfile,isDsgCase,driveResult,type DrivePart,type DriveAction} from './driveWork';
export function DriveReference({fault}:{fault:Fault}){
 if(isDsgCase(fault))return <svg viewBox="0 0 320 200" className="harness-route" role="img" aria-label="DSG 02E: G489 и вилка 6/R">
 <rect x="8" y="8" width="304" height="184" rx="9" fill="#192d32" stroke="#91aaa3"/>
 <g textAnchor="middle" fontSize="12"><rect x="25" y="24" width="270" height="31" rx="5" fill="#39504f"/><text x="160" y="44">Мехатроник · запрос 6 / R</text>
 <path d="M160 55V78M160 116V137" stroke="#d6bd83" strokeWidth="2"/>
 <rect x="80" y="78" width="160" height="38" rx="5" fill="#52665f"/><text x="160" y="94">Вилка 6 / R</text><text x="160" y="108">G489 · датчик хода</text>
 <rect x="25" y="137" width="270" height="34" rx="5" fill="#31534f"/><text x="160" y="158">Сигнал положения → блок</text>
 <text x="160" y="185" fontSize="11">6 → K2 · R → K1</text></g></svg>;

 return <svg viewBox="0 0 320 240" className="harness-route" role="img" aria-label="Раздатка и передняя ось: два независимых подтверждения">
 <defs><marker id="drive-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#a7c8be"/></marker></defs>
 <rect x="8" y="8" width="304" height="224" rx="9" fill="#192d32" stroke="#91aaa3"/>
 <text x="160" y="30" textAnchor="middle">Запрос 2H / 4H</text>
 <rect x="20" y="44" width="128" height="42" rx="6" fill="#39504f"/><text x="84" y="69" textAnchor="middle" fontSize="12">Блок раздатки</text>
 <rect x="172" y="44" width="128" height="42" rx="6" fill="#39504f"/><text x="236" y="69" textAnchor="middle">BCM</text>
 <path d="M84 86V116M236 86V116M148 65H172" stroke="#d6bd83" strokeWidth="3" fill="none"/>
 <rect x="20" y="116" width="128" height="45" rx="6" fill="#52665f"/><text x="84" y="142" textAnchor="middle" fontSize="12">Мотор раздатки</text>
 <rect x="172" y="116" width="128" height="45" rx="6" fill="#52665f"/><text x="236" y="135" textAnchor="middle" fontSize="12">Привод</text><text x="236" y="150" textAnchor="middle" fontSize="12">передней оси</text>
 <rect x="20" y="184" width="128" height="34" rx="6" fill="#31534f"/><text x="84" y="205" textAnchor="middle" fontSize="11">Энкодер раздатки</text>
 <rect x="172" y="184" width="128" height="34" rx="6" fill="#31534f"/><text x="236" y="199" textAnchor="middle" fontSize="11">Подтверждение</text><text x="236" y="211" textAnchor="middle" fontSize="10">положения оси</text>
 <path d="M84 161V184M236 161V184" stroke="#c0d0c1" strokeDasharray="3 3" strokeWidth="2"/>
 <path d="M20 201H14V61H20M300 201H306V61H300" stroke="#a7c8be" strokeDasharray="4 3" fill="none" markerEnd="url(#drive-arrow)" strokeWidth="2"/>
 </svg>;
}
export default function DriveService({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 const w=s.driveWork;if(!w)return null;const send=(action:DriveAction)=>run({type:'driveWork',action});const p=driveProfile(s.variant),r=driveResult(w,!!s.isolated,s.variant);
 return <section className="card controls" data-testid="drive-service">
 <p data-testid="drive-service-state">{s.isolated?'Питание отключено':'Питание подключено'} · {w.unplugged?'Разъём отделён':'Разъём соединён'}</p>
 <button data-testid="drive-service-mode" aria-pressed={!!s.isolated} disabled={!!w.removed} onClick={()=>run({type:'servicePower'})}>{s.isolated?'Соединить разъём и подать питание':'Сервисный режим · остановить и обесточить'}</button>
 <svg viewBox="0 0 320 158" className="harness-route connector-graphic" aria-label={p.label}>
 <rect x="8" y="8" width="304" height="142" rx="9" fill="#263d40" stroke="#91aaa3"/>
 <path d="M20 87H300" stroke="#aab7a8" strokeWidth="12"/><rect x="114" y="70" width="94" height="34" rx="6" fill="#64776e" stroke="#ced8c6"/>
 <rect x={r.axle?161:126} y="75" width="36" height="24" rx="4" fill="#cdb782"/><text x="160" y="119" fontSize="11" textAnchor="middle">{r.observation}</text>
 {(['motor','feedback'] as DrivePart[]).map((part,i)=>{const x=i?212:25;return w.removed===part?<rect key={part} x={x} y="20" width="84" height="51" rx="5" fill="#17282a" stroke="#a18b62" strokeDasharray="5 3"/>:<g key={part} role="button" tabIndex={0} data-testid={'drive-part-'+part} aria-label={'Снять '+p.parts[part].label} onClick={()=>send({type:'remove',part})} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();send({type:'remove',part});}}}><rect x={x} y="20" width="84" height="51" rx="5" fill="#63776e" stroke="#b9cbc1"/><text x={x+42} y="42" fontSize="12" textAnchor="middle">{p.parts[part].short}</text><path d={i?'M238 53H270':'M49 53H85'} stroke="#d8c79f" strokeWidth="5"/><rect x={x} y="20" width="84" height="51" fill="transparent"/></g>;})}
 </svg>
 <p data-testid="drive-observation">{r.observation}.</p>
 {w.removed&&<div className="control-grid"><button data-testid="drive-install-new" onClick={()=>send({type:'replace'})}>Установить {p.parts[w.removed].replacement}</button><button data-testid="drive-install-old" onClick={()=>send({type:'reinstall'})}>Вернуть прежнюю деталь</button></div>}
 <p className="tiny">Сухой неподвижный макет. Щупы — у разъёма в мире. Условные сигналы; не распиновка автомобиля.</p>
 <a href={p.serviceSource} target="_blank" rel="noopener noreferrer">{p.sourceLabel}</a>
 </section>;
}
