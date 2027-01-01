import type {KeyboardEvent} from 'react';
import {isContactFault,contactIsConnector,contactObservation,contactProfile,type ContactAction,type ContactArea,type ContactFault,type ContactWork} from './contactInspection';
import {physicalContactWorkflow} from './orderWorkflow';
import type {GameState,Action} from './model';
import './ContactInspection.css';
const positions:{id:ContactArea;x:number}[]=[{id:'face',x:92},{id:'seat',x:242}];
export default function ContactInspection({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 if(!isContactFault(s.variant)||!s.contactWork)return null;
 return <ContactWorkView work={s.contactWork} fault={s.variant} free={physicalContactWorkflow(s)} damaged={!s.contactWork.priorResolved} safe={!!s.isolated&&!s.lights&&!s.red&&!s.black&&!s.clampWire} go={action=>run({type:'contactWork',action})}/>;
}
export function ContactWorkView({work:w,fault:f,free,safe,damaged=true,go}:{work:ContactWork;fault:ContactFault;free:boolean;safe:boolean;damaged?:boolean;go:(action:ContactAction)=>void}){
 const profile=contactProfile(f),areas=positions.map(a=>({...a,label:profile.areaLabels[a.id]}));
 const apply=(area:ContactArea)=>go(w.stage==='inspect'?{type:'observe',area}:w.stage==='selected'?{type:'work',area}:{type:'check',area});
 const key=(e:KeyboardEvent,fn:()=>void)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fn();}};
 const done=w.stage==='inspect'?w.seen.length:free||w.stage==='selected'?w.worked.length:w.checked.length;
 const next=free?(w.stage==='inspect'?'Осмотри поверхности или выбери работу.':w.stage==='selected'?(w.method==='reseat'?'Собери контакт без восстановления.':w.method==='replace'&&!w.part?'Выбери совместимую деталь.':contactIsConnector(f)?profile.workPrompt:'Обработай обе поверхности.'):profile.load==='light'?'Собери контакт и проверь свет.':'Собери контакт и проверь пуск.'):w.stage==='inspect'?(done===2?'Обе зоны осмотрены. Выбери способ работы по паспорту и наблюдениям.':'Осмотри обе зоны. Отмеченная зона уже записана.'):w.stage==='selected'?(w.method==='replace'&&!w.part?'Выбери совместимую деталь, затем обработай обе зоны.':'Обработай оставшиеся зоны.') :w.stage==='serviced'?'Выполни внешний контроль обеих зон.':f==='ground'?'Внешний контроль завершён; вернись к машине для подтверждения ремонта.':'Внешний контроль завершён. Подтверди ремонт, затем проверь под нагрузкой.';
 return <section data-testid="contact-inspection" className="contact-inspection"><header><h3>{profile.heading}</h3><span>{free?(w.stage==='ready'?'Собран':'Разъединён'):w.stage==='inspect'?'Осмотр':w.stage==='selected'?'Работа':w.stage==='serviced'?'Контроль':'Готово'}</span></header>
 <p>Паспорт этой условной машины: целая геометрия и поверхностная плёнка допускают восстановление; потеря металла и перегрев требуют совместимой замены. Это не инструкция по химии, моменту затяжки или реальной цепи.</p>
 {safe&&<div className="contact-progress" data-testid="contact-progress" aria-live="polite"><b>{free&&w.method==='reseat'?'Без очистки':(w.stage==='inspect'?'Осмотрено':free||w.stage==='selected'?'Обработано':'Проверено')+' · '+done+'/2'}</b><span data-testid="contact-next">{next}</span></div>}
 <svg viewBox="0 0 340 166" className="contact-scene" role="group" aria-label="Увеличенный вид разъединённого контакта">
 <rect x="3" y="3" width="334" height="160" rx="8" fill="#20343b" stroke="#617a7a"/>
 {areas.map(a=>{const observed=w.seen.includes(a.id),worked=w.worked.includes(a.id),checked=w.checked.includes(a.id),show=observed&&safe,damage=profile.damage.some(x=>x===a.id);
 const completed=w.stage==='inspect'?observed:free||w.stage==='selected'?worked:checked;
 const status=!safe?'Недоступно':w.stage==='inspect'?(observed?'Осмотрено ✓':'Не осмотрено'):free||w.stage==='selected'?(worked?'Обработано ✓':'Не обработано'):(checked?'Проверено ✓':'Не проверено');
 return <g key={a.id} data-testid={'contact-area-'+a.id} data-contact-done={completed?'true':'false'} role={!free||w.stage==='inspect'||w.stage==='selected'&&w.method!=='reseat'?'button':undefined} tabIndex={!free||w.stage==='inspect'||w.stage==='selected'&&w.method!=='reseat'?0:undefined} aria-label={a.label+': '+status} onClick={()=>{if(!free||w.stage==='inspect'||w.stage==='selected'&&w.method!=='reseat')apply(a.id);}} onKeyDown={e=>{if(!free||w.stage==='inspect'||w.stage==='selected'&&w.method!=='reseat')key(e,()=>apply(a.id));}}>
  <rect x={a.x-71} y="10" width="142" height="142" rx="8" fill="#172b31" stroke={completed?'#90c6a6':worked?'#e0c078':'#587175'} strokeWidth={completed?3:2}/>
  <path d={a.id==='face'?`M${a.x-59} 71H${a.x-20}`:`M${a.x-56} 72H${a.x+56}`} stroke="#65787d" strokeWidth="15" strokeLinecap="round"/>
  {contactIsConnector(f)?(a.id==='face'?<><rect x={a.x-22} y="50" width="58" height="50" rx="4" fill="#b5a67b" stroke="#dfce97" strokeWidth="3"/><rect x={a.x+12} y="59" width="13" height="18" rx="2" fill="#5c5d50"/></>:<><rect x={a.x-39} y="41" width="78" height="68" rx="6" fill="#838f88" stroke="#c5ccba" strokeWidth="3"/><rect x={a.x-20} y="57" width="40" height="36" rx="4" fill="#263b41" stroke="#b5a67b" strokeWidth="4"/></>):<>{a.id==='face'||f==='starterSupply'?<circle cx={a.x+5} cy="75" r="32" fill="#b5a67b" stroke="#dfce97" strokeWidth="4"/>:<rect x={a.x-39} y="41" width="78" height="68" rx="5" fill="#a7aaa0" stroke="#d6d7be" strokeWidth="3"/>}<circle cx={a.x+5} cy="75" r="12" fill="#283c43" stroke="#797f76" strokeWidth="3"/></>}
  {show&&!worked&&damaged&&!(contactIsConnector(f)&&a.id==='seat')&&[0,1,2,3,4,5,6].map((i)=><ellipse key={i} cx={a.x-19+(i*17)%47} cy={47+(i*13)%56} rx={damage?7:5} ry={damage?5:3} fill={damage?'#543e35':'#6b8c71'} opacity=".9"/>)}
  {show&&!worked&&damaged&&damage&&<path d={`M${a.x+17} 52l-5 10 7 10 -8 10 5 16`} stroke="#402c2c" strokeWidth="3" fill="none"/>}
  <text x={a.x} y="121" textAnchor="middle" fontSize="11" fill={completed?'#b8e8c5':'#dece98'} fontWeight="bold">{status}</text>
  <text x={a.x} y="137" textAnchor="middle" fontSize="11" fill="#dde6d9">{profile.areaShort[a.id]}</text>
 </g>;})}
 </svg>
 {!safe?<p className="tiny">Сними приборы, останови нагрузку и изолируй цепь для осмотра.</p>:<><div className="contact-observations">{areas.map(a=><p key={a.id} data-observed={w.seen.includes(a.id)?'true':'false'}><b>{a.label}:</b> {w.seen.includes(a.id)?'✓ '+contactObservation(f,a.id,damaged):'не осмотрена'}</p>)}</div>
 {w.stage==='inspect'&&<div className={'lab-options contact-methods'+(w.seen.length===2?' contact-methods-ready':'')}><b>{free?'Выбор работы':w.seen.length===2?'Следующий этап · выбор способа':'Выбор способа после осмотра'}</b>{(!free||profile.method==='clean')&&<button data-testid="contact-method-clean" onClick={()=>go({type:'method',method:'clean'})}>Восстановить сохранённую поверхность</button>}{free?<>{profile.method==='replace'&&<button data-testid="contact-method-replace" onClick={()=>go({type:'method',method:'replace'})}>{profile.replace}</button>}<button data-testid="contact-method-reseat" onClick={()=>go({type:'method',method:'reseat'})}>{profile.reseat}</button></>:<><button data-testid="contact-method-replace" onClick={()=>go({type:'method',method:'replace'})}>Заменить повреждённую клемму</button><button data-testid="contact-method-refer" onClick={()=>go({type:'method',method:'refer'})}>Остановить и передать специалисту</button></>}</div>}
 {free&&(w.stage==='ready'||w.stage==='serviced'||w.stage==='selected'&&w.method==='reseat')&&<button data-testid="contact-assemble" className="primary" onClick={()=>go({type:'assemble'})}>Собрать контакт</button>}
 {w.stage==='selected'&&w.method!=='reseat'&&<>{w.method==='replace'&&<div className="task"><b>{profile.partTitle}</b><button data-testid="contact-part-A" className={w.part==='A'?'active-control':''} onClick={()=>go({type:'part',part:'A'})}>{profile.parts.A}</button><button data-testid="contact-part-B" onClick={()=>go({type:'part',part:'B'})}>{profile.parts.B}</button></div>}<p>{w.method==='clean'?'Коснись обеих областей инструментом восстановления.':profile.workPrompt}</p></>}
</>}
 </section>;
}
