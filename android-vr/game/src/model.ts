// Pure, deterministic teaching model. All voltages refer to this fictional 12 V circuit.
export type Fault = 'ground' | 'supply';
export type Point = 'batteryPlus' | 'batteryMinus' | 'lampPlus' | 'lampMinus';
export type MeterMode = 'V' | 'off';
export type Phase = 'intro' | 'diagnose' | 'repair' | 'retest' | 'done';
export interface Measurement { red:Point; black:Point; value:number; lights:boolean; afterRepair:boolean }
export interface GameState {
  version:1; seed:number; variant:Fault; phase:Phase; lights:boolean; repaired:boolean;
  tool:boolean; mode:MeterMode; red:Point|null; black:Point|null; next:'red'|'black';
  readings:Measurement[]; guess:Fault|null; hints:number;
  xp:number; cash:number; message:string;
}
export const POINTS:Record<Point,string> = {
  batteryPlus:'АКБ +', batteryMinus:'АКБ −', lampPlus:'Питание правой фары', lampMinus:'Масса правой фары'
};
export const CASES = {
  ground: { id:'L1-001', name:'Контакт массы', voltageDrop:3.2 },
  supply: { id:'L1-002', name:'Питающий контакт', voltageDrop:3.2 }
} as const;
export type Action =
 | {type:'start';seed:number} | {type:'toggleLights'} | {type:'takeTool'}
 | {type:'returnTool'} | {type:'mode';mode:MeterMode} | {type:'probe';point:Point}
 | {type:'clearProbes'} | {type:'measure'} | {type:'diagnose';fault:Fault}
 | {type:'repair';fault:Fault} | {type:'finish'} | {type:'hint'} | {type:'reset';seed:number} | {type:'nextOrder'};

