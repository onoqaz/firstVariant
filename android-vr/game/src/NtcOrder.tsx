import type {KeyboardEvent,ReactNode} from 'react';
import {isNtc,ntcFixture,ntcRecordText,TEMPS,NTC_KINDS,NTC_OBSERVATIONS,ntcObservedRows,ntcConnectorProblem,ntcScanProblem,ntcResistanceProblem,type NtcTemp} from './ntcModel';
import {INSTRUMENT_MODE_LABELS} from './instrument';
import './ntc-work.css';
import {POINTS,type GameState,type Action,type Point} from './model';
import MeterPanel from './MeterPanel';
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

function NtcMatrix({state:s}:{state:GameState}){
 const rows=ntcObservedRows(s.ntc||[],s.repaired),count=rows.filter(row=>row.record).length;
 return <section className="ntc-observations" data-testid="ntc-checklist">
  <h4>{s.repaired?'После ремонта':'До ремонта'} · {count}/{rows.length} наблюдений</h4>
  <table><thead><tr><th scope="col">Наблюдение</th>{TEMPS.map(temp=><th scope="col" key={temp} className={temp===(s.ntcTemp||20)?'ntc-current-temp':''}>{temp} °C</th>)}</tr></thead><tbody>
  {NTC_KINDS.map(kind=><tr key={kind}><th scope="row">{NTC_OBSERVATIONS[kind].matrixLabel}</th>{rows.filter(row=>row.kind===kind).map(({id,temp,record,unit})=><td key={temp} data-testid={'ntc-cell-'+id} data-recorded={record?'true':'false'} className={record?'recorded':'missing'}>{record?'✓ '+record.value.toFixed(unit==='В'?2:0)+' '+unit:'— нет'}</td>)}</tr>)}
  </tbody></table><p className="tiny">Три напряжения сравниваются по отдельности с одной опорной массой. Сопротивление — только с разъединённым X3 и отключённым питанием.</p>
 </section>;
}
function NtcState({state:s}:{state:GameState}){
 return <div className="ntc-state" data-testid="ntc-state" role="status"><strong>{s.ntcTemp||20} °C</strong>
  <span>Питание: {s.isolated?'отключено':'подключено'} · цепь ECT: {s.lights?'включена':'выключена'}</span>
  <span>X3: {s.ntcUnplugged?'разъединён':'соединён'} · прибор: {s.tool?INSTRUMENT_MODE_LABELS[s.mode]:'в сумке'} · щупы {s.red||s.black?'подключены':'сняты'}</span>
 </div>;
}
export function NtcWork({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 if(!isNtc(s.variant))return null;
 const temp=s.ntcTemp||20,f=ntcFixture(s.variant,s.repaired,temp),scanIssue=ntcScanProblem(s),connectorIssue=ntcConnectorProblem(s),working=s.phase==='diagnose'||s.phase==='retest';
 const setTemp=(t:NtcTemp)=>{if(working&&t!==temp)run({type:'ntcTemp',temp:t});};
 if(s.phase==='done')return <div className="success"><b>✓ Заказ завершён</b><span>ECT работает.</span></div>;
 return <div className="card controls ntc-work" data-testid="ntc-work">
  <NtcState state={s}/>
  <div className="control-grid">{TEMPS.map(t=><button key={t} data-testid={'ntc-temp-'+t} aria-pressed={t===temp} className={t===temp?'active-control':''} disabled={!working} onClick={()=>setTemp(t)}>{t} °C · {t===20?'холодная':'прогретая'}</button>)}</div>
  <p id="ntc-scan-condition" data-testid="ntc-live">Термометр: {temp} °C · {scanIssue?'ECT сканера: —':'ECT сканера: '+f.scan+' °C'}</p>
  <div className="control-grid"><button onClick={()=>run({type:'toggleLights'})}>{s.lights?'Выключить цепь ECT':'Включить цепь ECT'}</button><button onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить питание цепи':'Отключить питание цепи'}</button></div>
  {s.tool&&working&&<MeterPanel state={s} run={run} pointView={<></>}/>}
  <NtcPhysicalParts state={s} run={run}/>
  {connectorIssue&&<p id="ntc-connector-condition" data-testid="ntc-connector-condition" className="tiny">{connectorIssue}</p>}
  {s.tool&&s.mode==='ohm'&&working&&<p data-testid="ntc-ohm-condition" className="tiny">{ntcResistanceProblem(s)||'Ω: щупы подключены к выводам NTC.'}</p>}
  <details><summary>Записанные наблюдения (по желанию)</summary><div className="control-grid"><button data-testid="ntc-thermometer" disabled={!working} onClick={()=>run({type:'ntcRecord',kind:'thermometer'})}>Записать термометр</button><button data-testid="ntc-scan" disabled={!working||!!scanIssue} onClick={()=>run({type:'ntcRecord',kind:'scan'})}>Записать ECT сканера</button></div><NtcMatrix state={s}/></details>
 </div>;
}

function NtcPhysicalParts({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 const removed=s.ntcWork?.removed,act=(action:NtcWorkAction)=>run({type:'ntcWork',action});
 const node=(part:NtcPart,children:ReactNode)=><g role="button" tabIndex={0} aria-label={'Снять '+NTC_PARTS[part].label} data-testid={'ntc-part-'+part} onClick={()=>act({type:'remove',part})} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();act({type:'remove',part});}}}>{children}</g>;
 const probe=(point:Point,x:number,y:number,label:string,shown=true)=>shown?<g role={s.tool?'button':undefined} tabIndex={s.tool?0:undefined} aria-label={POINTS[point]} data-testid={'ntc-node-'+point} onClick={()=>s.tool&&run({type:'probe',point})} onKeyDown={e=>{if(s.tool&&(e.key==='Enter'||e.key===' ')){e.preventDefault();run({type:'probe',point});}}}><rect x={x-21} y={y-17} width="42" height="34" rx="5" fill="transparent" pointerEvents="all"/><circle cx={x} cy={y} r="9" fill={s.red===point?'#eb795f':s.black===point?'#8190a0':'#d7b971'} stroke="#162529" strokeWidth="2"/><text x={x} y={y+22} textAnchor="middle" pointerEvents="none" style={{fontSize:10}}>{label}</text></g>:null;
 const serviced=s.ntcWork?.serviced||[];
 const toggle=()=>run({type:'ntcUnplug'});
 return <div className="card harness-card" data-testid="ntc-service-parts"><h3>Датчик ECT и адаптер</h3>
 <svg className="harness-route connector-graphic" viewBox="0 0 320 246" aria-label="Корпус ECT, разъём и измерительный адаптер">
 <rect x="12" y="106" width="145" height="30" rx="5" fill="#718080" stroke="#c6d0cc" strokeWidth="2"/>
 <path d={s.ntcUnplugged?'M174 38L199 88L248 105':'M83 36H145L199 88L248 105'} stroke="#8ca3a4" strokeWidth="5" fill="none"/>
 {removed==='sensor'?<rect x="63" y="106" width="44" height="10" rx="3" fill="#18272b"/>:node('sensor',<><path d="M76 106L61 95L61 78L76 67H94L109 78V95L94 106Z" fill={serviced.includes('sensor')?'#c8b582':'#b0a071'} stroke="#e2c68d" strokeWidth="2"/><text x="85" y="126" textAnchor="middle" pointerEvents="none">ECT</text><rect x="59" y="70" width="52" height="60" fill="transparent" pointerEvents="all"/></>)}
 {removed!=='sensor'&&<rect x="43" y="45" width="84" height="25" rx="4" fill="#526665" stroke="#a4b8b3"/>}
 {s.ntcUnplugged&&removed!=='sensor'&&!removed&&<>{probe('ntcPin1',63,50,'1')}{probe('ntcPin2',107,50,'2')}</>}
 <g role="button" tabIndex={0} aria-label={s.ntcUnplugged?'Соединить разъём ECT':'Разъединить разъём ECT'} data-testid="ntc-unplug" onClick={toggle} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle();}}}><rect x={s.ntcUnplugged?143:42} y={s.ntcUnplugged?14:32} width="85" height="36" rx="5" fill="#45595d" stroke="#9eb8b4" strokeWidth="2"/><text x={s.ntcUnplugged?185:84} y={s.ntcUnplugged?36:54} textAnchor="middle">X3</text></g>
 <rect x="202" y="88" width="93" height="45" rx="5" fill="#37494c" stroke="#9db2af" strokeWidth="2"/>
 {removed==='return'?<rect x="224" y="96" width="49" height="17" rx="4" fill="#18272b"/>:node('return',<><rect x="220" y="95" width="57" height="23" rx="4" fill={serviced.includes('return')?'#dfc38a':'#c5a776'} stroke="#f2d4a0" strokeWidth="2"/><path d="M229 106H268" stroke="#50615f" strokeWidth="4"/><text x="248" y="144" textAnchor="middle" pointerEvents="none">Масса ECT</text><rect x="206" y="88" width="85" height="62" rx="5" fill="transparent" pointerEvents="all"/></>)}
 <rect x="15" y="158" width="290" height="75" rx="8" fill="#394e52" stroke="#8aa29e"/><text x="160" y="174" textAnchor="middle">Адаптер ЭБУ</text>
 {!removed&&<>{probe('ntcSupply',49,198,'5 В')}{probe('ntcInput',121,198,'Вход ECT')}{probe('ntcReturn',200,198,'Масса ECT')}{probe('ntcGround',271,198,'Масса ЭБУ')}</>}
 </svg>
 <p className="tiny">{s.ntcUnplugged?'X3 снят.':'X3 соединён.'} {removed?'Установи деталь.':'Для снятия детали: холодная точка, без питания и щупов.'}</p>
 {removed&&<div className="control-grid"><button data-testid="ntc-install-new" onClick={()=>act({type:'replace'})}>{NTC_PARTS[removed].replacement}</button><button data-testid="ntc-install-old" onClick={()=>act({type:'reinstall'})}>Установить прежнюю деталь</button></div>}
 </div>;
}

export default function NtcOrder({state:s}:{state:GameState;run?:(a:Action)=>void}){
 if(!isNtc(s.variant))return null;
 return <><div className="card controls" data-testid="ntc-order"><span className="kicker">М21 · М27</span><h3>Температура двигателя · ECT</h3>
 <p>Паспорт этой модели: NTC 2490 Ω при 20 °C, 330 Ω при 80 °C; источник 5 В, подтяжка 2490 Ω. Это не универсальные нормы.</p>
 <p>Подойди к контрольному адаптеру ECT под капотом и открой крупный план. Измерения, X3, детали и контроль результата доступны у машины. Записи по желанию.</p>
 <NtcState state={s}/><div className="journal"><h3>Записи</h3><ol>{(s.ntc||[]).map((row,i)=><li key={i}><span>{ntcRecordText(row)}</span><small>{row.afterRepair?'после':'до'} ремонта</small></li>)}</ol></div></div><MentorGuidance/></>;
}
