// Closed virtual strobe; no high-voltage access or real ignition adjustment.
import data from './data/diagnosticSandbox.json';
export const CLASSIC_TIMING=data.ignition.timing;
export type TimingRegime='idle'|'raised';
export const classicTimingAngle=(w:ClassicTimingState,regime:TimingRegime,regulatorMoves:boolean)=>w.advance+(regime==='raised'&&regulatorMoves?CLASSIC_TIMING.raisedAdvance:0);
// Relative model response, not torque or a real calibration. All active cylinders contribute.
export const classicRaisedResponse=(w:ClassicTimingState,regulatorMoves:boolean,activeCount:number,total:number)=>Math.round(activeCount/total*Math.max(0,100-CLASSIC_TIMING.responseLossPerDegree*Math.abs(classicTimingAngle(w,'raised',regulatorMoves)-(CLASSIC_TIMING.nominal+CLASSIC_TIMING.raisedAdvance))));
export const classicRaisedUsable=(w:ClassicTimingState,regulatorMoves:boolean)=>Math.abs(classicTimingAngle(w,'raised',regulatorMoves)-(CLASSIC_TIMING.nominal+CLASSIC_TIMING.raisedAdvance))<=CLASSIC_TIMING.responseTolerance;
export type ClassicTimingState={advance:number;unlocked:boolean;held:boolean;pickup:number|null;aimed:boolean};
export type ClassicTimingAction={type:'take'|'return'|'clear'|'unlock'|'lock'|'aim'}|{type:'pickup';cylinder:number}|{type:'shift';direction:'advance'|'retard'};
export const classicTimingInitial=(offset=0):ClassicTimingState=>({advance:CLASSIC_TIMING.nominal+offset,unlocked:false,held:false,pickup:null,aimed:false});
export const classicTimingUsable=(w:ClassicTimingState)=>w.advance>=CLASSIC_TIMING.usableMin&&w.advance<=CLASSIC_TIMING.usableMax;
export const classicTimingShift=(w:ClassicTimingState,direction:'advance'|'retard'):ClassicTimingState=>{
 const advance=Math.max(CLASSIC_TIMING.min,Math.min(CLASSIC_TIMING.max,w.advance+(direction==='advance'?CLASSIC_TIMING.step:-CLASSIC_TIMING.step)));
 return {...w,advance};
};
export type TimingObservation={kind:'off'|'unattached'|'unaimed'|'wrongReference'|'stopped'|'noPulse'}|{kind:'angle';angle:number};
export function classicTimingObservation(w:ClassicTimingState,rotating:boolean,referenceSpark:boolean,angle=w.advance):TimingObservation{
 if(!w.held)return {kind:'off'};
 if(w.pickup===null)return {kind:'unattached'};
 if(w.pickup!==CLASSIC_TIMING.referenceCylinder)return {kind:'wrongReference'};
 if(!w.aimed)return {kind:'unaimed'};
 if(!rotating)return {kind:'stopped'};
 return referenceSpark?{kind:'angle',angle}:{kind:'noPulse'};
}
export const classicTimingLabel=(angle:number)=>angle===0?'0° · ВМТ':angle>0?'+'+angle+'° · до ВМТ':'−'+Math.abs(angle)+'° · после ВМТ';
export function validClassicTiming(w:ClassicTimingState){
 const {min,max,step}=CLASSIC_TIMING;
 return !!w&&Number.isInteger(w.advance)&&w.advance>=min&&w.advance<=max&&(w.advance-CLASSIC_TIMING.nominal)%step===0&&typeof w.unlocked==='boolean'&&typeof w.held==='boolean'&&typeof w.aimed==='boolean'&&(w.pickup===null||[1,2,3,4].includes(w.pickup)&&w.held)&&(!w.aimed||w.pickup!==null)&&(!w.unlocked||w.pickup===null);
}
