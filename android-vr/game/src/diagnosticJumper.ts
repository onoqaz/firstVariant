import {RELAY_SERVICE,relayOpen} from './relayWork';
import {physicalRelayWorkflow} from './orderWorkflow';
import type {Action,GameState,Point} from './model';
export type JumperState={first:Point|null;second:Point|null};
export type JumperAction=Extract<Action,{type:'takeJumper'|'returnJumper'|'clearJumper'|'isolate'}>;
export const jumperPoints=():Point[]=>[...Object.keys(RELAY_SERVICE.probes),RELAY_SERVICE.jumper.extraPoint.id] as Point[];
export const jumperAvailable=(s:GameState)=>physicalRelayWorkflow(s)&&['diagnose','retest'].includes(s.phase)&&!relayOpen(s.relayWork);
export const jumperEffect=(j?:JumperState)=>j?.first&&j.second?RELAY_SERVICE.jumper.pairs.find(pair=>pair.points.includes(j.first!)&&pair.points.includes(j.second!)&&j.first!==j.second)?.effect:undefined;
export const jumperActive=(s:Pick<GameState,'isolated'|'jumper'>)=>!s.isolated&&jumperEffect(s.jumper)==='bypass';
export const jumperInHand=(s:Pick<GameState,'jumper'|'tool'|'lampMode'>)=>!!s.jumper&&!s.tool&&!s.lampMode;
export const jumperAllowsHandheld=(s:Pick<GameState,'jumper'>)=>!s.jumper||!!s.jumper.second;
export const jumperAttached=(s:Pick<GameState,'jumper'>)=>!!s.jumper?.first;
export function validJumper(s:GameState){
 const j=s.jumper;
 return !!j&&jumperAvailable(s)&&(s.tool||s.lampMode?!!j.second:s.mode==='off'&&s.red===null&&s.black===null&&!s.clampWire)&&
 (j.first===null||jumperPoints().includes(j.first))&&(j.second===null||jumperPoints().includes(j.second))&&
 (!j.second||!!jumperEffect(j))&&(!j.first||!!j.second||!!s.isolated);
}

/** Only the fictional isolated relay branch. Continuous fixed links come from the canonical topology; the temporary protection link is an additional edge. No inferred OEM resistance. */
export function relayContinuity(s:Pick<GameState,'isolated'|'lights'|'jumper'>,red:Point,black:Point):0|'OL'|null{
 if(!s.isolated||s.lights||red===black)return null;
 const edges:string[][]=RELAY_SERVICE.jumper.pairs.filter(p=>p.effect==='same-node').map(p=>p.points);
 const vertices=new Set<string>(RELAY_SERVICE.jumper.pairs.flatMap(p=>p.points));
 if(!vertices.has(red)||!vertices.has(black))return null;
 if(s.jumper?.first&&s.jumper.second&&jumperEffect(s.jumper))edges.push([s.jumper.first,s.jumper.second]);
 const seen=new Set<string>([red]);
 for(let i=0;i<vertices.size;i++)for(const edge of edges)if(edge.some(v=>seen.has(v)))for(const v of edge)seen.add(v);
 return seen.has(black)?0:'OL';
}
