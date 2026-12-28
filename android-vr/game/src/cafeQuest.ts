// Optional fictional 5 V USB training model. No real cable modification or electrical procedure.
import {labPair,labRead,labCanonical,labValueText,type LabMeterState} from './labMeter';
export type CafePhase='offered'|'diagnose'|'repair'|'retest'|'done';
export interface CafeRecord{kind:'source'|'rest'|'move'|'inspect';value:number|null;afterRepair:boolean}
export interface CafeState{phase:CafePhase;repaired:boolean;records:CafeRecord[];message:string;observations?:string[];position?:'A'|'B'}
export type CafeAction='discover'|'accept'|'source'|'inspect'|'rest'|'move'|'conclude'|'repair'|'finish'|{type:'position';position:'A'|'B'}|{type:'meter';meter:LabMeterState};
export const cafeInitial=():CafeState=>({phase:'offered',repaired:false,records:[],message:'Лена: учебный USB-адаптер иногда показывает потерю питания, когда кабель меняет положение.'});
export const cafeFixture=(s:CafeState)=>({points:{source:5,load:s.position==='B'&&!s.repaired?2.1:5,gnd:0}});
export const CAFE_REWARD={xp:80,cash:500};
export function cafeReduce(s:CafeState,a:CafeAction):CafeState{
 const note=(message:string)=>({...s,message});
 if(a==='discover')return s;
 if(s.phase==='done')return note('Задача уже закрыта. Повторной награды нет.');
 if(a==='accept')return s.phase==='offered'?{...s,phase:'diagnose',message:'Согласовано наблюдение в независимой модели. Сравни источник и нагрузку в двух положениях кабеля.'}:note('Задача уже принята.');
 if(s.phase==='offered')return note('Сначала договорись о проверке.');
 if(typeof a==='object'){
  if(s.phase!=='diagnose'&&s.phase!=='retest')return note('Сначала завершить согласованный учебный ремонт.');
  if(a.type==='position')return {...s,position:a.position,message:'Кабель в положении '+a.position+'. Измерь при том же состоянии.'};
  const r=labRead(a.meter,cafeFixture(s));if(!r||r.unit!=='В')return note('Подключи щупы в режиме V⎓.');
  const observation=(s.repaired?'после':'до')+' · положение '+(s.position||'A')+' · '+({source:'источник',load:'нагрузка',gnd:'общая опора'}[a.meter.red as 'source'|'load'|'gnd'])+' → '+({source:'источник',load:'нагрузка',gnd:'общая опора'}[a.meter.black as 'source'|'load'|'gnd'])+' · '+labValueText(r);
  const observations=[...new Set([...(s.observations||[]),observation])].slice(-80);
  const kind=labPair(a.meter,'source','gnd')?'source':labPair(a.meter,'load','gnd')?(s.position==='B'?'move':'rest'):null;
  if(!kind)return {...s,observations,message:'Записано '+labValueText(r)+'. Для доказательства сравни источник и нагрузку относительно общей опоры.'};
  const value=labCanonical(a.meter,kind==='source'?'source':'load',r.value);
  const record:CafeRecord={kind,value,afterRepair:s.repaired};
  return {...s,observations,records:[...s.records.filter(x=>x.kind!==kind||x.afterRepair!==s.repaired),record].slice(-80),message:'Записано '+labValueText(r)+' · '+(kind==='source'?'источник':'нагрузка '+(s.position||'A'))+'.'};
 }
 if(a==='source'||a==='rest'||a==='move')return note('Выбери положение кабеля, подключи щупы и запиши показание; кнопка не измеряет.');
 if(a==='inspect'){
  if(s.phase!=='diagnose'&&s.phase!=='retest')return note('Сначала завершить согласованный учебный ремонт.');
  return {...s,records:[...s.records.filter(x=>x.kind!=='inspect'||x.afterRepair!==s.repaired),{kind:'inspect' as const,value:null,afterRepair:s.repaired}].slice(-80),message:'Внешний вид не доказывает исправность.'};
 }
 if(a==='conclude'){
  if(s.phase!=='diagnose'||!(['source','inspect','rest','move'] as const).every(k=>s.records.some(r=>!r.afterRepair&&r.kind===k&&r.value===(k==='inspect'?null:k==='move'?2.1:5))))return note('Нужны осмотр, источник и две записи в разных положениях.');
  return {...s,phase:'repair',message:'Доказана зависимость от положения учебного кабеля при стабильном источнике. Согласована условная замена.'};
 }
 if(a==='repair')return s.phase==='repair'?{...s,repaired:true,phase:'retest',message:'Учебный кабель заменён. Повтори оба положения.'}:note('Сначала докажи причину.');
 if(a==='finish'){
  if(s.phase!=='retest'||!['rest','move'].every(k=>s.records.some(r=>r.afterRepair&&r.kind===k&&r.value===5)))return note('Нужны контрольные записи в обоих положениях.');
  return {...s,phase:'done',message:'✓ Проверка выполнена. Лена оставляет совет по электронному журналу. +80 XP · 500 ₽ игровых.'};
 }
 return s;
}
export function validCafe(value:unknown):value is CafeState{
 if(!value||typeof value!=='object')return false;const s=value as CafeState;
 return ['offered','diagnose','repair','retest','done'].includes(s.phase)&&(s.position===undefined||s.position==='A'||s.position==='B')&&(s.observations===undefined||Array.isArray(s.observations)&&s.observations.length<=80&&s.observations.every(x=>typeof x==='string'&&x.length<=200))&&typeof s.repaired==='boolean'&&typeof s.message==='string'&&Array.isArray(s.records)&&s.records.length<=80&&s.records.every(r=>r&&['source','rest','move','inspect'].includes(r.kind)&&(r.value===null||Number.isFinite(r.value))&&typeof r.afterRepair==='boolean');
}
