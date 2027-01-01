import data from './data/ignitionService.json';
import type {GameState,Fault} from './model';
export type IgnitionTarget='breaker'|'condenser'|'coil'|'rotor'|'module'|'lead';
export type IgnitionProbe='a'|'b';
export type IgnitionWork={capOpen:boolean;target:IgnitionTarget|null;stage:'idle'|'removed'|'fitted';part:'original'|'replacement'|null;serviced:IgnitionTarget[];first:IgnitionProbe|null;second:IgnitionProbe|null;cam:'closed'|'open';observed:boolean};
export type IgnitionAction={type:'cap'|'inspect'|'install'|'clear'}|{type:'remove';target:IgnitionTarget}|{type:'fit';part:'original'|'replacement'|'wrong'}|{type:'probe';point:IgnitionProbe}|{type:'cam';mode:'closed'|'open'};
export const IGNITION_SERVICE={...data,position:data.position as [number,number,number]};
export const ELECTRONIC_IGNITION={...data.electronic,position:data.electronic.position as [number,number,number]};
export const IGNITION_COMPONENTS={...data.components,...data.electronic.components};
export const IGNITION_TARGETS=Object.keys(IGNITION_COMPONENTS) as IgnitionTarget[];
export const isElectronicIgnition=(fault:Fault|undefined)=>Object.values(data.electronic.components).some(c=>c.fault===fault);
export const ignitionTargets=(fault:Fault|undefined)=>Object.keys(isElectronicIgnition(fault)?data.electronic.components:data.components) as IgnitionTarget[];
export const isIgnitionCase=(fault:Fault)=>IGNITION_TARGETS.some(t=>IGNITION_COMPONENTS[t].fault===fault);
export const ignitionInitial=():IgnitionWork=>({capOpen:false,target:null,stage:'idle',part:null,serviced:[],first:null,second:null,cam:'closed',observed:false});
export const ignitionOpen=(w:IgnitionWork)=>w.capOpen||w.stage!=='idle';
const ignitionPartFailed=(w:IgnitionWork,target:IgnitionTarget,fault:Fault|undefined)=>IGNITION_COMPONENTS[target].fault===fault&&!w.serviced.includes(target);
// The same two mechanical positions are used on the isolated specimen and in the virtual primary cycle.
const breakerConducts=(w:IgnitionWork,fault:Fault|undefined,cam:IgnitionWork['cam'])=>cam==='closed'&&!ignitionPartFailed(w,'breaker',fault);
// Only the isolated classic specimen; numbers belong to the fictional model.
export function ignitionSpecimenResistance(w:IgnitionWork,fault:Fault|undefined):number|null{
 if(w.stage!=='removed'||!w.target||w.target==='module'||w.target==='lead')return null;
 const profile=data.bench[w.target];
 if(w.target==='breaker')return breakerConducts(w,fault,w.cam)?profile.healthyOhms:null;
 return ignitionPartFailed(w,w.target,fault)?profile.failedOhms:profile.healthyOhms;
}
export function ignitionPrimaryCycle(w:IgnitionWork,fault:Fault|undefined,supplied:boolean){
 const winding=!ignitionPartFailed(w,'coil',fault),accumulated=supplied&&winding&&breakerConducts(w,fault,'closed');
 return accumulated&&!breakerConducts(w,fault,'open');
}
export const ignitionResolved=(w:IgnitionWork,fault:Fault|undefined)=>fault===undefined||w.serviced.some(t=>IGNITION_COMPONENTS[t].fault===fault);
export const ignitionResult=(s:Pick<GameState,'isolated'|'lights'|'ignitionWork'|'variant'>):'stopped'|'cranking'|'rough'|'running'=>!s.lights||s.isolated||!s.ignitionWork||ignitionOpen(s.ignitionWork)?'stopped':ignitionResolved(s.ignitionWork,s.variant)?'running':isElectronicIgnition(s.variant)?'rough':'cranking';
export const ignitionResultText={stopped:'Двигатель остановлен',cranking:'Стартер крутит, искры нет',rough:'Двигатель работает неровно',running:'Двигатель работает'};
export function ignitionPairs(s:Pick<GameState,'isolated'|'lights'|'ignitionWork'|'variant'>){
 const engine=ignitionResult(s),failed=Object.values(data.electronic.components).find(c=>c.fault===s.variant)?.pair;
 return data.electronic.pairs.map(pair=>({...pair,state:engine==='stopped'?'stopped':engine==='rough'&&pair.label===failed?'missing':'spark'}));
}
export function ignitionContinuity(w:IgnitionWork,fault:Fault|undefined):'conducting'|'open'|'unconnected'|'pair-missing'|'pair-ok'{
 if(w.stage!=='removed'||!w.target||!w.first||!w.second||w.first===w.second)return 'unconnected';
 const failed=ignitionPartFailed(w,w.target,fault);
 if(w.target==='module')return failed?'pair-missing':'pair-ok';
 return (w.target==='breaker'?breakerConducts(w,fault,w.cam):w.target==='lead'||w.target==='coil'||w.target==='rotor'?!failed:failed)?'conducting':'open';
}
export function ignitionReduce(w:IgnitionWork,a:IgnitionAction,fault:Fault|undefined,safe:boolean):{state:IgnitionWork;message:string}{
 const reply=(message:string,state=w)=>({message,state});
 const electronic=isElectronicIgnition(fault);
 if(!safe)return reply('Останови двигатель и отключи питание перед работой.');
 if(a.type==='cap'){
  if(w.stage!=='idle'||w.first||w.second)return reply('Установи снятую деталь и сними щупы перед сборкой.');
  return reply(electronic?(w.capOpen?'Соединения восстановлены. Проверь запуск.':'Разъём разъединён. Выбери деталь.'):(w.capOpen?'Крышка установлена. Проверь запуск.':'Крышка снята. Выбери деталь для осмотра.'),{...w,capOpen:!w.capOpen});
 }
 if(!w.capOpen&&!(a.type==='remove'&&a.target==='coil'&&!electronic)&&w.target!=='coil')return reply(electronic?'Сначала разъедини разъём модуля.':'Сначала открой крышку распределителя.');
 if(a.type==='remove'&&w.stage==='idle'){
  if(!ignitionTargets(fault).includes(a.target))return reply('Выбери доступную деталь.');
  return reply('Деталь снята; доступна безопасная отдельная проверка.',{...w,target:a.target,stage:'removed',observed:false,cam:'closed'});
 }
 if(!w.target)return reply('Сначала выбери и сними деталь.');
 if(a.type==='inspect'&&w.stage==='removed')return reply(w.target==='breaker'?'Контакты и механика видны отдельно. Внешний вид не доказывает проводимость.':w.target==='lead'?'Провод осмотрен. Внутренний обрыв может быть незаметен.':w.target==='module'?'Корпус и разъём осмотрены. Наличие команды не доказывает работу обоих каналов.':w.target==='coil'?'Корпус осмотрен. Обрыв первичной обмотки по внешнему виду не определяется.':w.target==='rotor'?(ignitionResolved(w,fault)||fault!=='ignitionRotor'?'Проводящий участок без видимых повреждений.':'Проводящая пластина бегунка прогорела; виден разрыв.'):'Наружный корпус осмотрен. Внутреннее замыкание по виду не определяется.',{...w,observed:true});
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
  return reply('Деталь установлена. Можно осмотреть другую или собрать узел.',{...w,target:null,stage:'idle',part:null,first:null,second:null,observed:false,serviced});
 }
 return reply('Сначала выполни предыдущую физическую операцию.');
}
export function validIgnitionWork(w:unknown,fault?:Fault):w is IgnitionWork{
 if(!w||typeof w!=='object')return false;const v=w as IgnitionWork,targets=fault?ignitionTargets(fault):IGNITION_TARGETS;
 if(typeof v.capOpen!=='boolean'||typeof v.observed!=='boolean'||!['idle','removed','fitted'].includes(v.stage)||!['closed','open'].includes(v.cam)||!Array.isArray(v.serviced)||v.serviced.length>targets.length||new Set(v.serviced).size!==v.serviced.length||v.serviced.some(t=>!targets.includes(t)))return false;
 if([v.first,v.second].some(t=>t!==null&&t!=='a'&&t!=='b')||v.second!==null&&(!v.first||v.first===v.second))return false;
 if(v.stage==='idle')return v.target===null&&v.part===null&&!v.first&&!v.second&&!v.observed;
 if(!v.target||!targets.includes(v.target)||!v.capOpen&&v.target!=='coil')return false;
 return v.stage==='removed'?v.part===null:!v.first&&!v.second&&(v.part==='original'||v.part==='replacement');
}
