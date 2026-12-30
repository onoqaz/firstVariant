import type {ReactNode} from 'react';
import ClampControls from './ClampControls';
import {clampSetupFor,meterPoints,meterModes,clampWires,WIRES,INSTRUMENT_MODE_LABELS,type InstrumentReading} from './instrument';
import {POINTS,meterReading,meterText,type GameState,type Action} from './model';
export function instrumentRecordText(r:InstrumentReading){
 const from=r.mode==='clamp'&&r.wire?'Клещи: '+WIRES[r.wire]:r.red&&r.black?POINTS[r.red]+' → '+POINTS[r.black]:'Прибор';
 return from+(r.clampDirection!==undefined?' · стрелка '+(r.clampDirection===1?'→':'←'):'')+' · '+r.value.toFixed(r.unit==='мВ'?3:r.unit==='мА'?0:2)+' '+r.unit+' · '+r.context;
}
export default function MeterPanel({state:s,run,showTake=true,pointView}:{state:GameState;run:(a:Action)=>void;showTake?:boolean;pointView?:ReactNode}){
 const reading=meterReading(s),modes=meterModes(s.variant),points=meterPoints(s.variant),wires=clampWires(s.variant);
 return <div className="instrument-panel" data-testid="instrument-panel">
  {showTake&&<button data-testid="meter-ownership" aria-pressed={s.tool} className="secondary" onClick={()=>run({type:s.tool?'returnTool':'takeTool'})}>{s.tool?'Вернуть мультиметр':'Взять мультиметр'}</button>}
  <div className="meter"><div className="meter-top"><span>{s.mode==='clamp'?'ТОКОВЫЕ КЛЕЩИ':'МУЛЬТИМЕТР'} <b>{INSTRUMENT_MODE_LABELS[s.mode]}</b></span><span>{s.tool?'● ВЗЯТ':'○ НА ВЕРСТАКЕ'}</span></div>
   <div className="lcd" data-testid="meter-reading">{meterText(s)}<small> {reading?.unit||(s.mode==='mV'?'мВ':s.mode==='clamp'?'А':s.mode==='AC'?'В AC':s.mode==='ohm'?'Ω':'В')}</small></div>
   {s.mode==='clamp'?<div className="meter-probes"><span>◎ {s.clampWire?WIRES[s.clampWire]:'Выбери проводник'}</span></div>:<div className="meter-probes"><span className="red">● {s.red?POINTS[s.red]:'Красный щуп'}</span><span className="black">● {s.black?POINTS[s.black]:'Чёрный щуп'}</span></div>}
  </div>
  <div className="meter-mode-grid">{modes.map(mode=><button key={mode} data-testid={'meter-mode-'+mode} aria-pressed={s.mode===mode} className={s.mode===mode?'active-control':''} disabled={!s.tool} onClick={()=>run({type:'mode',mode})}>{INSTRUMENT_MODE_LABELS[mode]}</button>)}</div>
  {s.tool&&s.mode==='clamp'&&<svg className="clamp-closeup" viewBox="0 0 260 74" role="img" aria-label="Губки клещей и выбранный проводник"><rect x="1" y="1" width="258" height="72" rx="6" fill="#24393b"/>{s.clampWire&&<><path d="M80 37H180" stroke="#b98054" strokeWidth="8" strokeLinecap="round"/>{s.clampWire==='motorPair'&&<path d="M80 49H180" stroke="#73818a" strokeWidth="7"/>}</>}<circle cx="130" cy="40" r="29" fill="none" stroke="#daba73" strokeWidth="8"/><rect x="112" y="2" width="36" height="18" rx="4" fill="#647a72"/><path d={clampSetupFor(s).direction===1?'M92 10H168l-9 -5m9 5-9 5':'M168 10H92l9 -5m-9 5 9 5'} fill="none" stroke="#e8e8c5" strokeWidth="2"/></svg>}
  <ClampControls state={s} run={run}/>
  <p className="tiny">{s.mode==='clamp'?'Выбери один проводник в 3D или здесь. Стрелка задаёт знак. Клещи не подключаются щупами поперёк АКБ.':s.mode==='off'?'Выбери режим измерения.':s.mode==='ohm'?'Ω: обесточь и разъедини NTC, подключи щупы к выводам самого датчика.':'Выбери точки в 3D или на карте. Сейчас: '+(s.next==='red'?'красный':'чёрный')+' щуп.'} R — записать, Q — снять.</p>
  {s.mode==='clamp'?<div className="points">{wires.map(wire=><button key={wire} data-testid={'wire-'+wire} className={s.clampWire===wire?'active-control':''} disabled={!s.tool||s.phase==='repair'} onClick={()=>run({type:'clamp',wire})}>◎ {WIRES[wire]}</button>)}</div>:(pointView??<div className="points">{points.map(point=><button key={point} data-testid={'point-'+point} className={s.red===point?'probe-red':s.black===point?'probe-black':''} disabled={!s.tool||s.mode==='off'||s.phase==='repair'} onClick={()=>run({type:'probe',point})}>{POINTS[point]}</button>)}</div>)}
  <div className="control-grid"><button data-testid="measure" disabled={!reading||s.phase==='repair'} className="primary" onClick={()=>run({type:'measure'})}>Записать показание</button><button onClick={()=>run({type:'clearProbes'})}>Снять щупы</button></div>
  {(s.instrumentReadings||[]).length>0&&<details className="instrument-history"><summary>Точки и показания · {s.instrumentReadings?.length}</summary><ol>{[...(s.instrumentReadings||[])].slice(-12).reverse().map((r,i)=><li key={i}>{instrumentRecordText(r)} <small>{r.afterRepair?'после':'до'}</small></li>)}</ol></details>}
 </div>;
}
