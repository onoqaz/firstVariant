import {CHARGE_LABELS,type ChargeMode} from './chargeModel';
import {headlampLoadControl,physicalChargeWorkflow,physicalStarterWorkflow,physicalIgnitionWorkflow,physicalBodyWorkflow} from './orderWorkflow';
import {ignitionOpen} from './ignitionWork';
import type {GameState,Action} from './model';

type CommandAction=Extract<Action,{type:'toggleLights'|'chargeMode'|'ignitionCrank'|'bodyCommand'}>;
export type VehicleCommand={id:string;label:string;short:string;pressed:boolean;disabled:boolean;action:CommandAction};
const chargeShort:Record<ChargeMode,string>={off:'Стоп',idle:'Холостой',load:'Нагрузка'};

/** The same command data drives the visible HUD and the isolated local close-up. */
export function chargeCommands(s:GameState):VehicleCommand[]{
 return (Object.keys(CHARGE_LABELS) as ChargeMode[]).map(mode=>({id:'charge-'+mode,label:CHARGE_LABELS[mode],short:chargeShort[mode],pressed:mode===(s.chargeMode||'off'),disabled:!!s.isolated||(s.phase==='repair'&&mode!=='off'),action:{type:'chargeMode',mode}}));
}
export function starterCommand(s:GameState):VehicleCommand{
 return {id:'starter',label:s.lights?'Остановить пуск':'Включить пусковую нагрузку',short:s.lights?'Стоп':'Пуск',pressed:s.lights,disabled:!!s.isolated,action:{type:'toggleLights'}};
}
export function ignitionCommand(s:GameState):VehicleCommand{
 return {id:'ignition',label:s.lights?'Остановить двигатель':'Запустить двигатель',short:s.lights?'Стоп':'Пуск',pressed:s.lights,disabled:!!s.isolated||!s.ignitionWork||ignitionOpen(s.ignitionWork),action:{type:'ignitionCrank'}};
}
export function bodyCommand(s:GameState):VehicleCommand{
 return {id:'body',label:s.lights?'Остановить привод':'Подать команду приводу',short:s.lights?'Стоп':'Стекло',pressed:s.lights,disabled:!!s.isolated||(s.phase==='repair'&&!s.lights),action:{type:'bodyCommand'}};
}
export function vehicleCommands(s:GameState):VehicleCommand[]{
 if(headlampLoadControl(s))return [{id:'load-switch',label:s.lights?'Выключить нагрузку фар':'Включить нагрузку фар',short:'Нагрузка',pressed:s.lights,disabled:!!s.isolated,action:{type:'toggleLights'}}];
 if(['diagnose','repair','retest'].includes(s.phase)){
  if(physicalChargeWorkflow(s))return chargeCommands(s);
  if(physicalStarterWorkflow(s))return [starterCommand(s)];
  if(physicalIgnitionWorkflow(s))return [ignitionCommand(s)];
  if(physicalBodyWorkflow(s))return [bodyCommand(s)];
 }
 return [];
}
