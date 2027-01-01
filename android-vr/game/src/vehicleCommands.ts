import {isDualVvtCase} from './vvtWork';
import {CHARGE_LABELS,type ChargeMode} from './chargeModel';
import {driveProfile} from './driveWork';
import {headlampLoadControl,physicalChargeWorkflow,physicalStarterWorkflow,physicalIgnitionWorkflow,physicalBodyWorkflow,physicalInjectorWorkflow,physicalKeWorkflow,physicalCkpWorkflow,physicalGdiWorkflow,physicalReadyWorkflow,physicalDriveWorkflow,physicalFanWorkflow,physicalIdleWorkflow,physicalVvtWorkflow,physicalMappedWorkflow,physicalIgnitionUpgradeWorkflow,physicalGeneratorUpgradeWorkflow,physicalRelayUpgradeWorkflow,physicalSignalWorkflow,physicalMixtureWorkflow,physicalSensorWorkflow,physicalNtcWorkflow,physicalSleepWorkflow} from './orderWorkflow';
import {ckpStatus,isArchivePulseCase} from './ckpWork';
import {ignitionOpen} from './ignitionWork';
import {injectorOpen} from './injectorWork';
import type {GameState,Action} from './model';

type CommandAction=Extract<Action,{type:'toggleLights'|'chargeMode'|'ignitionCrank'|'injectorCrank'|'keCrank'|'ckpCrank'|'mappedCrank'|'ignitionUpgradeCrank'|'bodyCommand'|'upgradeLight'|'sensorMode'|'sensorRecord'|'ntcTemp'|'ntcSnapshot'|'bodyPosition'|'sleepWait'|'sleepWake'|'sleepRecord'|'trimMode'|'readyWork'|'driveWork'|'fanWork'|'idleWork'|'vvtWork'|'gdiWork'}>;
export type VehicleCommand={id:string;label:string;short:string;pressed:boolean;disabled:boolean;action:CommandAction};
const chargeShort:Record<ChargeMode,string>={off:'Стоп',idle:'Холостой',load:'Нагрузка'};

