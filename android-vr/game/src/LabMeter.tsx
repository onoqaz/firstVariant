import {labRead,labInstruction,labValueText,type LabFixture,type LabMeterState,type LabMeterAction,type LabReading,type LabMeterMode} from './labMeter';
const labels:Record<LabMeterMode,string>={off:'Выкл.',V:'V⎓',ohm:'Ω',clamp:'Клещи DC'};
export function LabTerminal({id,label,x,y,state,dispatch}:{id:string;label:string;x:number;y:number;state:LabMeterState;dispatch:(a:LabMeterAction)=>void}){
 const enabled=state.mode==='V'||state.mode==='ohm',red=state.red===id,black=state.black===id;
 return <g role="button" tabIndex={enabled?0:-1} aria-disabled={!enabled} aria-label={'Клемма '+label} data-testid={'lab-diagram-'+id} className="lab-terminal" onClick={()=>{if(enabled)dispatch({type:'probe',point:id})}} onKeyDown={e=>{if(enabled&&(e.key==='Enter'||e.key===' ')){e.preventDefault();dispatch({type:'probe',point:id})}}}>
  <circle cx={x} cy={y} r="10" fill={red?'#d36b5b':black?'#496875':'#d1c18e'} stroke={red&&black?'#b9d6e3':'#23383a'} strokeWidth="2"/><text x={x} y={y+4} textAnchor="middle" style={{fontSize:9,fill:red||black?'#fff':'#17282a',fontWeight:800,pointerEvents:'none'}}>{label}</text>
 </g>;
}
export default function LabMeter({state,dispatch,fixture,pointLabels,wireLabels={},modes=['V','clamp','off'],onRecord,records=[],caption='УЧЕБНЫЙ СТЕНД'}:{state:LabMeterState;dispatch:(a:LabMeterAction)=>void;fixture:LabFixture;pointLabels:Record<string,string>;wireLabels?:Record<string,string>;modes?:LabMeterMode[];onRecord:(reading:LabReading,state:LabMeterState)=>void;records?:string[];caption?:string}){
 const value=labRead(state,fixture),isClamp=state.mode==='clamp',probes=state.mode==='V'||state.mode==='ohm';
 return <div className="instrument-panel lab-meter" data-testid="lab-meter">
  <div className="meter"><div className="meter-top"><span>{isClamp?'ТОКОВЫЕ КЛЕЩИ':'МУЛЬТИМЕТР'} · {labels[state.mode]}</span><span>{caption}</span></div><div className="lcd" data-testid="lab-meter-reading">{value?labValueText(value):'— —'}</div><div className="meter-probes">{isClamp?<span>◎ {state.wire?wireLabels[state.wire]:'Выбери проводник'}</span>:<><span className="red">● {state.red?pointLabels[state.red]:'Красный щуп'}</span><span className="black">● {state.black?pointLabels[state.black]:'Чёрный щуп'}</span></>}</div></div>
  <div className="meter-mode-grid">{modes.map(mode=><button key={mode} data-testid={'lab-mode-'+mode} aria-pressed={state.mode===mode} className={state.mode===mode?'active-control':''} onClick={()=>dispatch({type:'mode',mode})}>{labels[mode]}</button>)}</div>
  <p className="tiny" data-testid="lab-meter-hint">{labInstruction(state,fixture)}</p>
  {isClamp?<div className="points">{Object.keys(wireLabels).map(id=><button key={id} data-testid={'lab-wire-'+id} aria-pressed={state.wire===id} className={state.wire===id?'active-control':''} onClick={()=>dispatch({type:'clamp',wire:id})}>◎ {wireLabels[id]}</button>)}</div>:<div className="points">{Object.keys(pointLabels).map(id=><button key={id} data-testid={'lab-point-'+id} disabled={!probes} className={state.red===id?'probe-red':state.black===id?'probe-black':''} onClick={()=>dispatch({type:'probe',point:id})}>{pointLabels[id]}</button>)}</div>}
  <div className="control-grid"><button className="primary" data-testid="lab-record" disabled={!value} onClick={()=>{if(value)onRecord(value,state)}}>Записать показание</button><button onClick={()=>dispatch({type:'clear'})}>Снять щупы / клещи</button></div>
  {records.length>0&&<details className="instrument-history" open><summary>Журнал измерений · {records.length}</summary><ol>{records.slice(-12).map((r,i)=><li key={i}>{r}</li>)}</ol></details>}
 </div>;
}
export const labRecordText=(r:LabReading,s:LabMeterState,points:Record<string,string>,wires:Record<string,string>={})=>(s.mode==='clamp'?'Клещи: '+wires[s.wire||'']:points[s.red||'']+' → '+points[s.black||''])+' · '+labValueText(r);
