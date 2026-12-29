import {useEffect,useRef} from 'react';
import route from './data/scenes/route.json';
import {text,type TextUid} from './data/texts';
import type {PresentationPort} from './data/presentationPort';
import './OrientationPanel.css';

// One canonical graph, used by the 3D map and this readable projection.
// "Here" is fixed to the physical map at the stop, not live GPS.
const graph=route.map;
const nodes=new Map(graph.nodes.map(node=>[node.uid,node]));
const origin=graph.nodes.find(node=>node.here)?.uid;
function pathTo(target:string):string[]{
 if(!origin)return [];
 const queue:string[][]=[[origin]],seen=new Set<string>([origin]);
 while(queue.length){
  const path=queue.shift()!,current=path[path.length-1];
  if(current===target)return path;
  for(const edge of graph.edges){
   const next=edge[0]===current?edge[1]:edge[1]===current?edge[0]:undefined;
   if(next&&nodes.has(next)&&!seen.has(next)){seen.add(next);queue.push([...path,next]);}
  }
 }
 return [];
}
const path=pathTo('place.box');
const pathNodes=new Set(path);
const branches=graph.edges.filter(([a,b])=>nodes.has(a)&&nodes.has(b)&&(pathNodes.has(a)!==pathNodes.has(b)))
 .map(([a,b])=>pathNodes.has(a)?[a,b]:[b,a]);

export default function OrientationPanel({onClose,presentation}:{onClose:()=>void;presentation?:PresentationPort}){
 const heading=useRef<HTMLHeadingElement>(null);
 const read=(uid:TextUid)=>text(uid,presentation);
 const label=(uid:string)=>read(nodes.get(uid)!.textKey as TextUid);
 useEffect(()=>{
  const el=heading.current;if(!el)return;
  el.focus({preventScroll:true});
  // On phones the existing console is below the canvas, not an overlay.
  if(window.matchMedia('(max-width: 820px)').matches)el.scrollIntoView({block:'start'});
 },[]);
 return <section className="card orientation-panel" data-testid="orientation-panel" aria-labelledby="orientation-heading"
   onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();onClose();}}}>
  <div className="orientation-heading"><h2 id="orientation-heading" ref={heading} tabIndex={-1}>{read('text.world.orientation.open')}</h2>
   <button type="button" className="orientation-close" onClick={onClose} data-testid="orientation-close" aria-label={read('text.world.orientation.close')}>×</button></div>
  <p>{read('text.world.orientation.static')}</p>
  <h3>{read('text.world.orientation.toSto')}</h3>
  <ol className="orientation-route" data-testid="orientation-route">
   {path.map((uid,i)=><li key={uid} data-node-uid={uid}><span className="orientation-step" aria-hidden="true">{i+1}</span><span className="orientation-node">{label(uid)}{i===0&&<small>{read('text.world.orientation.reference')}</small>}</span></li>)}
  </ol>
  <p>{read('text.story.arrival.route')}</p>
  {branches.length>0&&<><h3>{read('text.world.orientation.branches')}</h3><ul className="orientation-branches">
   {branches.map(([a,b])=><li key={a+'-'+b}><span>{label(a)}</span><span aria-hidden="true">→</span><span>{label(b)}</span></li>)}
  </ul></>}
  <p className="orientation-schedule">{read('text.world.object.busStop.line.read')}</p>
  <button type="button" className="secondary" onClick={onClose}>{read('text.world.orientation.close')}</button>
 </section>;
}
