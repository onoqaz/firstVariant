import {useId,useRef,useState,type KeyboardEvent,type PointerEvent} from 'react';
import {acquireScope,scopeSamplesPath,SCOPE_SCREEN,type ScopeSettings} from './scopeDisplay';
import {compareSignalFrame} from './signalCapture';
import type {ScopeLead,ScopeNode,ScopeWiring} from './model';
const LEADS:ScopeLead[]=['A','B','ref'];
const NODES:ScopeNode[]=['scopeSource','scopeReceived','scopeGround'];
const leadColor:Record<ScopeLead,string>={A:'#91e8a6',B:'#f0cb79',ref:'#b5ccdb'};
const leadName:Record<ScopeLead,string>={A:'A',B:'B',ref:'Опора'};
const nodeName:Record<ScopeNode,string>={scopeSource:'До соединения',scopeReceived:'После соединения',scopeGround:'Опорная масса'};
const nodePosition:Record<ScopeNode,{x:number;y:number}>={scopeSource:{x:54,y:91},scopeReceived:{x:160,y:91},scopeGround:{x:266,y:91}};
const portX:Record<ScopeLead,number>={A:54,B:160,ref:266};
type TimingScope={cursors:{spark:number|null;tdc:number|null};onCursor:(kind:'spark'|'tdc',time:number)=>void;captureReady:boolean;timeReady:(timeDiv:number)=>boolean};
type Props={timing?:TimingScope;wiring:ScopeWiring;active:boolean;working:boolean;ready:boolean;readVoltage:(node:ScopeNode,timeMs:number)=>number;onSelect:(lead:ScopeLead)=>void;onConnect:(node:ScopeNode)=>void;onClear:()=>void;onRecord:(settings:ScopeSettings)=>void};
/** Scope front panel for simulated low-voltage signal circuits. Wiring stays in the order reducer. */
export default function ScopeInstrument({wiring,active,working,ready,readVoltage,onSelect,onConnect,onClear,onRecord,timing}:Props){
 const [time,setTime]=useState(2),[volt,setVolt]=useState(1),[two,setTwo]=useState(true),[trigger,setTrigger]=useState(false);
 const nodeName:Record<ScopeNode,string>=timing?{scopeSource:'ВМТ сжатия',scopeReceived:'Событие искры',scopeGround:'Опорная масса'}:{scopeSource:'До соединения',scopeReceived:'После соединения',scopeGround:'Опорная масса'};
 const [cursorKind,setCursorKind]=useState<'spark'|'tdc'>('spark'),screenRef=useRef<SVGSVGElement>(null);
 const graphClip=useId(),diagramRef=useRef<SVGSVGElement>(null),drag=useRef<{lead:ScopeLead;pointer:number}|null>(null);
 const [dragTip,setDragTip]=useState<{lead:ScopeLead;x:number;y:number}|null>(null);
 const picked=wiring.selected;
 const validRef=wiring.ref==='scopeGround';
 const settings:ScopeSettings={timeDiv:time,voltDiv:volt,channels:two,trigger:!timing&&trigger};
 const frame=acquireScope(wiring,settings,active&&working,'scopeGround',readVoltage);
 const comparison=timing?null:compareSignalFrame(frame,wiring,active&&working);
 const canTrace=(lead:'A'|'B')=>frame[lead]!==null;
 const graph=SCOPE_SCREEN,ys=(v:number)=>graph.y+graph.height-v/(volt*graph.voltageDivisions)*graph.height;
 const scopePath=(lead:'A'|'B')=>frame[lead]?scopeSamplesPath(frame[lead]!,volt):'';
 const timeReady=timing?timing.timeReady(time):time>=2&&time<=5;
 const missing=!active?(timing?'Включи просмотр двухканального архива.':'Запусти двигатель при подключённом питании.'):!validRef?'Подключи общую опору к массе.':!wiring.A||!wiring.B?'Подключи оба канала A и B.':!ready?(timing?'Подключи каналы к двум разным независимым адаптерам.':'A и B должны быть на разных сторонах соединения.'):!two?'Включи отображение A + B.':!timeReady?(timing?'Выбери окно 2–5 мс/дел, чтобы оба события были видны.':'Для сравнения импульсов выбери 2–5 мс/дел.'):timing&&!timing.captureReady?'Поставь два временных курсора точно на фронты: искра и независимая ВМТ.':comparison?.problem||'Два канала подключены, можно записывать.';
 const recordReady=working&&active&&ready&&two&&timeReady&&(!timing||timing.captureReady)&&!comparison?.problem;
 const key=(e:KeyboardEvent,fn:()=>void)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fn();}};
 const coord=(e:PointerEvent)=>{const svg=diagramRef.current!;const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const matrix=svg.getScreenCTM();return matrix?p.matrixTransform(matrix.inverse()):p;};
 const begin=(e:PointerEvent,lead:ScopeLead)=>{
  if(!working)return;
  e.preventDefault();onSelect(lead);drag.current={lead,pointer:e.pointerId};
  const p=coord(e);setDragTip({lead,x:p.x,y:p.y});diagramRef.current?.setPointerCapture(e.pointerId);
 };
 const move=(e:PointerEvent)=>{if(drag.current?.pointer===e.pointerId){const p=coord(e);setDragTip({lead:drag.current.lead,x:p.x,y:p.y});}};
 const end=(e:PointerEvent)=>{
  if(drag.current?.pointer!==e.pointerId)return;
  const target=NODES.find(n=>{const b=diagramRef.current?.querySelector('[data-testid="scope-node-'+n+'"]')?.getBoundingClientRect();return b&&e.clientX>=b.left&&e.clientX<=b.right&&e.clientY>=b.top&&e.clientY<=b.bottom;});
  if(target)onConnect(target);
  drag.current=null;setDragTip(null);
 };
 const cancel=()=>{drag.current=null;setDragTip(null);};
 const cursorAt=(e:PointerEvent<SVGSVGElement>)=>{if(!timing||!working||!active||!ready)return;
 const svg=screenRef.current!;const matrix=svg.getScreenCTM();if(!matrix)return;const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const x=p.matrixTransform(matrix.inverse()).x;
 timing.onCursor(cursorKind,Math.round(Math.max(0,Math.min(1,(x-graph.x)/graph.width))*time*10*20)/20);
 };
 const wirePath=(x1:number,x2:number,y2:number)=>`M${x1} 23 C${x1} 51 ${x2} 51 ${x2} ${y2}`;
 return <section className="scope-instrument" data-testid="scope-instrument" aria-label="Осциллограф">
  <header className="scope-head"><strong>Осциллограф</strong><span className={active?'scope-running':'scope-stopped'}>{active?(timing?'Архив активен':'Двигатель работает'):'Сигнал не активен'}</span></header>
  {working&&<><div className="scope-screen">
   <svg ref={screenRef} onPointerDown={e=>{if(timing){e.currentTarget.setPointerCapture(e.pointerId);cursorAt(e);}}} onPointerMove={e=>{if(timing&&e.currentTarget.hasPointerCapture(e.pointerId))cursorAt(e);}} className={'scope-display'+(timing?' timing-cursors':'')} viewBox="0 0 320 132" role="img" aria-label="Осциллограммы в вольтах и миллисекундах" data-testid="scope-display">
    <defs><clipPath id={graphClip}><rect x={graph.x} y={graph.y} width={graph.width} height={graph.height}/></clipPath></defs>
    <rect x={graph.x} y={graph.y} width={graph.width} height={graph.height} fill="#102127" stroke="#50706b"/>
    {Array.from({length:11},(_,i)=><line key={'x'+i} x1={graph.x+i*graph.width/10} x2={graph.x+i*graph.width/10} y1={graph.y} y2={graph.y+graph.height} stroke="#35504f" strokeWidth=".7"/>)}
    {Array.from({length:7},(_,i)=><g key={'y'+i}><line x1={graph.x} x2={graph.x+graph.width} y1={ys(i*volt)} y2={ys(i*volt)} stroke="#35504f" strokeWidth=".7"/><text x={graph.x-4} y={ys(i*volt)+3} fontSize="8" fill="#b1c8c3" textAnchor="end">{i*volt}</text></g>)}
    <text x="7" y="9" fontSize="8" fill="#bfdcd3">В</text>
    <g clipPath={`url(#${graphClip})`}>
    {canTrace('A')&&<path data-testid="scope-trace-A" d={scopePath('A')} stroke={leadColor.A} strokeWidth="2" fill="none"/>}
    {two&&canTrace('B')&&<path data-testid="scope-trace-B" d={scopePath('B')} stroke={leadColor.B} strokeWidth="1.9" fill="none" strokeDasharray="5 3"/>}
    </g>
    {timing&&(['spark','tdc'] as const).map(k=>{const t=timing.cursors[k];if(t===null)return null;const x=graph.x+t/(time*10)*graph.width;return x<graph.x||x>graph.x+graph.width?null:<g key={k} pointerEvents="none"><line x1={x} x2={x} y1={graph.y} y2={graph.y+graph.height} stroke={k==='spark'?'#f59d75':'#9cc7ff'} strokeWidth="2" strokeDasharray="4 2"/><text x={x} y={graph.y+(k==='spark'?12:24)} textAnchor="middle" fontSize="9" fill={k==='spark'?'#f59d75':'#9cc7ff'}>{k==='spark'?'И':'ВМТ'}</text></g>;})}
    {!canTrace('A')&&!(two&&canTrace('B'))&&<text x="172" y="63" fill="#b7c8c9" textAnchor="middle" fontSize="11">Нет подключённого сигнала</text>}
    {[0,5,10].map(i=><text key={i} x={graph.x+i*graph.width/10} y="124" fill="#b1c8c3" textAnchor={i===0?'start':i===10?'end':'middle'} fontSize="9">{i*time}{i===10?' мс':''}</text>)}
   </svg>
   <div className="scope-screen-legend"><span style={{color:leadColor.A}}>━ A</span><span style={{color:leadColor.B}}>┄ B</span><span>{time} мс/дел · {volt} В/дел</span></div>
  </div>
  <div className="scope-dials">
   <label>Время / деление<select value={time} onChange={e=>setTime(Number(e.target.value))} data-testid="scope-time"><option value={.5}>0,5 мс</option><option value={2}>2 мс</option><option value={5}>5 мс</option><option value={10}>10 мс</option></select></label>
   <label>Вольт / деление<select value={volt} onChange={e=>setVolt(Number(e.target.value))} data-testid="scope-voltage">{!timing&&<option value={.5}>0,5 В</option>}<option value={1}>1 В</option><option value={2}>2 В</option><option value={5}>5 В</option>{!timing&&<option value={10}>10 В</option>}</select></label>
   <div><span>Каналы на экране</span><button aria-pressed={two} onClick={()=>setTwo(!two)}>{two?'A + B':'Только A'}</button></div>
   <div><span>Развёртка</span><button disabled={!!timing} aria-pressed={trigger} onClick={()=>setTrigger(!trigger)} data-testid="scope-trigger">{timing?'Свободная (для ВМТ и искры)':trigger?'Фронт A':'Свободная'}</button></div>
  </div>
  {timing&&<section className="timing-cursor-controls"><b>Курсоры времени</b><p className="scope-mini">Выбери событие и коснись его фронта на экране. Можно переместить курсор ползунком с шагом 0,05 мс.</p><div className="control-grid">{(['spark','tdc'] as const).map(k=><div key={k}><button aria-pressed={cursorKind===k} onClick={()=>setCursorKind(k)} data-testid={'timing-cursor-'+k}>{k==='spark'?'Искра':'ВМТ сжатия'} · {timing.cursors[k]===null?'—':timing.cursors[k]!.toFixed(2)+' мс'}</button><input aria-label={k==='spark'?'Время искры':'Время ВМТ'} data-testid={'timing-range-'+k} type="range" min="0" max={time*10} step=".05" value={timing.cursors[k]??0} disabled={!ready||!active} onChange={e=>timing.onCursor(k,Number(e.target.value))}/></div>)}</div><p data-testid="timing-cursor-delta">Δt = {timing.cursors.spark!==null&&timing.cursors.tdc!==null?(timing.cursors.tdc-timing.cursors.spark).toFixed(2)+' мс':'—'}</p></section>}
  {trigger&&!timing&&<p className="scope-mini" data-testid="scope-trigger-state">{frame.triggered?'Синхронизировано по фронту A (2,5 В)':'Ожидание фронта A; свободный обзор'}</p>}
  </>}
  <section className="scope-wiring-area">
   <h4>Подключение щупов</h4>
   {working&&<p className="scope-mini">Нажми на цветной порт и нужную точку схемы или перетащи провод. После подключения выбирается следующий щуп.</p>}
   {working&&<svg className="scope-wiring-graphic" ref={diagramRef} viewBox="0 0 320 140" role="group" aria-label="Порты осциллографа и точки цепи" onPointerMove={move} onPointerUp={end} onPointerCancel={cancel}>
    <rect x="4" y="1" width="312" height="30" rx="5" fill="#32474b"/>
    {LEADS.map(lead=>{const node=wiring[lead],x=portX[lead];if(dragTip?.lead===lead)return <path key={lead} d={wirePath(x,dragTip.x,dragTip.y)} stroke={leadColor[lead]} strokeWidth="3" fill="none" pointerEvents="none"/>;return node?<path key={lead} d={wirePath(x,nodePosition[node].x,nodePosition[node].y-4)} stroke={leadColor[lead]} strokeWidth="3" fill="none" strokeDasharray={lead==='B'?'6 2':lead==='ref'?'2 2':undefined} pointerEvents="none"/>:null;})}
    <g stroke="#7f9892" strokeWidth="2" fill="none" pointerEvents="none">{timing?<><path d="M54 91v-10m106 10v-10"/><circle cx="54" cy="79" r="4"/><circle cx="160" cy="79" r="4"/></>:<><path d="M54 91H95 M119 91H160"/><rect x="95" y="84" width="10" height="14" rx="2" fill="#30474a"/><rect x="109" y="84" width="10" height="14" rx="2" fill="#30474a"/><path d="M105 91H109"/></>}<path d="M266 91v12m-9 0h18m-6 4h12m-9 4h6"/></g>
    <text x="160" y="72" fill="#acc0ba" textAnchor="middle" fontSize="10">{timing?'Независимые низковольтные адаптеры':'Сигнальная цепь · соединение'}</text>
    {LEADS.map(lead=><g key={lead} data-testid={'scope-lead-'+lead} data-selected={picked===lead} role="button" tabIndex={0} aria-pressed={picked===lead} aria-label={leadName[lead]+': '+(wiring[lead]?nodeName[wiring[lead]!]:'не подключён')} onPointerDown={e=>begin(e,lead)} onKeyDown={e=>key(e,()=>onSelect(lead))}>
      <rect x={portX[lead]-43} y="3" width="86" height="26" rx="5" fill={picked===lead?'#526467':'#182d32'} stroke={leadColor[lead]} strokeWidth={picked===lead?2.5:1}/>
      <circle cx={portX[lead]-28} cy="16" r="5" fill={leadColor[lead]}/><text x={portX[lead]+6} y="20" fontSize="12" fontWeight="bold" textAnchor="middle" fill={leadColor[lead]}>{leadName[lead]}</text>
    </g>)}
    {NODES.map(node=>{const {x,y}=nodePosition[node];const attached=LEADS.filter(lead=>wiring[lead]===node);return <g key={node} role="button" tabIndex={0} aria-label={nodeName[node]} data-testid={'scope-node-'+node} data-attached={attached.join(',')} onClick={()=>{if(!drag.current)onConnect(node)}} onKeyDown={e=>key(e,()=>onConnect(node))}>
     <rect x={x-47} y="74" width="94" height="64" rx="7" fill="transparent" stroke="transparent"/>
     <circle cx={x} cy={y} r="10" fill="#192b31" stroke={attached.length?leadColor[attached[0]]:'#b3c4bc'} strokeWidth={attached.length?3:2}/>
     <circle cx={x} cy={y} r="3" fill="#e8d7a0"/>
     <text x={x} y="122" fill="#e0e9e0" textAnchor="middle" fontSize="10">{node==='scopeSource'?(timing?'Фазовая метка':'Источник'):node==='scopeReceived'?(timing?'Датчик искры':'Приёмник'):'Масса'}</text><text x={x} y="133" fill="#9db5b1" textAnchor="middle" fontSize="9">{node==='scopeGround'?'опора':nodeName[node]}</text>
    </g>;})}
   </svg>}
   <div className="scope-connections" aria-label="Подключённые провода">{LEADS.map(lead=><span key={lead} style={{borderColor:picked===lead?leadColor[lead]:undefined}} data-testid={'scope-connection-'+lead}><b style={{color:leadColor[lead]}}>{leadName[lead]}</b><small>{wiring[lead]?nodeName[wiring[lead]!]:'Нет подключения'}</small></span>)}</div>
   {working&&<p className="scope-mini">Выбран: <b style={{color:leadColor[picked]}}>{leadName[picked]}</b> · выбери нужную точку</p>}
   <button className="scope-clear" onClick={onClear}>Снять щупы осциллографа</button>
  </section>
  {working&&<><p className={'scope-capture-status'+(recordReady?' scope-ready':'')} data-testid="scope-capture-status">{missing}</p><button className={recordReady?'primary scope-record':'scope-record'} onClick={()=>onRecord(settings)}>{timing?'Записать измеренный угол':'Записать два канала осциллографа'}</button></>}
  <p className="scope-mini">Вымышленная низковольтная схема. Масштабы и опорная точка относятся к этой модели, не к любому реальному сигналу.</p>
 </section>;
}
