/** Geometry for the simulated oscilloscope; all input voltages and times are model data. */
export const SCOPE_SCREEN={x:32,y:9,width:280,height:102,timeDivisions:10,voltageDivisions:6} as const;
export type ScopeRead=(timeMs:number)=>number;
export function scopeRisingEdge(read:ScopeRead,maxMs=30):number|null{
 // This fixture contains 0/5 V digital pulses; 2.5 V is the simulated trigger threshold.
 // Sample both sides of the origin so an edge at 0 counts, too.
 let previous=read(-.05);
 for(let step=0;step<=maxMs*20;step++){
  const t=step/20,value=read(t);
  if(previous<2.5&&value>=2.5)return t;
  previous=value;
 }
 return null;
}
export function scopePlotPath(read:ScopeRead,timeDiv:number,voltDiv:number,startMs=0):string{
 const g=SCOPE_SCREEN;
 const windowMs=timeDiv*g.timeDivisions,maxV=voltDiv*g.voltageDivisions;
 const points=[];
 for(let i=0;i<=400;i++){
  const x=g.x+i/400*g.width;
  const y=g.y+g.height-read(startMs+i/400*windowMs)/maxV*g.height;
  points.push((i?'L':'M')+x.toFixed(2)+' '+y.toFixed(2));
 }
 return points.join(' ');
}
