import type {KeyboardEvent,PointerEvent,ReactNode} from 'react';
import type {Action,GameState} from './model';
import {physicalDoorHarnessWorkflow} from './orderWorkflow';
import {bodyFixture} from './bodyModel';
import {connectorInstruction,traceInstruction,type ConnectorTool,type ConnectorAction,type ConnectorState,type Pin,type ProbePoint} from './doorWork';

export function DoorMotion({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 const pos=s.doorPosition||'A',f=bodyFixture(s.variant==='windowJam'?'windowJam':'doorHarness',s.repaired,pos,s.lights&&!s.isolated);
 const movable=s.phase!=='repair'||!!(s.isolated&&(s.doorWork?.connector.stage==='unplugged'||s.doorWork?.connector.stage==='retained'));
 const move=(e:PointerEvent<SVGSVGElement>)=>{const r=e.currentTarget.getBoundingClientRect();const p=(e.clientX-r.left)/r.width<.55?'A':'B';if(movable&&p!==pos)run({type:'bodyPosition',position:p});};
 return <><svg className="scope-plot door-motion" data-testid="door-motion" viewBox="0 0 320 160" aria-label="Положение двери и стекла" style={{touchAction:movable?'none':'auto'}}
 onPointerDown={e=>{if(!movable)return;e.currentTarget.setPointerCapture(e.pointerId);move(e);}} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))move(e);}} onPointerUp={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId)){move(e);e.currentTarget.releasePointerCapture(e.pointerId);}}}>
 <path d="M12 39 H51 V139 H12Z" stroke="#718c8f" fill="#24363d" strokeWidth="2"/>
 <path d={pos==='A'?'M62 36H252V139H62Z':'M62 36L300 67L276 145H62Z'} stroke="#9eaeaa" fill="#34484d" strokeWidth="3"/>
 <path d={pos==='A'?'M78 49H234V94H78Z':'M78 49L277 77L267 109H78Z'} fill="#7c9ea5" opacity=".85" stroke="#c1d5d1"/>
 <path d={pos==='A'?'M80 98H235':'M80 98L267 118'} stroke="#adbec0" strokeWidth="2"/>
 <path d="M94 111 L146 132 L193 110" stroke="#849994" strokeWidth="3" fill="none"/>
 <rect x="115" y={f.motion?103:83} width="75" height="19" fill={f.motion?'#87b0a0':'#657b83'} opacity=".9" stroke="#a9c8c3"/>
 <circle cx="146" cy="132" r="11" fill={f.motion?'#a5d2a0':'#776b5c'}/><path d={pos==='A'?'M33 90L40 84L45 96L50 84L55 96L62 90':'M33 90L39 81L45 99L51 81L57 99L62 90'} fill="none" stroke="#e1b66b" strokeWidth="3"/>
 <text x="10" y="20">Дверь {pos} · {f.motion?'движение':'стоп'}</text><text x="159" y="144">Привод</text><text x="12" y="72">X2</text>
 <circle cx={pos==='A'?236:286} cy={pos==='A'?108:121} r="12" fill="#e4be77" stroke="#121e24" strokeWidth="2"/><text x={pos==='A'?236:286} y={pos==='A'?112:125} textAnchor="middle" style={{fill:'#1b2929',fontWeight:800}}>↔</text>
 </svg><label className="door-slider">Потяни дверь A ↔ B<input aria-label="Открытие двери" type="range" min="0" max="1" step="1" value={pos==='A'?0:1} disabled={!movable} onChange={e=>run({type:'bodyPosition',position:e.target.value==='0'?'A':'B'})}/></label>
 <div className="control-grid">{(['A','B'] as const).map(position=><button aria-pressed={pos===position} disabled={!movable} className={pos===position?'active-control':''} key={position} onClick={()=>run({type:'bodyPosition',position})}>Положение двери {position}</button>)}</div></>;
}
export function DoorTrace({state:s}:{state:GameState}){
 if(!s.doorWork||s.phase==='repair')return null;
 const list=s.doorWork[s.repaired?'after':'before'];
 return <div className="task" data-testid="door-trace"><b>Повторяемость A → B → A · {list.length}/3</b><div className="door-trace">{(['A','B','A'] as const).map((p,i)=><span key={i} data-testid={'door-trace-step-'+(i+1)} data-status={list[i]?'recorded':i===list.length?'next':'waiting'} className={list[i]?'complete':i===list.length?'next':''}>{i+1}. Дверь {p}<strong>{list[i]?list[i].voltage.toFixed(2)+' В':i===list.length?'Следующий замер':'—'}</strong></span>)}</div><span className="tiny" data-testid="door-trace-condition" aria-live="polite">{traceInstruction(s.doorWork,s.repaired)}{list.length===2?' Первый замер A не заменяет возврат в A.':''}</span></div>;
}
export const CONNECTOR_TOOLS:Record<ConnectorTool,string>={tester:'Тестер целостности',extractor:'Экстрактор X2',pick:'Шило',stripper:'Съёмник изоляции',crimper:'Клещи X2',pliers:'Пассатижи',inspect:'Лупа'};
const accessible=(fn:()=>void)=>(e:KeyboardEvent<SVGGElement>)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fn();}};
const contactText=(v:'OL'|'closed'|undefined)=>v==='OL'?'OL':v==='closed'?'Замкнута':'—';
export function connectorArchive(c:ConnectorState){
 return (['1','2'] as const).map(pin=>'X2/'+pin+' · до A '+contactText(c.readings[pin+'-A' as keyof typeof c.readings])+', B '+contactText(c.readings[pin+'-B' as keyof typeof c.readings])+'; после A '+contactText(c.afterReadings[pin+'-A' as keyof typeof c.afterReadings])+', B '+contactText(c.afterReadings[pin+'-B' as keyof typeof c.afterReadings]));
}
export function ConnectorPanel({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 const free=physicalDoorHarnessWorkflow(s);
 if(!s.doorWork||!(free?['diagnose','repair'].includes(s.phase):s.guess==='doorHarness'&&s.phase==='repair'))return null;
 const c=s.doorWork.connector,stage=c.stage,action=(a:ConnectorAction)=>run({type:'connector',action:a});
 const testStage=stage==='unplugged'||stage==='retained',isOpen=stage!=='closed'&&stage!=='complete',removed=['extracted','prepared','crimped','inspected'].includes(stage),lockOpen=['unlocked','extracted','prepared','crimped','inspected','inserted','retained'].includes(stage);
 const point=(pin:Pin,side:'front'|'rear')=>{const p=`${pin}-${side}` as ProbePoint;action(testStage?{type:'probe',point:p}:{type:'pin',pin});};
 const node=(id:string,label:string,fn:()=>void,children:ReactNode)=><g key={id} role="button" tabIndex={0} aria-label={label} data-testid={'connector-'+id} onClick={fn} onKeyDown={accessible(fn)}>{children}</g>;
 return <div className="card harness-card" data-testid="connector-repair"><span className="kicker">М03 · М04 · М07 · М08 · М10</span><h3>Разъём двери X2</h3>
 <p>Паспорт этой цепи: X2, две ремонтируемые клеммы серии T, жила 1,0 мм², штатное уплотнение S. Работа только на обесточенной цепи, с подходящим инструментом. Данные относятся к автомобилю в игре.</p>
 {!s.isolated||s.lights||s.red||s.black||s.clampWire?<p className="harness-warning">Останови привод, сними щупы/клещи и отключи питание.</p>:null}
 <div className="task" data-testid="connector-stage"><b>{connectorInstruction(c,free)}</b><span>Дверь {s.doorPosition||'A'} · {isOpen?'разъединён':'корпуса соединены'} · {lockOpen?'фиксатор открыт':'фиксатор закрыт'}</span></div>
 {testStage&&<label className="door-slider">Подвижный жгут у двери · {s.doorPosition||'A'}<input data-testid="connector-bend" aria-label="Положение жгута у X2" type="range" min="0" max="1" step="1" value={(s.doorPosition||'A')==='A'?0:1} onChange={e=>run({type:'bodyPosition',position:e.target.value==='0'?'A':'B'})}/></label>}
 <p className="tiny">Разрез одной колодки. Точки с двух сторон одной клеммы доступны через предусмотренный адаптер; это не измерение между двумя разъединёнными половинами.</p>
 <svg className="harness-route connector-graphic" viewBox="0 0 320 208" aria-label="Разрез колодки X2, две полости, фиксатор, выводы">
 <rect x="15" y="31" width="280" height="147" rx="8" fill="#293a3f" stroke="#8da7ac" strokeWidth="2"/><path d="M160 56V169" stroke="#576c70" strokeDasharray="4 4"/><path d="M23 120h264" stroke="#576c70" strokeWidth="2"/>
 <text x="22" y="48">Контактная сторона</text><text x="175" y="48">Задняя сторона</text>
 {node('lock','Вторичный фиксатор',()=>action({type:'lock'}),<><rect x="54" y={lockOpen?'9':'50'} width="60" height="25" rx="4" stroke="#f0ba7b" strokeWidth="1.5" fill="#976b39"/><text x="84" y={lockOpen?'25':'66'} textAnchor="middle">Замок</text></>)}
 {(['1','2'] as const).map((pin,i)=>{const y=88+i*54;const missing=removed&&c.chosen===pin;return <g key={pin}><path d={`M114 ${y}H223`} stroke={pin==='1'?'#d69a6e':'#9cb7ba'} strokeWidth="5" opacity={missing ? .25 : 1}/>
 {node(pin+'-front','X2/'+pin+' передняя сторона',()=>point(pin,'front'),<><rect x="48" y={y-19} width="66" height="38" rx="5" fill={c.probe===pin+'-front'?'#705843':'#182b30'} stroke={c.probe===pin+'-front'?'#f8c276':'#8caaaf'} strokeWidth="2"/><rect x="63" y={y-6} width="36" height="12" fill={missing?'#101a20':'#cbad70'} stroke="#e0c07c"/><text x="32" y={y+4}>#{pin}</text></>)}
 {node(pin+'-rear','X2/'+pin+' задняя сторона',()=>point(pin,'rear'),<><rect x="223" y={y-19} width="56" height="38" rx="5" fill={c.probe===pin+'-rear'?'#705843':'#15272e'} stroke={c.probe===pin+'-rear'?'#f8c276':'#8caaaf'} strokeWidth="2"/><path d={`M228 ${y}H274`} stroke={missing?'#506063':'#cbad70'} strokeWidth="6"/><text x="251" y={y+16} textAnchor="middle">#{pin}</text></>)}</g>})}
 {stage==='complete'?<g><rect x="100" y="181" width="120" height="23" rx="5" fill="#244c3e" stroke="#81ad94"/><text x="160" y="197" textAnchor="middle">X2 соединён</text></g>:node('unplug',isOpen?'Соединить корпуса X2':'Разъединить корпуса X2',()=>action({type:isOpen?'replug':'unplug'}),<><rect x="114" y="181" width="92" height="23" rx="5" fill="#42565a" stroke="#91adaa"/><text x="160" y="197" textAnchor="middle">{isOpen?'Соединить':'Разъединить'}</text></>)}
 {removed&&node('wire','Провод и новая клемма',()=>action({type:'wire'}),<><rect x="152" y="106" width="66" height="30" rx="4" fill="#534633" stroke="#d9af71"/><path d="M157 121h46" stroke="#dcb77b" strokeWidth="5"/><text x="185" y="111" textAnchor="middle">Жила</text></>)}
 </svg>
 <p className="tiny" data-testid="connector-selected-tool">Инструмент: {CONNECTOR_TOOLS[c.tool]}. Выбор в сумке.</p>
 <div className="connector-readings" data-testid="connector-readings"><strong>Целостность контактов X2</strong><table><thead><tr><th>Полость</th><th>До A</th><th>До B</th><th>После A</th><th>После B</th></tr></thead><tbody>{(['1','2'] as const).map(pin=><tr key={pin}><th scope="row">#{pin}</th>{([c.readings,c.afterReadings]).flatMap((records,i)=>(['A','B'] as const).map(pos=><td key={i+pos} data-testid={'connector-read-'+i+'-'+pin+'-'+pos}>{contactText(records[`${pin}-${pos}`])}</td>))}</tr>)}</tbody></table></div>
 {!free&&stage==='unplugged'&&<div className="control-grid">{(['1','2'] as const).map(pin=><button data-testid={'connector-confirm-'+pin} key={pin} onClick={()=>action({type:'confirm',pin})}>Подтвердить X2/{pin}</button>)}</div>}
 {stage==='extracted'&&<div className="lab-options"><b>Клеммы на верстаке</b>{(['A','B','C'] as const).map(part=><button data-testid={'connector-part-'+part} key={part} aria-pressed={c.part===part} className={c.part===part?'active-control':''} onClick={()=>action({type:'part',part})}>{part}: {part==='A'?'T · 1,0 мм² · уплотнение S':part==='B'?'T · 0,35 мм² · уплотнение S':'U · 1,0 мм² · без уплотнения'}</button>)}</div>}
 {stage==='inserted'&&<button data-testid="connector-pull" onClick={()=>action({type:'pull'})}>Проверить удержание клеммы</button>}
 <details><summary>Точки и операции с клавиатуры</summary><div className="harness-tools"><button onClick={()=>action({type:isOpen?'replug':'unplug'})}>{isOpen?'Соединить X2':'Разъединить X2'}</button><button onClick={()=>action({type:'lock'})}>Вторичный фиксатор</button>{(['1','2'] as const).flatMap(pin=>(['front','rear'] as const).map(side=><button key={pin+side} onClick={()=>point(pin,side)}>#{pin} · {side==='front'?'перед':'зад'}</button>))}<button onClick={()=>action({type:'wire'})}>Жила и клемма</button></div></details>
 <p className="tiny">Замкнутая цепь на тестере не доказывает способность передавать рабочий ток. Под нагрузкой проверка выполняется после сборки.</p>
 </div>;
}

/** Door trim close-up: the rail and physical obstruction are visible only after opening. */
export function GuidePanel({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 if(s.variant!=='windowJam'||s.phase==='intro'||s.phase==='done')return null;
 const w=s.doorWork?.guide,open=!!w?.open,act=(action:import('./doorWork').GuideAction)=>run({type:'guideWork',action});
 const node=(id:string,label:string,action:import('./doorWork').GuideAction,children:ReactNode)=><g role="button" tabIndex={0} aria-label={label} data-testid={'guide-'+id} onClick={()=>act(action)} onKeyDown={accessible(()=>act(action))}>{children}</g>;
 return <div className="card harness-card" data-testid="guide-work"><h3>Направляющие стекла</h3>
 <p>{open?'Внутренняя панель снята. Осмотри детали и собери дверь после работы.':'Чтобы осмотреть механизм, останови привод и отключи питание; затем выбери внутреннюю панель.'}</p>
 <svg className="harness-route connector-graphic" viewBox="0 0 320 200" aria-label="Разрез двери и направляющих стекла">
 <rect x="12" y="10" width="296" height="179" rx="12" fill="#283b40" stroke="#91aaa9" strokeWidth="2"/>
 {!open?node('cover','Снять внутреннюю панель двери','open',<><rect x="25" y="24" width="270" height="150" rx="8" fill="#596b72" stroke="#b5cac8" strokeWidth="2"/><path d="M55 68H265M55 125H265" stroke="#7b969b" strokeWidth="6"/><text x="160" y="102" textAnchor="middle">Внутренняя панель</text></>):<>
 <path d="M65 40H252V102H65Z" fill="#7099a3" stroke="#c4d7d4" strokeWidth="2"/>
 <path d="M55 38V153M265 38V153" stroke="#b1c0bd" strokeWidth="9"/>
 <path d="M70 100L160 145L250 100" fill="none" stroke="#788d91" strokeWidth="5"/>
 {node('reseat','Посадить верхнюю направляющую','reseat',<><rect x="209" y="20" width="73" height="38" rx="5" fill={w?.reseated?'#37594b':'#4a6064'} stroke="#b1c6c2" strokeWidth="2"/><path d="M220 43H270" stroke="#d2dedb" strokeWidth="5"/><text x="245" y="33" textAnchor="middle">Опора</text></>)}
 {!w?.removed&&node('obstruction','Извлечь посторонний фрагмент','remove',<><path d="M45 111L64 101L75 121L58 134L43 127Z" fill="#ba8654" stroke="#f0c68b" strokeWidth="2"/><rect x="28" y="91" width="69" height="52" fill="transparent"/></>)}
 {node('close','Установить внутреннюю панель двери','close',<><rect x="104" y="158" width="112" height="25" rx="5" fill="#42565a" stroke="#91adaa"/><text x="160" y="175" textAnchor="middle">Собрать дверь</text></>)}
 </>}
 </svg>
 <p className="tiny" aria-live="polite" data-testid="guide-state">{open?'Панель снята'+(w?.reseated?' · верхняя опора установлена':''):'Дверь собрана'}</p>
 </div>;
}
