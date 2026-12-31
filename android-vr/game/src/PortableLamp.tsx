import {text,type TextUid} from './data/texts';
import {portableLamp,portableVoltage,portableLit,portableChecks,portableComplete,type PortableState,type PortableAction,type PortablePoint} from './portableLampModel';
import './portable-lamp.css';

const read=(uid:string)=>text(uid as TextUid);
const label=(p:PortablePoint)=>read(portableLamp.points.find(x=>x.id===p)!.textUid);
export default function PortableLamp({state:s,run,close}:{state:PortableState;run:(a:PortableAction)=>void;close:()=>void}){
 const volts=portableVoltage(s),lit=portableLit(s),complete=portableComplete(s),stage=s.seated?'after':'before';
 return <div className="portable-lamp" data-testid="portable-lamp" data-complete={String(complete)} data-lit={String(lit)}>
  <p>{read('text.village.lamp.story')}</p><small>{read('text.village.lamp.session')}</small>
  <div className="portable-layout">
   <div className="portable-board" aria-label={read('text.village.lamp.board')}>
    <svg viewBox="0 0 340 200" role="img" aria-label={read('text.village.lamp.board')}>
     <rect x="12" y="16" width="316" height="168" rx="8" fill="#353f3d" stroke="#829184"/>
     <path d="M82 83V60H134M202 60H260V111M260 145V160H82V129" fill="none" stroke="#b0ada0" strokeWidth="4"/>
     <rect x="32" y="83" width="100" height="46" rx="4" fill={s.power?'#596f63':'#514c43'} stroke="#9c9a82"/>
     <rect x="69" y="88" width="25" height="36" fill="#b6a47c"/><path d="M75 105h13m-6-6v12" stroke="#313b37" strokeWidth="2"/>
     <rect x="133" y="44" width="30" height="32" rx="4" fill="#70796d" stroke="#abb4a1"/>
     <rect x={s.seated?162:178} y="44" width="25" height="32" rx="4" fill="#9b9a83" stroke="#ced0b2"/>
     <path d={s.seated?'M162 60H202':'M202 60h1'} stroke="#c7a373" strokeWidth="4"/>
     <text x="169" y="36" textAnchor="middle" fill="#dfddc3" fontSize="12">X1</text>
     <circle cx="260" cy="128" r="18" fill={lit?'#fff0a1':'#626b63'} stroke={lit?'#ffc75f':'#adb5a7'} strokeWidth="3"/>
     {lit&&<circle cx="260" cy="128" r="27" fill="none" stroke="#ffe6a1" strokeWidth="2" opacity=".65"/>}
     <path d="M247 115l26 26m0-26l-26 26" stroke={lit?'#b07936':'#c0c3ad'} strokeWidth="1.5"/>
     <text x="260" y="172" textAnchor="middle" fill="#ddd9bd" fontSize="12">6 В</text>
    </svg>
    {portableLamp.points.map(p=><button key={p.id} type="button" data-testid={'portable-point-'+p.id} className={'portable-terminal'+(s.red===p.id?' red-lead':'')+(s.black===p.id?' black-lead':'')} style={{left:p.x+'%',top:p.y+'%'}} title={read(p.textUid)} aria-label={read(p.textUid)} onClick={()=>run({type:'probe',point:p.id as PortablePoint})}>{p.short}</button>)}
   </div>
   <div className="portable-controls">
    <button type="button" className="secondary" data-testid="portable-power" onClick={()=>run({type:'power'})}>{read(s.power?'text.village.lamp.power.disconnect':'text.village.lamp.power.connect')}</button>
    <div className="portable-meter" aria-live="polite"><small>{read('text.village.lamp.meter')}</small><strong data-testid="portable-volts">{volts===null?'—':volts.toFixed(2).replace('.',',')} В</strong></div>
    <div className="portable-leads"><button type="button" aria-pressed={s.lead==='red'} onClick={()=>run({type:'lead',lead:'red'})}>{read('text.village.lamp.red')} · {s.red?label(s.red):'—'}</button><button type="button" aria-pressed={s.lead==='black'} onClick={()=>run({type:'lead',lead:'black'})}>{read('text.village.lamp.black')} · {s.black?label(s.black):'—'}</button></div>
    <p className="portable-instruction">{read('text.village.lamp.probeInstruction')}</p>
    <div className="control-grid"><button type="button" data-testid="portable-record" onClick={()=>run({type:'record'})}>{read('text.village.lamp.record')}</button><button type="button" data-testid="portable-clear" onClick={()=>run({type:'clear'})}>{read('text.village.lamp.clear')}</button></div>
    {!s.seated&&<button type="button" data-testid="portable-seat" className="secondary" onClick={()=>run({type:'seat'})}>{read('text.village.lamp.seat')}</button>}
   </div>
  </div>
  <div role="status" className="message" data-testid="portable-feedback">{read(portableLamp.notices[s.notice])}</div>
  <details><summary>{read(s.seated?'text.village.lamp.retest':'text.village.lamp.checks')}</summary>
  <ul className="portable-checks">{portableChecks(s,stage).map(c=><li key={c.id}><span>{read(c.textUid)}</span><b>{c.record?'✓ '+c.record.value.toFixed(2).replace('.',',')+' В':'—'}</b></li>)}</ul></details>
  {s.records.length>0&&<details><summary>{read('text.village.lamp.archive')}</summary><ul>{s.records.map(r=><li key={r.stage+r.red+r.black}>{r.stage==='before'?'До':'После'} · {label(r.red)} / {label(r.black)}: {r.value.toFixed(2).replace('.',',')} В</li>)}</ul></details>}
  {complete&&<p className="task" data-testid="portable-complete"><strong>{read('text.village.lamp.notice.complete')}</strong> {read('text.village.lamp.noReward')}</p>}
  <button type="button" className="secondary" data-testid="portable-close" onClick={close}>{read('text.village.lamp.close')}</button>
 </div>;
}
