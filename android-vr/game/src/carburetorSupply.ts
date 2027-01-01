// A dry, steady-state virtual capacity balance, not a real fuel test.
// The pump upstream of the filter may supply fuel even when the chamber
// cannot replenish at the current demand. Metering remains independent.
import data from './data/diagnosticSandbox.json';
import type {TimingRegime} from './classicTiming';
const profile=data.fuelSupply;
export function carburetorSupply(rotating:boolean,regime:TimingRegime,pumpDelivers:boolean,needleOpen:boolean,filterRestricted:boolean,meteringRestricted:boolean,airFraction=1){
 // This model assumes metered fuel target follows the actual metered air.
 const demand=(regime==='raised'?profile.raisedDemand:profile.idleDemand)*airFraction;
 const capacity=!rotating||!pumpDelivers||!needleOpen?0:filterRestricted?profile.restrictedCapacity:profile.unrestrictedCapacity;
 const replenished=Math.min(demand,capacity),fraction=demand>0?replenished/demand:0;
 const level: 'normal'|'low'|'empty'|null=!rotating?null:fraction===1?'normal':fraction>0?'low':'empty';
 const meteredFuel=Math.round(fraction*(meteringRestricted?data.intake.restrictedFuel:data.intake.nominalFuel));
 return {demand,replenished,fraction,level,meteredFuel};
}
