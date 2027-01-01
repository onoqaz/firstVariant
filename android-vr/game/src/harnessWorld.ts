import layout from './data/harnessScene.json';
import {HARNESS_NODES,HARNESS_SEGMENTS,HARNESS_TOOLS,HARNESS_WIRES,HARNESS_TOOL_LABELS,HARNESS_PHASE_LABELS,harnessReady,harnessServiced,defectiveSegment,harnessTone,harnessPartners,isHarnessFault,newHarness,sectionLabel,type HarnessAction,type HarnessNode,type HarnessState,type HarnessSegment,type HarnessTool,type Joint,type TraceTone} from './harnessModel';
import type {GameState} from './model';
import {physicalHarnessWorkflow} from './orderWorkflow';

type WireId=typeof HARNESS_WIRES[number]['id'];
export type HarnessSceneId=`harness-node-${HarnessNode}`|'harness-end-F1'|'harness-end-L1'|'harness-transmitter'|'harness-tool-receiver'|'harness-tool-tester'|`harness-segment-${HarnessSegment}`|`harness-joint-${Joint}`;
export type HarnessWorldId=HarnessSceneId|`harness-tool-${HarnessTool}`|`harness-wire-${WireId}`;
type XYZ=readonly [number,number,number];
function coordinate(values:readonly number[],name:string):XYZ{
 if(values.length!==3||!values.every(Number.isFinite))throw new Error('Invalid harness scene coordinate: '+name);
 return [values[0],values[1],values[2]];
}
function exactKeys(value:object,expected:readonly string[],name:string){
 const actual=Object.keys(value);
 if(actual.length!==expected.length||!expected.every(key=>actual.includes(key)))throw new Error('Invalid harness scene IDs: '+name);
}
exactKeys(layout.nodes,HARNESS_NODES,'nodes');
exactKeys(layout.ends,['F1','L1'],'ends');
exactKeys(layout.tools,['receiver','tester'],'tools');
exactKeys(layout,['nodes','ends','transmitter','tools'],'layout');
export const harnessWorldLayout:{
 nodes:Record<HarnessNode,XYZ>;ends:Record<'F1'|'L1',XYZ>;transmitter:XYZ;tools:Record<'receiver'|'tester',XYZ>;
}={
 nodes:{F1:coordinate(layout.nodes.F1,'nodes.F1'),X1:coordinate(layout.nodes.X1,'nodes.X1'),X2:coordinate(layout.nodes.X2,'nodes.X2'),X3:coordinate(layout.nodes.X3,'nodes.X3'),X4:coordinate(layout.nodes.X4,'nodes.X4'),L1:coordinate(layout.nodes.L1,'nodes.L1'),N1:coordinate(layout.nodes.N1,'nodes.N1')},
 ends:{F1:coordinate(layout.ends.F1,'ends.F1'),L1:coordinate(layout.ends.L1,'ends.L1')},
 transmitter:coordinate(layout.transmitter,'transmitter'),
 tools:{receiver:coordinate(layout.tools.receiver,'tools.receiver'),tester:coordinate(layout.tools.tester,'tools.tester')}
};
export const HARNESS_TRAY_POSITION:XYZ=[1.42,1.48,1.89];
export const HARNESS_REPAIR_TOOLS=HARNESS_TOOLS.filter(tool=>tool!=='receiver'&&tool!=='tester');
const JOINTS=['left','right'] as const;
export const HARNESS_SCENE_IDS:readonly HarnessSceneId[]=[
 ...HARNESS_NODES.map(n=>`harness-node-${n}` as const),'harness-end-F1','harness-end-L1','harness-transmitter','harness-tool-receiver','harness-tool-tester',
 ...HARNESS_SEGMENTS.map(seg=>`harness-segment-${seg.id}` as const),...JOINTS.map(j=>`harness-joint-${j}` as const)
];
export const HARNESS_WORLD_IDS:readonly HarnessWorldId[]=[...HARNESS_SCENE_IDS,...HARNESS_REPAIR_TOOLS.map(tool=>`harness-tool-${tool}` as const),...HARNESS_WIRES.map(w=>`harness-wire-${w.id}` as const)];
export const isHarnessWorldId=(id:unknown):id is HarnessWorldId=>typeof id==='string'&&HARNESS_WORLD_IDS.includes(id as HarnessWorldId);
export const harnessWorldState=(s:GameState)=>s.harness||newHarness();
export const harnessWorldSafe=(s:GameState)=>!!s.isolated&&!s.lights&&!s.red&&!s.black&&!s.clampWire;
export function harnessWorldActive(s:GameState):boolean{return physicalHarnessWorkflow(s)&&isHarnessFault(s.variant)&&['diagnose','repair','retest'].includes(s.phase);}
export const harnessServiceAvailable=(s:GameState)=>physicalHarnessWorkflow(s)&&isHarnessFault(s.variant)&&['diagnose','repair','retest'].includes(s.phase);
export function harnessSceneVisible(s:GameState):boolean{return harnessWorldActive(s)||(isHarnessFault(s.variant)&&['retest','done'].includes(s.phase)&&harnessReady(s.harness)===true);}
export function harnessWorldToolHeld(s:GameState):boolean{
 if(!harnessWorldActive(s))return false;const h=harnessWorldState(s);return h.held!==false&&h.phase==='locate'&&harnessWorldSafe(s)&&h.ends.length===2&&(h.tool==='receiver'||h.tool==='tester');
}
const repairStage=(h:HarnessState)=>h.phase!=='locate'&&h.phase!=='checked'&&h.phase!=='ready';
const jointsStage=(h:HarnessState)=>repairStage(h)&&h.phase!=='confirmed'&&h.selected!==null&&h.wire!==null;
export function harnessWorldTarget(s:GameState,id:HarnessWorldId):boolean{
 if(!harnessWorldActive(s)||!harnessWorldSafe(s))return false;
 const h=harnessWorldState(s);if(id.startsWith('harness-tool-'))return false;
 if(h.held===false&&(id.startsWith('harness-node-')||id.startsWith('harness-segment-')||id.startsWith('harness-joint-')))return false;
 if(id==='harness-end-F1'||id==='harness-end-L1'){const n=id==='harness-end-F1'?'F1':'L1';return h.phase==='ready'||h.phase==='sealed'&&h.ends.includes(n)||h.phase==='locate'&&(!h.ends.includes(n)||!h.transmitter&&!h.probe)||h.phase==='checked'&&h.ends.includes(n);}
 return harnessTargetAllowed(h,id);
}
export function harnessTargetAllowed(h:HarnessState,id:HarnessWorldId):boolean{
 if(id==='harness-end-F1'||id==='harness-end-L1'){
  const n=id==='harness-end-F1'?'F1':'L1';return h.phase==='locate'?!h.ends.includes(n):h.phase==='checked'&&h.ends.includes(n);
 }
 if(id==='harness-transmitter')return h.phase==='locate';
 if(id.startsWith('harness-node-'))return h.phase==='locate'&&(h.tool==='receiver'||h.tool==='tester');
 if(id.startsWith('harness-segment-'))return (h.phase==='locate'||h.phase==='confirmed')&&h.tool==='cutters'&&id!=='harness-segment-n1';
 if(id.startsWith('harness-joint-'))return jointsStage(h);
 if(id.startsWith('harness-wire-'))return h.phase==='removed';
 if(id.startsWith('harness-tool-'))return id==='harness-tool-receiver'||id==='harness-tool-tester'?h.phase==='locate':id==='harness-tool-cutters'?h.phase==='locate'||repairStage(h):repairStage(h);
 return false;
}
export function harnessWorldAction(s:GameState,id:HarnessWorldId):HarnessAction|null{
 if(!harnessWorldTarget(s,id))return null;
 const h=harnessWorldState(s);
 if(id==='harness-end-F1'||id==='harness-end-L1')return {type:h.ends.includes(id==='harness-end-F1'?'F1':'L1')?'reconnect':'disconnect',node:id==='harness-end-F1'?'F1':'L1'};
 if(id==='harness-transmitter')return h.transmitter?{type:'transmitter',connect:false}:{type:'transmitter',connect:true,node:'F1'};
 if(id.startsWith('harness-tool-')){const tool=HARNESS_TOOLS.find(t=>id===`harness-tool-${t}`);return tool?{type:'tool',tool}:null;}
 if(id.startsWith('harness-wire-')){const wire=HARNESS_WIRES.find(w=>id===`harness-wire-${w.id}`);return wire?{type:'wire',wire:wire.id}:null;}
 if(id.startsWith('harness-segment-')){const segment=HARNESS_SEGMENTS.find(seg=>id===`harness-segment-${seg.id}`);return segment?{type:'segment',segment:segment.id}:null;}
 if(id==='harness-joint-left'||id==='harness-joint-right')return {type:'joint',joint:id==='harness-joint-left'?'left':'right'};
 const node=HARNESS_NODES.find(n=>id===`harness-node-${n}`);return node?{type:'node',node}:null;
}
export function harnessWorldLabel(id:HarnessWorldId):string{
 if(id==='harness-end-F1'||id==='harness-end-L1')return 'Разъём жгута '+(id==='harness-end-F1'?'F1':'L1');
 if(id==='harness-transmitter')return 'Передатчик жгута';
 if(id==='harness-tool-receiver')return 'Приёмник трассировки';
 if(id==='harness-tool-tester')return 'Прибор проверки секции';
 if(id==='harness-joint-left'||id==='harness-joint-right')return id==='harness-joint-left'?'Левый стык жгута':'Правый стык жгута';
 if(id.startsWith('harness-segment-')){const segment=HARNESS_SEGMENTS.find(seg=>id===`harness-segment-${seg.id}`);if(segment)return 'Участок жгута · '+segment.label;}
 if(id.startsWith('harness-tool-')){const tool=HARNESS_TOOLS.find(t=>id===`harness-tool-${t}`);if(tool)return HARNESS_TOOL_LABELS[tool];}
 if(id.startsWith('harness-wire-')){const w=HARNESS_WIRES.find(row=>id===`harness-wire-${row.id}`);if(w)return w.label;}
 return id==='harness-node-N1'?'Точка жгута N1 · отдельная соседняя жила':'Точка жгута '+id.slice('harness-node-'.length);
}
export function harnessSegmentPoint(segment:HarnessSegment,t:number):XYZ{
 const row=HARNESS_SEGMENTS.find(seg=>seg.id===segment);
 if(!row)throw Error('Unknown harness segment');
 const a=harnessWorldLayout.nodes[row.a],b=harnessWorldLayout.nodes[row.b];
 return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
}
export function harnessWorldAnchor(id:HarnessSceneId,selected:HarnessSegment|null=null):XYZ{
 if(id==='harness-end-F1'||id==='harness-end-L1')return harnessWorldLayout.ends[id==='harness-end-F1'?'F1':'L1'];
 if(id==='harness-transmitter')return harnessWorldLayout.transmitter;
 if(id==='harness-tool-receiver'||id==='harness-tool-tester')return harnessWorldLayout.tools[id==='harness-tool-receiver'?'receiver':'tester'];
 if(id==='harness-joint-left'||id==='harness-joint-right')return selected?harnessSegmentPoint(selected,id==='harness-joint-left' ? .22 : .78):[0,0,0];
 if(id.startsWith('harness-segment-')){const row=HARNESS_SEGMENTS.find(seg=>id===`harness-segment-${seg.id}`);if(row)return harnessSegmentPoint(row.id,.5);}
 const node=HARNESS_NODES.find(n=>id===`harness-node-${n}`);if(node)return harnessWorldLayout.nodes[node];
 throw Error('Unknown harness world anchor: '+id);
}
export function harnessWorldHud(s:GameState){
 if(!harnessWorldActive(s)||!harnessWorldSafe(s))return null;
 const h=harnessWorldState(s);if(h.held===false)return null;
 return {tool:h.tool==='receiver'?'Приёмник трассировки':h.tool==='tester'?'Проверка секции':HARNESS_TOOL_LABELS[h.tool],message:s.message,tones:Object.keys(h.tones).length,sections:Object.keys(h.sections).length,
  probe:h.phase==='locate'&&h.tool==='tester'?h.probe:null,partners:h.phase==='locate'&&h.tool==='tester'&&h.probe?harnessPartners(h.probe):[],transmitter:h.transmitter,safe:harnessWorldSafe(s),ends:h.ends.length,phase:h.phase,stage:HARNESS_PHASE_LABELS[h.phase],selectedTool:h.tool,wire:h.wire,worked:h.worked.length,selected:h.selected?sectionLabel(h.selected):null,
  tools:(h.phase==='locate'?['cutters'] as const:repairStage(h)?HARNESS_REPAIR_TOOLS:[]).map(id=>({id,label:HARNESS_TOOL_LABELS[id]})),wires:h.phase==='removed'?HARNESS_WIRES:[]};
}
/** The same observable tone in the 2D accessible panel and the physical world.
 * Only a legitimate receiver action with the isolated branch can play a tone. */
export function playHarnessObservation(s:GameState,h:HarnessState,node:HarnessNode){
 if(!isHarnessFault(s.variant)||!harnessWorldSafe(s)||h.phase!=='locate'||h.tool!=='receiver'||!h.transmitter||h.ends.length!==2)return;
 if(h.held!==false)playHarnessTone(harnessTone(harnessServiced(h).includes(defectiveSegment(s.variant))?null:s.variant,node));
}
export function playHarnessTone(tone:TraceTone){
 if(tone==='silent')return;
 try{const audio=new AudioContext(),osc=audio.createOscillator(),gain=audio.createGain();gain.gain.value=tone==='weak' ? .018 : .07;osc.frequency.value=750;osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(audio.currentTime+.16);osc.onended=()=>{void audio.close().catch(()=>{});};void audio.resume().catch(()=>{});}catch{/* The recorded visual observation remains available. */}
}
