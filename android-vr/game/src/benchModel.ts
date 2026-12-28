// Isolated 12 V teaching bench, ideal DC source, resistor and equivalent load.
export type BenchFault='good'|'resistance'|'open';
export function benchReadings(mode:BenchFault,loaded:boolean){
 const source=12, rLoad=6, rContact=mode==='resistance'?6:0;
 const current=loaded&&mode!=='open'?source/(rLoad+rContact):0;
 const out=mode==='open'?0:source-current*rContact;
 return {source,current,contact:source-out,output:out,loadPower:loaded?current*current*rLoad:0};
}

export function benchFixture(mode:BenchFault,loaded:boolean){
 const r=benchReadings(mode,loaded);
 return {points:{source:r.source,output:r.output,load:loaded?r.output:0,gnd:0},wires:{branch:r.current,pair:0}};
}
