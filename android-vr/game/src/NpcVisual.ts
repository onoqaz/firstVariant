import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

type Wardrobe='coveralls'|'cardigan'|'work-jacket'|'coat'|'apron'|'sweater'|'vest';
type Hair='cap'|'short'|'bob'|'bun'|'beanie';
type Appearance={height:number;shoulder:number;skin:string;hair:string;hairStyle:Hair;wardrobe:Wardrobe;trousers:string;accent:string;stance:number;detail?:'stubble'|'glasses'};
export const NPC_APPEARANCES={
 master:{height:1.77,shoulder:.49,skin:'#bb9274',hair:'#5b5147',hairStyle:'cap',wardrobe:'coveralls',trousers:'#34454b',accent:'#749399',stance:.10,detail:'stubble'},
 reception:{height:1.67,shoulder:.37,skin:'#d8af92',hair:'#795646',hairStyle:'bob',wardrobe:'cardigan',trousers:'#4f474c',accent:'#d5c7b4',stance:.05,detail:'glasses'},
 mechanic:{height:1.75,shoulder:.48,skin:'#bc9979',hair:'#3c3934',hairStyle:'beanie',wardrobe:'work-jacket',trousers:'#495256',accent:'#c29a59',stance:.13},
 client:{height:1.72,shoulder:.43,skin:'#d2aa8c',hair:'#6a5546',hairStyle:'short',wardrobe:'coat',trousers:'#4f564f',accent:'#c1b79b',stance:.07},
 shopkeeper:{height:1.69,shoulder:.44,skin:'#c3a083',hair:'#565145',hairStyle:'short',wardrobe:'vest',trousers:'#414744',accent:'#b4ad8c',stance:.08},
 arkady:{height:1.73,shoulder:.42,skin:'#bfa087',hair:'#514b46',hairStyle:'short',wardrobe:'sweater',trousers:'#49474d',accent:'#a8a0b2',stance:.08,detail:'glasses'},
 tamara:{height:1.63,shoulder:.40,skin:'#cb9e83',hair:'#745746',hairStyle:'bun',wardrobe:'apron',trousers:'#4c4645',accent:'#c8b6a1',stance:.05},
 lena:{height:1.66,shoulder:.36,skin:'#d5ae97',hair:'#5d5046',hairStyle:'bob',wardrobe:'cardigan',trousers:'#454d56',accent:'#b3c9cf',stance:.06},
 pavel:{height:1.76,shoulder:.49,skin:'#ba9274',hair:'#514b40',hairStyle:'beanie',wardrobe:'vest',trousers:'#4c4c42',accent:'#b6a274',stance:.12,detail:'stubble'},
 buyer:{height:1.72,shoulder:.41,skin:'#cfaa8c',hair:'#433d37',hairStyle:'short',wardrobe:'coat',trousers:'#3e4a4d',accent:'#a8bec1',stance:.08},
 seller:{height:1.74,shoulder:.45,skin:'#c69e7c',hair:'#5c5245',hairStyle:'cap',wardrobe:'work-jacket',trousers:'#4b4842',accent:'#b5a38c',stance:.09},
} as const satisfies Record<string,Appearance>;
export type NpcAppearanceId=keyof typeof NPC_APPEARANCES;

