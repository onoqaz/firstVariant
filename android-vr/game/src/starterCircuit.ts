// Shared fictional steady-state source, cable and starter load. Units: V, Ω, A.
// Existing legacy values intentionally preserved; not a real-vehicle diagnosis limit.
export type StarterDefect='battery'|'starterSupply'|'starterGround';
export function starterCircuit(fault:StarterDefect|undefined|null,loaded:boolean){
 const emf=fault==='battery'?12:12.6,internal=fault==='battery'?.055:.015;
 const rp=fault==='starterSupply'?.045:0,rn=fault==='starterGround'?.045:0,load=.1;
 const current=loaded?emf/(internal+rp+rn+load):0,batteryPlus=emf-current*internal;
 const starterPlus=batteryPlus-current*rp,starterMinus=current*rn;
 return {emf,internal,rp,rn,load,current,batteryPlus,starterPlus,starterMinus,starterVoltage:starterPlus-starterMinus};
}
