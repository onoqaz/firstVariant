// Optional fictional 5 V USB training model. No real cable modification or electrical procedure.
export type CafePhase='offered'|'diagnose'|'repair'|'retest'|'done';
export interface CafeRecord{kind:'source'|'rest'|'move'|'inspect';value:number|null;afterRepair:boolean}
export interface CafeState{phase:CafePhase;repaired:boolean;records:CafeRecord[];message:string}
export type CafeAction='discover'|'accept'|'source'|'inspect'|'rest'|'move'|'conclude'|'repair'|'finish';
export const cafeInitial=():CafeState=>({phase:'offered',repaired:false,records:[],message:'Лена: учебный USB-адаптер иногда показывает потерю питания, когда кабель меняет положение.'});
export const CAFE_REWARD={xp:80,cash:500};
export function cafeReduce(s:CafeState,a:CafeAction):CafeState{
 const note=(message:string)=>({...s,message});
 if(a==='discover')return s;
 if(s.phase==='done')return note('Задача уже закрыта. Повторной награды нет.');
 if(a==='accept')return s.phase==='offered'?{...s,phase:'diagnose',message:'Согласовано наблюдение в независимой модели. Сравни источник и нагрузку в двух положениях кабеля.'}:note('Задача уже принята.');
 if(s.phase==='offered')return note('Сначала договорись о проверке.');
 if(['source','inspect','rest','move'].includes(a)){
  if(s.phase!=='diagnose'&&s.phase!=='retest')return note('Сначала завершить согласованный учебный ремонт.');
  const kind=a as CafeRecord['kind'],value=kind==='inspect'?null:kind==='move'&&!s.repaired?2.1:5;
  return {...s,records:[...s.records,{kind,value,afterRepair:s.repaired}].slice(-80),message:kind==='inspect'?'Внешний вид не доказывает исправность.':(kind==='source'?'Источник: ':kind==='rest'?'Нагрузка, положение A: ':'Нагрузка, положение B: ')+value?.toFixed(2)+' В.'};
 }
 if(a==='conclude'){
  if(s.phase!=='diagnose'||!['source','inspect','rest','move'].every(k=>s.records.some(r=>!r.afterRepair&&r.kind===k)))return note('Нужны осмотр, источник и две записи в разных положениях.');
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
 return ['offered','diagnose','repair','retest','done'].includes(s.phase)&&typeof s.repaired==='boolean'&&typeof s.message==='string'&&Array.isArray(s.records)&&s.records.length<=80&&s.records.every(r=>r&&['source','rest','move','inspect'].includes(r.kind)&&(r.value===null||Number.isFinite(r.value))&&typeof r.afterRepair==='boolean');
}
