import {type SmokeZone} from './advancedModel';
export type TracerTarget='port'|'cap'|'wrong'|SmokeZone;
export type TracerTool='hose'|'plug'|'lens';
export type TracerState={hose:boolean;sealed:boolean;running:boolean;tool:TracerTool;observed:SmokeZone|null;note:string};
export type TracerAction={type:'tool';tool:TracerTool}|{type:'target';target:TracerTarget}|{type:'switch'}|{type:'reset'};
export const tracerInitial=():TracerState=>({hose:false,sealed:false,running:false,tool:'hose',observed:null,note:'Пост готов к осмотру.'});
const isZone=(t:TracerTarget):t is SmokeZone=>t==='впускной стык'||t==='вакуумная ветвь'||t==='корпус фильтра';
export function tracerMove(s:TracerState,a:TracerAction,safe:boolean):TracerState{
 if(!safe)return {...tracerInitial(),note:'Останови двигатель, сними приборы и отключи питание.'};
 if(a.type==='reset')return tracerInitial();
 if(a.type==='tool')return {...s,tool:a.tool,note:a.tool==='hose'?'Выбран шланг трассера':a.tool==='plug'?'Выбрана заглушка стенда':'Выбрана лупа осмотра'};
 if(a.type==='switch'){
  if(s.running)return {...s,running:false,observed:null,note:'Подача трассера остановлена.'};
  if(!s.hose||!s.sealed)return {...s,note:'Нужны подключение к специальному порту модели и установленная заглушка.'};
  return {...s,running:true,tool:'lens',observed:null,note:'Трассер движется по контуру. Осмотри доступные участки.'};
 }
 const t=a.target;
 if(s.tool==='hose')return t==='port'&&!s.running?{...s,hose:true,tool:'plug',note:'Шланг состыкован с адаптером.'}:{...s,note:'Шланг подходит только к выделенному адаптеру модели; сначала останови трассер.'};
 if(s.tool==='plug')return t==='cap'&&!s.running?{...s,sealed:true,note:'Свободный технологический порт заглушён.'}:{...s,note:'Заглушка подходит к свободному порту модели.'};
 if(isZone(t)&&s.running&&s.hose&&s.sealed)return {...s,observed:t,note:'Участок в поле осмотра. Зафиксируй видимый результат.'};
 return {...s,note:'Лупа осматривает участки контура только при работающем трассере.'};
}
export const tracerCanRecord=(s:TracerState,safe:boolean)=>safe&&s.running&&s.hose&&s.sealed&&s.observed!==null;

// Shared safe-off and optional persisted-fixture checks.
export const tracerConnected=(s:TracerState)=>s.hose||s.sealed||s.running;
export function validTracer(s:unknown):s is TracerState{
 if(!s||typeof s!=='object')return false;const v=s as TracerState;
 return typeof v.hose==='boolean'&&typeof v.sealed==='boolean'&&typeof v.running==='boolean'&&['hose','plug','lens'].includes(v.tool)&&(v.observed===null||isZone(v.observed))&&typeof v.note==='string'&&v.note.length<400&&(!v.running||v.hose&&v.sealed)&&(!v.observed||v.running);
}
