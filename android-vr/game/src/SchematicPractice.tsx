import {useState} from 'react';
import {diagrams,SCHOOLS,SCHOOL_NAMES,traceInitial,traceStep,type School,type NodeId} from './schematicModel';
import type {CourseLabId} from './courseCoverage';
const ids:Record<School,CourseLabId>={de:'schemeDe',asia:'schemeAsia',us:'schemeUs'};
export default function SchematicPractice({completed,onComplete}:{completed:CourseLabId[];onComplete:(id:CourseLabId)=>void}){
 const [school,setSchool]=useState<School>('de'),[state,setState]=useState(traceInitial);
 const diagram=diagrams[school];
 const pick=(id:NodeId)=>{const next=traceStep(state,diagram,id);setState(next);if(next.done&&!state.done)onComplete(ids[school]);};
 const find=(id:NodeId)=>diagram.nodes.find(n=>n.id===id)!;
 return <div className="schematic-practice"><span className="kicker">М10 · М11 · М12 · М13</span><h2>Чтение схем</h2><p>Одна вымышленная цепь в трёх стилях документации. Нажимай узлы по ходу тока от источника к возврату, следуя линиям. Это не заводские распиновки.</p>
 <div className="lab-options">{SCHOOLS.map(k=><button key={k} className={k===school?'active-control':''} onClick={()=>{setSchool(k);setState(traceInitial());}}>{completed.includes(ids[k])?'✓ ':''}{SCHOOL_NAMES[k]} школа</button>)}</div>
 <svg className="scope-plot wiring-diagram" viewBox="0 0 340 310" aria-label="Условная схема цепи">
 {diagram.edges.map(([a,b],i)=>{const x=find(a),y=find(b),marked=state.selected.includes(a)&&state.selected.includes(b);return <path key={i} d={`M${x.x+55} ${x.y+16} L${y.x+55} ${y.y+16}`} stroke={marked?'#d6b575':'#73918c'} strokeWidth={marked?3:2} fill="none"/>})}
 {diagram.nodes.map(n=><g key={n.id} role="button" tabIndex={0} aria-label={n.label} onClick={()=>pick(n.id)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(n.id);}}}><rect x={n.x} y={n.y} width="110" height="34" rx="4" fill={state.selected.includes(n.id)?'#816a43':'#314b4d'} stroke="#a4bab0"/><text x={n.x+55} y={n.y+14} textAnchor="middle">{n.label}</text><text x={n.x+55} y={n.y+27} textAnchor="middle" style={{fontSize:8}}>{n.detail}</text></g>)}</svg>
 <p data-testid="schema-progress">Записано {state.selected.length}/{diagram.path.length} узлов.</p>
 <div className="message" data-testid="schema-message">{state.message}</div><button className="secondary" onClick={()=>setState(traceInitial())}>Начать путь заново</button></div>;
}
