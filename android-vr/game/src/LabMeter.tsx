import {useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {labProbeMode,labRead,labOpenCircuit,labInstruction,labValueText,type LabFixture,type LabMeterState,type LabMeterAction,type LabReading,type LabMeterMode} from './labMeter';
const labels:Record<LabMeterMode,string>={off:'Выкл.',V:'V⎓',ac:'V~',ohm:'Ω',clamp:'Клещи DC'};
export function LabTerminal({id,label,x,y,state,dispatch,hitRadius=10}:{id:string;label:string;x:number;y:number;state:LabMeterState;dispatch:(a:LabMeterAction)=>void;hitRadius?:number}){
 const enabled=labProbeMode(state.mode),red=state.red===id,black=state.black===id;
 return <g role="button" tabIndex={enabled?0:-1} aria-disabled={!enabled} aria-label={'Клемма '+label} data-testid={'lab-diagram-'+id} className="lab-terminal" onClick={()=>{if(enabled)dispatch({type:'probe',point:id})}} onKeyDown={e=>{if(enabled&&(e.key==='Enter'||e.key===' ')){e.preventDefault();dispatch({type:'probe',point:id})}}}>
  {hitRadius>10&&<circle cx={x} cy={y} r={hitRadius} fill="transparent" stroke="none" pointerEvents="all"/>}<circle cx={x} cy={y} r="10" fill={red?'#d36b5b':black?'#496875':'#d1c18e'} stroke={red&&black?'#b9d6e3':'#23383a'} strokeWidth="2"/><text x={x} y={y+4} textAnchor="middle" style={{fontSize:9,fill:red||black?'#fff':'#17282a',fontWeight:800,pointerEvents:'none'}}>{label}</text>
 </g>;
}
export default function LabMeter({state,dispatch,fixture,pointLabels,wireLabels={},modes=['V','clamp','off'],onRecord,onRecordOpen,records=[],caption='УЧЕБНЫЙ СТЕНД',showPoints=true,compactOff=false,dockTarget}:{state:LabMeterState;dockTarget?:HTMLDivElement|null;dispatch:(a:LabMeterAction)=>void;fixture:LabFixture;pointLabels:Record<string,string>;wireLabels?:Record<string,string>;modes?:LabMeterMode[];onRecord:(reading:LabReading,state:LabMeterState)=>void;onRecordOpen?:()=>void;records?:string[];caption?:string;showPoints?:boolean;compactOff?:boolean}){
 const compact=compactOff&&state.mode==='off';
 const value=labRead(state,fixture),open=labOpenCircuit(state,fixture),isClamp=state.mode==='clamp',probes=labProbeMode(state.mode);
 const [expanded,setExpanded]=useState(false),toggleRef=useRef<HTMLButtonElement>(null);
 const collapse=()=>{toggleRef.current?.focus({preventScroll:true});setExpanded(false);};
 const reading=value?labValueText(value):open?'OL':'— —';
 const attached=<div className="meter-probes">{isClamp?<span>◎ {state.wire?wireLabels[state.wire]:'Выбери проводник'}</span>:<><span className="red">● {state.red?pointLabels[state.red]:'Красный щуп'}</span><span className="black">● {state.black?pointLabels[state.black]:'Чёрный щуп'}</span></>}</div>;
 const controls=<>
  <div className="meter-mode-grid" style={modes.length===4?{gridTemplateColumns:'repeat(4,minmax(0,1fr))'}:undefined}>{modes.map(mode=><button key={mode} data-testid={'lab-mode-'+mode} aria-pressed={state.mode===mode} className={state.mode===mode?'active-control':''} onClick={()=>{dispatch({type:'mode',mode});if(dockTarget)collapse();}}>{labels[mode]}</button>)}</div>
  {!compact&&<><p className="tiny" data-testid="lab-meter-hint">{showPoints?labInstruction(state,fixture):labInstruction(state,fixture).replace(' или кнопку точки','')}</p>
  {showPoints&&(isClamp?<div className="points">{Object.keys(wireLabels).map(id=><button key={id} data-testid={'lab-wire-'+id} aria-pressed={state.wire===id} className={state.wire===id?'active-control':''} onClick={()=>dispatch({type:'clamp',wire:id})}>◎ {wireLabels[id]}</button>)}</div>:<div className="points">{Object.keys(pointLabels).map(id=><button key={id} data-testid={'lab-point-'+id} disabled={!probes} className={state.red===id?'probe-red':state.black===id?'probe-black':''} onClick={()=>dispatch({type:'probe',point:id})}>{pointLabels[id]}</button>)}</div>)}
  <div className="control-grid"><button className="primary" data-testid="lab-record" disabled={!value&&!(open&&onRecordOpen)} onClick={()=>{if(value)onRecord(value,state);else if(open)onRecordOpen?.()}}>Записать показание</button><button data-testid="lab-clear" onClick={()=>dispatch({type:'clear'})}>Снять щупы / клещи</button></div></>}
  {records.length>0&&<details className="instrument-history" open={!compact}><summary>Журнал измерений · {records.length}</summary><ol>{records.slice(-12).map((r,i)=><li key={i}>{r}</li>)}</ol></details>}
 </>;
 const panel=<div className={'instrument-panel lab-meter'+(dockTarget?' lab-meter-docked':'')} data-testid="lab-meter" data-compact={compact?'true':undefined}>
 {dockTarget?<><button type="button" ref={toggleRef} className="sandbox-meter-toggle" data-testid="lab-meter-toggle" aria-label={`Настройки мультиметра: ${labels[state.mode]}, ${compact?'выключен':reading}`} aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>
   <span className="sandbox-meter-symbol" aria-hidden="true">{compact?'Мультиметр':labels[state.mode]}</span>{compact?<span className="sandbox-meter-value">Выкл.</span>:<span className="sandbox-meter-value" data-testid="lab-meter-reading">{reading}</span>}
   {!compact&&!isClamp&&<span className="sandbox-meter-leads" aria-hidden="true"><i data-attached={!!state.red}/><i data-attached={!!state.black}/></span>}<span className="sandbox-meter-chevron" aria-hidden="true">{expanded?'▴':'▾'}</span>
  </button><div className="sandbox-meter-options" hidden={!expanded}>{!compact&&attached}{controls}</div></>:<>{compact?<b className="tiny">Мультиметр выключен</b>:<div className="meter"><div className="meter-top"><span>{isClamp?'ТОКОВЫЕ КЛЕЩИ':'МУЛЬТИМЕТР'} · {labels[state.mode]}</span><span>{caption}</span></div><div className="lcd" data-testid="lab-meter-reading">{reading}</div>{attached}</div>}{controls}</>}
 </div>;
 return dockTarget?createPortal(panel,dockTarget):panel;
}
export const labRecordText=(r:LabReading,s:LabMeterState,points:Record<string,string>,wires:Record<string,string>={})=>(s.mode==='clamp'?'Клещи: '+wires[s.wire||'']:points[s.red||'']+' → '+points[s.black||''])+' · '+(s.mode==='ac'?'V~ · ':'')+labValueText(r);
