import {withMember,uniqueSubset} from './assemblyKit';

// Data-oriented component for a dry replaceable assembly. The surrounding
// domain owns simulation, safety and readiness; this system never knows the fault.
export type DryAssemblyState<P extends string,M extends string>={mode:M;unplugged:boolean;removed:P|null;serviced:P[]};
export type DryAssemblyAction<P extends string,M extends string>={type:'connector'|'replace'|'reinstall'}|{type:'remove';part:P}|{type:'mode';mode:M};
type Messages={unsafe:string;disconnected:string;connected:string;needDisconnect:string;removed:string;needRemoved:string;replaced:string;reinstalled:string;needInstall?:string;wrongPart?:string;needPower?:string};
export function dryAssembly<P extends string,M extends string>(spec:{parts:readonly P[];modes:Record<M,string>;initial:M;messages:Messages}){
 type State=DryAssemblyState<P,M>;type Action=DryAssemblyAction<P,M>;
 const message=spec.messages;
 const initial=():State=>({mode:spec.initial,unplugged:false,removed:null,serviced:[]});
 const valid=(w:unknown):w is State=>{
  if(!w||typeof w!=='object')return false;const x=w as State;
  return Object.hasOwn(spec.modes,x.mode)&&typeof x.unplugged==='boolean'&&(x.removed===null||x.unplugged&&spec.parts.includes(x.removed))&&uniqueSubset(x.serviced,spec.parts);
 };
 const reduce=(w:State,a:Action,safe:boolean,isolated:boolean)=>{
  const reply=(message:string,state=w)=>({message,state});
  if(a.type==='mode'){
   if(isolated||w.removed||w.unplugged||!Object.hasOwn(spec.modes,a.mode))return reply(message.needPower??'Собери узел и подключи питание.');
   return reply(spec.modes[a.mode],{...w,mode:a.mode});
  }
  if(!safe)return reply(message.unsafe);
  if(a.type==='connector')return w.removed?reply(message.needInstall??'Установи снятую деталь.'):reply(w.unplugged?message.connected:message.disconnected,{...w,unplugged:!w.unplugged});
  if(!w.unplugged)return reply(message.needDisconnect);
  if(a.type==='remove')return w.removed?reply(message.needInstall??'Установи снятую деталь.'):!spec.parts.includes(a.part)?reply(message.wrongPart??'Деталь не относится к узлу.'):reply(message.removed,{...w,removed:a.part});
  if(!w.removed)return reply(message.needRemoved);
  return reply(a.type==='replace'?message.replaced:message.reinstalled,{...w,removed:null,serviced:a.type==='replace'?withMember(w.serviced,w.removed):w.serviced});
 };
 return {initial,valid,reduce,closed:(w:State)=>!w.removed&&!w.unplugged};
}
