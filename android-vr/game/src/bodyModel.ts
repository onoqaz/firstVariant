// Original M07 and M08 training fixtures: window harness vs mechanical guide resistance.
// Electrical values are simplified and do not define real vehicle thresholds.
export type BodyFault='doorHarness'|'windowJam';
export type DoorPosition='A'|'B';
export type BodyRecord={kind:'voltage'|'current'|'motion'|'guide';position:DoorPosition;value:number;afterRepair:boolean};
export function bodyFixture(fault:BodyFault,repaired:boolean,position:DoorPosition,command:boolean){
 const guide=!repaired&&fault==='windowJam'?40:100;
 if(!command)return {voltage:0,current:0,motion:0,guide};
 if(!repaired&&fault==='doorHarness'&&position==='B')return {voltage:0,current:0,motion:0,guide};
 if(!repaired&&fault==='windowJam')return {voltage:12.4,current:10,motion:0,guide};
 return {voltage:12.4,current:4,motion:1,guide};
}
export function bodyProof(records:BodyRecord[],fault:BodyFault):boolean{
 const before=records.filter(r=>!r.afterRepair);
 return (['A','B'] as const).every(position=>(['voltage','current','motion'] as const).every(kind=>before.some(r=>r.position===position&&r.kind===kind&&r.value===bodyFixture(fault,false,position,true)[kind])))&&before.some(r=>r.kind==='guide'&&r.value===bodyFixture(fault,false,'A',false).guide);
}
export function bodyRetest(records:BodyRecord[]):boolean{
 const after=records.filter(r=>r.afterRepair);
 return (['A','B'] as const).every(position=>(['voltage','current','motion'] as const).every(kind=>after.some(r=>r.position===position&&r.kind===kind&&r.value===bodyFixture('doorHarness',true,position,true)[kind])))&&after.some(r=>r.kind==='guide'&&r.value===100);
}
