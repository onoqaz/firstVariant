// Fictional two-point ECT divider, not real pinout/specification. TI SSZT690, HELLA ECT principles.
// R(T) is the fictional resistance curve (20 °C 2490 Ω, 80 °C 330 Ω); ADC uses the healthy curve.
export type NtcFault='ntcBias'|'ntcReturn';
export const isNtc=(f:unknown):f is NtcFault=>f==='ntcBias'||f==='ntcReturn';
export const TEMPS=[20,80] as const;
export type NtcTemp=typeof TEMPS[number];
export const NTC_KINDS=['thermometer','scan','source','signal','return','resistance'] as const;
export type NtcKind=typeof NTC_KINDS[number];
export type NtcRecord={kind:NtcKind;temp:NtcTemp;value:number;afterRepair:boolean};
// The public observation contract owns both labels and accepted meter pairs.
// No target value or fault identity enters the projection consumed by views.
type NtcObservationSpec={label:string;matrixLabel:string;conditions:string;unit:'°C'|'Ω'|'В';method:'thermometer'|'scan'|'V'|'ohm';pair?:readonly [string,string]};
export const NTC_OBSERVATIONS:Readonly<Record<NtcKind,NtcObservationSpec>>={
 thermometer:{label:'Независимый термометр',matrixLabel:'Независимый термометр',conditions:'независимый термометр',unit:'°C',method:'thermometer'},
 scan:{label:'Сканер: ECT',matrixLabel:'ECT сканера',conditions:'питание включено, разъём соединён',unit:'°C',method:'scan'},
 source:{label:'Источник 5 В',matrixLabel:'V⎓ · источник 5 В ↔ опорная масса ЭБУ',conditions:'V⎓ · источник ↔ опорная масса ЭБУ, питание включено',unit:'В',method:'V',pair:['ntcSupply','ntcGround']},
 signal:{label:'Сигнальный вход ЭБУ',matrixLabel:'V⎓ · вход ECT ↔ опорная масса ЭБУ',conditions:'V⎓ · вход ECT ↔ опорная масса ЭБУ, питание включено',unit:'В',method:'V',pair:['ntcInput','ntcGround']},
 return:{label:'Падение на линии сигнальной массы ECT',matrixLabel:'V⎓ · сигнальная масса ECT ↔ опорная масса ЭБУ',conditions:'V⎓ · сигнальная масса ECT ↔ опорная масса ЭБУ, питание включено',unit:'В',method:'V',pair:['ntcReturn','ntcGround']},
 resistance:{label:'Сопротивление снятого с цепи NTC',matrixLabel:'Ω · выводы NTC 1 ↔ 2 (X3 снят)',conditions:'Ω · питание отключено, разъём разъединён, выводы 1 ↔ 2 NTC',unit:'Ω',method:'ohm',pair:['ntcPin1','ntcPin2']}
};
export const NTC_LABELS=Object.fromEntries(NTC_KINDS.map(kind=>[kind,NTC_OBSERVATIONS[kind].label])) as Record<NtcKind,string>;
export const ntcUnit=(kind:NtcKind)=>NTC_OBSERVATIONS[kind].unit;
export const NTC_OBSERVATION_COUNT=TEMPS.length*NTC_KINDS.length;
export function ntcObservedRows(records:readonly NtcRecord[],afterRepair:boolean){
 return TEMPS.flatMap(temp=>NTC_KINDS.map(kind=>({
  id:temp+'-'+kind,temp,kind,...NTC_OBSERVATIONS[kind],
  record:records.find(r=>r.temp===temp&&r.kind===kind&&r.afterRepair===afterRepair)
 })));
}
const r2=(v:number)=>Math.round(v*100)/100;
export function ntcFixture(fault:NtcFault,repaired:boolean,temp:NtcTemp){
 const healthy=temp===20?2490:330;
 const resistance=healthy*(!repaired&&fault==='ntcBias'?2:1);
 const ret=!repaired&&fault==='ntcReturn'?1000:0,source=5,pull=2490;
 const current=source/(pull+resistance+ret);
 const beta=Math.log(2490/330)/(1/293.15-1/353.15);
 const received=resistance+ret;
 const scan=Math.round(1/(1/293.15+Math.log(received/2490)/beta)-273.15);
 return {thermometer:temp,scan,source,signal:r2(current*received),return:r2(current*ret),resistance};
}
export const ntcProof=(records:NtcRecord[],fault:NtcFault,afterRepair=false)=>TEMPS.every(temp=>NTC_KINDS.every(kind=>records.some(r=>r.temp===temp&&r.kind===kind&&r.afterRepair===afterRepair&&r.value===ntcFixture(fault,afterRepair,temp)[kind])));
export function ntcLatest(records:NtcRecord[],r:NtcRecord){return [...records.filter(x=>x.kind!==r.kind||x.temp!==r.temp||x.afterRepair!==r.afterRepair),r];}
export function validNtcRecords(records:unknown,fault:NtcFault):records is NtcRecord[]{
 return Array.isArray(records)&&records.length<=2*NTC_OBSERVATION_COUNT&&records.every(r=>r&&TEMPS.includes(r.temp)&&NTC_KINDS.includes(r.kind)&&typeof r.afterRepair==='boolean'&&r.value===ntcFixture(fault,r.afterRepair,r.temp)[r.kind as NtcKind])&&new Set(records.map(r=>r.kind+':'+r.temp+':'+r.afterRepair)).size===records.length;
}
export const ntcRecordText=(r:NtcRecord)=>NTC_LABELS[r.kind]+': '+r.value.toFixed(r.kind==='signal'||r.kind==='return'||r.kind==='source'?2:0)+' '+ntcUnit(r.kind)+' · '+(r.temp===20?'холодная':'прогретая')+' точка';

