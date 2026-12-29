import type {KeyboardEvent} from 'react';
import {isContactFault,contactObservation,type ContactAction,type ContactArea} from './contactInspection';
import type {GameState,Action} from './model';
import './ContactInspection.css';
const areas:{id:ContactArea;label:string;x:number}[]=[{id:'face',label:'Контактная поверхность',x:92},{id:'seat',label:'Посадочная зона',x:242}];
export default function ContactInspection({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 if(!isContactFault(s.variant)||!s.contactWork)return null;
 const w=s.contactWork,f=s.variant,safe=!!s.isolated&&!s.lights&&!s.red&&!s.black&&!s.clampWire;
 const go=(action:ContactAction)=>run({type:'contactWork',action});
 const apply=(area:ContactArea)=>go(w.stage==='inspect'?{type:'observe',area}:w.stage==='selected'?{type:'work',area}:{type:'check',area});
 const key=(e:KeyboardEvent,fn:()=>void)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fn();}};
 return <section data-testid="contact-inspection" className="contact-inspection"><header><h3>Контакт массы · осмотр и восстановление</h3><span>{w.stage==='inspect'?'Осмотр':w.stage==='selected'?'Работа':w.stage==='serviced'?'Контроль':'Готово'}</span></header>
 <p>Паспорт этой условной машины: целая геометрия и поверхностная плёнка допускают восстановление; потеря металла и перегрев требуют совместимой замены. Это не инструкция по химии, моменту затяжки или реальной цепи.</p>
 <svg viewBox="0 0 340 166" className="contact-scene" role="group" aria-label="Увеличенный вид разъединённого контакта">
 <rect x="3" y="3" width="334" height="160" rx="8" fill="#20343b" stroke="#617a7a"/>
 {areas.map(a=>{const observed=w.seen.includes(a.id),worked=w.worked.includes(a.id),checked=w.checked.includes(a.id),show=observed&&safe,damage=f==='starterGround'&&a.id==='face';return <g key={a.id} data-testid={'contact-area-'+a.id} role="button" tabIndex={0} aria-label={a.label} onClick={()=>apply(a.id)} onKeyDown={e=>key(e,()=>apply(a.id))}>
  <rect x={a.x-71} y="10" width="142" height="142" rx="8" fill="#172b31" stroke={checked?'#90c6a6':worked?'#e0c078':'#587175'} strokeWidth="2"/>
  <path d={a.id==='face'?`M${a.x-59} 71H${a.x-20}`:`M${a.x-56} 72H${a.x+56}`} stroke="#65787d" strokeWidth="15" strokeLinecap="round"/>
  {a.id==='face'?<circle cx={a.x+5} cy="75" r="32" fill="#b5a67b" stroke="#dfce97" strokeWidth="4"/>:<rect x={a.x-39} y="41" width="78" height="68" rx="5" fill="#a7aaa0" stroke="#d6d7be" strokeWidth="3"/>}
  <circle cx={a.x+5} cy="75" r="12" fill="#283c43" stroke="#797f76" strokeWidth="3"/>
  {show&&!worked&&[0,1,2,3,4,5,6].map((i)=><ellipse key={i} cx={a.x-19+(i*17)%47} cy={47+(i*13)%56} rx={damage?7:5} ry={damage?5:3} fill={damage?'#543e35':'#6b8c71'} opacity=".9"/>)}
  {show&&!worked&&damage&&<path d={`M${a.x+17} 52l-5 10 7 10 -8 10 5 16`} stroke="#402c2c" strokeWidth="3" fill="none"/>}
  {!show&&<text x={a.x} y="122" textAnchor="middle" fontSize="10" fill="#a6b8b1">{safe?'Осмотри лупой':'Закрытый контакт'}</text>}
  <text x={a.x} y="137" textAnchor="middle" fontSize="10" fill="#dde6d9">{a.id==='face'?'Поверхность':'Посадка'} {checked?'✓':worked?'●':observed?'○':''}</text>
 </g>;})}
 </svg>
 {!safe?<p className="tiny">Сними приборы, останови нагрузку и изолируй цепь для осмотра.</p>:<><div className="contact-observations">{areas.map(a=><p key={a.id}><b>{a.label}:</b> {w.seen.includes(a.id)?contactObservation(f,a.id):'не осмотрена'}</p>)}</div>
 {w.stage==='inspect'&&<div className="lab-options"><button data-testid="contact-method-clean" onClick={()=>go({type:'method',method:'clean'})}>Восстановить сохранённую поверхность</button><button data-testid="contact-method-replace" onClick={()=>go({type:'method',method:'replace'})}>Заменить повреждённую клемму</button><button data-testid="contact-method-refer" onClick={()=>go({type:'method',method:'refer'})}>Остановить и передать специалисту</button></div>}
 {w.stage==='selected'&&<>{w.method==='replace'&&<div className="task"><b>Допуск модели: профиль G, крепление M, класс P.</b><button data-testid="contact-part-A" className={w.part==='A'?'active-control':''} onClick={()=>go({type:'part',part:'A'})}>Клемма А · G/M/P</button><button data-testid="contact-part-B" onClick={()=>go({type:'part',part:'B'})}>Клемма Б · G/M/Q</button></div>}<p>{w.method==='clean'?'Коснись обеих областей инструментом восстановления.':'После выбора детали коснись двух зон для согласованной установки.'}</p></>}
 {w.stage==='serviced'&&<p>Контроль: коснись обеих областей повторно и убедись в целой поверхности и посадке.</p>}
 {w.stage==='ready'&&<p>Внешняя проверка завершена. Подтверди ремонт, затем измерь напряжение под нагрузкой.</p>}</>}
 </section>;
}
