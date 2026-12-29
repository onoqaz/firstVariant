import {inFamily,lampFaultFor} from './data/orderCatalog';
import {lampEvidencePort,lampEvidenceRows,lampConditionTextUid,lampCompareTextUid,requiredLampRow} from './headlampModel';
import {text} from './data/texts';
import {isTiming,TIMING_MODES,timingKinds,timingRecordText,TRIM_MODES,TRIM_PIDS,trimNames,trimNodeLabel,trimRecordText} from './engineEvidenceModel';
import {isNtc,TEMPS,NTC_KINDS,NTC_LABELS,ntcUnit} from './ntcModel';
import {traceReady,traceInstruction} from './doorWork';
// Evidence checklists describe the player's recorded observations, not the hidden fault.
// Acceptance remains in hasProof/hasRetest; a checkmark never certifies a diagnosis.
import type {Fault,GameState,Measurement,Point} from './model';
import {SMOKE_ZONES} from './advancedModel';
import {SENSOR_MODES,SENSOR_KINDS,type SensorKind} from './sensorModel';
import {EXTRA_POINTS,SENSOR_POINTS,sensorPartialValues,pairPoints,isCharge,isBody,isSleep,isSensor,isStarter,isRelay} from './instrument';
import {bodyMissingText} from './bodyModel';
import {chargeMissingText} from './chargeModel';
import {sleepMissingText} from './sleepModel';

