import fixture from './data/chargeFixture.json';
// M05 generator and M29 ElPower-inspired fictional test fixture.
// These values describe only the game's abstract vehicle and are not diagnostic thresholds for real cars.
export type ChargeFault='chargeControl'|'chargeRipple';
export type ChargeMode='off'|'idle'|'load';
export type ChargeRecord={kind:'battery'|'generator'|'ripple';mode:ChargeMode;value:number;afterRepair:boolean};
export const CHARGE_LABELS:Record<ChargeMode,string>={off:'Двигатель остановлен',idle:'Холостой ход',load:'Работа под нагрузкой'};
export const chargeRepairPart=(fault:ChargeFault)=>fixture.faults[fault].repairPart as 'regulator'|'rectifier';
export function chargeFixture(fault:ChargeFault,repaired:boolean,mode:ChargeMode,rippleDcMaintained=false){
 if(mode!=='off'&&!repaired&&fault==='chargeRipple'&&rippleDcMaintained)return {...fixture.healthy[mode],ripple:fixture.faults.chargeRipple[mode].ripple};
 return mode==='off'?fixture.off:(repaired?fixture.healthy:fixture.faults[fault])[mode];
}
// Signed branch currents of the same fictional DC source, not OEM current limits.
// The battery absorbs positive current; a bus below EMF discharges the battery.
// Kirchhoff: I_gen = I_consumers + I_battery. No separate hidden instrument state.
export const CHARGE_WIRES=['generatorOutput','batteryCharge'] as const;
export function chargeBranchCurrents({running,powered,voltage,emf,accessoryConductance,starterCurrent,baseDemand,acceptanceOhms}:{running:boolean;powered:boolean;voltage:number;emf:number;accessoryConductance:number;starterCurrent:number;baseDemand:number;acceptanceOhms:number}){
 if(!powered)return {generatorOutput:0,batteryCharge:0};
 if(!running)return {generatorOutput:0,batteryCharge:-(starterCurrent+voltage*accessoryConductance)};
 const consumption=baseDemand+voltage*accessoryConductance;
 // Bounded by consumption so a running alternator cannot absorb current
 // through its rectifier in this simple represented operating range.
 const batteryCharge=Math.max(-consumption,(voltage-emf)/acceptanceOhms);
 return {generatorOutput:consumption+batteryCharge,batteryCharge};
}
export function chargeWave(fault:ChargeFault,repaired:boolean,mode:ChargeMode,t:number):number{
 const f=chargeFixture(fault,repaired,mode);
 if(mode==='off')return 0;
 const ordinary=f.ripple*Math.sin(t*2*Math.PI*3);
 // Synthetic asymmetry of imperfect rectification, used only to teach comparison.
 return !repaired&&fault==='chargeRipple'?ordinary*(.7+.3*Math.cos(t*2*Math.PI)):ordinary;
}
const needed:[ChargeRecord['kind'],ChargeMode][]=[['battery','off'],['battery','idle'],['battery','load'],['generator','load'],['ripple','load']];
export function chargeProof(records:ChargeRecord[],fault:ChargeFault):boolean{
 return needed.every(([kind,mode])=>records.some(r=>!r.afterRepair&&r.kind===kind&&r.mode===mode&&r.value===chargeFixture(fault,false,mode)[kind]));
}
export function chargeRetest(records:ChargeRecord[]):boolean{
 return needed.every(([kind,mode])=>records.some(r=>r.afterRepair&&r.kind===kind&&r.mode===mode&&r.value===chargeFixture('chargeControl',true,mode)[kind]));
}

const KIND_LABELS:Record<ChargeRecord['kind'],string>={battery:'АКБ DC',generator:'Выход DC',ripple:'Переменная составляющая'};
export function chargeLatest(records:ChargeRecord[]):ChargeRecord[]{
 const map=new Map<string,ChargeRecord>();for(const r of records)map.set([r.afterRepair,r.mode,r.kind].join(':'),r);return [...map.values()];
}
export function chargeChecks(records:ChargeRecord[],afterRepair:boolean){
 const entered=chargeLatest(records).filter(r=>r.afterRepair===afterRepair);
 return needed.map(([kind,mode])=>({id:mode+'-'+kind,label:KIND_LABELS[kind]+' · '+CHARGE_LABELS[mode],record:entered.find(r=>r.mode===mode&&r.kind===kind)}));
}
export function chargeMissingText(records:ChargeRecord[],afterRepair:boolean){
 const missing=chargeChecks(records,afterRepair).filter(r=>!r.record);
 return missing.length?'Не записано '+(afterRepair?'после':'до')+' ремонта: '+missing.map(r=>r.label).join('; ')+'. Выбери указанный режим двигателя. АКБ DC: V⎓, АКБ + ↔ АКБ −; выход DC: V⎓, генератор B+ ↔ корпус; переменная составляющая: V~, та же пара на генераторе (или на АКБ). Подключи щупы и запиши показание.':'';
}
export function chargeDiagnosisFeedback(records:ChargeRecord[],fault:ChargeFault){
 const data=chargeChecks(records,false),at=(id:string)=>data.find(x=>x.id===id)?.record?.value;
 const missing=chargeMissingText(records,false);
 let detail='';
 const control=chargeFixture('chargeControl',false,'load'),ripple=chargeFixture('chargeRipple',false,'load'),fmt=(n:number)=>n.toFixed(2).replace('.',',');
 if(fault==='chargeRipple'&&at('load-ripple')===control.ripple&&at('load-battery')===control.battery&&at('load-generator')===control.generator)detail='Под нагрузкой записаны АКБ '+fmt(control.battery)+' В, выход '+fmt(control.generator)+' В и переменная составляющая '+fmt(control.ripple)+' В. В этой цепи DC низкое, но пульсации не избыточны; гипотеза выпрямителя не подтверждается.';
 else if(fault==='chargeControl'&&at('load-ripple')===ripple.ripple)detail='Под нагрузкой записана переменная составляющая '+fmt(ripple.ripple)+' В. Для этого генератора это избыточные пульсации; гипотеза только низкого DC при нормальных пульсациях не подтверждается.';
 return [detail,missing].filter(Boolean).join(' ')||'Выбранная гипотеза не подтверждена. Сопоставь АКБ в покое и двух рабочих режимах, выход и пульсации под нагрузкой.';
}
