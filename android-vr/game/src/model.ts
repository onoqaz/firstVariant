import {PURCHASE_JOBS,purchaseInitial,purchaseReduce,validPurchase,type PurchaseCareer,type PurchaseAction} from './purchaseCareer';
import {COMPAT_JOBS,compatInitial,compatReduce,compatReward,validCompat,type CompatCareer,type CompatAction} from './compatCareer';
import {sensorFixture,sensorProof,validSensorRecord,type SensorRecord,type SensorMode} from './sensorModel';
import {bodyFixture,bodyProof,bodyRetest,bodyLatest,bodyMissingText,bodyDiagnosisFeedback,type BodyRecord,type DoorPosition} from './bodyModel';
import {chargeFixture,chargeProof,chargeRetest,chargeLatest,chargeMissingText,chargeDiagnosisFeedback,type ChargeMode,type ChargeRecord} from './chargeModel';
import {SLEEP_BRANCHES,sleepValue,sleepProof,sleepRetest,type SleepRecord,type SleepBranch} from './sleepModel';
import {COURSE_LAB_IDS,type CourseLabId} from './courseCoverage';
import {cafeInitial,cafeReduce,validCafe,CAFE_REWARD,type CafeAction,type CafeState} from './cafeQuest';
import {careerInitial,careerReduce,careerReward,validCareer,type CareerAction,type CareerState} from './tuningCareer';
import {LAB_IDS,SMOKE_ZONES,mixtureScan,mixtureSmoke,mixtureFuel,mixtureProof,mixtureRetest,signalSummary,signalProof,signalRetest,type SignalRecord,type LabId,type MixtureRecord,type MixtureRegime,type SmokeZone} from './advancedModel';
// Pure, deterministic teaching model. All voltages refer to this fictional 12 V circuit.
export type Fault = 'ground' | 'supply' | 'fuse' | 'wire' | 'battery' | 'starterSupply' | 'starterGround' | 'relay' | 'relayControl' | 'intakeLeak' | 'fuelSupply' | 'signalDropout' | 'cylinderWeak' | 'sleepLeak' | 'awakeModule' | 'chargeControl' | 'chargeRipple' | 'doorHarness' | 'windowJam' | 'sensorSignal' | 'sharedReference';
export type Point = 'batteryPlus' | 'batteryMinus' | 'lampPlus' | 'lampMinus' | 'fuseIn' | 'fuseOut' | 'starterPlus' | 'starterMinus' | 'relayIn' | 'relayOut' | 'relayCoil';
export type MeterMode = 'V' | 'off';
export type Phase = 'intro' | 'diagnose' | 'repair' | 'retest' | 'done';
export interface Measurement { red:Point; black:Point; value:number; lights:boolean; afterRepair:boolean }
export interface OrderRecord{seed:number;caseId:string;fault:Fault;hints:number;measurements:Measurement[];mixture?:MixtureRecord[];signal?:SignalRecord[];sleep?:SleepRecord[];charge?:ChargeRecord[];body?:BodyRecord[];sensor?:SensorRecord[]}
export type NpcId='master'|'reception'|'mechanic'|'client'|'shopkeeper'|'arkady'|'tamara'|'lena'|'pavel'|'buyer'|'seller';
export const NPC_IDS:NpcId[]=['master','reception','mechanic','client','shopkeeper','arkady','tamara','lena','pavel','buyer','seller'];
export interface GameState {
  version:1; seed:number; variant:Fault; phase:Phase; lights:boolean; repaired:boolean;
  isolated?:boolean; tool:boolean; mode:MeterMode; red:Point|null; black:Point|null; next:'red'|'black';
  readings:Measurement[]; guess:Fault|null; hints:number;
  xp:number; cash:number; message:string; completed?:number[]; saveRevision?:number; recoveredIntro?:boolean;
  knownNPCs?:NpcId[]; history?:OrderRecord[]; practice?:boolean; tuningCareer?:CareerState; compatCareer?:CompatCareer; purchaseCareer?:PurchaseCareer; cafeQuest?:CafeState; courseBadges?:CourseLabId[]; advancedBadges?:LabId[]; mixture?:MixtureRecord[]; signal?:SignalRecord[]; sleep?:SleepRecord[]; sleepMinutes?:number; charge?:ChargeRecord[]; chargeMode?:ChargeMode; body?:BodyRecord[]; doorPosition?:DoorPosition; sensor?:SensorRecord[]; sensorMode?:SensorMode;
  shopKnown?:boolean; ownedLamp?:boolean; lastLamp?:{voltage:number;relative:number;condition:'off'|'dim'|'bright';mainLoad:boolean};
}
export const POINTS:Record<Point,string> = {
  batteryPlus:'АКБ +', batteryMinus:'АКБ −', lampPlus:'Питание правой фары', lampMinus:'Масса правой фары', fuseIn:'Вход предохранителя F1', fuseOut:'Выход предохранителя F1', starterPlus:'Плюс стартера (учебный)', starterMinus:'Масса двигателя (учебная)',relayIn:'Вход контакта реле K1',relayOut:'Выход контакта реле K1',relayCoil:'Управляющий вход катушки K1'
};
export const CASES = {
  ground: { id:'L1-001', name:'Контакт массы', voltageDrop:3.2 },
  supply: { id:'L1-002', name:'Питающий контакт', voltageDrop:3.2 },
  fuse: { id:'L1-004', name:'Цепь предохранителя F1 разомкнута', voltageDrop:12.4 },
  wire: { id:'L1-003', name:'Обрыв после F1', voltageDrop:12.4 },
  battery:{id:'L1-010',name:'Недозаряд учебной АКБ'},starterSupply:{id:'L1-012',name:'Потери по плюсу стартера'},starterGround:{id:'L1-013',name:'Потери по массе двигателя'},relay:{id:'L1-018A',name:'Разрыв силового контакта K1'},relayControl:{id:'L1-018B',name:'Отсутствует команда катушки K1'},intakeLeak:{id:'L2-017',name:'Неучтённый воздух во впуске'},fuelSupply:{id:'L2-018',name:'Недостаточная учебная подача топлива'},signalDropout:{id:'L2-026',name:'Непостоянный контакт сигнальной цепи'},cylinderWeak:{id:'L2-030',name:'Отклонение условного цилиндра'},sleepLeak:{id:'L1-015A',name:'Паразитная нагрузка в условном спящем авто'},awakeModule:{id:'L1-015B',name:'Учебный аудиомодуль не засыпает'},chargeControl:{id:'L1-014A',name:'Недостаточное постоянное напряжение зарядки'},chargeRipple:{id:'L1-014B',name:'Избыточные условные пульсации выпрямителя'},doorHarness:{id:'L1-023',name:'Непостоянный контакт жгута двери'},windowJam:{id:'L1-022B',name:'Механическое препятствие направляющей'},sensorSignal:{id:'L2-004',name:'Локальная потеря сигнала A'},sharedReference:{id:'L2-005',name:'Потеря общей опоры'}
} as const;
export const FAULTS:Fault[]=['ground','supply','fuse','wire','battery','starterSupply','starterGround','relay','relayControl','intakeLeak','fuelSupply','signalDropout','cylinderWeak','sleepLeak','awakeModule','chargeControl','chargeRipple','doorHarness','windowJam','sensorSignal','sharedReference'];
// Seed IDs remain stable across builds. Campaign order is a separate recommendation.
export const CAMPAIGN_ORDER=[0,4,17,13,2,15,7,1,5,18,14,3,16,8,6,9,11,10,12,19,20] as const;
export function completedSeeds(s:GameState):number[]{
 const old=s.completed??Array.from({length:Math.min(FAULTS.length,Math.max(0,s.seed+(s.phase==='done'?1:0)))},(_,i)=>i);
 return [...new Set([...old,...(s.history||[]).map(h=>h.seed),...(s.phase==='done'&&!s.practice?[s.seed]:[])])].filter(i=>Number.isInteger(i)&&i>=0&&i<FAULTS.length);
}
export function availableOrders(s:GameState):number[]{const done=new Set(completedSeeds(s));return CAMPAIGN_ORDER.filter(i=>!done.has(i));}
export const isOpenCase=(fault:Fault)=>fault==='fuse'||fault==='wire';
export const isStarterCase=(fault:Fault):fault is 'battery'|'starterSupply'|'starterGround'=>fault==='battery'||fault==='starterSupply'||fault==='starterGround';
export const isRelayCase=(fault:Fault):fault is 'relay'|'relayControl'=>fault==='relay'||fault==='relayControl';
export const isMixtureCase=(fault:Fault):fault is 'intakeLeak'|'fuelSupply'=>fault==='intakeLeak'||fault==='fuelSupply';
export const isSignalCase=(fault:Fault):fault is 'signalDropout'|'cylinderWeak'=>fault==='signalDropout'||fault==='cylinderWeak';
export const isSleepCase=(fault:Fault):fault is 'sleepLeak'|'awakeModule'=>fault==='sleepLeak'||fault==='awakeModule';
export const isChargeCase=(fault:Fault):fault is 'chargeControl'|'chargeRipple'=>fault==='chargeControl'||fault==='chargeRipple';
export const isBodyCase=(fault:Fault):fault is 'doorHarness'|'windowJam'=>fault==='doorHarness'||fault==='windowJam';
export const isSensorCase=(fault:Fault):fault is 'sensorSignal'|'sharedReference'=>fault==='sensorSignal'||fault==='sharedReference';
export const complaint=(fault:Fault)=>isSensorCase(fault)?'Сканер сообщает о низком входе A':isBodyCase(fault)?'Стеклоподъёмник работает ненадёжно':isChargeCase(fault)?'АКБ не восстанавливает заряд после поездки':isSleepCase(fault)?'После стоянки разряжается АКБ':isSignalCase(fault)?'Двигатель работает неравномерно':isMixtureCase(fault)?'Неровная работа двигателя, сообщение о бедной смеси':isRelayCase(fault)?'Обе фары не горят':isStarterCase(fault)?'Стартер крутит вяло':isOpenCase(fault)?'Правая фара не горит':'Правая фара светит тускло';
export type Action =
 | {type:'start';seed:number} | {type:'toggleLights'} | {type:'isolate'} | {type:'takeTool'}
 | {type:'returnTool'} | {type:'mode';mode:MeterMode} | {type:'probe';point:Point}
 | {type:'sensorMode';mode:SensorMode} | {type:'sensorRecord';kind:SensorRecord['kind']} | {type:'sensorDefer'} | {type:'bodyPosition';position:DoorPosition} | {type:'bodyCommand'} | {type:'bodyRecord';kind:BodyRecord['kind']} | {type:'chargeMode';mode:ChargeMode} | {type:'chargeRecord';kind:ChargeRecord['kind']} | {type:'sleepWait'} | {type:'sleepWake'} | {type:'sleepRecord';kind:SleepRecord['kind'];branch?:SleepBranch} | {type:'recordSignal';kind:SignalRecord['kind'];timeDiv?:number;channels?:boolean} | {type:'scanMixture';regime:MixtureRegime} | {type:'smokeMixture';zone:SmokeZone} | {type:'fuelMixture'} | {type:'completeCourseLab';lab:CourseLabId} | {type:'cafeQuest';action:CafeAction} | {type:'tuningCareer';action:CareerAction} | {type:'purchaseCareer';action:PurchaseAction} | {type:'compatCareer';action:CompatAction} | {type:'completeLab';lab:LabId} | {type:'practiceSetup';seed:number;ownedLamp:boolean;shopKnown:boolean} | {type:'meetNpc';npc:NpcId} | {type:'visitShop'} | {type:'buyLamp'} | {type:'testLamp'}
 | {type:'clearProbes'} | {type:'measure'} | {type:'diagnose';fault:Fault}
 | {type:'repair';fault:Fault} | {type:'finish'} | {type:'hint'} | {type:'reset';seed:number} | {type:'nextOrder';seed?:number} | {type:'recoverIntro'};

