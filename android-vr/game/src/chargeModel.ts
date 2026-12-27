// M05 generator and M29 ElPower-inspired fictional test fixture.
// These values describe only the game's abstract vehicle and are not diagnostic thresholds for real cars.
export type ChargeFault='chargeControl'|'chargeRipple';
export type ChargeMode='off'|'idle'|'load';
export type ChargeRecord={kind:'battery'|'generator'|'ripple';mode:ChargeMode;value:number;afterRepair:boolean};
export const CHARGE_LABELS:Record<ChargeMode,string>={off:'Двигатель остановлен',idle:'Холостой ход модели',load:'Нагрузочный режим модели'};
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