// One set of original faceted geometry/material templates per scene. All
// instances use meters, +Z front, pivot at feet, and a true head-neck pivot.
export function createNpcVisualFactory(){
 const cube=new T.BoxGeometry(1,1,1),round=new T.SphereGeometry(1,8,6),taper=new T.CylinderGeometry(.5,.39,1,8,1),headShape=new T.SphereGeometry(1,10,7);
 const materials=new Map<string,T.MeshStandardMaterial>();
 const material=(color:string)=>{let m=materials.get(color);if(!m){m=new T.MeshStandardMaterial({color,roughness:.92,flatShading:true});materials.set(color,m);}return m;};
 const visualMaterial=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.92,flatShading:true});
 // Bake only direct mesh children, preserving the parent transform and live
 // head pivot. All four template primitives are indexed position/normal/uv.
 // A single vertex-coloured material retains the authored linear palette.
 const batch=(g:T.Group)=>{
  const parts=g.children.filter((o):o is T.Mesh=>o instanceof T.Mesh);
  const baked=parts.map(m=>{
   m.updateMatrix();const geometry=m.geometry.clone().applyMatrix4(m.matrix);
   const color=(m.material as T.MeshStandardMaterial).color;
   const rgb=new Float32Array(geometry.getAttribute('position').count*3);
   for(let i=0;i<rgb.length;i+=3){rgb[i]=color.r;rgb[i+1]=color.g;rgb[i+2]=color.b;}
   geometry.setAttribute('color',new T.BufferAttribute(rgb,3));return geometry;
  });
  const geometry=mergeGeometries(baked,false);
  for(const tmp of baked)tmp.dispose();
  if(!geometry)throw new Error('NPC visual template geometries are incompatible');
  geometry.computeBoundingBox();geometry.computeBoundingSphere();
  for(const m of parts)g.remove(m);
  g.add(new T.Mesh(geometry,visualMaterial));
 };
 const hitMaterial=new T.MeshBasicMaterial({visible:false,transparent:true,opacity:0,depthWrite:false,colorWrite:false});
 type V=[number,number,number];
 const part=(g:T.Object3D,geometry:T.BufferGeometry,color:string,at:V,size:V)=>{
  const mesh=new T.Mesh(geometry,material(color));mesh.position.set(...at);mesh.scale.set(...size);g.add(mesh);return mesh;
 };
 const block=(g:T.Object3D,c:string,at:V,size:V)=>part(g,cube,c,at,size);
 const oval=(g:T.Object3D,c:string,at:V,size:V)=>part(g,round,c,at,size);
 const limb=(g:T.Object3D,c:string,from:V,to:V,w:number,d:number)=>{
  const a=new T.Vector3(...from),b=new T.Vector3(...to),v=b.clone().sub(a),m=part(g,taper,c,a.clone().add(b).multiplyScalar(.5).toArray() as V,[w,v.length(),d]);
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return m;
 };
 function make(profile:NpcAppearanceId,color:string,capColor:string){
  const a:Appearance=NPC_APPEARANCES[profile],body=new T.Group(),visual=new T.Group(),hit=new T.Group();body.add(visual,hit);visual.scale.y=a.height/1.72;
  const w=a.shoulder,coat=a.wardrobe,skin=a.skin;
  // A tapered pelvis, shoulders and articulated segments, not rectangular limbs.
  part(visual,taper,a.trousers,[0,.89,0],[w*.72,.23,.25]);
  part(visual,taper,color,[0,1.12,0],[w,.53,.29]);
  oval(visual,color,[0,1.33,0],[w*.48,.095,.15]);
  if(coat==='coat'||coat==='work-jacket')part(visual,taper,color,[0,.98,0],[w*.85,.24,.30]);
  if(coat==='vest')part(visual,taper,a.accent,[0,1.12,.008],[w*.82,.48,.302]);
  if(coat==='apron'){block(visual,a.accent,[0,1.03,.151],[w*.68,.48,.026]);block(visual,a.accent,[0,.82,.143],[w*.77,.18,.027]);}
  else if(coat==='cardigan'||coat==='coat'||coat==='work-jacket'||coat==='coveralls'){
   block(visual,a.accent,[0,1.13,.148],[.018,.40,.015]);
   for(const side of [-1,1]){block(visual,color,[side*w*.24,1.12,.152],[w*.23,.115,.024]);block(visual,a.accent,[side*w*.24,1.177,.162],[w*.23,.014,.013]);}
  }
  if(coat==='coveralls'){block(visual,a.trousers,[0,.90,.141],[w*.69,.055,.025]);block(visual,a.accent,[.10,1.24,.158],[.097,.045,.021]);}
  if(coat==='sweater'||coat==='cardigan')oval(visual,a.accent,[0,1.36,.105],[.098,.043,.055]);
  for(const side of [-1,1]){
   const x=side*w*.25,foot=x+side*a.stance*.35,z=side*a.stance*.43;
   limb(visual,a.trousers,[x,.89,0],[foot,.50,z],.18,.21);
   limb(visual,a.trousers,[foot,.52,z],[foot,.12,z],.155,.17);
   oval(visual,'#2c3434',[foot,.085,z+.045],[.105,.078,.158]);
   const sx=side*w*.48,ex=side*(w*.57+.018),hx=side*(w*.53+.023),armColor=color;
   limb(visual,armColor,[sx,1.29,0],[ex,1.05,-.024],.145,.154);
   limb(visual,armColor,[ex,1.06,-.024],[hx,.83,.036+side*a.stance*.24],.118,.13);
   oval(visual,skin,[hx,.789,.042+side*a.stance*.24],[.060,.085,.055]);
  }
  part(visual,taper,skin,[0,1.385,0],[.128,.18,.124]);
  const head=new T.Group();head.position.set(0,1.43,0);visual.add(head);
  part(head,headShape,skin,[0,.126,0],[.125,.134,.124]); // about 27 cm, with a readable stylised face
  for(const side of [-1,1]){
   oval(head,skin,[side*.136,.105,0],[.026,.048,.032]);
   oval(head,'#3d3937',[side*.050,.126,.119],[.015,.012,.011]);
   block(head,a.hair,[side*.050,.145,.117],[.033,.009,.011]);
  }
  oval(head,skin,[0,.088,.134],[.026,.038,.031]);block(head,'#865f51',[0,.043,.118],[.062,.011,.01]);
  if(a.detail==='stubble')oval(head,'#806c5c',[0,.030,.073],[.094,.048,.077]);
  if(a.detail==='glasses'){for(const side of [-1,1]){block(head,'#4b4640',[side*.050,.123,.136],[.065,.010,.009]);block(head,'#4b4640',[side*.050,.101,.137],[.065,.009,.008]);}block(head,'#4b4640',[0,.122,.137],[.036,.008,.009]);}
  if(a.hairStyle==='cap'||a.hairStyle==='beanie'){
   oval(head,capColor,[0,.235,0],[.148,.080,.135]);
   if(a.hairStyle==='cap')oval(head,capColor,[0,.202,.105],[.148,.022,.130]);
  }else{
   oval(head,a.hair,[0,.226,-.022],[.147,.087,.131]);
   if(a.hairStyle==='bob'||a.hairStyle==='bun'){
    for(const side of [-1,1])oval(head,a.hair,[side*.108,.119,-.054],[.060,.122,.083]);
    if(a.hairStyle==='bun')oval(head,a.hair,[0,.19,-.145],[.079,.079,.069]);
   }else oval(head,a.hair,[0,.144,-.083],[.136,.094,.056]);
  }
  batch(head);batch(visual);
  // Reuse exact legacy main body pick boxes rather than silently widening or
  // shrinking the dialogue target with a new silhouette. Marker hit is separate.
  const isMaster=profile==='master';
  const proxy=(at:V,size:V)=>{const m=new T.Mesh(cube,hitMaterial);m.position.set(...at);m.scale.set(...size);hit.add(m);};
  proxy([0,isMaster?1.10:1.05,0],[isMaster ? .51:.46,.58,isMaster ? .30:.27]);
  proxy([0,isMaster?1.55:1.51,0],[isMaster ? .32:.29,isMaster ? .32:.30,isMaster ? .27:.26]);
  proxy([0,isMaster?1.76:1.69,0],[isMaster ? .36:.32,isMaster ? .11:.09,isMaster ? .30:.29]);
  if(!isMaster){proxy([0,1.64,.15],[.34,.035,.15]);proxy([0,1.48,.145],[.055,.08,.04]);}
  else proxy([0,1.49,.151],[.065,.070,.045]);
  for(const side of [-1,1]){
   proxy([side*.13,isMaster ? .40:.42,0],[isMaster ? .20:.19,isMaster ? .75:.73,isMaster ? .23:.21]);
   proxy([side*.13,.08,isMaster ? .07:.06],[isMaster ? .24:.22,.15,isMaster ? .37:.34]);
   proxy([side*(isMaster ? .34:.31),isMaster?1.08:1.03,0],[isMaster ? .16:.15,isMaster ? .58:.52,isMaster ? .19:.17]);
   if(!isMaster)proxy([side*.31,.75,.01],[.14,.12,.15]);
  }
  return {body,head,hit};
 }
 // Source primitives/materials only served CPU-side construction; the cube
 // is still shared by hit proxies. Scene disposal owns both baked meshes.
 const finish=()=>{round.dispose();taper.dispose();headShape.dispose();for(const m of materials.values())m.dispose();materials.clear();};
 return {make,finish};
}
