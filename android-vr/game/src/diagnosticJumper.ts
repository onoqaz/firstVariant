import {RELAY_SERVICE,relayOpen} from './relayWork';
import {physicalRelayWorkflow} from './orderWorkflow';
import type {Action,GameState,Point} from './model';
export type JumperState={first:Point|null;second:Point|null};
export type JumperAction=Extract<Action,{type:'takeJumper'|'returnJumper'|'clearProbes'|'isolate'}>;
export const jumperPoints=():Point[]=>[...Object.keys(RELAY_SERVICE.probes),RELAY_SERVICE.jumper.extraPoint.id] as Point[];
export const jumperAvailable=(s:GameState)=>physicalRelayWorkflow(s)&&['diagnose','retest'].includes(s.phase)&&!relayOpen(s.relayWork);
export const jumperEffect=(j?:JumperState)=>j?.first&&j.second?RELAY_SERVICE.jumper.pairs.find(pair=>pair.points.includes(j.first!)&&pair.points.includes(j.second!)&&j.first!==j.second)?.effect:undefined;
export const jumperActive=(s:Pick<GameState,'isolated'|'jumper'>)=>!s.isolated&&jumperEffect(s.jumper)==='bypass';
export const jumperAttached=(s:Pick<GameState,'jumper'>)=>!!s.jumper?.first;
export function validJumper(s:GameState){
 const j=s.jumper;
 return !!j&&jumperAvailable(s)&&!s.tool&&!s.lampMode&&s.mode==='off'&&s.red===null&&s.black===null&&!s.clampWire&&
 (j.first===null||jumperPoints().includes(j.first))&&(j.second===null||jumperPoints().includes(j.second))&&
 (!j.second||!!jumperEffect(j))&&(!j.first||!!j.second||!!s.isolated);
}