const note = (s:GameState,message:string):GameState => ({...s,message});
export function initialState(seed=0):GameState {
  return {version:1,seed,variant:Math.abs(seed)%2===0?'ground':'supply',phase:'intro',
    lights:false,repaired:false,tool:false,mode:'off',red:null,black:null,next:'red',
    readings:[],guess:null,hints:0,xp:0,cash:0,message:'Первый день на СТО. Познакомься с мастером.'};
}
export function voltages(s:Pick<GameState,'variant'|'lights'|'repaired'>):Record<Point,number> {
  // Idealized source: 12.4 V. High series resistance drops 3.2 V only with lamp load.
  const drop = s.lights && !s.repaired ? CASES[s.variant].voltageDrop : 0;
  return {batteryPlus:12.4,batteryMinus:0,
    lampPlus:12.4-(s.variant==='supply'?drop:0),lampMinus:s.variant==='ground'?drop:0};
}
export function voltage(s:Pick<GameState,'variant'|'lights'|'repaired'>,red:Point,black:Point):number {
  const v=voltages(s); return Math.round((v[red]-v[black])*100)/100;
}
export function lampVoltage(s:GameState):number { return Math.abs(voltage(s,'lampPlus','lampMinus')); }
const pair = (m:Measurement,a:Point,b:Point) => (m.red===a&&m.black===b)||(m.red===b&&m.black===a);
export function hasProof(s:GameState,fault:Fault):boolean {
  const target:Point[] = fault==='ground'?['lampMinus','batteryMinus']:['batteryPlus','lampPlus'];
  return s.readings.some(m=>m.lights&&!m.afterRepair&&pair(m,target[0],target[1])&&Math.abs(m.value)>=2.5);
}
export function hasRetest(s:GameState):boolean {
  return s.readings.some(m=>m.afterRepair&&m.lights&&pair(m,'lampPlus','lampMinus')&&Math.abs(m.value)>=12.3);
}
export function reduce(s:GameState,a:Action):GameState {
  if(a.type==='reset') return initialState(a.seed);
  if(a.type==='nextOrder') return s.phase==='done'?{...initialState(s.seed+1),xp:s.xp,cash:s.cash}:s;
  if(a.type==='start') {
    if(s.phase!=='intro') return s;
    return {...initialState(a.seed),xp:s.xp,cash:s.cash,phase:'diagnose',message:'Клиент: правая фара тусклее левой. Лампу уже меняли. Найди причину, не меняй исправные детали.'};
  }
  if(s.phase==='intro') return note(s,'Сначала поговори с мастером и прими заказ.');
  if(s.phase==='done') return note(s,'Заказ закрыт. Можно начать следующий вариант.');
  switch(a.type) {
    case 'toggleLights': return {...s,lights:!s.lights,message:!s.lights?'Фары включены. Сравни яркость.':'Фары выключены. Для ремонта цепь должна быть обесточена.'};
    case 'takeTool': return {...s,tool:true,mode:'V',message:'Мультиметр взят. Режим V⎓. Выбери красную и чёрную точки.'};
    case 'returnTool': return {...s,tool:false,mode:'off',red:null,black:null,next:'red',message:'Прибор возвращён.'};
    case 'mode': return s.tool?{...s,mode:a.mode,message:a.mode==='V'?'Измерение постоянного напряжения.':'Прибор выключен.'}:note(s,'Возьми мультиметр.');
    case 'probe': {
      if(!s.tool||s.mode!=='V') return note(s,'Возьми мультиметр и выбери V⎓.');
      return s.next==='red'?{...s,red:a.point,next:'black',message:'Красный щуп: '+POINTS[a.point]+'. Теперь чёрный.'}:
        {...s,black:a.point,next:'red',message:'Чёрный щуп: '+POINTS[a.point]+'. Сними показание.'};
    }
    case 'clearProbes': return {...s,red:null,black:null,next:'red',message:'Щупы сняты.'};
    case 'measure': {
      if(!s.tool||s.mode!=='V'||!s.red||!s.black)return note(s,'Нужен прибор V⎓ и две точки.');
      const value=voltage(s,s.red,s.black);
      const m:Measurement={red:s.red,black:s.black,value,lights:s.lights,afterRepair:s.repaired};
      return {...s,readings:[...s.readings,m].slice(-80),message:'Записано: '+value.toFixed(2)+' В.'};
    }
    case 'diagnose':
      if(s.phase!=='diagnose') return note(s,'Диагноз уже принят либо заказ не готов.');
      if(!hasProof(s,a.fault)) return note(s,'Нет достаточного доказательства этой причины. Измерь падение под нагрузкой.');
      if(a.fault!==s.variant) return note(s,'Данные не подтверждают эту гипотезу.');
      return {...s,phase:'repair',guess:a.fault,message:'Мастер согласовал учебный ремонт. Выключи свет, сними щупы, восстанови найденный контакт.'};
    case 'repair':
      if(s.phase!=='repair'||s.guess!==a.fault) return note(s,'Сначала докажи причину и согласуй ремонт.');
      if(s.lights||s.red||s.black) return note(s,'Выключи фары и сними оба щупа перед учебным ремонтом.');
      return {...s,repaired:true,phase:'retest',message:'Контакт восстановлен. Включи свет, измерь напряжение непосредственно на фаре, сравни с исправной.'};
    case 'finish':
      if(s.phase!=='retest'||!hasRetest(s)||!s.lights) return note(s,'Нужен повторный тест под нагрузкой после ремонта.');
      return {...s,phase:'done',xp:s.xp+100,cash:s.cash+1500,message:'Заказ закрыт: причина доказана, контакт восстановлен, повторная проверка выполнена. +100 XP · 1500 ₽ (игровые).'};
    case 'hint':
      return {...s,hints:s.hints+1,message:s.phase==='diagnose'?(s.hints%2===0?'Мастер: сравни падение напряжения в питающем и обратном участках при включённой фаре.':'Мастер: измеряй между концами проверяемого участка. Напряжение на нагрузке не показывает, в какой ветви потеря.') : s.phase==='repair'?'Мастер: безопасное состояние, затем восстанови только согласованный контакт.':'Мастер: повтори измерение на самой фаре в тех же условиях.'};
    default: return s;
  }
}
export function loadSave(raw:string|null):GameState|null {
  if(!raw)return null;
  try {
    const d=JSON.parse(raw) as Partial<GameState>;
    const isPoint=(x:unknown):x is Point=>typeof x==='string'&&Object.hasOwn(POINTS,x);
    if(d.version!==1||!Number.isSafeInteger(d.seed)||!['ground','supply'].includes(d.variant||'')||
      !['intro','diagnose','repair','retest','done'].includes(d.phase||'')||
      typeof d.repaired!=='boolean'||typeof d.lights!=='boolean'||typeof d.tool!=='boolean'||
      !['V','off'].includes(d.mode||'')||!['red','black'].includes(d.next||'')||
      (d.red!==null&&!isPoint(d.red))||(d.black!==null&&!isPoint(d.black))||
      (d.guess!==null&&!['ground','supply'].includes(d.guess||''))||
      !Array.isArray(d.readings)||d.readings.length>80||!d.readings.every(m=>m&&isPoint(m.red)&&isPoint(m.black)&&Number.isFinite(m.value)&&typeof m.lights==='boolean'&&typeof m.afterRepair==='boolean')||
      !Number.isFinite(d.xp)||!Number.isFinite(d.cash)||!Number.isFinite(d.hints)||typeof d.message!=='string')return null;
    return d as GameState;
  }catch{return null}
}
