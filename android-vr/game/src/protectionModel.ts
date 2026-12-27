// L1-005: an isolated, fictional 12 V protection exercise.
// Nominal 6 Ω load, 0.2 Ω simulated fault, ideal 5 A fuse, immediate trip.
export interface ProtectState{power:boolean;short:boolean;fuse:'open'|'good';inspected:boolean;verified:boolean;done:boolean;trips:number;message:string}
export type ProtectAction='power'|'inspect'|'repair'|'replace'|'verify'|'finish'|'reset';
export const protectInitial=():ProtectState=>({power:false,short:true,fuse:'open',inspected:false,verified:false,done:false,trips:0,message:'Предохранитель F2 открыт. Найди причину, а не заменяй его вслепую.'});
export const protectCurrent=(s:ProtectState)=>s.power&&s.fuse==='good'&&!s.short?2:0;
export const protectVoltage=(s:ProtectState)=>s.power&&s.fuse==='good'&&!s.short?12:0;
export function protectReduce(s:ProtectState,a:ProtectAction):ProtectState{
 const msg=(message:string):ProtectState=>({...s,message});
 if(a==='reset')return protectInitial();
 if(s.done)return msg('Упражнение выполнено. Можно начать заново.');
 switch(a){
 case 'power':
  if(s.power)return {...s,power:false,message:'Учебный источник отключён. Разрешено исследование сопротивления.'};
  if(s.fuse==='good'&&s.short)return {...s,power:true,fuse:'open',trips:s.trips+1,verified:false,message:'F2 снова сработал. В модели ожидаемый аварийный ток выше номинала; защита разомкнула цепь.'};
  return {...s,power:true,verified:false,message:s.fuse==='good'?'Цепь работает. Запиши контроль тока и напряжения.':'F2 разомкнут; ток нагрузки нулевой.'};
 case 'inspect':
  if(s.power)return msg('Сопротивление не измеряется на включённом источнике. Отключи учебное питание.');
  return {...s,inspected:true,message:s.short?'Учебная изолированная ветвь: 0,20 Ом вместо 6 Ом. Обнаружено повреждение нагрузки.':'Учебная изолированная ветвь: 6,00 Ом, номинал модели.'};
 case 'repair':
  if(s.power)return msg('Сначала отключи учебное питание.');
  if(!s.inspected)return msg('Сначала исследуй изолированную ветвь.');
  return {...s,short:false,inspected:false,verified:false,message:'Учебная неисправность нагрузки устранена. Повтори проверку и восстанови защиту.'};
 case 'replace':
  if(s.power)return msg('Сначала отключи учебное питание.');
  if(s.fuse==='good')return msg('F2 уже исправен. Не меняй его зря.');
  return {...s,fuse:'good',verified:false,message:'Установлен условный F2 того же номинала — 5 А. Не увеличивай номинал защиты.'};
 case 'verify':
  if(!s.power||s.fuse!=='good'||s.short||!s.inspected)return msg('Нужен осмотр восстановленной изолированной ветви, затем рабочая цепь с исправным F2.');
  return {...s,verified:true,message:'Контроль после восстановления: 12,00 В и 2,00 А. F2 остаётся исправным.'};
 case 'finish':
  if(!s.verified||!s.power||s.fuse!=='good'||s.short)return msg('Сначала выполни контроль исправной цепи.');
  return {...s,done:true,power:false,message:'✓ Защита восстановлена без обхода. Причина устранена, нагрузка проверена. Источник отключён.'};
 }
}
