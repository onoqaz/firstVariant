import type {GameState} from './model';
import {scopeSamples,scopeSamplesPath} from './scopeDisplay';
export const CKP={label:'ДПКВ · датчик и жгут',dialog:'Датчик положения коленвала',position:[.31,1.42,1.40] as [number,number,number],source:'https://www.niva-faq.msk.ru/tehnika/obsch/infoVAZ/sys_vpr.pdf#page=15'};
export type CkpPoint='sensor'|'ecu';
export type CkpPart='sensor'|'harness';
export type CkpWork={held:boolean;A:CkpPoint|null;B:CkpPoint|null;lead:'A'|'B';removed:CkpPart|null;serviced:CkpPart[]};
export type CkpAction={type:'take'|'return'|'clear'|'replace'|'reinstall'}|{type:'select';lead:'A'|'B'}|{type:'connect';point:CkpPoint}|{type:'remove';part:CkpPart};
export const ckpInitial=():CkpWork=>({held:false,A:null,B:null,lead:'A',removed:null,serviced:[]});
export const ckpResolved=(w:CkpWork)=>!w.removed&&w.serviced.includes('harness');
// One revolution of a synthetic 60-2 inductive source. The actual isolated amplitude is not an OEM limit.
// A virtual 240 ms revolution gives a 4 ms tooth slot (58 pulses, 2 absent teeth).
export function ckpSample(w:CkpWork,point:CkpPoint,t:number,active:boolean){
 if(!active||w.removed||(point==='ecu'&&!ckpResolved(w)))return 0;
 const phase=((t%240)+240)%240/4,slot=Math.floor(phase);
 return slot>=58?0:Math.sin((phase-slot)*2*Math.PI)*.82;
}
export function ckpTrace(w:CkpWork,point:CkpPoint,full:boolean,active:boolean){
 return scopeSamplesPath(scopeSamples(t=>1+ckpSample(w,point,t,active),full?24:4),1/3);
}
// The ECU derives synchronization from actual differential excursions and reference gap.
export function ckpSync(w:CkpWork,active:boolean){
 if(!active)return false;
 let teeth=0;for(let slot=0;slot<60;slot++)if(ckpSample(w,'ecu',slot*4+1,true)>.4&&ckpSample(w,'ecu',slot*4+3,true)<-.4)teeth++;
 return teeth===58&&ckpSample(w,'ecu',233,true)===0&&ckpSample(w,'ecu',237,true)===0;
}
export function ckpStatus(s:Pick<GameState,'ckpWork'|'lights'|'isolated'>):'stopped'|'cranking'|'running'{
 if(!s.ckpWork||s.isolated||!s.lights||s.ckpWork.removed)return 'stopped';
 return ckpSync(s.ckpWork,true)?'running':'cranking';
}
export const ckpStatusText={stopped:'Двигатель остановлен',cranking:'Стартер крутит, двигатель не запустился',running:'Двигатель работает'};
export const ckpReady=(s:GameState)=>!!s.ckpWork&&ckpStatus(s)==='running'&&!s.ckpWork.A&&!s.ckpWork.B&&ckpResolved(s.ckpWork);
export function ckpReduce(w:CkpWork,a:CkpAction,active:boolean,isolated:boolean){
 const reply=(message:string,state=w)=>({message,state});
 if(a.type==='take')return reply('Осциллограф взят.',{...w,held:true});
 if(a.type==='return')return reply('Осциллограф убран, адаптеры сняты.',{...w,held:false,A:null,B:null});
 if(a.type==='clear')return reply('Адаптеры сняты.',{...w,A:null,B:null});
 if(a.type==='select')return w.held?reply('Выбран канал '+a.lead,{...w,lead:a.lead}):reply('Возьми осциллограф в сумке.');
 if(a.type==='connect'){
  if(!w.held||w.removed||isolated)return reply('Возьми осциллограф, собери узел и восстанови питание.');
  const other=w.lead==='A'?'B':'A';if(w[other]===a.point)return reply('Выбери другой конец цепи.');
  return reply('Дифференциальный канал подключён.',{...w,[w.lead]:a.point,lead:other as 'A'|'B'});
 }
 if(active||!isolated||w.A||w.B)return reply('Останови мотор, сними адаптеры и отключи питание.');
 if(a.type==='remove')return w.removed?reply('Сначала установи снятую деталь.'):reply('Деталь снята.',{...w,removed:a.part});
 if(!w.removed)return reply('Сначала выбери деталь.');
 return reply(a.type==='replace'?'Совместимая деталь установлена.':'Прежняя деталь установлена.',{...w,removed:null,serviced:a.type==='replace'?[...new Set([...w.serviced,w.removed])]:w.serviced});
}
export function validCkpWork(w:unknown):w is CkpWork{
 if(!w||typeof w!=='object')return false;const x=w as CkpWork;
 return typeof x.held==='boolean'&&[x.A,x.B].every(p=>p===null||p==='sensor'||p==='ecu')&&(!x.A||x.A!==x.B)&&(x.held||!x.A&&!x.B)&&['A','B'].includes(x.lead)&&[null,'sensor','harness'].includes(x.removed)&&Array.isArray(x.serviced)&&x.serviced.every(p=>p==='sensor'||p==='harness')&&new Set(x.serviced).size===x.serviced.length;
}