const note = (s:GameState,message:string):GameState => ({...s,message});
export function initialState(seed=0):GameState {
  return {version:1,seed,variant:FAULTS[Math.abs(seed)%FAULTS.length],phase:'intro',
    lights:false,repaired:false,isolated:false,tool:false,mode:'off',red:null,black:null,next:'red',
    readings:[],guess:null,hints:0,xp:0,cash:0,shopKnown:false,ownedLamp:false,knownNPCs:[],history:[],advancedBadges:[],courseBadges:[],mixture:[],signal:[],sleep:[],sleepMinutes:0,charge:[],chargeMode:'off',body:[],doorPosition:'A',sensor:[],sensorMode:'A',message:'Первый день на СТО. Познакомься с мастером.'};
}
export function voltages(s:Pick<GameState,'variant'|'lights'|'repaired'|'isolated'>):Record<Point,number> {
  // Ideal source 12.4 V, 3 Ω equivalent filament, 1.043478 Ω bad contact.
  // With the switch/load off, open branches are referenced to 0 via an ideal
  // teaching-model pull-down; real unreferenced nodes can float.
  if(s.isolated)return {batteryPlus:0,batteryMinus:0,fuseIn:0,fuseOut:0,lampPlus:0,lampMinus:0,starterPlus:0,starterMinus:0,relayIn:0,relayOut:0,relayCoil:0};
  if(isRelayCase(s.variant)){
    // Source and fuse intact, separate idealised coil command and normally open power contacts.
    const v=12.4, coil=s.lights&&(s.repaired||s.variant!=='relayControl')?v:0;
    const out=coil>0&&s.repaired?v:0;
    return {batteryPlus:v,batteryMinus:0,fuseIn:v,fuseOut:v,lampPlus:out,lampMinus:0,starterPlus:v,starterMinus:0,relayIn:v,relayOut:out,relayCoil:coil};
  }
  if(isStarterCase(s.variant)){
    // Fictional steady-state equivalent of a 12 V starter-load test (not actual engine speed).
    const fault=s.repaired?null:s.variant;
    const emf=fault==='battery'?12:12.6, internal=fault==='battery'?.055:.015;
    const rp=fault==='starterSupply'?.045:0, rn=fault==='starterGround'?.045:0, load=.1;
    const amps=s.lights?emf/(internal+rp+rn+load):0;
    const terminal=emf-amps*internal;
    return {batteryPlus:terminal,batteryMinus:0,fuseIn:terminal,fuseOut:terminal,lampPlus:terminal,lampMinus:0,
      starterPlus:terminal-amps*rp,starterMinus:amps*rn,relayIn:terminal,relayOut:0,relayCoil:0};
  }
  const v=12.4, load=3, bad=load*3.2/9.2;
  const fault=s.repaired?null:s.variant;
  const open=fault==='fuse'||fault==='wire';
  const current=s.lights&&!open?v/(load+(fault==='ground'||fault==='supply'?bad:0)):0;
  const drop=current*bad;
  const out=fault==='fuse'?0:v;
  return {batteryPlus:v,batteryMinus:0,fuseIn:v,fuseOut:out,
    lampPlus:open?0:out-(fault==='supply'?drop:0),lampMinus:fault==='ground'?drop:0,starterPlus:v,starterMinus:0,relayIn:v,relayOut:0,relayCoil:0};
}
export function voltage(s:Pick<GameState,'variant'|'lights'|'repaired'|'isolated'>,red:Point,black:Point):number {
  const v=voltages(s); return Math.round((v[red]-v[black])*100)/100;
}
export function lampVoltage(s:GameState):number { return Math.abs(voltage(s,'lampPlus','lampMinus')); }
export function starterVoltage(s:GameState):number { return Math.abs(voltage(s,'starterPlus','starterMinus')); }
export const LAMP_PRICE=450;
// Separate momentary 6 Ω test lamp, connected only across the fictional right headlamp terminals.
// When the main 3 Ω lamp is on, both loads are in parallel. This never writes DMM evidence.
export function controlLamp(s:Pick<GameState,'variant'|'lights'|'repaired'|'isolated'>):NonNullable<GameState['lastLamp']>{
 const fault=s.repaired?null:s.variant;
 const open=s.isolated||isStarterCase(s.variant)||isMixtureCase(s.variant)||isSignalCase(s.variant)||isSleepCase(s.variant)||isChargeCase(s.variant)||isBodyCase(s.variant)||isSensorCase(s.variant)||(isRelayCase(s.variant)&&(!s.lights||!s.repaired))||fault==='fuse'||fault==='wire';
 const r=s.lights?2:6, contact=(fault==='ground'||fault==='supply')?3*3.2/9.2:0;
 const v=open?0:12.4*r/(r+contact);
 const relative=Math.round(100*(v/12.4)**2);
 return {voltage:Math.round(v*100)/100,relative,condition:relative<1?'off':relative<90?'dim':'bright',mainLoad:s.lights};
}
const pair = (m:Measurement,a:Point,b:Point) => (m.red===a&&m.black===b)||(m.red===b&&m.black===a);
export function hasProof(s:GameState,fault:Fault):boolean {
  if(isSensorCase(fault))return sensorProof(s.sensor||[],fault);
  if(isBodyCase(fault))return bodyProof(s.body||[],fault);
  if(isChargeCase(fault))return chargeProof(s.charge||[],fault);
  if(isSleepCase(fault))return sleepProof(s.sleep||[],fault);
  if(isSignalCase(fault))return signalProof(s.signal||[],fault);
  if(isMixtureCase(fault))return mixtureProof(s.mixture||[],fault);
  if(isRelayCase(fault)){
    const valid=s.readings.filter(m=>m.lights&&!m.afterRepair);
    const supply=valid.some(m=>pair(m,'relayIn','batteryMinus')&&Math.abs(m.value)>=12.3);
    const contacts=valid.some(m=>pair(m,'relayIn','relayOut')&&Math.abs(m.value)>=12.3);
    const coil=valid.some(m=>pair(m,'relayCoil','batteryMinus')&&(fault==='relay'?Math.abs(m.value)>=12.3:Math.abs(m.value)<.1));
    return supply&&contacts&&coil;
  }
  if(isStarterCase(fault)){
    const battery=s.readings.filter(m=>!m.afterRepair&&pair(m,'batteryPlus','batteryMinus'));
    if(fault==='battery')return battery.some(m=>!m.lights&&Math.abs(m.value)>=11.7&&Math.abs(m.value)<=12.2)&&battery.some(m=>m.lights&&Math.abs(m.value)<9);
    const [a,b]:[Point,Point]=fault==='starterSupply'?['batteryPlus','starterPlus']:['starterMinus','batteryMinus'];
    return battery.some(m=>m.lights&&Math.abs(m.value)>10.5)&&s.readings.some(m=>m.lights&&!m.afterRepair&&pair(m,a,b)&&Math.abs(m.value)>3);
  }
  const target:Record<Exclude<Fault,'battery'|'starterSupply'|'starterGround'|'relay'|'relayControl'|'intakeLeak'|'fuelSupply'|'signalDropout'|'cylinderWeak'|'sleepLeak'|'awakeModule'|'chargeControl'|'chargeRipple'|'doorHarness'|'windowJam'|'sensorSignal'|'sharedReference'>,[Point,Point]>={ground:['lampMinus','batteryMinus'],supply:['batteryPlus','lampPlus'],fuse:['fuseIn','fuseOut'],wire:['fuseOut','lampPlus']};
  const [a,b]=target[fault];
  return s.readings.some(m=>m.lights&&!m.afterRepair&&pair(m,a,b)&&
    (isOpenCase(fault)?Math.abs(m.value)>=12.3:Math.abs(m.value)>=2.5&&Math.abs(m.value)<6));
}
export function hasRetest(s:GameState):boolean {
  if(isSensorCase(s.variant))return sensorProof(s.sensor||[],s.variant,true);
  if(isBodyCase(s.variant))return bodyRetest(s.body||[]);
  if(isChargeCase(s.variant))return chargeRetest(s.charge||[]);
  if(isSleepCase(s.variant))return sleepRetest(s.sleep||[]);
  if(isSignalCase(s.variant))return signalRetest(s.signal||[]);
  if(isMixtureCase(s.variant))return mixtureRetest(s.mixture||[]);
  if(isStarterCase(s.variant))return s.readings.some(m=>m.afterRepair&&m.lights&&pair(m,'starterPlus','starterMinus')&&Math.abs(m.value)>=10.8);
  return s.readings.some(m=>m.afterRepair&&m.lights&&pair(m,'lampPlus','lampMinus')&&Math.abs(m.value)>=12.3);
}
export const purchaseUnlocked=(s:GameState)=>!s.practice&&s.xp>=400&&completedSeeds(s).length>=4;
export const compatUnlocked=(s:GameState)=>!s.practice&&s.xp>=2000&&completedSeeds(s).length>=20;
export function reduce(s:GameState,a:Action):GameState {
  if(a.type==='reset') return {...initialState(a.seed),completed:[],recoveredIntro:false};
  if(a.type==='recoverIntro'){
    if(s.practice||s.xp!==0||completedSeeds(s).length||s.recoveredIntro)return s;
    return {...initialState(4),completed:[0,1,2,3],recoveredIntro:true,xp:400,cash:6000,message:'Восстановлены четыре вводных заказа по подтверждению игрока. Старые измерения не восстановлены.'};
  }
  if(a.type==='practiceSetup')return {...initialState(a.seed),practice:true,ownedLamp:a.ownedLamp,shopKnown:a.shopKnown,message:'Тренировка: прогресс основной смены не изменится.'};
  if(a.type==='completeCourseLab')return {...s,courseBadges:[...new Set([...(s.courseBadges||[]),a.lab])],message:'Лабораторная исходного курса выполнена.'};
  if(a.type==='cafeQuest'){
    if(s.practice)return note(s,'Дополнительные сюжетные задачи сохраняются только в основной смене.');
    if(!s.cafeQuest&&a.action!=='discover')return note(s,'Сначала познакомься с Леной в кафе.');
    const before=s.cafeQuest||cafeInitial(),cafeQuest=cafeReduce(before,a.action),earned=before.phase!=='done'&&cafeQuest.phase==='done'?CAFE_REWARD:{xp:0,cash:0};
    return {...s,cafeQuest,xp:s.xp+earned.xp,cash:s.cash+earned.cash,message:cafeQuest.message};
  }
  if(a.type==='purchaseCareer'){
    if(!purchaseUnlocked(s))return note(s,'Осмотры доступны после 4 основных заказов и 400 XP, не в тренировке.');
    const before=s.purchaseCareer||purchaseInitial(),purchaseCareer=purchaseReduce(before,a.action);
    const job=PURCHASE_JOBS[before.index],earned=purchaseCareer.reports.length>before.reports.length?{xp:job.reward,cash:job.cash}:{xp:0,cash:0};
    return {...s,purchaseCareer,xp:s.xp+earned.xp,cash:s.cash+earned.cash,message:purchaseCareer.message};
  }
  if(a.type==='compatCareer'){
    if(!compatUnlocked(s))return note(s,'Специализация требует 20 основных заказов и 2000 XP.');
    const before=s.compatCareer||compatInitial(),compatCareer=compatReduce(before,a.action);
    const reward=compatCareer.reports.length>before.reports.length?compatReward(COMPAT_JOBS[before.index]):{xp:0,cash:0};
    return {...s,compatCareer,xp:s.xp+reward.xp,cash:s.cash+reward.cash,message:compatCareer.message};
  }
  if(a.type==='tuningCareer'){
    if(s.practice||s.xp<900||!s.advancedBadges?.includes('tuning'))return note(s,'Специализация требует 900 XP и пройденного учебного чип-тюнинга.');
    const before=s.tuningCareer||careerInitial(),tuningCareer=careerReduce(before,a.action);
    const earned=tuningCareer.reports.length>before.reports.length?careerReward(tuningCareer.job):{xp:0,cash:0};
    return {...s,tuningCareer,xp:s.xp+earned.xp,cash:s.cash+earned.cash,message:tuningCareer.message};
  }
  if(a.type==='completeLab')return {...s,advancedBadges:[...new Set([...(s.advancedBadges||[]),a.lab])],message:'Учебное упражнение выполнено.'};
  if(a.type==='meetNpc')return {...s,knownNPCs:[...new Set([...(s.knownNPCs||[]),a.npc])]};
  if(a.type==='visitShop')return {...s,shopKnown:true,knownNPCs:[...new Set<NpcId>([...(s.knownNPCs||[]),'shopkeeper'])],message:'Сергей показал каталог. Теперь можно открыть его из сумки.'};
  if(a.type==='buyLamp'){
    if(s.practice)return note(s,'В тренировке покупки не изменяют основной набор.');
    if(!s.shopKnown)return note(s,'Сначала познакомься с Сергеем в магазине «Радиатор».');
    if(s.ownedLamp)return note(s,'Контрольная лампа уже в твоём наборе.');
    if(s.cash<LAMP_PRICE)return note(s,'Не хватает игровых рублей. Заверши заказ; инструмент необязателен.');
    return {...s,cash:s.cash-LAMP_PRICE,ownedLamp:true,message:'Контрольная лампа добавлена в набор; покупка только за игровые рубли.'};
  }
  if(a.type==='nextOrder'){
    const available=availableOrders(s),target=a.seed??available[0];
    if(s.phase!=='done'||s.practice||!available.includes(target))return s;
    return {...initialState(target),xp:s.xp,cash:s.cash,completed:completedSeeds(s),recoveredIntro:s.recoveredIntro,shopKnown:!!s.shopKnown,ownedLamp:!!s.ownedLamp,knownNPCs:s.knownNPCs||[],history:s.history||[],advancedBadges:s.advancedBadges||[],tuningCareer:s.tuningCareer,compatCareer:s.compatCareer,purchaseCareer:s.purchaseCareer,cafeQuest:s.cafeQuest,courseBadges:s.courseBadges||[]};
  }
  if(a.type==='start') {
    if(s.phase!=='intro') return s;
    return {...initialState(a.seed),xp:s.xp,cash:s.cash,completed:completedSeeds(s),recoveredIntro:s.recoveredIntro,shopKnown:!!s.shopKnown,ownedLamp:!!s.ownedLamp,knownNPCs:s.knownNPCs||[],history:s.history||[],advancedBadges:s.advancedBadges||[],tuningCareer:s.tuningCareer,compatCareer:s.compatCareer,purchaseCareer:s.purchaseCareer,cafeQuest:s.cafeQuest,courseBadges:s.courseBadges||[],practice:s.practice,phase:'diagnose',message:isSensorCase(initialState(a.seed).variant)?'Клиент: сканер сообщает о низком входе A. Проверь общий источник, две опоры, массы и сигналы в двух положениях.':isBodyCase(initialState(a.seed).variant)?'Клиент: стеклоподъёмник ненадёжен. Сравни две позиции двери, напряжение/ток и механическое состояние на безопасной модели.':isChargeCase(initialState(a.seed).variant)?'Клиент: после поездки АКБ остаётся слабой. Сравни покой, холостой и нагрузочный режим, выход источника и пульсации.':isSleepCase(initialState(a.seed).variant)?'Клиент: АКБ разряжается после стоянки. Сравни ток в активном и спящем состоянии, затем локализуй ветвь.':isSignalCase(initialState(a.seed).variant)?'Клиент: двигатель работает неравномерно. Сравни форму сигнала до и после условного соединения, затем вклад цилиндров и независимый контроль.':isMixtureCase(initialState(a.seed).variant)?'Клиент: мотор работает неровно, сообщение о бедной смеси. Сканер показывает симптом; сравни два режима, герметичность и подачу.':isRelayCase(initialState(a.seed).variant)?'Клиент: обе фары не загораются по команде. Проверь питание K1, управляющую обмотку и силовой контакт отдельно.':isStarterCase(initialState(a.seed).variant)?'Клиент: стартер крутит вяло. Сравни АКБ в покое и под учебной пусковой нагрузкой, проверь силовые участки.':isOpenCase(initialState(a.seed).variant)?'Клиент: правая фара не горит. Лампу уже проверили. Локализуй разрыв, прежде чем менять детали.':'Клиент: правая фара тусклее левой. Лампу уже меняли. Найди причину, не меняй исправные детали.'};
  }
  if(s.phase==='intro') return note(s,'Сначала поговори с мастером и прими заказ.');
  if(s.phase==='done') return note(s,'Заказ закрыт. Можно начать следующий вариант.');
  switch(a.type) {
    case 'sensorMode':{
      if(!isSensorCase(s.variant))return note(s,'Эта модель датчиков доступна в соответствующем заказе.');
      return {...s,sensorMode:a.mode,message:'Учебное положение датчиков '+a.mode+'.'};
    }
    case 'sensorDefer':{
      if(!isSensorCase(s.variant)||s.phase!=='diagnose')return s;
      return note(s,'Мастер: разумно не менять детали без доказательства. Продолжай сравнение обеих ветвей; штрафа нет.');
    }
    case 'sensorRecord':{
      if(!isSensorCase(s.variant)||s.phase==='repair')return note(s,'Наблюдение доступно при диагностике и контроле датчиков.');
      if(!s.lights||s.isolated)return note(s,'Включи учебные входы, чтобы сравнить значения под заданным условием.');
      const mode=s.sensorMode||'A',values=sensorFixture(s.variant,s.repaired,mode)[a.kind];
      const record:SensorRecord={kind:a.kind,mode,values,afterRepair:s.repaired};
      return {...s,sensor:[...(s.sensor||[]),record].slice(-80),message:'Записано: '+values.map(v=>v.toFixed(2)).join(' / ')+' В. Сопоставь обе ветви.'};
    }
    case 'bodyPosition':case 'bodyCommand':case 'bodyRecord':{
      if(!isBodyCase(s.variant)||(s.phase==='repair'&&!(a.type==='bodyCommand'&&s.lights)))return note(s,'Учебный привод доступен на этапе диагностики или контроля.');
      if(a.type==='bodyPosition')return {...s,doorPosition:a.position,message:'Учебная дверь в положении '+a.position+'.'};
      if(a.type==='bodyCommand')return s.isolated?note(s,'Подключи учебное питание.'): {...s,lights:!s.lights,message:s.lights?'Учебный привод остановлен.':'Подана условная команда приводу.'};
      if(a.kind==='guide'&&(!s.isolated||s.lights))return note(s,'Для независимого механического сравнения отключи учебное питание и останови привод.');
      if(a.kind!=='guide'&&(s.isolated||!s.lights))return note(s,'Подключи источник и подай условную команду приводу.');
      const position=s.doorPosition||'A',value=bodyFixture(s.variant,s.repaired,position,s.lights)[a.kind];
      return {...s,body:bodyLatest([...(s.body||[]),{kind:a.kind,position,value,afterRepair:s.repaired}]),message:a.kind==='guide'?'Независимый контроль направляющей: '+value+'/100 ('+(value===100?'свободный ход':'ограниченный ход')+' в учебной модели).':'Учебное наблюдение записано. Проверь список необходимых наблюдений.'};
    }
    case 'chargeMode':{
      if(!isChargeCase(s.variant)||s.isolated||(s.phase==='repair'&&a.mode!=='off'))return note(s,'Подключи учебный источник и выбери допустимый этап.');
      return {...s,chargeMode:a.mode,lights:a.mode!=='off',message:a.mode==='off'?'Учебный двигатель остановлен.':'Условный режим источника изменён.'};
    }
    case 'chargeRecord':{
      if(!isChargeCase(s.variant)||s.isolated||s.phase==='repair')return note(s,'Нужно подключённое учебное питание и диагностический этап.');
      const mode=s.chargeMode||'off',value=chargeFixture(s.variant,s.repaired,mode)[a.kind];
      return {...s,charge:chargeLatest([...(s.charge||[]),{kind:a.kind,mode,value,afterRepair:s.repaired}]),message:'Учебная запись: '+value.toFixed(2)+' В. Проверь список необходимых наблюдений.'};
    }
    case 'sleepWake':case 'sleepWait':case 'sleepRecord':{
      if(!isSleepCase(s.variant)||s.isolated||s.phase==='repair')return note(s,'Нужен подключённый учебный источник и диагностический этап.');
      if(a.type==='sleepWake')return {...s,sleepMinutes:0,message:'Условные электронные блоки пробудились, ток активного режима снова увеличился.'};
      if(a.type==='sleepWait')return {...s,sleepMinutes:Math.min(60,(s.sleepMinutes||0)+20),message:'Прошло 20 учебных минут. Теперь проверь состояние и ток.'};
      if(a.kind==='fuse'&&!a.branch)return note(s,'Выбери учебную ветвь.');
      const minutes=s.sleepMinutes||0,value=sleepValue(s.variant,s.repaired,minutes,a.kind,a.branch);
      const record:SleepRecord={kind:a.kind,branch:a.branch,value,minutes,afterRepair:s.repaired};
      return {...s,sleep:[...(s.sleep||[]),record].slice(-80),message:a.kind==='clamp'?'Ток: '+value+' мА.':a.kind==='status'?(value?'Учебная сеть спит.':'Учебная сеть активна.'):'Падение на условном F: '+value.toFixed(3)+' мВ.'};
    }
    case 'recordSignal':{
      if(!isSignalCase(s.variant)||s.phase==='repair')return note(s,'Сигнальная запись недоступна на этом этапе.');
      if(s.isolated||!s.lights)return note(s,'Запусти виртуальную модель для получения сравнительных записей.');
      if(a.kind==='scope'&&(!a.channels||!a.timeDiv||a.timeDiv<2||a.timeDiv>5))return note(s,'Нужны два канала и подходящее время развёртки 2–5 мс/дел.');
      const value=signalSummary(s.variant,s.repaired,a.kind);
      return {...s,signal:[...(s.signal||[]),{kind:a.kind,value,afterRepair:s.repaired}].slice(-80),message:'Учебная запись сохранена. Сравни три независимых наблюдения.'};
    }
    case 'scanMixture':case 'smokeMixture':case 'fuelMixture':{
      if(!isMixtureCase(s.variant)||s.phase==='repair')return note(s,'Специальный тест доступен при диагностике и контроле смеси.');
      if(a.type==='smokeMixture'&&(s.lights||!s.isolated))return note(s,'Для виртуального теста герметичности останови мотор и отключи учебное питание.');
      if(a.type!=='smokeMixture'&&(!s.lights||s.isolated))return note(s,'Для получения параметров подключи учебное питание и запусти модель двигателя.');
      const kind=a.type==='scanMixture'?'scan':a.type==='smokeMixture'?'smoke':'fuel';
      const target=a.type==='scanMixture'?a.regime:a.type==='smokeMixture'?a.zone:'load';
      const value=a.type==='scanMixture'?mixtureScan(s.variant,s.repaired,a.regime):a.type==='smokeMixture'?mixtureSmoke(s.variant,s.repaired,a.zone):mixtureFuel(s.variant,s.repaired);
      const record:MixtureRecord={kind,target,value,afterRepair:s.repaired};
      return {...s,mixture:[...(s.mixture||[]),record].slice(-80),message:kind==='scan'?'Учебная коррекция '+value+'%.':kind==='smoke'?(value?'Виртуальный трассер виден на участке.':'Выход трассера не обнаружен.'):'Учебный индекс подачи '+value+' из 100.'};
    }
    case 'testLamp':{
      if(!s.ownedLamp)return note(s,'Контрольная лампа отсутствует в наборе.');
      if(isStarterCase(s.variant)||isMixtureCase(s.variant)||isSignalCase(s.variant)||isSleepCase(s.variant)||isChargeCase(s.variant)||isBodyCase(s.variant)||isSensorCase(s.variant)||s.phase==='repair')return note(s,'Контрольная лампа в этом учебном посте разрешена только на клеммах фары при диагностике или контроле.');
      if(s.red||s.black)return note(s,'Сними щупы мультиметра перед отдельным опытом.');
      const lastLamp=controlLamp(s);
      const description=lastLamp.condition==='bright'?'ярко':lastLamp.condition==='dim'?'тускло':'не горит';
      return {...s,lastLamp,message:'Контрольная лампа: '+description+'. Это отдельная нагрузочная проверка, а не доказательство места дефекта.'};
    }
    case 'toggleLights': if(isBodyCase(s.variant))return note(s,'Для кузовного заказа используй кнопку учебного привода.');if(isChargeCase(s.variant))return note(s,'Используй три учебных режима в панели системы зарядки.');if(isSleepCase(s.variant))return note(s,'В этом заказе двигатель выключен; используй пробуждение и ожидание учебной сети.');return s.isolated?note(s,'Учебное питание отключено. Сначала восстанови питание.'):{...s,lights:!s.lights,message:isSensorCase(s.variant)?(!s.lights?'Учебные датчики включены.':'Учебные датчики остановлены.'):(isMixtureCase(s.variant)||isSignalCase(s.variant))?(!s.lights?'Учебная модель двигателя запущена.':'Учебная модель двигателя остановлена.'):isStarterCase(s.variant)?(!s.lights?'Учебная пусковая нагрузка включена. Сравни напряжение.':'Пусковая нагрузка остановлена; питание ещё присутствует.'):(!s.lights?'Фары включены. Сравни яркость.':'Фары выключены, но питание F1 ещё присутствует.')};
    case 'isolate':
      if(s.lights||s.red||s.black)return note(s,isBodyCase(s.variant)?'Останови учебный привод перед изменением питания.':isChargeCase(s.variant)?'Останови учебный двигатель перед изменением питания.':isSensorCase(s.variant)?'Останови учебные датчики и сними щупы.':(isMixtureCase(s.variant)||isSignalCase(s.variant))?'Останови учебный двигатель.':isStarterCase(s.variant)?'Останови пусковую нагрузку и сними щупы.':'Выключи фары и сними щупы перед изменением питания.');
      return {...s,isolated:!s.isolated,...(isSleepCase(s.variant)?{sleepMinutes:0}:{}),message:!s.isolated?'Учебный источник отключён. Все узлы обесточены.':'Учебный источник подключён.'};
    case 'takeTool': if(isSensorCase(s.variant))return note(s,'Используй группы измерений в панели датчиков.');if(isBodyCase(s.variant))return note(s,'Используй учебный вольтметр, клещи и независимое сравнение в панели кузова.');if(isChargeCase(s.variant))return note(s,'Используй измерения DC и условный график переменной составляющей в панели.');if(isSleepCase(s.variant))return note(s,'В этом заказе используй клещи, статус сети и измерения mV в панели.');if(isMixtureCase(s.variant)||isSignalCase(s.variant))return note(s,'Для этой задачи используй сканер, виртуальный тест герметичности и индекс подачи.');return {...s,tool:true,mode:'V',message:'Мультиметр взят. Режим V⎓. Выбери красную и чёрную точки.'};
    case 'returnTool': return {...s,tool:false,mode:'off',red:null,black:null,next:'red',message:'Прибор возвращён.'};
    case 'mode': return s.tool?{...s,mode:a.mode,message:a.mode==='V'?'Измерение постоянного напряжения.':'Прибор выключен.'}:note(s,'Возьми мультиметр.');
    case 'probe': {
      if(!s.tool||s.mode!=='V') return note(s,'Возьми мультиметр и выбери V⎓.');
      if(isStarterCase(s.variant)?['lampPlus','lampMinus','fuseIn','fuseOut','relayIn','relayOut','relayCoil'].includes(a.point):isRelayCase(s.variant)?['starterPlus','starterMinus'].includes(a.point):['starterPlus','starterMinus','relayIn','relayOut','relayCoil'].includes(a.point))return note(s,'Эта точка не входит в текущую учебную цепь.');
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
      if(!hasProof(s,a.fault)) return note(s,isBodyCase(s.variant)&&isBodyCase(a.fault)?bodyDiagnosisFeedback(s.body||[],a.fault):isChargeCase(s.variant)&&isChargeCase(a.fault)?chargeDiagnosisFeedback(s.charge||[],a.fault):isSensorCase(s.variant)?'Нет достаточного доказательства. Сравни обе ветви, опору и массу в двух положениях. Можно отложить вывод без штрафа.':'Нет достаточного доказательства этой причины. Измерь падение под нагрузкой на нужном участке.');
      if(a.fault!==s.variant) return note(s,'Данные не подтверждают эту гипотезу.');
      return {...s,phase:'repair',guess:a.fault,message:isBodyCase(s.variant)?'Мастер согласовал учебный ремонт. Останови привод, отключи учебное питание и устрани доказанную причину.':isChargeCase(s.variant)?'Мастер согласовал учебный ремонт. Останови двигатель модели, отключи учебное питание, затем выполни согласованный ремонт.':'Мастер согласовал учебный ремонт. Останови нагрузку, сними щупы и отключи питание. Устрани доказанную неисправность.'};
    case 'repair':
      if(s.phase!=='repair'||s.guess!==a.fault) return note(s,'Сначала докажи причину и согласуй ремонт.');
      if(s.lights||s.red||s.black) return note(s,isBodyCase(s.variant)?'Останови учебный привод перед ремонтом.':isChargeCase(s.variant)?'Останови учебный двигатель перед ремонтом.':isSensorCase(s.variant)?'Останови учебные датчики перед ремонтом.':(isMixtureCase(s.variant)||isSignalCase(s.variant))?'Останови учебный двигатель перед ремонтом.':isStarterCase(s.variant)?'Останови пусковую нагрузку и сними щупы.':'Выключи фары и сними оба щупа перед учебным ремонтом.');
      if(!s.isolated)return note(s,isBodyCase(s.variant)?'Отключи учебное питание привода перед ремонтом.':isChargeCase(s.variant)?'Отключи учебное питание системы зарядки перед ремонтом.':isSensorCase(s.variant)?'Отключи учебное питание.':(isSleepCase(s.variant)||isMixtureCase(s.variant)||isSignalCase(s.variant))?'Отключи учебное питание.':isStarterCase(s.variant)?'Отключи учебное питание. Остановка нагрузки не обесточивает силовую цепь.':'Отключи учебное питание. Выключатель фар не обесточивает F1.');
      return {...s,repaired:true,phase:'retest',message:isSensorCase(s.variant)?'Повтори все группы наблюдений в обеих позициях.':isBodyCase(s.variant)?'Повтори независимую проверку и электрические наблюдения в обеих позициях.':isChargeCase(s.variant)?'Учебная причина устранена. Повтори покой, холостой ход, нагрузку, выход и пульсации.':isSleepCase(s.variant)?'Причина устранена. Подключи учебный источник, дождись нового засыпания, повтори ток и падения.':isSignalCase(s.variant)?'В условной модели причина устранена. Повтори три сравнительные записи.':isMixtureCase(s.variant)?'Виртуальная причина устранена. Повтори тест герметичности, параметры обоих режимов и индекс подачи.':isStarterCase(s.variant)?'Учебная причина устранена. Подключи питание, включи пусковую нагрузку и измерь напряжение на стартере.':'Цепь восстановлена. Подключи учебное питание, включи свет, измерь напряжение непосредственно на фаре, сравни с исправной.'};
    case 'finish':
      if(s.phase!=='retest'||!hasRetest(s)||(!isBodyCase(s.variant)&&!isChargeCase(s.variant)&&(isSleepCase(s.variant)?!!s.isolated||(s.sleepMinutes||0)<20:!s.lights))) return note(s,isBodyCase(s.variant)?(bodyMissingText(s.body||[],true)||'Контроль после ремонта не подтверждён. Сравни обе позиции и направляющую.'):isChargeCase(s.variant)?(chargeMissingText(s.charge||[],true)||'Контроль после ремонта не подтверждён. Сравни предусмотренные значения в трёх режимах.'):isSleepCase(s.variant)?'Нужен повторный цикл ожидания, статус сна, ток и mV после ремонта.':'Нужен повторный тест под нагрузкой после ремонта.');
      return {...s,phase:'done',completed:s.practice?s.completed:[...new Set([...completedSeeds(s),s.seed])],history:[...(s.history||[]),{seed:s.seed,caseId:CASES[s.variant].id,fault:s.variant,hints:s.hints,measurements:s.readings.slice(),...(s.mixture?.length?{mixture:s.mixture.slice()}:{}),...(s.signal?.length?{signal:s.signal.slice()}:{}),...(s.sleep?.length?{sleep:s.sleep.slice()}:{}),...(s.charge?.length?{charge:s.charge.slice()}:{}),...(s.body?.length?{body:s.body.slice()}:{}),...(s.sensor?.length?{sensor:s.sensor.slice()}:{})}].slice(-128),...(isChargeCase(s.variant)?{chargeMode:'off' as const}:{}),lights:false,tool:false,mode:'off',red:null,black:null,next:'red',xp:s.xp+(s.practice?0:100),cash:s.cash+(s.practice?0:1500),message:s.practice?'Тренировочный заказ закрыт. Основной прогресс не изменился.':'Заказ закрыт: причина доказана, цепь восстановлена, повторная проверка выполнена. +100 XP · 1500 ₽ (игровые).'};
    case 'hint':
      return {...s,hints:s.hints+1,message:s.phase==='diagnose'?(isSensorCase(s.variant)?'Мастер: сравни опору до и после общего соединения, массы и сигнал каждого датчика до входа и на входе. Один код не доказывает дефект ЭБУ.':isBodyCase(s.variant)?'Мастер: '+(bodyMissingText(s.body||[],false)||'Сопоставь питание, ток и движение в A/B. Потеря питания и механическое препятствие дают разные комбинации наблюдений.'):isChargeCase(s.variant)?'Мастер: '+(chargeMissingText(s.charge||[],false)||'Сравни напряжение покоя и двух рабочих режимов, выход генератора и переменную составляющую. Одно низкое DC не доказывает причину.'):isSleepCase(s.variant)?'Мастер: ток сразу после пробуждения ничего не доказывает. Сравни ток после ожидания, статус сети и падения на трёх ветвях.':isSignalCase(s.variant)?'Мастер: источник и полученный сигнал сравни двумя каналами. Подтверди вклад цилиндров независимой проверкой.':isMixtureCase(s.variant)?'Мастер: сравни режимы сканера, все три участка впуска и нормализованный индекс подачи. Не делай диагноз из одного кода.':isRelayCase(s.variant)?(s.hints%2===0?'Мастер: проверь наличие напряжения на входе силового контакта и разность между входом и выходом при команде.':'Мастер: отдельно проверь управляющий вход катушки относительно массы. Команда и силовой контакт — не одно и то же.'):isStarterCase(s.variant)?(s.hints%2===0?'Мастер: сначала напряжение АКБ без нагрузки и под учебным пуском.':'Мастер: если источник выдерживает нагрузку, измерь отдельно падение на плюсе стартера и массе двигателя.'):isOpenCase(s.variant)?(s.hints%2===0?'Мастер: проверь вход и выход F1 под нагрузкой, затем участок от выхода F1 до фары.':'Мастер: на разомкнутом участке может оказаться почти всё напряжение источника.'):(s.hints%2===0?'Мастер: сравни падение напряжения в питающем и обратном участках при включённой фаре.':'Мастер: измеряй между концами проверяемого участка. Напряжение на нагрузке не показывает, в какой ветви потеря.')) : s.phase==='repair'?'Мастер: безопасное состояние, затем восстанови только согласованный контакт.':(isBodyCase(s.variant)?'Мастер: '+(bodyMissingText(s.body||[],true)||'Сравнение закончено; можно выдать учебный автомобиль.'):isChargeCase(s.variant)?'Мастер: '+(chargeMissingText(s.charge||[],true)||'Все нужные записи сделаны; можно выдать учебный автомобиль.'):isSensorCase(s.variant)?'Мастер: повтори обе позиции, обе ветви и сканер.':isStarterCase(s.variant)?'Мастер: повтори измерение на стартере под той же нагрузкой.':'Мастер: повтори измерение на самой фаре в тех же условиях.')};
    default: return s;
  }
}
export function loadSave(raw:string|null):GameState|null {
  if(!raw)return null;
  try {
    const d=JSON.parse(raw) as Partial<GameState>;
    const isPoint=(x:unknown):x is Point=>typeof x==='string'&&Object.hasOwn(POINTS,x);
    const sleepRecordValid=(x:SleepRecord)=>!!x&&['clamp','status','fuse'].includes(x.kind)&&Number.isFinite(x.value)&&Number.isFinite(x.minutes)&&typeof x.afterRepair==='boolean'&&(x.kind!=='fuse'||!!x.branch&&SLEEP_BRANCHES.includes(x.branch));
    if(d.version!==1||!Number.isSafeInteger(d.seed)||!FAULTS.includes(d.variant as Fault)||
      (d.completed!==undefined&&(!Array.isArray(d.completed)||d.completed.length>FAULTS.length||d.completed.some(i=>!Number.isInteger(i)||i<0||i>=FAULTS.length)))||
      (d.saveRevision!==undefined&&(!Number.isSafeInteger(d.saveRevision)||d.saveRevision<0))||(d.recoveredIntro!==undefined&&typeof d.recoveredIntro!=='boolean')||
      !['intro','diagnose','repair','retest','done'].includes(d.phase||'')||
      typeof d.repaired!=='boolean'||(d.isolated!==undefined&&typeof d.isolated!=='boolean')||typeof d.lights!=='boolean'||typeof d.tool!=='boolean'||
      !['V','off'].includes(d.mode||'')||!['red','black'].includes(d.next||'')||
      (d.red!==null&&!isPoint(d.red))||(d.black!==null&&!isPoint(d.black))||
      (d.guess!==null&&!FAULTS.includes(d.guess as Fault))||
      !Array.isArray(d.readings)||d.readings.length>80||!d.readings.every(m=>m&&isPoint(m.red)&&isPoint(m.black)&&Number.isFinite(m.value)&&typeof m.lights==='boolean'&&typeof m.afterRepair==='boolean')||
      (d.sensorMode!==undefined&&!['A','B'].includes(d.sensorMode))||(d.sensor!==undefined&&(!Array.isArray(d.sensor)||d.sensor.length>80||!d.sensor.every(validSensorRecord)))||
      (d.doorPosition!==undefined&&!['A','B'].includes(d.doorPosition))||(d.body!==undefined&&(!Array.isArray(d.body)||d.body.length>80||!d.body.every(x=>x&&['voltage','current','motion','guide'].includes(x.kind)&&['A','B'].includes(x.position)&&Number.isFinite(x.value)&&typeof x.afterRepair==='boolean')))||
      (d.chargeMode!==undefined&&!['off','idle','load'].includes(d.chargeMode))||(d.charge!==undefined&&(!Array.isArray(d.charge)||d.charge.length>80||!d.charge.every(x=>x&&['battery','generator','ripple'].includes(x.kind)&&['off','idle','load'].includes(x.mode)&&Number.isFinite(x.value)&&typeof x.afterRepair==='boolean')))||
      (d.sleepMinutes!==undefined&&(!Number.isSafeInteger(d.sleepMinutes)||d.sleepMinutes<0||d.sleepMinutes>60))||(d.sleep!==undefined&&(!Array.isArray(d.sleep)||d.sleep.length>80||!d.sleep.every(sleepRecordValid)))||
      (d.signal!==undefined&&(!Array.isArray(d.signal)||d.signal.length>80||!d.signal.every(x=>x&&['scope','motor','mechanical'].includes(x.kind)&&Number.isFinite(x.value)&&typeof x.afterRepair==='boolean')))||
      (d.mixture!==undefined&&(!Array.isArray(d.mixture)||d.mixture.length>80||!d.mixture.every(x=>x&&['scan','smoke','fuel'].includes(x.kind)&&typeof x.target==='string'&&Number.isFinite(x.value)&&typeof x.afterRepair==='boolean')))||
      (d.advancedBadges!==undefined&&(!Array.isArray(d.advancedBadges)||d.advancedBadges.length>LAB_IDS.length||!d.advancedBadges.every(k=>LAB_IDS.includes(k))))||
      (d.courseBadges!==undefined&&(!Array.isArray(d.courseBadges)||d.courseBadges.length>COURSE_LAB_IDS.length||!d.courseBadges.every(k=>COURSE_LAB_IDS.includes(k))))||
      (d.cafeQuest!==undefined&&!validCafe(d.cafeQuest))||
      (d.compatCareer!==undefined&&!validCompat(d.compatCareer))||
      (d.purchaseCareer!==undefined&&!validPurchase(d.purchaseCareer))||
      (d.tuningCareer!==undefined&&!validCareer(d.tuningCareer))||
      (d.practice!==undefined&&typeof d.practice!=='boolean')||
      (d.knownNPCs!==undefined&&(!Array.isArray(d.knownNPCs)||d.knownNPCs.length>NPC_IDS.length||!d.knownNPCs.every(n=>NPC_IDS.includes(n))))||
      (d.history!==undefined&&(!Array.isArray(d.history)||d.history.length>128||!d.history.every(h=>h&&Number.isSafeInteger(h.seed)&&typeof h.caseId==='string'&&(h.sensor===undefined||(Array.isArray(h.sensor)&&h.sensor.length<=80&&h.sensor.every(validSensorRecord)))&&(h.body===undefined||(Array.isArray(h.body)&&h.body.length<=80&&h.body.every(x=>x&&['voltage','current','motion','guide'].includes(x.kind)&&['A','B'].includes(x.position)&&Number.isFinite(x.value)&&typeof x.afterRepair==='boolean')))&&(h.charge===undefined||(Array.isArray(h.charge)&&h.charge.length<=80&&h.charge.every(x=>x&&['battery','generator','ripple'].includes(x.kind)&&['off','idle','load'].includes(x.mode)&&Number.isFinite(x.value)&&typeof x.afterRepair==='boolean')))&&(h.sleep===undefined||(Array.isArray(h.sleep)&&h.sleep.length<=80&&h.sleep.every(sleepRecordValid)))&&(h.signal===undefined||(Array.isArray(h.signal)&&h.signal.length<=80&&h.signal.every(x=>x&&['scope','motor','mechanical'].includes(x.kind)&&Number.isFinite(x.value)&&typeof x.afterRepair==='boolean')))&&(h.mixture===undefined||(Array.isArray(h.mixture)&&h.mixture.length<=80&&h.mixture.every(x=>x&&['scan','smoke','fuel'].includes(x.kind)&&typeof x.target==='string'&&Number.isFinite(x.value)&&typeof x.afterRepair==='boolean')))&&FAULTS.includes(h.fault)&&Number.isFinite(h.hints)&&Array.isArray(h.measurements)&&h.measurements.length<=80&&h.measurements.every(m=>m&&isPoint(m.red)&&isPoint(m.black)&&Number.isFinite(m.value)&&typeof m.lights==='boolean'&&typeof m.afterRepair==='boolean'))))||
      (d.shopKnown!==undefined&&typeof d.shopKnown!=='boolean')||(d.ownedLamp!==undefined&&typeof d.ownedLamp!=='boolean')||(d.lastLamp!==undefined&&(!d.lastLamp||!Number.isFinite(d.lastLamp.voltage)||!Number.isFinite(d.lastLamp.relative)||d.lastLamp.relative<0||d.lastLamp.relative>100||!['off','dim','bright'].includes(d.lastLamp.condition)||typeof d.lastLamp.mainLoad!=='boolean'))||
      !Number.isFinite(d.xp)||d.xp!<0||!Number.isFinite(d.cash)||d.cash!<0||!Number.isFinite(d.hints)||typeof d.message!=='string')return null;
    return d as GameState;
  }catch{return null}
}
