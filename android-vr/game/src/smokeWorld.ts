import {useEffect,useRef,useState} from 'react';
import {mixtureSmoke,type SmokeZone} from './advancedModel';
import {isMixtureCase,type GameState} from './model';
import {tracerCanRecord,tracerInitial,tracerMove,type TracerAction,type TracerState,type TracerTarget} from './tracerPuzzle';
import layout from './data/smokeScene.json';
export const MIXTURE_SERVICE={...layout.service,position:[layout.service.position[0],layout.service.position[1],layout.service.position[2]] as [number,number,number]};
export const SMOKE_TARGETS=['port','cap','wrong','filter','joint','vacuum','power'] as const;
type SceneTarget=typeof SMOKE_TARGETS[number];
export type SmokeWorldId=`smoke-${SceneTarget}`;
export const SMOKE_LABELS:Record<SceneTarget,string>={port:'Порт трассера',cap:'Свободный порт',wrong:'Электроразъём',filter:'Корпус фильтра',joint:'Впускной стык',vacuum:'Вакуумная ветвь',power:'Выключатель трассера'};
const zones:Record<Exclude<SceneTarget,'power'>,TracerTarget>={port:'port',cap:'cap',wrong:'wrong',filter:'корпус фильтра',joint:'впускной стык',vacuum:'вакуумная ветвь'};
export function smokeLogTarget(target:unknown):SceneTarget|null{
 for(const [id,value] of Object.entries(zones))if(value===target)return id as SceneTarget;
 return null;
}
export function smokePosition(id:SceneTarget):[number,number,number]{
 const p=layout[id];if(p.length!==3||!p.every(Number.isFinite))throw Error('Invalid smoke scene coordinate '+id);
 return [p[0],p[1],p[2]];
}
export const isSmokeWorldId=(id:string):id is SmokeWorldId=>SMOKE_TARGETS.some(t=>id==='smoke-'+t);
export const smokeActive=(s:GameState)=>isMixtureCase(s.variant)&&(s.phase==='diagnose'||s.phase==='retest');
export const smokeSafe=(s:GameState)=>smokeActive(s)&&!s.lights&&!!s.isolated&&!s.red&&!s.black&&!s.clampWire;
export function smokeWorldAction(id:SmokeWorldId):TracerAction{
 const target=id.slice(6) as SceneTarget;
 return target==='power'?{type:'switch'}:{type:'target',target:zones[target]};
}
export type SmokeSession={state:TracerState;safe:boolean;send:(action:TracerAction)=>void;record:()=>void};
export function useSmokeSession(s:GameState,sessionKey:string,onRecord:(zone:SmokeZone)=>void,onAction?:(action:TracerAction,before:TracerState,after:TracerState,safe:boolean)=>void):SmokeSession{
 const safe=smokeSafe(s),key=sessionKey+':'+s.seed+':'+s.repaired+':'+safe;
 const [slot,setSlot]=useState(()=>({key,state:tracerInitial()}));
 const current=useRef(slot);
 const state=safe&&slot.key===key?slot.state:tracerInitial();
 useEffect(()=>{if(current.current.key!==key){const next={key,state:tracerInitial()};current.current=next;setSlot(next);}},[key]);
 // Explicit input can be batched during SVG drag/drop. The ref owns the
 // current keyed session so each command really runs once, including logging,
 // outside React updater/StrictMode replays.
 const send=(action:TracerAction)=>{
  const before=current.current.key===key?current.current.state:tracerInitial();
  const after=tracerMove(before,action,safe),next={key,state:after};
  current.current=next;setSlot(next);onAction?.(action,before,after,safe);
 };
 const record=()=>{if(tracerCanRecord(state,safe)&&state.observed)onRecord(state.observed);};
 return {state,safe,send,record};
}
export function smokePlume(s:GameState,tracer:TracerState):SmokeZone|null{
 return isMixtureCase(s.variant)&&tracerCanRecord(tracer,smokeSafe(s))&&tracer.observed&&mixtureSmoke(s.variant,s.repaired,tracer.observed)===1?tracer.observed:null;
}
