// Closed virtual intake/exhaust fixture, normalized airflow and relative pressure units.
// Fuel metering is an input; a downstream leak adds air without
// matching fuel in the affected runner. These ratios are not real thresholds.
import data from './data/diagnosticSandbox.json';
import {withMember,uniqueSubset} from './assemblyKit';
import type {SmokeZone} from './advancedModel';
import {text,type TextUid} from './data/texts';
export type IntakeFault={cylinder:number;zone:SmokeZone;extraAir:number}|null;
export type IntakeWork={removed:SmokeZone|null;replaced:SmokeZone[]};
export type IntakeAction={type:'remove';zone:SmokeZone}|{type:'inspect'|'reinstall'|'replace'};
export const INTAKE=data.intake;
export const INTAKE_ZONES=INTAKE.zones as SmokeZone[];
// The upstream element limits metered air; this is not a downstream leak.
// Normalized steady-state demand, no real MAF reading or pressure threshold.
export function intakeFlow(rotating:boolean,regime:'idle'|'raised',restricted:boolean,exhaustRestricted=false){
 const p=INTAKE.flow,demand=regime==='raised'?p.raisedDemand:p.idleDemand;
 const filterCapacity=restricted?p.restrictedCapacity:p.unrestrictedCapacity,exhaustCapacity=exhaustRestricted?p.exhaustRestrictedCapacity:p.exhaustCapacity;
 const delivered=rotating?Math.min(demand,filterCapacity,exhaustCapacity):0;
 // Relative loss rises with actual flow in this fictional comparison.
 // Upstream intake element and downstream exhaust are separate resistances.
 const loss=(coefficient:number)=>Math.round(coefficient*(delivered/p.raisedDemand)**2*10)/10;
 const filterDrop=rotating?loss(restricted?p.filterRestrictedLoss:p.filterLoss):null;
 const exhaustPressure=rotating?loss(exhaustRestricted?p.exhaustRestrictedLoss:p.exhaustLoss):null;
 return {demand,delivered,fraction:delivered/demand,filterDrop,exhaustPressure,filterBaseline:rotating?loss(p.filterLoss):null,exhaustBaseline:rotating?loss(p.exhaustLoss):null};
}
export const intakeInitial=():IntakeWork=>({removed:null,replaced:[]});
export const intakeOpen=(w:IntakeWork)=>w.removed!==null;
export const intakeLeaks=(w:IntakeWork,f:IntakeFault,zone:SmokeZone)=>!!f&&f.zone===zone&&!w.replaced.includes(zone);
export function intakeMixture(w:IntakeWork,f:IntakeFault,cylinder:number,meteredAir:number,meteredFuel:number){
 const unmeteredAir=f?.cylinder===cylinder&&meteredAir>0&&intakeLeaks(w,f,f.zone)?f.extraAir:0;
 const air=meteredAir+unmeteredAir,fuel=meteredFuel;
 const ratio=fuel>0?air/fuel:null;
 return {air,meteredAir,unmeteredAir,fuel,ratio,mixtureOK:ratio!==null&&ratio>=INTAKE.mixtureMin&&ratio<=INTAKE.mixtureMax};
}
export function intakeReduce(w:IntakeWork,a:IntakeAction,safe:boolean,connected:boolean):{state:IntakeWork;message:string}{
 const say=(id:TextUid,state=w)=>({state,message:text(id)});
 if(!safe)return say('text.sandbox.intake.safe');
 if(connected)return say('text.sandbox.intake.disconnect');
 if(a.type==='remove'&&!w.removed&&INTAKE_ZONES.includes(a.zone))return say('text.sandbox.intake.removed',{...w,removed:a.zone});
 if(!w.removed)return say('text.sandbox.intake.choose');
 if(a.type==='inspect')return say('text.sandbox.intake.inspect');
 if(a.type==='replace')return say('text.sandbox.intake.replaced',{removed:null,replaced:withMember(w.replaced,w.removed)});
 if(a.type==='reinstall')return say('text.sandbox.intake.reinstalled',{...w,removed:null});
 return say('text.sandbox.intake.choose');
}
export const validIntake=(w:unknown):w is IntakeWork=>{
 if(!w||typeof w!=='object')return false;
 const x=w as IntakeWork;return (x.removed===null||INTAKE_ZONES.includes(x.removed))&&uniqueSubset(x.replaced,INTAKE_ZONES);
};
