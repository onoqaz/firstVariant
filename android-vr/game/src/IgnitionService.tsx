import type {KeyboardEvent} from 'react';
import type {GameState,Action} from './model';
import {IGNITION_SERVICE,ignitionResult,ignitionResultText,ignitionContinuity,type IgnitionAction,type IgnitionTarget,type IgnitionProbe} from './ignitionWork';
export function IgnitionService({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 const w=s.ignitionWork;if(!w)return null;
 const active=s.phase!=='done',safe=!!s.isolated&&!s.lights,engine=ignitionResult(s),reading=ignitionContinuity(w,s.variant);
 const go=(a:IgnitionAction)=>run({type:'ignitionWork',action:a});
 const activate=(fn:()=>void,id:string,label:string)=>({role:'button' as const,tabIndex:0,'data-testid':id,'aria-label':label,onClick:fn,onKeyDown:(e:KeyboardEvent)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fn();}}});
 const remove=(target:IgnitionTarget)=>go({type:'remove',target});
 const probe=(point:IgnitionProbe)=>go({type:'probe',point});
 return <section className="card" data-testid="ignition-service">
 <h3>ВАЗ-2101 · контактное зажигание</h3>
 <div className="task" data-testid="ignition-output" data-state={engine}><b>{ignitionResultText[engine]}</b><span>{engine==='stopped'?'Виртуальная система остановлена.':engine==='running'?'Симулированные события искры и самостоятельный ход есть.':'Прокрутка есть, событий искры в модели нет.'}</span></div>
 {active&&<div className="control-grid"><button data-testid="ignition-crank" disabled={!!s.isolated||w.capOpen} onClick={()=>run({type:'ignitionCrank'})}>{s.lights?'Остановить модель':'Попытка запуска модели'}</button><button data-testid="ignition-power" disabled={s.lights} onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить питание модели':'Отключить питание модели'}</button></div>}
 <svg className="harness-route" viewBox="0 0 340 215" aria-label="Распределитель, контактная группа и конденсатор">
 <rect x="5" y="5" width="330" height="205" rx="9" fill="#1a2c31" stroke="#5c7579"/>
 <circle cx="127" cy="107" r="75" fill="#687471" stroke="#aebdb1" strokeWidth="4"/>
 {!w.capOpen?<g {...(active?activate(()=>go({type:'cap'}),'ignition-cap','Снять крышку распределителя'):{})}><circle cx="127" cy="107" r="72" fill="#573e32" stroke="#b5a085" strokeWidth="4"/>{[[127,56],[178,107],[127,158],[76,107],[127,107]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r="12" fill="#293533" stroke="#a59a7d"/>)}<text x="127" y="193" textAnchor="middle" fontSize="13" fill="#e5eadf">Крышка · 4 цилиндра</text></g>:<>
 <circle cx="127" cy="107" r="23" fill="#475253" stroke="#a6ac9d"/><path d="M127 107L147 80" stroke="#d5a85e" strokeWidth="11" strokeLinecap="round"/><text x="127" y="142" fontSize="11" textAnchor="middle" fill="#e5eadf">Ротор</text>
 {w.target!=='breaker'&&<g {...(active&&w.stage==='idle'?activate(()=>remove('breaker'),'ignition-remove-breaker','Снять контактную группу'):{})}><rect x="44" y="72" width="58" height="28" rx="4" fill="#344746" stroke="#bbbf9f"/><path d="M51 86h15m9 0h21" stroke="#e8cd83" strokeWidth="4"/><text x="73" y="64" textAnchor="middle" fontSize="10" fill="#e5ecdd">Прерыватель</text></g>}
 <g {...(active&&w.stage==='idle'?activate(()=>go({type:'cap'}),'ignition-cap','Установить крышку распределителя'):{})}><rect x="50" y="181" width="154" height="24" rx="5" fill="#354e4c" stroke="#73918d"/><text x="127" y="197" fontSize="12" fill="#e7ebdf" textAnchor="middle">Установить крышку</text></g>
 </>}
 {w.target!=='condenser'&&<g {...(active&&w.capOpen&&w.stage==='idle'?activate(()=>remove('condenser'),'ignition-remove-condenser','Снять конденсатор'):{})}><rect x="242" y="78" width="30" height="54" rx="8" fill="#a8ada4" stroke="#e0e4d2"/><path d="M257 78Q257 45 211 53" fill="none" stroke="#c89f68" strokeWidth="4"/><text x="257" y="150" fontSize="11" textAnchor="middle" fill="#e7ebdf">Конденсатор</text></g>}
 <rect x="285" y="30" width="27" height="37" rx="6" fill="#485957"/><text x="290" y="88" fontSize="10" fill="#d9e6d8">Катушка</text>
 </svg>
 {w.target&&<div className="task" data-testid="ignition-removed"><b>{IGNITION_SERVICE.components[w.target].label} · {w.stage==='removed'?'снята':'готова к установке'}</b>
 {w.stage==='removed'&&<><button data-testid="ignition-inspect" onClick={()=>go({type:'inspect'})}>Осмотреть снятую деталь</button>
 <p>Изолированная модель снятой детали, без подключения к ВВ. Условная прозвонка не заменяет проверку ёмкости или реальной системы.</p>
 {w.target==='breaker'&&<div className="control-grid"><button data-testid="ignition-cam-closed" className={w.cam==='closed'?'active-control':''} onClick={()=>go({type:'cam',mode:'closed'})}>Контакты замкнуты</button><button data-testid="ignition-cam-open" className={w.cam==='open'?'active-control':''} onClick={()=>go({type:'cam',mode:'open'})}>Контакты разомкнуты</button></div>}
 <svg viewBox="0 0 300 98" className="harness-route" aria-label="Два вывода снятого компонента"><rect x="6" y="6" width="288" height="86" rx="7" fill="#263c40"/><path d="M45 49H105M195 49H255" stroke="#a8bfae" strokeWidth="4"/>{w.target==='breaker'?<path d={w.cam==='closed'?'M105 49H195':'M105 49L195 27'} stroke="#e1bc77" strokeWidth="5"/>:<path d="M105 49h38m14 0h38m-52 -17v34m14 -34v34" stroke="#dce5dc" strokeWidth="3" fill="none"/>}
 {(['a','b'] as const).map((point,i)=>{const x=i?255:45;return <g key={point} {...activate(()=>probe(point),'ignition-probe-'+point,'Вывод '+point.toUpperCase())}><rect x={x-27} y="15" width="54" height="70" rx="6" fill="transparent"/><circle cx={x} cy="49" r="11" fill={w.first===point?'#e3776e':w.second===point?'#a8bac8':'#dec68a'} stroke="#162c30" strokeWidth="3"/><text x={x} y="29" textAnchor="middle" fontSize="12" fill="#e9ebdf">{point.toUpperCase()}</text></g>})}
 </svg><div className="lcd" data-testid="ignition-reading" data-state={reading}>{reading==='unconnected'?'— —':reading==='conducting'?'Есть проводимость':'Нет проводимости'}</div>
 <button data-testid="ignition-clear" onClick={()=>go({type:'clear'})}>Снять щупы</button><div className="control-grid"><button data-testid="ignition-fit-original" onClick={()=>go({type:'fit',part:'original'})}>Вернуть прежнюю деталь</button><button data-testid="ignition-fit-new" onClick={()=>go({type:'fit',part:'replacement'})}>Выбрать совместимую замену</button><button data-testid="ignition-fit-wrong" onClick={()=>go({type:'fit',part:'wrong'})}>Деталь другого типа</button></div></>}
 {w.stage==='fitted'&&<button data-testid="ignition-install" onClick={()=>go({type:'install'})}>Установить деталь</button>}</div>}
 <div role="status" className="message" data-testid="message">{s.message}</div>
 {s.phase==='retest'&&<button data-testid="ignition-finish" className="primary" onClick={()=>run({type:'finish'})}>Выдать автомобиль</button>}
 {active&&<button data-testid="ignition-retry" onClick={()=>run({type:'retryOrder'})}>Начать заявку заново</button>}
 <p className="tiny">Состав узла: <a href={IGNITION_SERVICE.source.distributor} target="_blank" rel="noreferrer">руководство ВАЗ, рис. 40</a>. Все проверки и действия условны. Реальное зажигание содержит опасное высокое напряжение.</p>
 </section>;
}
