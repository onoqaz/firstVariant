import data from './data/ignitionService.json';
import type {GameState,Fault} from './model';
export type IgnitionTarget='breaker'|'condenser';
export type IgnitionProbe='a'|'b';
export type IgnitionWork={capOpen:boolean;target:IgnitionTarget|null;stage:'idle'|'removed'|'fitted';part:'original'|'replacement'|null;serviced:IgnitionTarget[];first:IgnitionProbe|null;second:IgnitionProbe|null;cam:'closed'|'open';observed:boolean};
export type IgnitionAction={type:'cap'|'inspect'|'install'|'clear'}|{type:'remove';target:IgnitionTarget}|{type:'fit';part:'original'|'replacement'|'wrong'}|{type:'probe';point:IgnitionProbe}|{type:'cam';mode:'closed'|'open'};
export const IGNITION_SERVICE={...data,position:data.position as [number,number,number]};
export const IGNITION_TARGETS=Object.keys(data.components) as IgnitionTarget[];
export const isIgnitionCase=(fault:Fault)=>IGNITION_TARGETS.some(t=>data.components[t].fault===fault);
export const ignitionInitial=():IgnitionWork=>({capOpen:false,target:null,stage:'idle',part:null,serviced:[],first:null,second:null,cam:'closed',observed:false});
export const ignitionResolved=(w:IgnitionWork,fault:Fault)=>w.serviced.some(t=>data.components[t].fault===fault);
export const ignitionResult=(s:Pick<GameState,'isolated'|'lights'|'ignitionWork'|'variant'>):'stopped'|'cranking'|'running'=>!s.lights||s.isolated||!s.ignitionWork||s.ignitionWork.capOpen?'stopped':ignitionResolved(s.ignitionWork,s.variant)?'running':'cranking';
export const ignitionResultText={stopped:'Двигатель остановлен',cranking:'Стартер крутит · двигатель не запустился',running:'Двигатель работает'};
export function ignitionContinuity(w:IgnitionWork,fault:Fault):'conducting'|'open'|'unconnected'{
 if(w.stage!=='removed'||!w.target||!w.first||!w.second||w.first===w.second)return 'unconnected';
 const failed=!w.serviced.includes(w.target)&&data.components[w.target].fault===fault;
 return (w.target==='breaker'?!failed&&w.cam==='closed':failed)?'conducting':'open';
}
export function ignitionReduce(w:IgnitionWork,a:IgnitionAction,fault:Fault,safe:boolean):{state:IgnitionWork;message:string}{
 const reply=(message:string,state=w)=>({message,state});
 if(!safe)return reply('Останови двигатель и обесточь модель перед работой с распределителем.');
 if(a.type==='cap'){
  if(w.stage!=='idle'||w.first||w.second)return reply('Установи снятую деталь и сними щупы перед сборкой.');
  return reply(w.capOpen?'Крышка установлена. Проверь запуск.':'Крышка снята. Выбери деталь для осмотра.',{...w,capOpen:!w.capOpen});
 }
 if(!w.capOpen)return reply('Сначала открой крышку распределителя.');
 if(a.type==='remove'&&w.stage==='idle'){
  if(!IGNITION_TARGETS.includes(a.target))return reply('Выбери доступную деталь.');
  return reply('Деталь снята; доступна безопасная отдельная проверка.',{...w,target:a.target,stage:'removed',observed:false,cam:'closed'});
 }
 if(!w.target)return reply('Сначала выбери и сними деталь.');
 if(a.type==='inspect'&&w.stage==='removed')return reply(w.target==='breaker'?'Контакты и механика видны отдельно. Внешний вид не доказывает проводимость.':'Наружный корпус осмотрен. Внутреннее замыкание по виду не определяется.',{...w,observed:true});
 if(a.type==='probe'&&w.stage==='removed'){
  if(a.point!=='a'&&a.point!=='b')return reply('Выбери один из двух выводов снятой детали.');
  if(!w.first||w.second)return reply('Первый щуп подключён. Выбери второй.',{...w,first:a.point,second:null});
  if(w.first===a.point)return reply('Выбери другой вывод.');
  return reply('Оба щупа подключены.',{...w,second:a.point});
 }
 if(a.type==='clear')return reply('Щупы сняты.',{...w,first:null,second:null});
 if(a.type==='cam'&&w.target==='breaker'&&w.stage==='removed')return reply('Положение контактов на снятой модели изменено.',{...w,cam:a.mode});
 if(a.type==='fit'&&w.stage==='removed'){
  if(w.first||w.second)return reply('Сними щупы перед установкой.');
  if(a.part==='wrong')return reply('Деталь не подходит по паспорту этой модели.');
  return reply(a.part==='replacement'?'Совместимая деталь выбрана.':'Выбрана прежняя деталь.',{...w,part:a.part,stage:'fitted'});
 }
 if(a.type==='install'&&w.stage==='fitted'){
  const serviced=w.part==='replacement'?[...new Set([...w.serviced,w.target])]:w.serviced;
  return reply('Деталь установлена; можно осмотреть другую или закрыть крышку.',{...w,target:null,stage:'idle',part:null,first:null,second:null,observed:false,serviced});
 }
 return reply('Сначала выполни предыдущую физическую операцию.');
}
export function validIgnitionWork(w:unknown):w is IgnitionWork{
 if(!w||typeof w!=='object')return false;const v=w as IgnitionWork;
 if(typeof v.capOpen!=='boolean'||typeof v.observed!=='boolean'||!['idle','removed','fitted'].includes(v.stage)||!['closed','open'].includes(v.cam)||!Array.isArray(v.serviced)||v.serviced.length>2||new Set(v.serviced).size!==v.serviced.length||v.serviced.some(t=>!IGNITION_TARGETS.includes(t)))return false;
 if([v.first,v.second].some(t=>t!==null&&t!=='a'&&t!=='b')||v.second!==null&&(!v.first||v.first===v.second))return false;
 if(v.stage==='idle')return v.target===null&&v.part===null&&!v.first&&!v.second&&!v.observed;
 if(!v.capOpen||!v.target||!IGNITION_TARGETS.includes(v.target))return false;
 return v.stage==='removed'?v.part===null:!v.first&&!v.second&&(v.part==='original'||v.part==='replacement');
}
