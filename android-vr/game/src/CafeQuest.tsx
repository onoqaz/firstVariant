import {careerMessage} from './careerCopy';
import {useReducer} from 'react';
import {cafeInitial,cafeFixture,cafeConnected,cafeOutput,cafeTested,cafeReady,cafeAdapter,type CafeAction,type CafePart} from './cafeQuest';
import {labMeterInitial,labMeterReduce} from './labMeter';
import LabMeter,{LabTerminal} from './LabMeter';
import type {GameState} from './model';
import {text,type TextUid} from './data/texts';
const read=(uid:TextUid)=>text(uid);
const points={source:read('text.cafe.adapter.point.source'),load:read('text.cafe.adapter.point.load'),gnd:read('text.cafe.adapter.point.gnd')};
export default function CafeQuest({state,onAction,close}:{state:GameState;onAction:(a:CafeAction)=>void;close:()=>void}){
 const s=state.cafeQuest||cafeInitial(),[meter,dispatch]=useReducer(labMeterReduce,undefined,labMeterInitial),power=cafeConnected(s),output=cafeOutput(s),done=s.phase==='done',ready=cafeReady(s);
 const clear=()=>dispatch({type:'clear'});
 return <div className="card cafe-quest" data-testid="cafe-adapter" data-output={output} data-connected={String(power)} data-ready-return={String(ready)}>
 <p>{read('text.cafe.adapter.story')}</p>
 <svg className="bench-diagram lab-wiring" viewBox="0 0 310 140" aria-label={read('text.world.object.cafeAdapter.label')}>
  <path d="M30 36H66M245 36H280V65M280 98V111H30V77M30 36V57"/><line x1="15" y1="57" x2="45" y2="57"/><line x1="20" y1="77" x2="40" y2="77"/>
  <path d={s.position==='B'?'M82 36Q155 95 228 36':'M82 36Q155 10 228 36'} fill="none" stroke={s.repaired?'#75a1a0':'#c0aa87'} strokeWidth="5"/>
  <rect x={power?66:75} y="29" width="16" height="14" rx="2" fill="#bfb39a"/><rect x={power?228:220} y="29" width="17" height="14" rx="2" fill="#bfb39a"/>
  <rect x="271" y="65" width="18" height="33" rx="3" fill={output==='on'?'#94d2a3':output==='weak'?'#d5a55d':'#52645f'}/><text x="10" y="17">{cafeAdapter.voltage} В</text><text x="155" y="83" textAnchor="middle">{read('text.cafe.adapter.position')} · {s.position||'A'}</text><text x="280" y="132" textAnchor="middle">Нагрузка</text>
  {([['source','1',65,36],['load','2',245,36],['gnd','3',155,111]] as const).map(([id,label,x,y])=><LabTerminal key={id} {...{id,label,x,y}} state={meter} dispatch={dispatch} hitRadius={23}/>)}
 </svg>
 <p data-testid="cafe-output" role="status">{read(('text.cafe.adapter.output.'+output) as TextUid)}</p>
 {!done&&<><button className="secondary cafe-power" data-testid="cafe-power" onClick={()=>{clear();onAction(power?'disconnect':'connect')}}>{read(power?'text.cafe.adapter.disconnect':'text.cafe.adapter.connect')}</button>
 <div className="cafe-position-controls" role="group" aria-label={read('text.cafe.adapter.position')}><span>{read('text.cafe.adapter.position')}</span>{(['A','B'] as const).map(position=><button key={position} data-testid={'cafe-position-'+position} aria-label={read('text.cafe.adapter.position')+' '+position} aria-pressed={(s.position||'A')===position} className={(s.position||'A')===position?'active-control':'secondary'} onClick={()=>onAction({type:'position',position})}>{position}</button>)}</div>
 {!power&&<div className="control-grid">{cafeAdapter.parts.map(part=><button key={part.id} data-testid={'cafe-part-'+part.id} onClick={()=>{clear();onAction({type:'replace',part:part.id as CafePart})}}>{read('text.cafe.adapter.replace')}: {read(part.textUid as TextUid)}</button>)}</div>}
 <LabMeter caption="АДАПТЕР" state={meter} dispatch={dispatch} fixture={cafeFixture(s)} pointLabels={points} records={s.observations||[]} modes={['V','off']} showPoints={false} onRecord={(_,m)=>onAction({type:'meter',meter:m})}/>
 {s.repaired&&<p data-testid="cafe-tested">{read('text.cafe.adapter.tested')}: {cafeTested(s).join(', ')||'—'}</p>}
 </>}
 {done&&<div className="success" data-testid="cafe-complete">{read('text.cafe.adapter.closed')}</div>}
 <div className="message" data-testid="cafe-message">{careerMessage(s.message)}</div>
 <button className="secondary" data-testid="cafe-close" onClick={close}>{read('text.cafe.adapter.return')}</button>
 </div>;
}
