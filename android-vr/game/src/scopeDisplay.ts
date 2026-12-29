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
 return scopeSamplesPath(scopeSamples(read,timeDiv,startMs),voltDiv);
}

export const SCOPE_SAMPLE_COUNT=401;
export type ScopeSettings={timeDiv:number;voltDiv:number;channels:boolean;trigger:boolean};
export type ScopeFrame={settings:ScopeSettings;startMs:number;triggered:boolean;A:number[]|null;B:number[]|null};
export const validScopeSettings=(value:unknown):value is ScopeSettings=>!!value&&typeof value==='object'&&'timeDiv' in value&&[.5,2,5,10].includes(value.timeDiv as number)&&'voltDiv' in value&&[.5,1,2,5,10].includes(value.voltDiv as number)&&'channels' in value&&typeof value.channels==='boolean'&&'trigger' in value&&typeof value.trigger==='boolean';
export function scopeSamples(read:ScopeRead,timeDiv:number,startMs=0):number[]{
 return Array.from({length:SCOPE_SAMPLE_COUNT},(_,i)=>read(startMs+i/(SCOPE_SAMPLE_COUNT-1)*timeDiv*SCOPE_SCREEN.timeDivisions));
}
export function scopeSamplesPath(samples:readonly number[],voltDiv:number):string{
 const g=SCOPE_SCREEN,maxV=voltDiv*g.voltageDivisions;
 return samples.map((value,i)=>{
  const x=g.x+i/(samples.length-1)*g.width,y=g.y+g.height-value/maxV*g.height;
  return (i?'L':'M')+x.toFixed(2)+' '+y.toFixed(2);
 }).join(' ');
}
/** A single deterministic acquisition drives normal display and archived comparison.
 * A disconnected or invalid reference creates no samples, not fake 0 V. */
export function acquireScope<N extends string>(wiring:{A:N|null;B:N|null;ref:N|null},settings:ScopeSettings,active:boolean,ground:N,read:(node:N,t:number)=>number):ScopeFrame{
 const visible=active&&wiring.ref===ground;
 const a=wiring.A,b=wiring.B;
 const origin=settings.trigger&&visible&&a?scopeRisingEdge(t=>read(a,t)):null;
 const startMs=origin??0;
 return {settings,startMs,triggered:origin!==null,A:visible&&a?scopeSamples(t=>read(a,t),settings.timeDiv,startMs):null,B:visible&&b&&settings.channels?scopeSamples(t=>read(b,t),settings.timeDiv,startMs):null};
}
