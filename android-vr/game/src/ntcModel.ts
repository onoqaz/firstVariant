// Fictional two-point ECT divider, not real pinout/specification. TI SSZT690, HELLA ECT principles.
// R(T) is the fictional resistance curve (20 °C 2490 Ω, 80 °C 330 Ω); ADC uses the healthy curve.
export type NtcFault='ntcBias'|'ntcReturn';
export const isNtc=(f:unknown):f is NtcFault=>f==='ntcBias'||f==='ntcReturn';
export const TEMPS=[20,80] as const;
export type NtcTemp=typeof TEMPS[number];
export const NTC_KINDS=['thermometer','scan','source','signal','return','resistance'] as const;
export type NtcKind=typeof NTC_KINDS[number];
export type NtcRecord={kind:NtcKind;temp:NtcTemp;value:number;afterRepair:boolean};
export const NTC_LABELS:Record<NtcKind,string>={thermometer:'Независимый термометр',scan:'Сканер: ECT',source:'Источник 5 В',signal:'Сигнальный вход ЭБУ',return:'Падение на обратной ветви',resistance:'Сопротивление снятого с цепи NTC'};
export const ntcUnit=(kind:NtcKind)=>kind==='thermometer'||kind==='scan'?'°C':kind==='resistance'?'Ω':'В';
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
 return Array.isArray(records)&&records.length<=24&&records.every(r=>r&&TEMPS.includes(r.temp)&&NTC_KINDS.includes(r.kind)&&typeof r.afterRepair==='boolean'&&r.value===ntcFixture(fault,r.afterRepair,r.temp)[r.kind as NtcKind])&&new Set(records.map(r=>r.kind+':'+r.temp+':'+r.afterRepair)).size===records.length;
}
export const ntcRecordText=(r:NtcRecord)=>NTC_LABELS[r.kind]+': '+r.value.toFixed(r.kind==='signal'||r.kind==='return'||r.kind==='source'?2:0)+' '+ntcUnit(r.kind)+' · '+(r.temp===20?'холодная':'прогретая')+' точка';

type NtcConditionState={lights:boolean;isolated?:boolean;ntcUnplugged?:boolean;red:unknown;black:unknown;clampWire?:unknown;phase:string};
const activeStage=(s:NtcConditionState)=>s.phase==='diagnose'||s.phase==='retest';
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
 const missing:string[]=[];
 if(s.ntcUnplugged)missing.push('соедини разъём X3');
 if(s.isolated)missing.push('подключи питание цепи');
 if(!s.lights)missing.push('включи цепь ECT');
 return missing.length?'Для '+label+': '+missing.join('; ')+'.':null;
}
export const ntcScanProblem=(s:NtcConditionState)=>ntcPoweredProblem(s,'сканера');
export const ntcVoltageProblem=(s:NtcConditionState)=>ntcPoweredProblem(s,'замера напряжения');
export function ntcResistanceProblem(s:NtcConditionState):string|null{
 if(!activeStage(s))return 'Сопротивление доступно при диагностике и контроле.';
 const missing:string[]=[];
 if(s.lights)missing.push('выключи цепь ECT');
 if(!s.isolated)missing.push('отключи питание');
 if(!s.ntcUnplugged)missing.push('разъедини X3');
 if(!((s.red==='ntcPin1'&&s.black==='ntcPin2')||(s.red==='ntcPin2'&&s.black==='ntcPin1')))missing.push('выбери два вывода самого NTC (1 и 2)');
 return missing.length?'Ω: '+missing.join('; ')+'.':null;
}
