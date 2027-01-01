import type {KeyboardEvent,ReactNode} from 'react';
import {isNtc,ntcRecordText} from './ntcModel';
import {INSTRUMENT_MODE_LABELS} from './instrument';
import './ntc-work.css';
import {POINTS,type GameState,type Action,type Point} from './model';
import {MentorGuidance} from './OrderEvidence';
import {NTC_PARTS,type NtcPart,type NtcWorkAction} from './ntcWork';

export function NtcDiagram({state:s,run}:{state:GameState;run?:(a:Action)=>void}){
 const nodes:[Point,number,number,string][]=[['ntcSupply',110,35,'5 В'],['ntcInput',110,104,'Вход ECT'],['ntcReturn',110,192,'Сигнальная масса ECT'],['ntcGround',110,244,'Масса ЭБУ'],['ntcPin1',242,104,'1'],['ntcPin2',242,192,'2']];
 const pick=(point:Point)=>run?.({type:'probe',point});
 const key=(e:KeyboardEvent<SVGGElement>,point:Point)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(point);}};
 return <svg className="harness-route ntc-schematic" viewBox="0 0 320 270" role={run?'group':'img'} aria-label="Схема датчика температуры ECT: точки измерения">
 <rect x="9" y="9" width="160" height="254" rx="7" fill="#263b41" stroke="#93aaa8"/><text x="18" y="25">ЭБУ · делитель</text>
 <rect x="87" y="54" width="46" height="28" rx="3" fill="#af925d" stroke="#e8d39a"/><text x="110" y="72" fill="#162529" textAnchor="middle">2,49 к</text>
 <path d="M110 35V54M110 82V104H154M110 192H154M110 192V244" fill="none" stroke="#c8c9a9" strokeWidth="3"/>
 <rect x="210" y="72" width="100" height="152" fill="#33484b" stroke="#91a9a7" rx="6"/><text x="260" y="89" textAnchor="middle">NTC</text>
 <path d="M242 104V127L235 132L249 140L235 148L249 156L242 163V192M231 163L254 137" fill="none" stroke="#e6c074" strokeWidth="3"/>
 {!s.ntcUnplugged&&<path d="M154 104H242M154 192H242" fill="none" stroke="#a5c4b6" strokeWidth="3"/>}
 <text x="187" y="143" textAnchor="middle">{s.ntcUnplugged?'×':'X3'}</text><text x="187" y="159" textAnchor="middle">{s.ntcUnplugged?'разъём снят':'разъём'}</text>
 {nodes.map(([point,x,y,label])=><g key={point}><text pointerEvents="none" x={point.startsWith('ntcPin')?x+20:x-15} y={y+4} textAnchor={point.startsWith('ntcPin')?'start':'end'} style={{fontSize:point==='ntcReturn'||point==='ntcGround'?9:10}}>{point==='ntcReturn'?<><tspan x={x-15} dy="-6">Сигнальная</tspan><tspan x={x-15} dy="11">масса ECT</tspan></>:label}</text>
 {run?<g role="button" tabIndex={0} aria-label={POINTS[point]} data-testid={'ntc-node-'+point} onClick={()=>pick(point)} onKeyDown={e=>key(e,point)}>
 <rect x={x-20} y={y-16} width="40" height="32" rx="5" fill="transparent" pointerEvents="all"/><circle cx={x} cy={y} r="10" fill={s.red===point?'#eb795f':s.black===point?'#8190a0':'#d7b971'} stroke="#162529" strokeWidth="2"/></g>:<circle cx={x} cy={y} r="8" fill="#d7b971" stroke="#162529" strokeWidth="2"/>}</g>)}
 </svg>;
}