/** The same command data drives the visible HUD and the isolated local close-up. */
export function chargeCommands(s:GameState):VehicleCommand[]{
 return (Object.keys(CHARGE_LABELS) as ChargeMode[]).map(mode=>({id:'charge-'+mode,label:CHARGE_LABELS[mode],short:chargeShort[mode],pressed:mode===(s.chargeMode||'off'),disabled:!!s.isolated||(s.phase==='repair'&&mode!=='off')||(physicalGeneratorUpgradeWorkflow(s)&&(!s.generatorUpgradeWork||s.generatorUpgradeWork.open)),action:{type:'chargeMode',mode}}));
}
export function starterCommand(s:GameState):VehicleCommand{
 return {id:'starter',label:s.lights?'Остановить пуск':'Включить пусковую нагрузку',short:s.lights?'Стоп':'Пуск',pressed:s.lights,disabled:!!s.isolated,action:{type:'toggleLights'}};
}
type EngineCrankAction=Extract<CommandAction,{type:'ignitionCrank'|'injectorCrank'|'keCrank'|'ckpCrank'|'mappedCrank'|'ignitionUpgradeCrank'|'toggleLights'}>;
function engineCommand(s:GameState,id:string,action:EngineCrankAction,unassembled:boolean):VehicleCommand{
 return {id,label:s.lights?'Остановить двигатель':'Запустить двигатель',short:s.lights?'Стоп':'Пуск',pressed:s.lights,disabled:!!s.isolated||unassembled,action};
}
export function ignitionCommand(s:GameState):VehicleCommand{
 return engineCommand(s,'ignition',{type:'ignitionCrank'},!s.ignitionWork||ignitionOpen(s.ignitionWork));
}
export function ckpCommand(s:GameState):VehicleCommand{return {...engineCommand(s,'ckp',{type:'ckpCrank'},!s.ckpWork||!!s.ckpWork.removed),...(isArchivePulseCase(s.variant)?{short:s.lights?'Стоп':'Архив'}:{}),label:isArchivePulseCase(s.variant)?(s.lights?'Остановить архив':'Запустить архив сигналов'):ckpStatus(s)==='cranking'?'Остановить прокрутку':s.lights?'Остановить двигатель':'Запустить двигатель'};}
export function mappedCommand(s:GameState):VehicleCommand{return engineCommand(s,'mapped',{type:'mappedCrank'},!s.mappedWork||!!s.mappedWork.removed);}
export function keCommand(s:GameState):VehicleCommand{return engineCommand(s,'ke',{type:'keCrank'},!s.keWork||!!s.keWork.removed);}
export function injectorCommand(s:GameState):VehicleCommand{
 return engineCommand(s,'injector',{type:'injectorCrank'},!s.injectorWork||injectorOpen(s.injectorWork));
}
export function ignitionUpgradeCommand(s:GameState):VehicleCommand{
 return engineCommand(s,'ignupgrade',{type:'ignitionUpgradeCrank'},!s.ignitionUpgradeWork||s.ignitionUpgradeWork.open);
}
export function relayUpgradeCommand(s:GameState):VehicleCommand{
 return {id:'relay-upgrade',label:s.lights?'Выключить фары':'Включить фары',short:'Фары',pressed:s.lights,disabled:!!s.isolated||!s.relayUpgradeWork||s.relayUpgradeWork.open,action:{type:'upgradeLight'}};
}
export function signalCommand(s:GameState):VehicleCommand{
 return engineCommand(s,'signal',{type:'toggleLights'},!!s.signalWork?.removed);
}
export function mixtureCommand(s:GameState):VehicleCommand{
 return engineCommand(s,'mixture',{type:'toggleLights'},!!s.mixtureWork?.removed);
}
export function sensorCommands(s:GameState):VehicleCommand[]{
 const mode=s.sensorMode||'A',open=!!s.sensorWork?.disconnected;
 return [{id:'sensor-command',label:s.lights?'Остановить датчики':'Включить датчики',short:'Датчики',pressed:s.lights,disabled:!!s.isolated||open,action:{type:'toggleLights'}},{id:'sensor-position',label:'Положение '+(mode==='A'?'B':'A'),short:'Положение '+mode,pressed:mode==='B',disabled:open,action:{type:'sensorMode',mode:mode==='A'?'B':'A'}},{id:'sensor-record',label:'Записать входы сканера A/B',short:'Зап. A/B',pressed:false,disabled:!!s.isolated||!s.lights||open,action:{type:'sensorRecord',kind:'scan'}}];
}
export function ntcCommands(s:GameState):VehicleCommand[]{
 const temp=s.ntcTemp||20;
 return [
  {id:'ntc-command',label:s.lights?'Выключить цепь ECT':'Включить цепь ECT',short:'ECT',pressed:s.lights,disabled:!!s.isolated||!!s.ntcUnplugged||!!s.ntcWork?.removed,action:{type:'toggleLights'}},
  {id:'ntc-temperature',label:temp===20?'Прогреть модель до 80 °C':'Охладить модель до 20 °C',short:temp+' °C',pressed:temp===80,disabled:s.phase==='repair',action:{type:'ntcTemp',temp:temp===20?80:20}},
  {id:'ntc-record',label:'Записать термометр и доступное показание ECT',short:'Зап. ECT',pressed:false,disabled:s.phase==='repair',action:{type:'ntcSnapshot'}}
 ];
}
export function bodyCommand(s:GameState):VehicleCommand{
 return {id:'body',label:s.lights?'Остановить привод':'Подать команду приводу',short:s.lights?'Стоп':'Стекло',pressed:s.lights,disabled:!!s.isolated||(s.phase==='repair'&&!s.lights),action:{type:'bodyCommand'}};
}
export function vehicleCommands(s:GameState):VehicleCommand[]{
 if(headlampLoadControl(s))return [{id:'load-switch',label:s.lights?'Выключить нагрузку фар':'Включить нагрузку фар',short:'Нагрузка',pressed:s.lights,disabled:!!s.isolated,action:{type:'toggleLights'}}];
 if(['diagnose','repair','retest'].includes(s.phase)){
  if(physicalChargeWorkflow(s)||physicalGeneratorUpgradeWorkflow(s))return chargeCommands(s);
  if(physicalStarterWorkflow(s))return [starterCommand(s)];
  if(physicalIgnitionWorkflow(s))return [ignitionCommand(s)];
  if(physicalInjectorWorkflow(s))return [injectorCommand(s)];
  if(physicalKeWorkflow(s))return [keCommand(s)];
  if(physicalCkpWorkflow(s))return [ckpCommand(s)];
  if(physicalGdiWorkflow(s))return (['off','idle','load'] as const).map(mode=>({id:'gdi-'+mode,label:mode==='off'?'Остановить двигатель':mode==='idle'?'Холостой ход':'Рабочая нагрузка',short:mode==='off'?'Стоп':mode==='idle'?'ХХ':'Нагрузка',pressed:s.gdiWork?.mode===mode,disabled:!!s.isolated||!!s.gdiWork?.unplugged||!!s.gdiWork?.removed,action:{type:'gdiWork',action:{type:'mode',mode}}}));
  if(physicalReadyWorkflow(s))return (['off','brake','power'] as const).map(mode=>({id:'ready-'+mode,label:mode==='off'?'Снять запрос':mode==='brake'?'Педаль в архиве':'Запрос POWER в архиве',short:mode==='off'?'Стоп':mode==='brake'?'Тормоз':'POWER',pressed:s.readyWork?.mode===mode,disabled:!!s.isolated||!!s.readyWork?.unplugged||!!s.readyWork?.removed,action:{type:'readyWork',action:{type:'mode',mode}}}));
  if(physicalDriveWorkflow(s))return ([{mode:'off' as const,label:'Остановить стенд',short:'Стоп'},...driveProfile(s.variant).modes]).map(({mode,label,short})=>({id:'drive-'+mode,label,short,pressed:s.driveWork?.mode===mode,disabled:!!s.isolated||!!s.driveWork?.unplugged||!!s.driveWork?.removed,action:{type:'driveWork',action:{type:'mode',mode}}}));
  if(physicalFanWorkflow(s))return (['off','low','high'] as const).map(mode=>({id:'fan-'+mode,label:mode==='off'?'Вентилятор: стоп':mode==='low'?'Запрос первой скорости':'Запрос второй скорости',short:mode==='off'?'Стоп':mode==='low'?'I':'II',pressed:s.fanWork?.mode===mode,disabled:!!s.isolated||!!s.fanWork?.unplugged||!!s.fanWork?.removed,action:{type:'fanWork',action:{type:'mode',mode}}}));
  if(physicalIdleWorkflow(s))return (['off','idle','throttle'] as const).map(mode=>({id:'idle-'+mode,label:mode==='off'?'Остановить двигатель':mode==='idle'?'Отпустить педаль':'Нажать педаль',short:mode==='off'?'Стоп':mode==='idle'?'ХХ':'Педаль',pressed:s.idleWork?.mode===mode,disabled:!!s.isolated||!!s.idleWork?.unplugged||!!s.idleWork?.removed,action:{type:'idleWork',action:{type:'mode',mode}}}));
  if(physicalVvtWorkflow(s))return (['off','idle','load'] as const).map(mode=>({id:'vvt-'+mode,label:isDualVvtCase(s.variant)?(mode==='off'?'Остановить архив':mode==='idle'?'Архив · холостой ход':'Архив · рабочая нагрузка'):(mode==='off'?'Остановить двигатель':mode==='idle'?'Холостой ход':'Рабочая нагрузка VVT'),short:mode==='off'?'Стоп':mode==='idle'?'ХХ':'Нагрузка',pressed:s.vvtWork?.mode===mode,disabled:!!s.isolated||!!s.vvtWork?.unplugged||!!s.vvtWork?.removed,action:{type:'vvtWork',action:{type:'mode',mode}}}));
  if(physicalMappedWorkflow(s))return [mappedCommand(s)];
  if(physicalIgnitionUpgradeWorkflow(s))return [ignitionUpgradeCommand(s)];
  if(physicalRelayUpgradeWorkflow(s))return [relayUpgradeCommand(s)];
  if(physicalSignalWorkflow(s))return [signalCommand(s)];
  if(physicalSensorWorkflow(s))return sensorCommands(s);
  if(physicalSleepWorkflow(s))return [
   {id:'sleep-wake',label:'Пробудить сеть',short:'Разбудить',pressed:(s.sleepMinutes||0)===0,disabled:!!s.isolated||!!s.sleepWork?.disconnected,action:{type:'sleepWake'}},
   {id:'sleep-wait',label:'Подождать 20 минут',short:'+20 мин',pressed:false,disabled:!!s.isolated||!!s.sleepWork?.disconnected||(s.sleepMinutes||0)>=60,action:{type:'sleepWait'}},
   {id:'sleep-record',label:'Записать статус сети',short:'Зап. сеть',pressed:false,disabled:!!s.isolated||!!s.sleepWork?.disconnected,action:{type:'sleepRecord',kind:'status'}}
  ];
  if(physicalNtcWorkflow(s))return ntcCommands(s);
  if(physicalMixtureWorkflow(s)){
   const mode=s.trim?.mode||'warmup',next=mode==='warmup'?'idle':mode==='idle'?'load':'warmup';
   return [mixtureCommand(s),{id:'mixture-mode',label:'Следующий режим: '+(next==='idle'?'ХХ':next==='load'?'нагрузка':'прогрев'),short:mode==='warmup'?'Прогрев':mode==='idle'?'ХХ':'Нагрузка',pressed:mode==='load',disabled:s.phase==='repair',action:{type:'trimMode',mode:next}}];
  }
  if(physicalBodyWorkflow(s))return [bodyCommand(s),{id:'body-position',label:s.doorPosition==='B'?'Закрыть дверь (A)':'Открыть дверь (B)',short:'Дверь '+(s.doorPosition||'A'),pressed:s.doorPosition==='B',disabled:s.phase==='repair'&&!(s.isolated&&['unplugged','retained'].includes(s.doorWork?.connector.stage||'')),action:{type:'bodyPosition',position:s.doorPosition==='B'?'A':'B'}}];
 }
 return [];
}
