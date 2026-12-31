// Shared fictional steady-state source, cable and starter load. Units: V, Ω, A.
// Existing legacy values intentionally preserved; not a real-vehicle diagnosis limit.
export type StarterDefect='battery'|'starterSupply'|'starterGround';
export function starterCircuit(fault:StarterDefect|undefined|null,loaded:boolean,accessoryConductance=0){
 const emf=fault==='battery'?12:12.6,internal=fault==='battery'?.055:.015;
 const rp=fault==='starterSupply'?.045:0,rn=fault==='starterGround'?.045:0,load=.1;
 // Parallel loads meet at the same source terminals; cable drop belongs only to the starter branch.
 const starterConductance=loaded?1/(rp+rn+load):0;
 const batteryPlus=emf/(1+internal*(starterConductance+accessoryConductance));
 const current=batteryPlus*starterConductance;
 const starterPlus=batteryPlus-current*rp,starterMinus=current*rn;
 return {emf,internal,rp,rn,load,current,batteryPlus,starterPlus,starterMinus,starterVoltage:starterPlus-starterMinus};
}
