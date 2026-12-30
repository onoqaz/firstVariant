import {useState} from 'react';
import {diagrams,SCHOOLS,SCHOOL_NAMES,SCHEMATIC_LAYOUT,schematicWirePath,traceInitial,traceStep,type School,type NodeId} from './schematicModel';
import type {CourseLabId} from './courseCoverage';
import './SchematicPractice.css';
const ids:Record<School,CourseLabId>={de:'schemeDe',asia:'schemeAsia',us:'schemeUs'};
export default function SchematicPractice({completed,onComplete}:{completed:CourseLabId[];onComplete:(id:CourseLabId)=>void}){
 const [school,setSchool]=useState<School>('de'),[state,setState]=useState(traceInitial);
 const diagram=diagrams[school];
 const pick=(id:NodeId)=>{const next=traceStep(state,diagram,id);setState(next);if(next.done&&!state.done)onComplete(ids[school]);};
 const {width,nodeWidth:w,nodeHeight:h}=SCHEMATIC_LAYOUT;
 const height=Math.max(...diagram.nodes.map(n=>n.y+h))+16;
 const wires=diagram.edges.map(([a,b])=>({a,b,d:schematicWirePath(diagram,a,b),marked:state.selected.includes(a)&&state.selected.includes(b)}));
 return <div className="schematic-practice"><span className="kicker">М10 · М11 · М12 · М13</span><h2>Чтение схем</h2><p>Одна вымышленная цепь в трёх стилях документации. Нажимай узлы по ходу тока от источника к возврату, следуя линиям. Это не заводские распиновки.</p>
 <div className="lab-options">{SCHOOLS.map(k=><button key={k} className={k===school?'active-control':''} onClick={()=>{setSchool(k);setState(traceInitial());}}>{completed.includes(ids[k])?'✓ ':''}{SCHOOL_NAMES[k]} школа</button>)}</div>
 <div className="schematic-legend" aria-hidden="true"><span><i/>Соединение</span><span><i className="selected-wire"/>Записанный путь</span></div>
 <svg className="scope-plot wiring-diagram schematic-sheet" viewBox={`0 0 ${width} ${height}`} aria-label="Условная схема цепи" data-testid="schematic-practice-sheet">
 {/* Draw the marked path above neutral shared segments; the branch still has a real junction. */}
 {[...wires.filter(w=>!w.marked),...wires.filter(w=>w.marked)].map(({a,b,d,marked})=><path data-wire={a+'-'+b} key={a+'-'+b} d={d} className={marked?'schematic-wire marked':'schematic-wire'} fill="none"/>)}
 {school==='us'&&<circle cx="254" cy="69" r="3" className="schematic-junction"/>}
 {diagram.nodes.map(n=>{
  const marked=state.selected.includes(n.id);
  return <g key={n.id} data-node={n.id} className={marked?'schematic-node marked':'schematic-node'} role="button" tabIndex={0} aria-label={n.label} aria-pressed={marked} onClick={()=>pick(n.id)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(n.id);}}}><rect x={n.x} y={n.y} width={w} height={h} rx="4" className="node-background"/><text x={n.x+w/2} y={n.y+18} textAnchor="middle" className="node-title">{n.label}</text><text x={n.x+w/2} y={n.y+33} textAnchor="middle" className="node-detail">{n.detail}</text></g>;
 })}</svg>
 <p data-testid="schema-progress">Записано {state.selected.length}/{diagram.path.length} узлов.</p>
 <div className="message" data-testid="schema-message">{state.message}</div><button className="secondary" onClick={()=>setState(traceInitial())}>Начать путь заново</button></div>;
}
