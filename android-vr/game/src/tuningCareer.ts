import {STOCK_MAP,TUNE_MODES,tuneBench,tuneCanSave,type MapIndex,type TuneRegime,type TuneResult} from './advancedModel';
// Fictional contracts; numbers are normalized teaching scores, not ECU tables or vehicle specifications.
export type CareerJob='response'|'fault';
export type CareerStage='brief'|'inspection'|'baseline'|'candidate'|'done';
export interface CareerReport{job:CareerJob;result:'accepted'|'referred';map:MapIndex;baseline:Partial<Record<TuneRegime,TuneResult>>;candidate:Partial<Record<TuneRegime,TuneResult>>}
export interface CareerState{
 job:CareerJob;stage:CareerStage;inspected:boolean;map:MapIndex;
 reference:Partial<Record<TuneRegime,TuneResult>>;candidate:Partial<Record<TuneRegime,TuneResult>>;
 reports:CareerReport[];message:string;
}
export type CareerAction={type:'accept'}|{type:'inspect'}|{type:'reference';mode:TuneRegime}|{type:'edit';mode:TuneRegime;value:number}|{type:'restore'}|{type:'test';mode:TuneRegime}|{type:'submit'}|{type:'refer'}|{type:'next'};
export const careerInitial=(job:CareerJob='response',reports:CareerReport[]=[]):CareerState=>({job,stage:'brief',inspected:false,map:[...STOCK_MAP],reference:{},candidate:{},reports,message:job==='response'?'Аркадий: клиент просит умеренно улучшить условный отклик, сохранив резерв. Сначала согласуй цель.':'Аркадий: клиент жалуется на потерю тяги и просит настроить карту. Сначала проверь модель, не обещай тюнинг.'});
export const careerHealthy=(s:CareerState)=>s.job==='response';
const modes=[0,1,2] as const;
const referenceComplete=(s:CareerState)=>modes.every(i=>s.reference[i]?.safe&&s.reference[i]?.response===100);
export const careerTarget=(map:MapIndex)=>map[0]>=98&&map[0]<=102&&map[1]>=104&&map[1]<=108&&map[2]>=98&&map[2]<=102;
export const careerReward=(job:CareerJob)=>job==='response'?{xp:200,cash:2500}:{xp:120,cash:1200};
export function careerReduce(s:CareerState,a:CareerAction):CareerState{
 const note=(message:string)=>({...s,message});
 if(s.stage==='done'){
  if(a.type==='next'&&s.job==='response')return careerInitial('fault',s.reports);
  return note('Заказ уже закрыт. Повторной оплаты нет.');
 }
 switch(a.type){
 case 'accept': return s.stage==='brief'?{...s,stage:'inspection',message:'Цель клиента согласована. Проверь исходное состояние и эталон, а не меняй параметры сразу.'}:note('Цель уже согласована.');
 case 'inspect':
  if(s.stage!=='inspection')return note('Сначала согласуй заказ.');
  return {...s,inspected:true,stage:careerHealthy(s)?'baseline':'inspection',message:careerHealthy(s)?'Три условных диагностических индикатора в эталоне. Запиши штатную карту на трёх режимах.':'Первичный дефект: условный индекс подачи 64/100. Тюнинг не является ремонтом. Нужна диагностика, а не изменение карты.'};
 case 'reference':
  if(s.stage!=='baseline'||!s.inspected||!careerHealthy(s))return note('Штатный стенд доступен только после подтверждения исправности.');
  {const reference={...s.reference,[a.mode]:tuneBench(STOCK_MAP,a.mode,true)};const next={...s,reference};return {...next,stage:referenceComplete(next)?'candidate':'baseline',message:referenceComplete(next)?'Штатный эталон зафиксирован. Подготовь умеренный кандидат.':'Режим штатной карты записан: '+TUNE_MODES[a.mode]+'.'};}
 case 'edit':
  if(s.stage!=='candidate'||!Number.isInteger(a.value)||a.value<85||a.value>115)return note('Кандидат можно менять только в пределах учебной шкалы после эталона.');
  {const map=[...s.map] as [number,number,number];map[a.mode]=a.value;return {...s,map,candidate:{},message:'Карта изменена: предыдущие испытания кандидата аннулированы.'};}
 case 'restore':
  if(s.stage!=='candidate')return note('Возврат доступен при работе с кандидатом.');
  return {...s,map:[...STOCK_MAP],candidate:{},message:'Восстановлен учебный штатный эталон. Испытания кандидата нужно повторить.'};
 case 'test':
  if(s.stage!=='candidate'||!referenceComplete(s)||!careerHealthy(s))return note('Сначала исправность и полный штатный эталон.');
  return {...s,candidate:{...s.candidate,[a.mode]:tuneBench(s.map,a.mode,true)},message:'Кандидат проверен: '+TUNE_MODES[a.mode]+'.'};
 case 'submit':
  if(s.stage!=='candidate'||!tuneCanSave(referenceComplete(s),careerHealthy(s),s.map,s.candidate))return note('Выдача запрещена: проверь все режимы, исправность и резервы модели.');
  if(!careerTarget(s.map))return note('Безопасный кандидат не соответствует согласованной цели клиента. Низкий/высокий индекс 98–102, средний 104–108.');
  return {...s,stage:'done',reports:[...s.reports,{job:s.job,result:'accepted',map:[...s.map],baseline:s.reference,candidate:s.candidate}],message:'✓ Заказ завершён: цель выполнена, эталон и отчёт сохранены. Карта только учебная. +200 XP · 2500 ₽ игровых.'};
 case 'refer':
  if(s.job!=='fault'||s.stage!=='inspection'||!s.inspected)return note('Направление нельзя обосновать без подтверждённого первичного дефекта.');
  return {...s,stage:'done',reports:[...s.reports,{job:s.job,result:'referred',map:[...STOCK_MAP],baseline:{},candidate:{}}],message:'✓ Клиент направлен на диагностику первичного дефекта, карта не изменена. Честный отказ: +120 XP · 1200 ₽ игровых.'};
 case 'next':return note('Сначала закрой текущий заказ.');
 }
}
export function validCareer(value:unknown):value is CareerState{
 if(!value||typeof value!=='object')return false;
 const s=value as CareerState;
 const validMap=(x:unknown)=>Array.isArray(x)&&x.length===3&&x.every(v=>Number.isInteger(v)&&v>=85&&v<=115);
 const validTests=(x:unknown)=>!!x&&typeof x==='object'&&Object.entries(x).every(([k,v])=>['0','1','2'].includes(k)&&!!v&&typeof v==='object'&&['response','thermalReserve','stability','economy'].every(p=>Number.isFinite((v as Record<string,unknown>)[p]))&&typeof (v as TuneResult).safe==='boolean');
 return ['response','fault'].includes(s.job)&&['brief','inspection','baseline','candidate','done'].includes(s.stage)&&typeof s.inspected==='boolean'&&validMap(s.map)&&validTests(s.reference)&&validTests(s.candidate)&&typeof s.message==='string'&&Array.isArray(s.reports)&&s.reports.length<=2&&s.reports.every(r=>r&&['response','fault'].includes(r.job)&&['accepted','referred'].includes(r.result)&&validMap(r.map)&&validTests(r.baseline)&&validTests(r.candidate));
}
