import layout from './data/harnessScene.json';
import {HARNESS_NODES,harnessTone,isHarnessFault,newHarness,type HarnessAction,type HarnessNode,type HarnessState} from './harnessModel';
import type {GameState} from './model';

export type HarnessWorldId=`harness-node-${HarnessNode}`|'harness-end-F1'|'harness-end-L1'|'harness-transmitter'|'harness-tool-receiver'|'harness-tool-tester';
type XYZ=readonly [number,number,number];
export const harnessWorldLayout=layout as {nodes:Record<HarnessNode,XYZ>;ends:Record<'F1'|'L1',XYZ>;transmitter:XYZ;tools:Record<'receiver'|'tester',XYZ>};
export const HARNESS_WORLD_IDS:readonly HarnessWorldId[]=[...HARNESS_NODES.map(n=>`harness-node-${n}` as const),'harness-end-F1','harness-end-L1','harness-transmitter','harness-tool-receiver','harness-tool-tester'];
export const isHarnessWorldId=(id:unknown):id is HarnessWorldId=>typeof id==='string'&&HARNESS_WORLD_IDS.includes(id as HarnessWorldId);
export const harnessWorldState=(s:GameState)=>s.harness||newHarness();
export const harnessWorldSafe=(s:GameState)=>!!s.isolated&&!s.lights&&!s.red&&!s.black&&!s.clampWire;
export function harnessWorldActive(s:GameState):boolean{
 return s.phase==='repair'&&isHarnessFault(s.variant)&&['locate','checked'].includes(harnessWorldState(s).phase);
}
export function harnessWorldToolHeld(s:GameState):boolean{
 if(!harnessWorldActive(s))return false;const h=harnessWorldState(s);return h.phase==='locate'&&harnessWorldSafe(s)&&h.ends.length===2&&(h.tool==='receiver'||h.tool==='tester');
}
export function harnessWorldTarget(s:GameState,id:HarnessWorldId):boolean{
 if(!harnessWorldActive(s))return false;
 const h=harnessWorldState(s);
 if(id==='harness-end-F1'||id==='harness-end-L1'){
  const n=id==='harness-end-F1'?'F1':'L1';return h.phase==='locate'?!h.ends.includes(n):h.phase==='checked'&&h.ends.includes(n);
 }
 return h.phase==='locate';
}
export function harnessWorldAction(s:GameState,id:HarnessWorldId):HarnessAction|null{
 if(!harnessWorldTarget(s,id))return null;
 const h=harnessWorldState(s);
 if(id==='harness-end-F1'||id==='harness-end-L1')return {type:h.phase==='checked'?'reconnect':'disconnect',node:id==='harness-end-F1'?'F1':'L1'};
 if(id==='harness-transmitter')return h.transmitter?{type:'transmitter',connect:false}:{type:'transmitter',connect:true,node:'F1'};
 if(id==='harness-tool-receiver'||id==='harness-tool-tester')return {type:'tool',tool:id==='harness-tool-receiver'?'receiver':'tester'};
 return {type:'node',node:id.slice('harness-node-'.length) as HarnessNode};
}
export function harnessWorldLabel(id:HarnessWorldId):string{
 if(id==='harness-end-F1'||id==='harness-end-L1')return 'Разъём жгута '+(id==='harness-end-F1'?'F1':'L1');
 if(id==='harness-transmitter')return 'Передатчик жгута';
 if(id==='harness-tool-receiver')return 'Приёмник трассировки';
 if(id==='harness-tool-tester')return 'Прибор проверки секции';
 return 'Точка жгута '+id.slice('harness-node-'.length);
}
export function harnessWorldAnchor(id:HarnessWorldId):XYZ{
 if(id==='harness-end-F1'||id==='harness-end-L1')return harnessWorldLayout.ends[id==='harness-end-F1'?'F1':'L1'];
 if(id==='harness-transmitter')return harnessWorldLayout.transmitter;
 if(id==='harness-tool-receiver'||id==='harness-tool-tester')return harnessWorldLayout.tools[id==='harness-tool-receiver'?'receiver':'tester'];
 return harnessWorldLayout.nodes[id.slice('harness-node-'.length) as HarnessNode];
}
export function harnessWorldHud(s:GameState){
 if(!harnessWorldActive(s))return null;
 const h=harnessWorldState(s);
 return {tool:h.tool==='receiver'?'Приёмник трассировки':h.tool==='tester'?'Проверка секции':'Жгут',message:s.message,tones:Object.keys(h.tones).length,sections:Object.keys(h.sections).length,
  transmitter:h.transmitter,safe:harnessWorldSafe(s),ends:h.ends.length,phase:h.phase};
}
/** The same observable tone in the 2D accessible panel and the physical world.
 * Only a legitimate receiver action with the isolated branch can play a tone. */
export function playHarnessObservation(s:GameState,h:HarnessState,node:HarnessNode){
 if(!isHarnessFault(s.variant)||!harnessWorldSafe(s)||h.phase!=='locate'||h.tool!=='receiver'||!h.transmitter||h.ends.length!==2)return;
 const tone=harnessTone(s.variant,node);if(tone==='silent')return;
 try{const audio=new AudioContext(),osc=audio.createOscillator(),gain=audio.createGain();gain.gain.value=tone==='weak' ? .018 : .07;osc.frequency.value=750;osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(audio.currentTime+.16);osc.onended=()=>{void audio.close().catch(()=>{});};void audio.resume().catch(()=>{});}catch{/* The recorded visual observation remains available. */}
}
