import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
type V3=readonly [number,number,number];
// One bounded surface generator. Tiny fasteners and thin mouldings stay cheap.
export function vehiclePanel(w:number,h:number,d:number):T.BufferGeometry{
 const thickness=Math.min(w,h,d);
 if(thickness<.045||Math.max(w,h,d)<.12)return new T.BoxGeometry(w,h,d);
 return new RoundedBoxGeometry(w,h,d,1,Math.min(.045,thickness*.24));
}
// The tyre is a revolved cross-section rather than a flat-sided cylinder.
// The wheel axes, diameter and overall width stay unchanged.
export function tyreGeometry(r:number,w:number){
 const p=[[r*.66,-w*.49],[r*.81,-w*.50],[r*.91,-w*.44],[r*.98,-w*.26],[r,-w*.13],[r,w*.13],[r*.98,w*.26],[r*.91,w*.44],[r*.81,w*.50],[r*.66,w*.49],[r*.66,-w*.49]];
 return new T.LatheGeometry(p.map(([radius,y])=>new T.Vector2(radius,y)),32);
}
// A slight curved windscreen; all four perimeter coordinates are untouched.
export function curvedGlassGeometry(a:V3,b:V3,c:V3,d:V3,bow:number){
 const pos:number[]=[],idx:number[]=[],uSeg=6,vSeg=4;
 for(let v=0;v<=vSeg;v++)for(let u=0;u<=uSeg;u++){
  const s=u/uSeg,t=v/vSeg;
  for(let axis=0;axis<3;axis++){
   const lo=a[axis]*(1-s)+b[axis]*s,hi=d[axis]*(1-s)+c[axis]*s;
   pos.push(lo*(1-t)+hi*t+(axis===2?bow*Math.sin(Math.PI*s)*Math.sin(Math.PI*t):0));
  }
  if(v<vSeg&&u<uSeg){const k=v*(uSeg+1)+u;idx.push(k,k+1,k+uSeg+2,k,k+uSeg+2,k+uSeg+1);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
