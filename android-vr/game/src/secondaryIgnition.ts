// Isolated virtual secondary-ignition components for a conventional distributor.
// No live high-voltage handling, real pinouts, pressure or service prescriptions.
import data from './data/diagnosticSandbox.json';
import {text,type TextUid} from './data/texts';
export type SecondaryPart=keyof typeof data.secondary.parts;
export type SecondaryTarget={cylinder:number;part:SecondaryPart};
export type SecondaryFault=SecondaryTarget|null;
export type SecondaryWork={replaced:string[];removed:SecondaryTarget|null;candidate:'original'|'replacement'|null};
export type SecondaryAction={type:'remove';target:SecondaryTarget}|{type:'inspect'|'install'|'testPlug'}|{type:'select';part:'original'|'replacement'};
export const CYLINDERS=data.secondary.cylinders;
export const SECONDARY_PARTS=Object.keys(data.secondary.parts) as SecondaryPart[];
export const secondaryLabel=(p:SecondaryPart)=>text(data.secondary.parts[p].labelTextUid as TextUid);
export const secondaryInitial=():SecondaryWork=>({replaced:[],removed:null,candidate:null});
const uid=(t:SecondaryTarget)=>t.part+'.'+t.cylinder;
const validTarget=(t:SecondaryTarget)=>!!t&&CYLINDERS.includes(t.cylinder)&&SECONDARY_PARTS.includes(t.part);
const targets=CYLINDERS.flatMap(cylinder=>SECONDARY_PARTS.map(part=>uid({cylinder,part})));
export const secondaryOpen=(w:SecondaryWork)=>w.removed!==null;
export const secondaryFailed=(w:SecondaryWork,f:SecondaryFault,t:SecondaryTarget)=>!!f&&uid(f)===uid(t)&&!w.replaced.includes(uid(t));
export function secondarySpark(w:SecondaryWork,f:SecondaryFault,cylinder:number,primary:boolean){
 return primary&&!secondaryOpen(w)&&SECONDARY_PARTS.every(part=>!secondaryFailed(w,f,{cylinder,part}));
}
export const secondaryLeadOhms=(w:SecondaryWork,f:SecondaryFault):number|null=>w.removed?.part==='lead'&&secondaryFailed(w,f,w.removed)?null:data.secondary.parts.lead.healthyOhms;
export function secondaryReduce(w:SecondaryWork,a:SecondaryAction,f:SecondaryFault,safe:boolean,probesFree:boolean):{state:SecondaryWork;message:string}{
 const say=(id:TextUid,state=w)=>({state,message:text(id)});
 if(!safe)return say('text.sandbox.secondary.safe');
 if(!probesFree)return say('text.sandbox.secondary.clear');
 if(a.type==='remove'&&!w.removed&&validTarget(a.target))return say('text.sandbox.secondary.removed',{...w,removed:a.target,candidate:null});
 if(!w.removed)return say('text.sandbox.secondary.choose');
 if(a.type==='inspect')return say('text.sandbox.secondary.inspect');
 if(a.type==='testPlug'&&w.removed.part==='plug')return say(secondaryFailed(w,f,w.removed)?'text.sandbox.secondary.plugFail':'text.sandbox.secondary.plugPass');
 if(a.type==='select'&&['original','replacement'].includes(a.part))return say(a.part==='original'?'text.sandbox.secondary.original':'text.sandbox.secondary.replacement',{...w,candidate:a.part});
 if(a.type==='install'&&w.candidate){
  const replaced=w.candidate==='replacement'?[...new Set([...w.replaced,uid(w.removed)])]:w.replaced;
  return say('text.sandbox.secondary.installed',{replaced,removed:null,candidate:null});
 }
 return say('text.sandbox.secondary.choose');
}
export function validSecondary(w:unknown):w is SecondaryWork{
 if(!w||typeof w!=='object')return false;
 const s=w as SecondaryWork;
 return Array.isArray(s.replaced)&&s.replaced.length<=targets.length&&new Set(s.replaced).size===s.replaced.length&&s.replaced.every(t=>targets.includes(t))&&(s.removed===null||validTarget(s.removed))&&(s.candidate===null||s.removed!==null&&['original','replacement'].includes(s.candidate));
}
