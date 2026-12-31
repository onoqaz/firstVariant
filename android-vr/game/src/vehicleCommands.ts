import {CHARGE_LABELS,type ChargeMode} from './chargeModel';
import {headlampLoadControl,physicalChargeWorkflow} from './orderWorkflow';
import type {GameState,Action} from './model';

type CommandAction=Extract<Action,{type:'toggleLights'|'chargeMode'}>;
export type VehicleCommand={id:string;label:string;short:string;pressed:boolean;disabled:boolean;action:CommandAction};
const chargeShort:Record<ChargeMode,string>={off:'Стоп',idle:'Холостой',load:'Нагрузка'};

/** The same command data drives the visible HUD and the isolated local close-up. */
export function chargeCommands(s:GameState):VehicleCommand[]{
 return (Object.keys(CHARGE_LABELS) as ChargeMode[]).map(mode=>({id:'charge-'+mode,label:CHARGE_LABELS[mode],short:chargeShort[mode],pressed:mode===(s.chargeMode||'off'),disabled:!!s.isolated||(s.phase==='repair'&&mode!=='off'),action:{type:'chargeMode',mode}}));
}
export function vehicleCommands(s:GameState):VehicleCommand[]{
 if(headlampLoadControl(s))return [{id:'load-switch',label:s.lights?'Выключить нагрузку фар':'Включить нагрузку фар',short:'Нагрузка',pressed:s.lights,disabled:!!s.isolated,action:{type:'toggleLights'}}];
 if(physicalChargeWorkflow(s)&&['diagnose','repair','retest'].includes(s.phase))return chargeCommands(s);
 return [];
}
