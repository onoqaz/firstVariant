import catalog from './data/scenes/portableLamp.json';

export const portableLamp=catalog;
export type PortablePoint='feed'|'load'|'return';
type Lead='red'|'black';
type Stage='before'|'after';
type Notice=keyof typeof catalog.notices;
type Record={stage:Stage;red:PortablePoint;black:PortablePoint;value:number};
export type PortableState={power:boolean;seated:boolean;lead:Lead;red:PortablePoint|null;black:PortablePoint|null;records:Record[];notice:Notice};
export type PortableAction={type:'power'|'clear'|'record'|'seat'}|{type:'lead';lead:Lead}|{type:'probe';point:PortablePoint};
export function portableInitial():PortableState{return {power:false,seated:false,lead:'red',red:null,black:null,records:[],notice:'start'};}
export function portableLit(s:PortableState):boolean{return s.power&&s.seated;}
export function portableVoltage(s:PortableState):number|null{
 if(!s.red||!s.black)return null;
 const node=(p:PortablePoint)=>s.power&&(p==='feed'||p==='load'&&s.seated)?catalog.voltage:0;
 return node(s.red)-node(s.black);
}
const samePair=(a:readonly string[],b:readonly string[])=>a.length===2&&b.length===2&&(a[0]===b[0]&&a[1]===b[1]||a[0]===b[1]&&a[1]===b[0]);
export function portableChecks(s:PortableState,stage:Stage){
 return catalog.checks.filter(c=>c.stage===stage).map(check=>({...check,record:s.records.find(r=>r.stage===stage&&samePair([r.red,r.black],check.points)&&Math.abs(r.value)>=check.min&&Math.abs(r.value)<=check.max)}));
}
export const portableComplete=(s:PortableState)=>s.seated&&portableChecks(s,'after').every(c=>!!c.record);
export function portableReduce(s:PortableState,a:PortableAction):PortableState{
 const note=(notice:Notice)=>({...s,notice});
 switch(a.type){
  case 'power':return {...s,power:!s.power,notice:s.power?'disconnect':'power'};
  case 'lead':return {...s,lead:a.lead,notice:'select'};
  case 'probe':return {...s,[s.lead]:a.point,lead:s.lead==='red'?'black':'red',notice:'select'};
  case 'clear':return {...s,red:null,black:null,lead:'red',notice:'select'};
  case 'record':{
   if(!s.power)return note('needPower');
   const value=portableVoltage(s);if(value===null||!s.red||!s.black||s.red===s.black)return note('needProbes');
   const stage=s.seated?'after':'before';
   const r:Record={stage,red:s.red,black:s.black,value};
   const next:PortableState={...s,records:[...s.records.filter(old=>old.stage!==stage||!samePair([old.red,old.black],[r.red,r.black])),r],notice:'recorded'};
   return {...next,notice:portableComplete(next)?'complete':'recorded'};
  }
  case 'seat':
   if(s.seated)return note('already');
   if(s.power||s.red||s.black)return note('safe');
   if(!portableChecks(s,'before').every(c=>!!c.record))return note('evidence');
   return {...s,seated:true,notice:'seated'};
 }
}
