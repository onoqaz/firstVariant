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

// Surface sections are shared by the workshop and parked instances. These
// are illustrative shapes within the common service envelope, not OEM CAD.
export const BODY_SURFACES={
 classic:{taper:.035,shoulder:.045,crown:.020,sill:.07,roofCrown:.035,roofEdge:.022,roughness:.55},
 rounded:{taper:.135,shoulder:.105,crown:.052,sill:.13,roofCrown:.075,roofEdge:.030,roughness:.40},
 utility:{taper:.073,shoulder:.065,crown:.030,sill:.085,roofCrown:.052,roofEdge:.024,roughness:.47},
} as const;
export type SurfaceKind=keyof typeof BODY_SURFACES;

function sectionMesh(stations:readonly number[],section:(z:number)=>readonly V3[]){
 const points:number[]=[],indices:number[]=[];
 const n=section(stations[0]).length;
 for(const z of stations)for(const p of section(z))points.push(...p);
 for(let j=0;j<stations.length-1;j++)for(let i=0;i<n;i++){
  const a=j*n+i,b=j*n+(i+1)%n,c=a+n,d=b+n;
  indices.push(a,c,b,b,c,d);
 }
 // Closed front/rear, with separate vertices to avoid blending the caps
 // into the long body panels.
 for(const [j,reverse] of [[0,false],[stations.length-1,true]] as const){
  const ring=section(stations[j]),start=points.length/3;
  for(const p of ring)points.push(...p);
  for(let i=1;i<n-1;i++)if(reverse)indices.push(start,start+i+1,start+i);else indices.push(start,start+i,start+i+1);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(indices);
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;
}
export function sculptedBody(kind:SurfaceKind,wheelbase:number,archRadius:number){
 const s=BODY_SURFACES[kind],half=wheelbase/2;
 // Add exact wheel-arch endpoints so openings never bridge a tyre.
 const stations=[...Array.from({length:81},(_,i)=>-1.96+3.92*i/80)];
 for(const center of [-half,half])for(let i=0;i<=24;i++)stations.push(center-archRadius*Math.cos(i*Math.PI/24));
 const zs=[...new Set(stations.map(x=>Math.round(x*100000)/100000))].sort((a,b)=>a-b);
 return sectionMesh(zs,z=>{
  const a=Math.abs(z),end=Math.max(0,(a-1.49)/.47),curve=end*end;
  const top=.863-.146*Math.pow(end,2.1);
  const d=Math.min(Math.abs(z-half),Math.abs(z+half));
  const bottom=.35+(d<archRadius?Math.sqrt(Math.max(0,archRadius*archRadius-d*d)):0);
  const low=Math.min(bottom,top-.045);
  const crown=z>.30?s.crown*.08:s.crown;
  const rocker=d<archRadius+.035?.017:s.sill;
  const width=.884-s.taper*curve;
  const f=(v:number)=>low+(top-low)*v;
  // clockwise ring when looking down +Z. Sculpted shoulder meets the
  // original door edge, while rockers and nose taper into the silhouette.
  return [[0,top+crown,z],[width*.52,top+crown*.68,z],[width-s.shoulder,top,z],
   [width-.014,f(.87),z],[width,f(.55),z],[width-.018,f(.20),z],
   [width-rocker,low,z],[0,low,z],[-width+rocker,low,z],
   [-width+.018,f(.20),z],[-width,f(.55),z],[-width+.014,f(.87),z],
   [-width+s.shoulder,top,z],[-width*.52,top+crown*.68,z]];
 });
}
export function crownedRoof(kind:SurfaceKind){
 const s=BODY_SURFACES[kind],zs=Array.from({length:13},(_,i)=>-.55+1.1*i/12);
 return sectionMesh(zs,z=>{
  const end=Math.pow(Math.abs(z)/.55,3),w=.615-.025*end,top=.012+s.roofCrown*(1-.50*end);
  return [[0,top,z],[w*.48,top*.88,z],[w*.82,top*.53,z],[w,.006,z],
   [w-s.roofEdge,-.035,z],[0,-.035,z],[-w+s.roofEdge,-.035,z],[-w,.006,z],
   [-w*.82,top*.53,z],[-w*.48,top*.88,z]];
 });
}

// Bonnet has a crowned skin, soft shoulder crease and tapered nose.
// Original hinge and mounting pose belong to the caller.
export function crownedBonnet(kind:SurfaceKind){
 const s=BODY_SURFACES[kind],zs=Array.from({length:23},(_,i)=>-.74+1.52*i/22);
 return sectionMesh(zs,z=>{
  const nose=Math.max(0,(z+.05)/.83),w=.83-.14*Math.pow(nose,kind==='classic'?3:2);
  const crown=s.crown*.90*(1-.55*nose);
  return [[0,.025+crown,z],[w*.48,.025+crown*.90,z],[w*.80,.025+crown*.52,z],[w,.013,z],
   [w-.016,-.029,z],[0,-.029+crown*.50,z],[-w+.016,-.029,z],[-w,.013,z],
   [-w*.80,.025+crown*.52,z],[-w*.48,.025+crown*.90,z]];
 });
}
