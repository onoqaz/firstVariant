// Bounded swept movement preserves realistic speed across frame-rate variation without skipping walls.
export type Position2={x:number;z:number};
export function advanceXZ(position:Position2,dx:number,dz:number,allowed:(x:number,z:number)=>boolean):Position2{
 if(![position.x,position.z,dx,dz].every(Number.isFinite))return position;
 const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.06));let {x,z}=position;
 for(let i=0;i<steps;i++){const nx=x+dx/steps,nz=z+dz/steps;if(allowed(nx,z))x=nx;if(allowed(x,nz))z=nz;}
 return {x,z};
}
export const frameDelta=(ms:number)=>Math.max(0,Math.min(ms/1000,.15));
