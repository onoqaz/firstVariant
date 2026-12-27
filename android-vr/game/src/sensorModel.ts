// M21/M27: fictional two-channel 5 V analog input fixture; no real pinouts or ECU norms.
export type SensorFault='sensorSignal'|'sharedReference';
export const SENSOR_MODES=['A','B'] as const;
export type SensorMode=typeof SENSOR_MODES[number];
export const SENSOR_KINDS=['scan','reference','ground','signalA','signalB'] as const;
export type SensorKind=typeof SENSOR_KINDS[number];
export type SensorRecord={kind:SensorKind;mode:SensorMode;values:number[];afterRepair:boolean};
const round=(n:number)=>Math.round(n*100)/100;
export function sensorFixture(fault:SensorFault,repaired:boolean,mode:SensorMode){
 const ref=!repaired&&fault==='sharedReference'?2.5:5;
 const a=round(ref*(mode==='A'?.4:.8)),b=round(ref*(mode==='A'?.3:.6));
 const receivedA=round(a*(!repaired&&fault==='sensorSignal'?.5:1));
 // A weakened contact is modeled as an attenuator with a specified input load.
 return {scan:[receivedA,b],reference:[5,ref,ref],ground:[0,0],signalA:[a,receivedA],signalB:[b,b]};
}
export function sensorProof(records:SensorRecord[],fault:SensorFault,afterRepair=false):boolean{
 return SENSOR_MODES.every(mode=>SENSOR_KINDS.every(kind=>{
  const expected=sensorFixture(fault,afterRepair,mode)[kind];
  return records.some(r=>r.mode===mode&&r.kind===kind&&r.afterRepair===afterRepair&&r.values.length===expected.length&&expected.every((v,i)=>r.values[i]===v));
 }));
}
export function validSensorRecord(x:SensorRecord):boolean{
 return !!x&&SENSOR_KINDS.includes(x.kind)&&SENSOR_MODES.includes(x.mode)&&Array.isArray(x.values)&&x.values.length===(x.kind==='reference'?3:2)&&x.values.every(v=>Number.isFinite(v)&&v>=0&&v<=5)&&typeof x.afterRepair==='boolean';
}