type NtcConditionState={lights:boolean;isolated?:boolean;ntcUnplugged?:boolean;red:unknown;black:unknown;clampWire?:unknown;phase:string};
type NtcPhysicalState=Omit<NtcConditionState,'phase'>;
const activeStage=(s:NtcConditionState)=>s.phase==='diagnose'||s.phase==='retest';
const matchesPair=(s:NtcPhysicalState,pair:readonly [string,string]|undefined)=>!!pair&&((s.red===pair[0]&&s.black===pair[1])||(s.red===pair[1]&&s.black===pair[0]));
// Meter capability remains phase-free. Action/UI guards still own lifecycle.
type NtcPhysicalCheck=readonly [accept:(s:NtcPhysicalState)=>boolean,message:string];
const POWERED_CHECKS:readonly NtcPhysicalCheck[]=[
 [s=>!s.ntcUnplugged,'соедини разъём X3'],
 [s=>!s.isolated,'подключи питание цепи'],
 [s=>s.lights,'включи цепь ECT']
];
const RESISTANCE_CHECKS:readonly NtcPhysicalCheck[]=[
 [s=>!s.lights,'выключи цепь ECT'],
 [s=>!!s.isolated,'отключи питание'],
 [s=>!!s.ntcUnplugged,'разъедини X3'],
 [s=>matchesPair(s,NTC_OBSERVATIONS.resistance.pair),'выбери два вывода самого NTC (1 и 2)']
];
function conditionsSatisfied(s:NtcPhysicalState,checks:readonly NtcPhysicalCheck[]):boolean{
 for(const [accept] of checks)if(!accept(s))return false;
 return true;
}
function missingPhysical(s:NtcPhysicalState,checks:readonly NtcPhysicalCheck[]):string[]{
 const missing:string[]=[];
 for(const [accept,message] of checks)if(!accept(s))missing.push(message);
 return missing;
}
export function ntcMeterKind(s:NtcPhysicalState&{mode:string}):NtcKind|null{
 if(s.mode==='ohm')return conditionsSatisfied(s,RESISTANCE_CHECKS)?'resistance':null;
 if(s.mode!=='V'||!conditionsSatisfied(s,POWERED_CHECKS))return null;
 return NTC_KINDS.find(kind=>NTC_OBSERVATIONS[kind].method==='V'&&matchesPair(s,NTC_OBSERVATIONS[kind].pair))??null;
}
export function ntcConnectorProblem(s:NtcConditionState):string|null{
 if(!activeStage(s))return 'Разъём ECT доступен при диагностике и контроле результата.';
 const missing:string[]=[];
 if(s.lights)missing.push('Останови систему (выключи цепь ECT)');
 if(s.red||s.black||s.clampWire)missing.push('Сними щупы');
 if(!s.isolated)missing.push('Отключи питание цепи');
 return missing.length?missing.join('. ')+'.':null;
}
function ntcPoweredProblem(s:NtcConditionState,label:string):string|null{
 if(!activeStage(s))return 'Наблюдение доступно при диагностике и контроле результата.';
 const missing=missingPhysical(s,POWERED_CHECKS);
 return missing.length?'Для '+label+': '+missing.join('; ')+'.':null;
}
export const ntcScanProblem=(s:NtcConditionState)=>ntcPoweredProblem(s,'сканера');
export const ntcVoltageProblem=(s:NtcConditionState)=>ntcPoweredProblem(s,'замера напряжения');
export function ntcResistanceProblem(s:NtcConditionState):string|null{
 if(!activeStage(s))return 'Сопротивление доступно при диагностике и контроле.';
 const missing=missingPhysical(s,RESISTANCE_CHECKS);
 return missing.length?'Ω: '+missing.join('; ')+'.':null;
}
