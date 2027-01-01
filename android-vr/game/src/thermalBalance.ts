// Common accelerated teaching model. Inputs and outputs are dimensionless
// indices; callers determine valve opening, capacity and heat input.
export type ThermalFrame={heat:number;inlet:number;outlet:number;flow:number;stable:boolean};
export function thermalStep(heatBefore:number,flow:number,heatInput:number,p:{ambient:number;limit:number;radiatorRemoval:number;radiatorOutletFraction:number}):ThermalFrame{
 const heat=Math.min(p.limit,Math.max(p.ambient,heatBefore+heatInput-Math.round(p.radiatorRemoval*flow)));
 const inlet=Math.round(p.ambient+(heat-p.ambient)*flow),outlet=Math.round(p.ambient+(inlet-p.ambient)*p.radiatorOutletFraction);
 return {heat,inlet,outlet,flow,stable:heat===heatBefore&&flow>0};
}
export function thermalValve(heat:number,start:number,full:number){return Math.max(0,Math.min(1,(heat-start)/(full-start)));}
