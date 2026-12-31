// Instrument connections on isolated fictional benches; nothing here is a real vehicle pinout.
export type LabMeterMode='off'|'V'|'ac'|'ohm'|'clamp';
export type LabMeterState={mode:LabMeterMode;red:string|null;black:string|null;wire:string|null;next:'red'|'black'};
export type LabMeterAction={type:'mode';mode:LabMeterMode}|{type:'probe';point:string}|{type:'clamp';wire:string}|{type:'clear'};
export type LabFixture={points:Record<string,number>;wires?:Record<string,number>;acVoltage?:readonly {pair:readonly [string,string];value:number}[];resistance?:{pair:readonly [string,string];value:number|null;isolated:boolean}};
export type LabReading={value:number;unit:'В'|'А'|'Ом'};
export const labMeterInitial=():LabMeterState=>({mode:'off',red:null,black:null,wire:null,next:'red'});
export const labProbeMode=(mode:LabMeterMode)=>mode==='V'||mode==='ac'||mode==='ohm';
export function labMeterReduce(s:LabMeterState,a:LabMeterAction):LabMeterState{
 switch(a.type){
  case 'mode':return {...labMeterInitial(),mode:a.mode};
  case 'clear':return {...labMeterInitial(),mode:s.mode};
  case 'probe':if(!labProbeMode(s.mode))return s;return s.next==='red'?{...s,red:a.point,next:'black'}:{...s,black:a.point,next:'red'};
  case 'clamp':return s.mode==='clamp'?{...s,wire:a.wire}:s;
 }
}
export const labPair=(s:LabMeterState,a:string,b:string)=>s.red===a&&s.black===b||s.red===b&&s.black===a;
export const labOpenCircuit=(s:LabMeterState,f:LabFixture)=>s.mode==='ohm'&&!!f.resistance&&f.resistance.isolated&&f.resistance.value===null&&labPair(s,...f.resistance.pair);
export const labCanonical=(s:LabMeterState,a:string,value:number)=>s.red===a?value:-value;
export function labRead(s:LabMeterState,f:LabFixture):LabReading|null{
 if(s.mode==='off')return null;
 if(s.mode==='clamp')return s.wire!==null&&f.wires&&Object.hasOwn(f.wires,s.wire)?{value:f.wires[s.wire],unit:'А'}:null;
 if(!s.red||!s.black||!Object.hasOwn(f.points,s.red)||!Object.hasOwn(f.points,s.black))return null;
 if(s.mode==='ac'){
  const r=f.acVoltage?.find(r=>labPair(s,...r.pair));
  return r?{value:r.value,unit:'В'}:null;
 }
 if(s.mode==='ohm'){
  const r=f.resistance;
  return r&&r.isolated&&r.value!==null&&labPair(s,...r.pair)?{value:r.value,unit:'Ом'}:null;
 }
 return {value:f.points[s.red]-f.points[s.black],unit:'В'};
}
export const labValueText=(r:LabReading)=>Number((Math.abs(r.value)<0.00001?0:r.value).toFixed(5)).toFixed(2)+' '+r.unit;
export function labInstruction(s:LabMeterState,f:LabFixture):string{
 if(s.mode==='off')return 'Выбери режим прибора.';
 if(s.mode==='clamp')return 'Охвати один проводник. Вокруг прямого и обратного одновременно поля компенсируются.';
 if(s.mode==='ac'&&s.red&&s.black&&!labRead(s,f))return 'На этой паре точек переменная составляющая не смоделирована.';
 if(s.mode==='ohm'&&(!f.resistance||!f.resistance.isolated))return 'Сопротивление не измеряется на включённом или неизолированном участке. Отключи учебное питание.';
 if(s.mode==='ohm'&&s.red&&s.black&&!labRead(s,f)&&!labOpenCircuit(s,f))return 'Для этого изолированного опыта доступны только выводы учебной ветви.';
 return 'Следующая точка: '+(s.next==='red'?'красный щуп':'чёрный щуп')+'. Нажми клемму на схеме или кнопку точки.';
}
