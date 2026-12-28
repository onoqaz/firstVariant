// L1-005: isolated fictional 12 V protection exercise; ideal 5 A immediate trip.
import {labRead,labPair,labValueText,type LabMeterState} from './labMeter';
export interface ProtectState{power:boolean;short:boolean;fuse:'open'|'good';inspected:boolean;verified:boolean;voltageChecked:boolean;currentChecked:boolean;done:boolean;trips:number;message:string}
export type ProtectAction='power'|'inspect'|'repair'|'replace'|'verify'|'finish'|'reset'|{type:'measure';meter:LabMeterState};
export const protectInitial=():ProtectState=>({power:false,short:true,fuse:'open',inspected:false,verified:false,voltageChecked:false,currentChecked:false,done:false,trips:0,message:'Предохранитель F2 открыт. Найди причину, а не заменяй его вслепую.'});
export const protectCurrent=(s:ProtectState)=>s.power&&s.fuse==='good'&&!s.short?2:0;
export const protectVoltage=(s:ProtectState)=>s.power&&s.fuse==='good'&&!s.short?12:0;
export function protectFixture(s:ProtectState){
 return {points:{source:s.power?12:0,load:protectVoltage(s),gnd:0},wires:{branch:protectCurrent(s),pair:0},resistance:{pair:['load','gnd'] as const,value:s.short ? .2 : 6,isolated:!s.power}};
}
export function protectReduce(s:ProtectState,a:ProtectAction):ProtectState{
 const note=(message:string):ProtectState=>({...s,message});
 if(a==='reset')return protectInitial();
 if(s.done)return note('Упражнение выполнено. Можно начать заново.');
 if(typeof a==='object'){
  const r=labRead(a.meter,protectFixture(s));
  if(!r)return note('Нет допустимого показания. Для сопротивления отключи учебный источник и выбери выводы ветви.');
  const text='Записано '+labValueText(r)+'.';
  if(a.meter.mode==='ohm'&&labPair(a.meter,'load','gnd'))return {...s,inspected:true,message:text+(s.short?' Нагрузка отличается от эталона 6 Ом.':' Сопротивление соответствует эталону 6 Ом.')};
  if(s.power&&s.fuse==='good'&&!s.short&&s.inspected){
   if(a.meter.mode==='V'&&labPair(a.meter,'load','gnd'))return {...s,voltageChecked:true,message:text+' Напряжение именно на нагрузке записано.'};
   if(a.meter.mode==='clamp'&&a.meter.wire==='branch')return {...s,currentChecked:true,message:text+' Ток по одному проводнику записан.'};
  }
  return note(text+' Дополнительное наблюдение, обязательный контроль нагрузки не заменяет.');
 }
 const reset={verified:false,voltageChecked:false,currentChecked:false};
 switch(a){
 case 'power':
  if(s.power)return {...s,...reset,power:false,message:'Учебный источник отключён. Выбери Ω и два вывода ветви.'};
  if(s.fuse==='good'&&s.short)return {...s,...reset,power:true,fuse:'open',trips:s.trips+1,message:'F2 снова сработал. В модели ожидаемый аварийный ток выше номинала; защита разомкнула цепь.'};
  return {...s,...reset,power:true,message:s.fuse==='good'?'Цепь работает. Измерь и запиши напряжение на нагрузке и ток в одном проводнике.':'F2 разомкнут; ток нагрузки нулевой.'};
 case 'inspect':
  if(s.power)return note('Сопротивление не измеряется на включённом источнике. Отключи учебное питание.');
  return note('Выбери Ω, щупы на выводы нагрузки и запиши показание. Осмотр не подменяет измерение.');
 case 'repair':
  if(s.power)return note('Сначала отключи учебное питание.');
  if(!s.inspected)return note('Сначала измерь сопротивление изолированной ветви.');
  return {...s,...reset,short:false,inspected:false,message:'Учебная неисправность нагрузки устранена. Повтори проверку и восстанови защиту.'};
 case 'replace':
  if(s.power)return note('Сначала отключи учебное питание.');
  if(s.fuse==='good')return note('F2 уже исправен. Не меняй его зря.');
  return {...s,...reset,fuse:'good',message:'Установлен условный F2 того же номинала — 5 А. Не увеличивай номинал защиты.'};
 case 'verify':
  if(!s.power||s.fuse!=='good'||s.short||!s.inspected)return note('Нужен осмотр восстановленной изолированной ветви, затем рабочая цепь с исправным F2.');
  if(!s.voltageChecked||!s.currentChecked)return note('Не записано: '+[!s.voltageChecked?'напряжение на нагрузке':null,!s.currentChecked?'ток одного проводника':null].filter(Boolean).join(', ')+'.');
  return {...s,verified:true,message:'Обе записи подтверждены. F2 остаётся исправным.'};
 case 'finish':
  if(!s.verified||!s.power||s.fuse!=='good'||s.short)return note('Сначала выполни контроль исправной цепи.');
  return {...s,done:true,power:false,message:'✓ Защита восстановлена без обхода. Причина устранена, нагрузка проверена. Источник отключён.'};
 }
}
