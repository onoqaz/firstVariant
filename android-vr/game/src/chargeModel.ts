// M05 generator and M29 ElPower-inspired fictional test fixture.
// These values describe only the game's abstract vehicle and are not diagnostic thresholds for real cars.
export type ChargeFault='chargeControl'|'chargeRipple';
export type ChargeMode='off'|'idle'|'load';
export type ChargeRecord={kind:'battery'|'generator'|'ripple';mode:ChargeMode;value:number;afterRepair:boolean};
export const CHARGE_LABELS:Record<ChargeMode,string>={off:'Двигатель остановлен',idle:'Холостой ход',load:'Работа под нагрузкой'};
export function chargeFixture(fault:ChargeFault,repaired:boolean,mode:ChargeMode){
 if(mode==='off')return {battery:12.4,generator:12.4,ripple:0};
 const load=mode==='load';
 if(!repaired&&fault==='chargeControl')return {battery:load?12.3:12.9,generator:load?12.4:13.0,ripple:load?.12:.09};
 if(!repaired&&fault==='chargeRipple')return {battery:load?12.8:13.7,generator:load?12.9:13.8,ripple:load?.75:.60};
 return {battery:load?13.8:14.0,generator:load?13.9:14.1,ripple:load?.12:.08};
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
 if(fault==='chargeRipple'&&at('load-ripple')===.12&&at('load-battery')===12.3&&at('load-generator')===12.4)detail='Под нагрузкой записаны АКБ 12,30 В, выход 12,40 В и переменная составляющая 0,12 В. В этой цепи DC низкое, но пульсации не избыточны; гипотеза выпрямителя не подтверждается.';
 else if(fault==='chargeControl'&&at('load-ripple')===.75)detail='Под нагрузкой записана переменная составляющая 0,75 В. Для этого генератора это избыточные пульсации; гипотеза только низкого DC при нормальных пульсациях не подтверждается.';
 return [detail,missing].filter(Boolean).join(' ')||'Выбранная гипотеза не подтверждена. Сопоставь АКБ в покое и двух рабочих режимах, выход и пульсации под нагрузкой.';
}