function NtcState({state:s}:{state:GameState}){
 return <div className="ntc-state" data-testid="ntc-state" role="status"><strong>{s.ntcTemp||20} °C</strong>
  <span>Питание: {s.isolated?'отключено':'подключено'} · цепь ECT: {s.lights?'включена':'выключена'}</span>
  <span>X3: {s.ntcUnplugged?'разъединён':'соединён'} · прибор: {s.tool?INSTRUMENT_MODE_LABELS[s.mode]:'в сумке'} · щупы {s.red||s.black?'подключены':'сняты'}</span>
 </div>;
}
export function NtcWork({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 if(!isNtc(s.variant))return null;
 if(s.phase==='done')return <div className="success"><b>✓ Заказ завершён</b><span>ECT работает.</span></div>;
 return <div className="card controls ntc-work" data-testid="ntc-work">
  <div role="status" data-testid="ntc-service-state">{s.isolated?'Питание отключено':'Питание подключено'} · X3 {s.ntcUnplugged?'снят':'соединён'} · {s.ntcTemp||20} °C</div>
  <button data-testid="ntc-service-mode" aria-pressed={!!s.isolated} disabled={!!s.ntcWork?.removed} onClick={()=>run({type:'servicePower'})}>{s.isolated?'Соединить X3 и подключить питание':'Сервисный режим · снять щупы, обесточить и разъединить X3'}</button>
  <NtcPhysicalParts state={s} run={run}/>
  <p className="tiny">Измеряй на выводах датчика и адаптере под капотом. Температура, цепь ECT и показание сканера — в HUD.</p>
 </div>;
}

function NtcPhysicalParts({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 const removed=s.ntcWork?.removed,act=(action:NtcWorkAction)=>run({type:'ntcWork',action});
 const node=(part:NtcPart,children:ReactNode)=><g role="button" tabIndex={0} aria-label={'Снять '+NTC_PARTS[part].label} data-testid={'ntc-part-'+part} onClick={()=>act({type:'remove',part})} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();act({type:'remove',part});}}}>{children}</g>;
 const serviced=s.ntcWork?.serviced||[];
 return <div className="card harness-card" data-testid="ntc-service-parts"><h3>Датчик ECT и адаптер</h3>
 <svg className="harness-route connector-graphic" viewBox="0 0 320 158" aria-label="Корпус ECT и разъём X3">
 <rect x="12" y="106" width="145" height="30" rx="5" fill="#718080" stroke="#c6d0cc" strokeWidth="2"/>
 <path d={s.ntcUnplugged?'M174 38L199 88L248 105':'M83 36H145L199 88L248 105'} stroke="#8ca3a4" strokeWidth="5" fill="none"/>
 {removed==='sensor'?<rect x="63" y="106" width="44" height="10" rx="3" fill="#18272b"/>:node('sensor',<><path d="M76 106L61 95L61 78L76 67H94L109 78V95L94 106Z" fill={serviced.includes('sensor')?'#c8b582':'#b0a071'} stroke="#e2c68d" strokeWidth="2"/><text x="85" y="126" textAnchor="middle" pointerEvents="none">ECT</text><rect x="59" y="70" width="52" height="60" fill="transparent" pointerEvents="all"/></>)}
 {removed!=='sensor'&&<rect x="43" y="45" width="84" height="25" rx="4" fill="#526665" stroke="#a4b8b3"/>}
 <g aria-label={s.ntcUnplugged?'Разъём ECT снят':'Разъём ECT соединён'}><rect x={s.ntcUnplugged?143:42} y={s.ntcUnplugged?14:32} width="85" height="36" rx="5" fill="#45595d" stroke="#9eb8b4" strokeWidth="2"/><text x={s.ntcUnplugged?185:84} y={s.ntcUnplugged?36:54} textAnchor="middle">X3</text></g>
 <rect x="202" y="88" width="93" height="45" rx="5" fill="#37494c" stroke="#9db2af" strokeWidth="2"/>
 {removed==='return'?<rect x="224" y="96" width="49" height="17" rx="4" fill="#18272b"/>:node('return',<><rect x="220" y="95" width="57" height="23" rx="4" fill={serviced.includes('return')?'#dfc38a':'#c5a776'} stroke="#f2d4a0" strokeWidth="2"/><path d="M229 106H268" stroke="#50615f" strokeWidth="4"/><text x="248" y="144" textAnchor="middle" pointerEvents="none">Масса ECT</text><rect x="206" y="88" width="85" height="62" rx="5" fill="transparent" pointerEvents="all"/></>)}
 </svg>
 <p className="tiny">{s.ntcUnplugged?'X3 снят.':'X3 соединён.'} {removed?'Установи деталь.':'Для снятия детали: холодная точка, без питания и щупов.'}</p>
 {removed&&<div className="control-grid"><button data-testid="ntc-install-new" onClick={()=>act({type:'replace'})}>{NTC_PARTS[removed].replacement}</button><button data-testid="ntc-install-old" onClick={()=>act({type:'reinstall'})}>Установить прежнюю деталь</button></div>}
 </div>;
}

export default function NtcOrder({state:s}:{state:GameState;run?:(a:Action)=>void}){
 if(!isNtc(s.variant))return null;
 return <><div className="card controls" data-testid="ntc-order"><span className="kicker">М21 · М27</span><h3>Температура двигателя · ECT</h3>
 <p>Паспорт этой модели: NTC 2490 Ω при 20 °C, 330 Ω при 80 °C; источник 5 В, подтяжка 2490 Ω. Это не универсальные нормы.</p>
 <p>Измеряй на датчике и адаптере под капотом, режимы в HUD. Крупный план узла — для ремонта. Записи по желанию.</p>
 <NtcState state={s}/><div className="journal"><h3>Записи</h3><ol>{(s.ntc||[]).map((row,i)=><li key={i}><span>{ntcRecordText(row)}</span><small>{row.afterRepair?'после':'до'} ремонта</small></li>)}</ol></div></div><MentorGuidance/></>;
}
