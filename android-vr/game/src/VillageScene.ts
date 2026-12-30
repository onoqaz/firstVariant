import * as T from 'three';
import village from './data/scenes/village.json';
import type {TextUid} from './data/texts';
import type {WorldInteract} from './world';

type ReadText=(uid:TextUid)=>string;
type TextMesh=(message:string,w:number,h:number,x:number,y:number,z:number,rot?:number,fg?:string,bg?:string,fontPx?:number)=>T.Mesh;
type Marker=(x:number,y:number,z:number,id:WorldInteract,label:string,color?:string,visualScale?:number,hitRadius?:number)=>T.Mesh;
type Context={scene:T.Scene;readText:ReadText;txt:TextMesh;marker?:Marker;occluders?:T.Object3D[]};
type Shape='box'|'gable'|'shed';
type Part={uid:string;shape:Shape;center:number[];size:number[];color:string};

// Original low-poly exterior geometry: one metre scale, repeated geometry
// instanced by material, no external assets. These private homes aren't doors
// that lead nowhere. The public square and its physical objects are walkable.
export function addVillageScene({scene,readText,txt,marker,occluders}:Context){
 const root=new T.Group();root.name=village.uid;root.userData.placeUid=village.placeUid;scene.add(root);
 const parts:Part[]=[];
 const part=(uid:string,center:number[],size:number[],color:string,shape:Shape='box')=>parts.push({uid,center,size,color,shape});
 const solid=(uid:string,center:number[],size:number[],color:string)=>{
  const mesh=new T.Mesh(new T.BoxGeometry(size[0],size[1],size[2]),new T.MeshStandardMaterial({color,roughness:.9}));
  mesh.position.set(center[0],center[1],center[2]);mesh.name=uid;root.add(mesh);occluders?.push(mesh);return mesh;
 };
 for(const h of village.houses){
  const [x,z]=h.center,[w,y,d]=h.size,f=h.facing,id=h.uid,front=z+f*d/2;
  part(id+'.plot',[x,-.05,z],[w+.72,.08,d+.92],'#89947e');
  solid(id,[x,y/2,z],[w,y,d],h.wall);
  part(id+'.foundation',[x,.10,z],[w+.10,.20,d+.10],'#807c69');
  part(id+'.roof',[x,y,z],[w+.34,h.roofRise,d+.34],h.roof,h.roofStyle==='shed'?'shed':'gable');
  part(id+'.eave',[x,y-.01,z],[w+.36,.09,d+.36],h.roof);
  const gap=h.windows===3?[-.30,0,.30]:[-.30,.30],floorHeight=y/h.storeys;
  const winW=Math.min(.94,w*.20),winH=Math.min(.98,floorHeight*.42);
  const windowParts=(uid:string,wx:number,wy:number,wz:number,side?:number)=>{
   const backing=side?[.07,winH+.10,winW+.10]:[winW+.10,winH+.10,.07];
   const pane=side?[.04,winH,winW]:[winW,winH,.04];
   const offset=(a:number)=>side?[wx+side*a,wy,wz]:[wx,wy,wz+f*a];
   part(uid+'.frame',offset(.02),backing,h.trim);
   part(uid+'.glass',offset(.07),pane,'#617d81');
   part(uid+'.cross',offset(.10),side?[.025,winH,.045]:[.045,winH,.025],h.trim);
   part(uid+'.sill',side?[wx+side*.13,wy-winH/2-.06,wz]:[wx,wy-winH/2-.06,wz+f*.13],side?[.24,.075,winW+.13]:[winW+.13,.075,.24],h.trim);
  };
  for(let n=0;n<h.storeys;n++){
   const wy=n*floorHeight+floorHeight*.60;
   gap.forEach((col,i)=>{
    if(n===0&&col===0)return;
    windowParts(id+'.front-'+n+'-'+i,x+col*w,wy,front);
   });
   for(const side of [-1,1])windowParts(id+'.side-'+n+'-'+side,x+side*w/2,wy,z,side);
  }
  const doorW=Math.min(.86,w*.24),doorH=Math.min(1.92,y*.73);
  part(id+'.doorFrame',[x,doorH/2+.03,front+f*.025],[doorW+.12,doorH+.12,.085],h.trim);
  part(id+'.closedDoor',[x,doorH/2+.03,front+f*.08],[doorW,doorH,.05],h.door);
  part(id+'.handle',[x+doorW*.30,1.04,front+f*.12],[.07,.045,.065],'#c1b89d');
  part(id+'.step',[x,.10,front+f*.24],[doorW+.25,.20,.34],'#827e6c');
  if(h.roofStyle==='gable')part(id+'.chimney',[x+w*.27,y+h.roofRise*.58,z-d*.14],[.34,h.roofRise+.22,.34],'#756958');
 }
 for(const row of village.features){
  if(row.kind==='solid')solid(row.uid,row.center,row.size,row.color);
  else part(row.uid,row.center,row.size,row.color);
 }
 const roofGeometry=(shape:Shape)=>{
  if(shape==='box')return new T.BoxGeometry(1,1,1);
  const s=new T.Shape();s.moveTo(-.5,0);s.lineTo(.5,0);
  if(shape==='gable')s.lineTo(0,1);else{s.lineTo(.5,1);s.lineTo(-.5,.28);}
  s.closePath();
  return new T.ExtrudeGeometry(s,{depth:1,bevelEnabled:false,steps:1}).translate(0,0,-.5);
 };
 const batches=new Map<string,Part[]>();
 for(const p of parts){const key=p.shape+'|'+p.color,rows=batches.get(key)||[];rows.push(p);batches.set(key,rows);}
 const temp=new T.Object3D();
 for(const rows of batches.values()){
  const mesh=new T.InstancedMesh(roofGeometry(rows[0].shape),new T.MeshStandardMaterial({color:rows[0].color,roughness:.9}),rows.length);
  rows.forEach((p,i)=>{temp.position.set(p.center[0],p.center[1],p.center[2]);temp.scale.set(p.size[0],p.size[1],p.size[2]);temp.updateMatrix();mesh.setMatrixAt(i,temp.matrix);});
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();mesh.userData.entityUids=rows.map(p=>p.uid);root.add(mesh);
 }
 for(const sign of village.signs){
  const p=sign.position,t=txt(readText(sign.textKey as TextUid),sign.size[0],sign.size[1],p[0],p[1],p[2],sign.yaw,sign.foreground,sign.background,35);
  t.name=sign.uid;
 }
 for(const [key,anchor] of Object.entries(village.anchors)){
  const p=anchor.position;marker?.(p[0],p[1],p[2],key as WorldInteract,readText(('text.world.object.'+key+'.scene') as TextUid),'#e9bb68',.60,.19);
 }
 // Independent little exhibition lamp: visible response locally, no career
 // action, money, progression, hidden answers or extra point-light workload.
 // State comes from the same portable fixture reducer as the close-up.
 const bulbMat=new T.MeshStandardMaterial({color:'#b6b9a5',emissive:'#000000',roughness:.55});
 const bulb=new T.Mesh(new T.SphereGeometry(.072,10,7),bulbMat),bp=village.lamp.bulbPosition;
 bulb.position.set(bp[0],bp[1],bp[2]);bulb.scale.y=.60;root.add(bulb);
 const indicatorMat=new T.MeshStandardMaterial({color:'#6f7b70',emissive:'#000000',roughness:.6});
 const indicator=new T.Mesh(new T.BoxGeometry(.07,.028,.055),indicatorMat),ip=village.lamp.indicatorPosition;
 indicator.position.set(ip[0],ip[1],ip[2]);root.add(indicator);
 const switchLever=new T.Mesh(new T.BoxGeometry(.075,.065,.06),new T.MeshStandardMaterial({color:'#bab19a',roughness:.72}));
 switchLever.position.set(ip[0]-.12,ip[1]-.005,ip[2]);switchLever.rotation.x=-.38;root.add(switchLever);
 let lastLit=false,lastPower=false;
 function updateLamp(lit:boolean,power:boolean){
  if(lit!==lastLit){
   lastLit=lit;bulbMat.color.set(lit?'#fff0a1':'#b6b9a5');bulbMat.emissive.set(lit?'#ffc75f':'#000000');
  }
  if(power!==lastPower){
   lastPower=power;indicatorMat.color.set(power?'#eac26c':'#6f7b70');indicatorMat.emissive.set(power?'#d69b38':'#000000');
   switchLever.rotation.x=power ? .38 : -.38;
  }
 }
 return {updateLamp};
}