export type EvidenceRow={id:string;label:string;conditions:string;recorded:boolean;observed?:string;missingPoints?:string[]};
export type EvidencePlan={rows:EvidenceRow[];alternative:boolean;comparison:string};
export const SENSOR_LABELS:Record<SensorKind,string>={scan:'Сканер: входы A/B',reference:'Опора: источник / A / B',ground:'Масса: A / B',signalA:'Канал A: датчик / вход',signalB:'Канал B: датчик / вход'};
const mixture=(f:Fault)=>inFamily(f,'mixture');
const signal=(f:Fault)=>inFamily(f,'signal');
const fmt=(n:number)=>n.toFixed(2).replace('.',',');
const voltageRow=(s:GameState,after:boolean,id:string,label:string,red:Point,black:Point,loaded:boolean,condition:string):EvidenceRow=>{
 const entry=[...s.readings].reverse().find((r:Measurement)=>r.afterRepair===after&&r.lights===loaded&&pairPoints(r.red,r.black,red,black));
 return {id,label,conditions:'V⎓ · '+condition,recorded:!!entry,observed:entry?fmt(Math.abs(entry.value))+' В (по модулю)':undefined};
};
// Headlamp checklist and proof consume the same branch definitions and actual journal.
// Display latest observation, while proof retains the previous any-valid-record rule.
function headlampPlan(s:GameState,after:boolean):EvidencePlan{
 return {alternative:!after,comparison:text(lampCompareTextUid(after)),rows:lampEvidenceRows(lampEvidencePort(s.readings),after).map(({definition,latest})=>({
  id:definition.id,label:text(definition.labelTextUid),conditions:'V⎓ · '+text(lampConditionTextUid),recorded:!!latest,observed:latest?fmt(Math.abs(latest.value))+' В (по модулю)':undefined
 }))};
}
// Per-family neutral measurement routes: branches are symmetric, not keyed by the actual cause.
// For light and starter the player needs only the measurements supporting their chosen hypothesis.
export function classicPlan(s:GameState,after:boolean):EvidencePlan {
 const row=(id:string,label:string,a:Point,b:Point,loaded=true,condition=isStarter(s.variant)?'при пусковой нагрузке':text(lampConditionTextUid))=>voltageRow(s,after,id,label,a,b,loaded,condition);
 if(after)return isStarter(s.variant)?{alternative:false,comparison:text(lampCompareTextUid(true)),rows:[row('starter-retest','Напряжение стартера: 30 ↔ 31 (плюс ↔ масса двигателя)','starterPlus','starterMinus')]}:headlampPlan(s,true);
 if(isStarter(s.variant))return {alternative:true,comparison:'АКБ в покое и под пуском — проверка источника; если источник держит нагрузку, локализуй потерю на силовом участке.',rows:[
  row('battery-rest','АКБ: 30 (+) ↔ 31 (−)','batteryPlus','batteryMinus',false,'без пусковой нагрузки, питание подключено'),
  row('battery-load','АКБ: 30 (+) ↔ 31 (−)','batteryPlus','batteryMinus'),
  row('starter-plus','Падение на плюсе: АКБ + ↔ плюс стартера (30)','batteryPlus','starterPlus'),
  row('starter-ground','Падение по массе: масса двигателя ↔ АКБ − (31)','starterMinus','batteryMinus')
 ]};
 if(isRelay(s.variant)){
 const windingLabel='Обмотка реле K1: 86 ↔ 85 (или АКБ − / 31)';
 const winding=row('relay-command',windingLabel,'relayCoil','relayReturn');
 return {alternative:false,comparison:'S1 — источник команды. Сопоставь питание K1/30, падение между 30 и 87 и напряжение между выводами обмотки 86 и 85. В этой цепи 85 напрямую соединён с 31. Команда не равна замкнутому контакту.',rows:[
  row('relay-feed','Питание K1: 30 ↔ 31 (АКБ −)','relayIn','batteryMinus'),
  row('relay-contact','Силовой контакт K1: 30 ↔ 87','relayIn','relayOut'),
  winding.recorded?winding:row('relay-command',windingLabel,'relayCoil','batteryMinus')
 ]};
 }
 return headlampPlan(s,false);
}
function timingPlan(s:GameState,after:boolean):EvidencePlan{
 const names={command:'Целевой угол сканера',event:'Курсоры ВМТ и искры',thermometer:'Независимый термометр',ecuTemperature:'Температура ЭБУ и ограничение',phase:'Отдельная угловая опора CKP/CMP',input:'Независимый отчёт входа'} as const;
 const rows=TIMING_MODES.flatMap(mode=>timingKinds.map(kind=>{
  const r=(s.timingRecords||[]).find(x=>x.mode===mode&&x.kind===kind&&x.afterRepair===after);
  return {id:mode+'-'+kind,label:(mode==='idle'?'A · 1000':'B · 1500')+' · '+names[kind],conditions:kind==='event'?'двухканальный архив; общая опора, выбраны два отдельных фронта, 2–5 мс/дел':kind==='input'?'архив остановлен, щупы сняты, питание отключено':'архив активен; конкретный режим',recorded:!!r,observed:r?timingRecordText(r):undefined};
 }));
 return {rows,alternative:false,comparison:'Сопоставь цель и действительную искру, независимую фазовую опору и два наблюдения температуры. Одинаковый PID не заменяет независимый тест.'};
}
function trimPlan(s:GameState,after:boolean):EvidencePlan{
 const rows:EvidenceRow[]=[];
 for(const mode of TRIM_MODES){
  const tag=mode==='idle'?'A · ХХ':'B · нагрузка',records=(s.trim?.records||[]).filter(x=>x.mode===mode&&x.afterRepair===after);
  const pids=records.filter(x=>x.kind==='pid'&&x.adapted===after);
  const missing=TRIM_PIDS.filter(pid=>!pids.some(x=>x.kind==='pid'&&x.pid===pid)).map(pid=>trimNames[pid]);
  rows.push({id:mode+'-pids',label:tag+' · PID STFT/LTFT/λ/запрос',conditions:'B1, closed loop'+(after?', документированный цикл модели завершён':''),recorded:missing.length===0,missingPoints:missing,observed:pids.length?pids.map(trimRecordText).join(' · '):undefined});
  const flow=records.find(r=>r.kind==='flow');
  rows.push({id:mode+'-flow',label:tag+' · независимая подача',conditions:'сравнимый активный режим, независимый отчёт',recorded:!!flow,observed:flow?trimRecordText(flow):undefined});
  const pairs=[['source','ground'],['feed','ground'],['source','feed']] as const;
  const found=pairs.map(([a,b])=>records.find(r=>r.kind==='feed'&&((r.red===a&&r.black===b)||(r.red===b&&r.black===a))));
  rows.push({id:mode+'-feed',label:tag+' · питание нагрузки',conditions:'V⎓ · под заданной нагрузкой, три пары',recorded:found.every(Boolean),missingPoints:pairs.filter((_,i)=>!found[i]).map(([a,b])=>trimNodeLabel[a]+' ↔ '+trimNodeLabel[b]),observed:found.filter((r):r is NonNullable<typeof r>=>!!r).map(trimRecordText).join(' · ')||undefined});
 }
 SMOKE_ZONES.forEach(zone=>{const r=(s.mixture||[]).find(x=>x.kind==='smoke'&&x.target===zone&&x.afterRepair===after);rows.push({id:'smoke-'+zone,label:'Трассер: '+zone,conditions:'двигатель остановлен, питание отключено',recorded:!!r,observed:r?(r.value?'выход виден':'выход не обнаружен'):undefined});});
 return {rows,alternative:false,comparison:'Банк и условия обязательны. Сравни оба набора STFT/LTFT и независимую подачу, питание под нагрузкой и герметичность; одна коррекция не доказывает причину.'};
}
function mixturePlan(s:GameState,after:boolean):EvidencePlan{
 const rows:EvidenceRow[]=[];
 const record=(kind:'scan'|'smoke'|'fuel',target:string,label:string,conditions:string)=>{
  const r=[...(s.mixture||[])].reverse().find(x=>x.afterRepair===after&&x.kind===kind&&x.target===target);
  // Older fuel records require only kind; the current reducer stores target "load".
  const saved=kind==='fuel'?(r||[...(s.mixture||[])].reverse().find(x=>x.afterRepair===after&&x.kind==='fuel')):r;
  rows.push({id:kind+'-'+target,label,conditions,recorded:!!saved,observed:saved?(kind==='scan'?saved.value+' %':kind==='fuel'?saved.value+'/100':saved.value?'выход виден':'выход не обнаружен'):undefined});
 };
 record('scan','idle','Коррекция: холостой ход','двигатель работает, питание подключено');
 record('scan','load','Коррекция: работа под нагрузкой','двигатель работает, питание подключено');
 record('fuel','load','Индекс подачи','двигатель работает, питание подключено');
 SMOKE_ZONES.forEach(zone=>record('smoke',zone,'Трассер: '+zone,'двигатель остановлен, питание отключено'));
 return {rows,alternative:false,comparison:'Сравни коррекции холостого хода и нагрузки, все три участка герметичности и индекс подачи; одного кода недостаточно.'};
}
function signalPlan(s:GameState,after:boolean):EvidencePlan{
 const definitions=[['scope','Двухканальная запись','двигатель работает; A/B — разные стороны соединения, опора — масса; A+B, 2–5 мс/дел'],['motor','Сравнительный вклад цилиндров','двигатель работает; мотортестер'],['mechanical','Независимый механический контроль',s.mechanicalProtocol?'двигатель остановлен, приборы сняты, питание отключено; сравни четыре пика отдельного архива':'двигатель работает; запиши отдельный контроль']] as const;
 return {alternative:false,comparison:'Сопоставь разницу двух сигналов, вклад цилиндров и независимый механический контроль. Один показатель не доказывает механическую причину.',rows:definitions.map(([kind,label,conditions])=>{
  const r=[...(s.signal||[])].reverse().find(x=>x.afterRepair===after&&x.kind===kind);
  return {id:kind,label,conditions,recorded:!!r,observed:r?(kind==='scope'?(r.value?'пропуски импульсов':'формы совпадают'):r.value+'/100'):undefined};
 })};
}
export function sensorPlan(s:GameState,after:boolean):EvidencePlan{
 const rows=SENSOR_MODES.flatMap(mode=>SENSOR_KINDS.map(kind=>{
  const r=[...(s.sensor||[])].reverse().find(x=>x.afterRepair===after&&x.kind===kind&&x.mode===mode);
  const missingPoints=kind==='scan'?undefined:r?[]:SENSOR_POINTS[kind].filter((_,i)=>sensorPartialValues(s.instrumentReadings||[],mode,after,kind)[i]===null).map(p=>EXTRA_POINTS[p]);
  return {id:mode+'-'+kind,label:'Положение '+mode+' · '+SENSOR_LABELS[kind],conditions:kind==='scan'?'включи датчики, запиши сканер A/B':'включи датчики, V⎓: вывод ↔ АКБ −',recorded:!!r,observed:r?r.values.map(fmt).join(' / ')+' В':undefined,missingPoints};
 }));
 return {rows,alternative:false,comparison:'Сравни источник и обе опоры, обе массы, сигналы до соединения и на входах в двух положениях. Сканер показывает симптом, а не причину.'};
}
export function careerEvidence(s:GameState,after=s.repaired):EvidencePlan{
 if(isNtc(s.variant))return {alternative:false,comparison:'Сравни независимый термометр со сканером и входным напряжением. Измерь падение обратной ветви под питанием, а характеристику NTC отдельно, на отключённом датчике.',rows:TEMPS.flatMap(temp=>NTC_KINDS.map(kind=>{
  const r=(s.ntc||[]).find(x=>x.temp===temp&&x.kind===kind&&x.afterRepair===after);
  const condition=kind==='thermometer'?'независимый термометр':kind==='scan'?'питание включено, разъём соединён':kind==='resistance'?'Ω · питание отключено, разъём разъединён, выводы 1 ↔ 2 NTC':kind==='source'?'V⎓ · источник ↔ опорная масса ЭБУ, питание включено':kind==='signal'?'V⎓ · вход ECT ↔ опорная масса ЭБУ, питание включено':'V⎓ · возврат ECT ↔ опорная масса ЭБУ, питание включено';
  return {id:temp+'-'+kind,label:temp+' °C · '+NTC_LABELS[kind],conditions:condition,recorded:!!r,observed:r?fmt(r.value)+' '+ntcUnit(kind):undefined};
 }))};
 if(isTiming(s.variant))return timingPlan(s,after);
 if(mixture(s.variant))return s.trim?trimPlan(s,after):mixturePlan(s,after);
 if(signal(s.variant))return signalPlan(s,after);
 if(isSensor(s.variant))return sensorPlan(s,after);
 return classicPlan(s,after);
}
const requiredFor:Partial<Record<Fault,string[]>>={
 battery:['battery-rest','battery-load'],starterSupply:['battery-load','starter-plus'],starterGround:['battery-load','starter-ground'],relay:['relay-feed','relay-contact','relay-command'],relayControl:['relay-feed','relay-contact','relay-command']
};
const requiredRows=(fault:Fault):string[]|undefined=>{
 const lamp=lampFaultFor(fault);return lamp?[requiredLampRow(lamp)]:requiredFor[fault];
};
const describeRow=(row:EvidenceRow)=>row.label+(row.missingPoints?.length?' — ещё '+row.missingPoints.join(', '):'')+' ('+row.conditions+')';
function missingRows(rows:EvidenceRow[],after:boolean):string{
 const missing=rows.filter(row=>!row.recorded);
 return missing.length?'Не записано '+(after?'после':'до')+' ремонта: '+missing.slice(0,4).map(describeRow).join('; ')+'.'+(missing.length>4?' Ещё '+(missing.length-4)+' групп — в списке проверок.':''):'';
}
export function orderMissing(s:GameState,after:boolean,attempt?:Fault):string{
 if(isBody(s.variant))return [bodyMissingText(s.body||[],after),s.doorWork&&!traceReady(s.doorWork,after)?traceInstruction(s.doorWork,after):''].filter(Boolean).join(' ');
 if(isCharge(s.variant))return chargeMissingText(s.charge||[],after);
 if(isSleep(s.variant))return sleepMissingText(s.sleep||[],after);
 const plan=careerEvidence(s,after);
 const wanted=attempt&&!after?requiredRows(attempt):undefined;
 return missingRows(wanted?plan.rows.filter(r=>wanted.includes(r.id)):plan.rows,after);
}
export function compareAdvice(s:GameState,after:boolean):string{
 if(isBody(s.variant))return 'Сопоставь питание, ток и движение в A/B с независимым контролем направляющей.';
 if(isCharge(s.variant))return 'Сопоставь АКБ в покое и двух рабочих режимах, выход и пульсации под нагрузкой.';
 if(isSleep(s.variant))return 'Сопоставь ток после ожидания, статус сети и падения на трёх предохранителях.';
 return careerEvidence(s,after).comparison;
}
export function failedEvidence(s:GameState,attempt:Fault):string{
 const missing=orderMissing(s,false,attempt);
 if(missing)return 'Нет достаточного доказательства. '+missing;
 const plan=careerEvidence(s,false),ids=requiredRows(attempt);
 const chosen=ids?plan.rows.filter(r=>ids.includes(r.id)):plan.rows;
 // These are actual journal observations; no expected values or hidden fault are reported.
 const selected=isSensor(s.variant)?chosen.filter(r=>r.id.startsWith((s.sensorMode||'A')+'-')):chosen;
 const recorded=selected.filter(r=>r.recorded&&r.observed).map(r=>r.label+': '+r.observed);
 return 'Записи получены, но выбранная гипотеза не подтверждается.'+(recorded.length?' Записано: '+recorded.join('; ')+'.':'')+' '+compareAdvice(s,false);
}
// These conditions intentionally mirror the existing issue gate. Charge and body use recorded
// evidence across mutually exclusive modes; do not require needless restart after control.
export function retestCondition(s:GameState):string{
 if(isTiming(s.variant))return s.isolated?'Подключи питание модели.':s.lights?'':'Включи просмотр архива после завершения независимых тестов.';
 if(isNtc(s.variant))return s.ntcUnplugged?'Соедини разъём ECT.':s.isolated?'Подключи питание цепи ECT.':!s.lights?'Включи цепь ECT.':'';
 if(isBody(s.variant)||isCharge(s.variant))return '';
 if(isSleep(s.variant))return s.isolated?'Подключи питание цепи и дождись 20 минут после пробуждения.':(s.sleepMinutes||0)<20?'Подожди 20 минут после пробуждения сети.':'';
 if(s.lights)return '';
 const condition=isSensor(s.variant)?'Включи датчики.':mixture(s.variant)||signal(s.variant)?'Запусти двигатель.':isStarter(s.variant)?'Включи пусковую нагрузку.':'Включи фары.';
 return (s.isolated?'Подключи питание цепи. ':'')+condition;
}
export function failedRetest(s:GameState):string{
 const missing=orderMissing(s,true);
 return missing||retestCondition(s)||'Контрольные записи не подтверждают восстановление. '+compareAdvice(s,true);
}
export function mentorEvidence(s:GameState,after:boolean,proofReady:boolean):string{
 if(after&&proofReady)return retestCondition(s)||'Все нужные контрольные записи получены. Можно выдать автомобиль.';
 if(after)return orderMissing(s,true)||'Контрольные записи пока не подтверждают восстановление. '+compareAdvice(s,true);
 const plan=careerEvidence(s,false);
 if(!isBody(s.variant)&&!isCharge(s.variant)&&!isSleep(s.variant)&&plan.alternative){
  const remaining=plan.rows.filter(r=>!r.recorded);
  return (remaining.length?'Возможные ещё не записанные проверки: '+remaining.map(describeRow).join('; ')+'. ':'')+plan.comparison;
 }
 return orderMissing(s,false)||compareAdvice(s,false);
}
