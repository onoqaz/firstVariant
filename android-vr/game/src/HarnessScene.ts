import * as T from 'three';
import {HARNESS_PHASES,HARNESS_SEGMENTS,harnessServiced,type HarnessNode,type HarnessSegment,type Joint} from './harnessModel';
import {HARNESS_SCENE_IDS,harnessSceneVisible,harnessSegmentPoint,harnessWorldActive,harnessWorldAnchor,harnessWorldLabel,harnessWorldLayout,harnessWorldState,harnessWorldTarget,harnessWorldToolHeld,type HarnessSceneId,type HarnessWorldId} from './harnessWorld';
import type {GameState} from './model';

type Register=(mesh:T.Object3D,id:HarnessWorldId,label:string)=>void;
const colors={neutral:'#8eada9',signal:'#75d5a5',weak:'#deb36d',silent:'#546d79'};
const shortLabel=(id:HarnessSceneId)=>id.startsWith('harness-node-')?id.slice(13):id==='harness-end-F1'?'Разъём F1':id==='harness-end-L1'?'Разъём L1':id==='harness-transmitter'?'TX':id==='harness-tool-receiver'?'RX':'Ω';
function vec(x:readonly number[]){return new T.Vector3(x[0],x[1],x[2]);}
const Y=new T.Vector3(0,1,0);

/** Physical projection of the existing repair state. The scene does not
 * evaluate the hidden fault or grant proof; it only renders actual accepted
 * cut, insert, joint and connector actions from harnessModel. */
export function addHarnessScene(scene:T.Scene,camera:T.Camera,register:Register){
 const group=new T.Group();group.name='service-harness';group.visible=false;scene.add(group);
 const textures:T.Texture[]=[],sprites:T.SpriteMaterial[]=[];
 const pigment=(color:string)=>new T.MeshStandardMaterial({color,roughness:.8});
 const box=(parent:T.Object3D,w:number,h:number,d:number,color:string,x=0,y=0,z=0)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),pigment(color));m.position.set(x,y,z);parent.add(m);return m;};
 const wire=(a:T.Vector3,b:T.Vector3,color:string,r=.024)=>{
  const length=a.distanceTo(b),m=new T.Mesh(new T.CylinderGeometry(r,r,length,8),pigment(color));m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(Y,b.clone().sub(a).normalize());group.add(m);return m;
 };
 const segmentWires=new Map<HarnessSegment,T.Mesh<T.CylinderGeometry,T.MeshStandardMaterial>>();
 for(const seg of HARNESS_SEGMENTS){
  const a=vec(harnessWorldLayout.nodes[seg.a]),b=vec(harnessWorldLayout.nodes[seg.b]);
  // The neighbouring conductor is visually separate, not connected to X2.
  if(seg.id==='n1'){a.lerp(b,.28);a.x-=.10;}
  segmentWires.set(seg.id,wire(a,b,seg.id==='n1'?'#677879':'#343d3d',seg.id==='n1' ? .019 : .024));
 }
 box(group,.44,.08,.78,'#506969',1.42,.96,1.89);box(group,.11,.16,.11,'#536260',1.18,.88,1.89);
 box(group,.31,.06,.28,'#506969',-1.14,1.13,.83);
 for(const end of ['F1','L1'] as const)wire(vec(harnessWorldLayout.nodes[end]),vec(harnessWorldLayout.ends[end]),'#475252',.02);
 const label=(text:string,p:T.Vector3)=>{
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=72;const ctx=canvas.getContext('2d')!;
  ctx.fillStyle='#162a2df2';ctx.fillRect(0,0,256,72);ctx.strokeStyle='#a7c1b8';ctx.lineWidth=3;ctx.strokeRect(3,3,250,66);ctx.fillStyle='#e6ece2';ctx.font='bold 30px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,128,37,240);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;textures.push(texture);
  const material=new T.SpriteMaterial({map:texture,depthWrite:false});sprites.push(material);
  const m=new T.Sprite(material);m.scale.set(text.length>5 ? .49 : .28,text.length>5 ? .14 : .10,1);m.position.copy(p).add(new T.Vector3(0,.19,0));group.add(m);return m;
 };
 const hitAt=(id:HarnessSceneId,p:T.Vector3,r:number)=>{
  const hit=new T.Mesh(new T.SphereGeometry(r,8,7),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));hit.position.copy(p);group.add(hit);register(hit,id,harnessWorldLabel(id));return hit;
 };
 type Item={id:HarnessSceneId;base:T.Group;lamp:T.Mesh<T.SphereGeometry,T.MeshBasicMaterial>;label:T.Sprite;plug?:T.Mesh};
 const items:Item[]=[];
 for(const id of HARNESS_SCENE_IDS){
  if(id.startsWith('harness-segment-')||id.startsWith('harness-joint-'))continue;
  const p=vec(harnessWorldAnchor(id)),base=new T.Group();base.position.copy(p);group.add(base);
  const point=id.startsWith('harness-node-'),end=id.startsWith('harness-end-'),tool=id.startsWith('harness-tool-');
  if(point){box(base,.15,.10,.13,'#596362');box(base,.04,.115,.14,'#95a39e',.04,0,0);}
  else if(end)box(base,.12,.16,.15,'#607775',-.07,0,0);
  else{box(base,tool ? .15 : .20,tool ? .24 : .16,.10,tool?'#715a42':'#4c6160');box(base,.10,.05,.014,'#203b39',0,.03,.058);}
  const plug=end?box(base,.10,.13,.12,'#9a9b89',.055,0,0):undefined;
  const lamp=new T.Mesh(new T.SphereGeometry(point ? .048 : .032,9,7),new T.MeshBasicMaterial({color:colors.neutral}));lamp.position.set(0,.065,.065);base.add(lamp);
  hitAt(id,p,point ? .135 : .16);items.push({id,base,lamp,label:label(shortLabel(id),p),plug});
 }
 // Cutters expose the actual main-branch segments, including wrong ones.
 // Receiver and tester instead expose individual nodes; never let their
 // hit spheres compete with a segment being cut.
 const cuts=HARNESS_SEGMENTS.map(seg=>{
  const id=`harness-segment-${seg.id}` as const,p=vec(harnessWorldAnchor(id));
  hitAt(id,p,.135);const sprite=label(seg.id.toUpperCase(),p);sprite.visible=false;return {id,sprite};
 });
 const part=(color:string,r:number)=>{const m=new T.Mesh(new T.CylinderGeometry(r,r,1,9),pigment(color));m.visible=false;group.add(m);return m;};
 const stubA=part('#343d3d',.024),stubB=part('#343d3d',.024),insert=part('#9b673d',.026);
 const positionPart=(m:T.Mesh,a:T.Vector3,b:T.Vector3)=>{
  m.position.copy(a).add(b).multiplyScalar(.5);m.scale.y=a.distanceTo(b);m.quaternion.setFromUnitVectors(Y,b.clone().sub(a).normalize());
 };
 const jointViews=(['left','right'] as const).map(joint=>{
  const id=`harness-joint-${joint}` as const,base=new T.Group();base.visible=false;group.add(base);
  const cylindrical=(r:number,length:number,color:string,y=0)=>{
   const m=new T.Mesh(new T.CylinderGeometry(r,r,length,10),pigment(color));m.position.y=y;base.add(m);return m;
  };
  const copper=cylindrical(.015,.10,'#c88d52'),crimp=cylindrical(.032,.095,'#c0b391');
  const loose=cylindrical(.047,.11,'#555e61',joint==='left' ? .11 : -.11);
  const tight=cylindrical(.039,.13,'#386b56');
  const inspection=new T.Mesh(new T.TorusGeometry(.047,.007,6,14),new T.MeshBasicMaterial({color:'#78c99e'}));inspection.rotation.x=Math.PI/2;base.add(inspection);
  const hit=hitAt(id,new T.Vector3(),.13),sprite=label(joint==='left'?'Левый':'Правый',new T.Vector3());sprite.visible=false;sprite.scale.set(.40,.12,1);
  return {joint,id,base,copper,crimp,loose,tight,inspection,hit,sprite};
 });
 // Existing hand-held receiver/checker silhouette, independent of repair tools.
 const held=new T.Group();held.position.set(-.27,-.25,-.63);held.rotation.set(-.08,.13,.03);held.visible=false;camera.add(held);
 box(held,.12,.24,.06,'#775b40');box(held,.092,.076,.012,'#24403c',0,.048,.036);box(held,.027,.13,.027,'#84928a',0,.17,.005);
 const heldLed=new T.Mesh(new T.SphereGeometry(.018,8,6),new T.MeshBasicMaterial({color:colors.neutral}));heldLed.position.set(0,.048,.048);held.add(heldLed);
 type Projection={gap:boolean;inserted:boolean;shrunk:Joint[]};
 let previous:GameState|undefined,projection:Projection={gap:false,inserted:false,shrunk:[]},labelRevision=0;
 const update=(s:GameState):Projection=>{
  // Pure state projection does not need to be rebuilt on camera-only frames.
  if(s===previous)return projection;previous=s;labelRevision++;
  const visible=harnessSceneVisible(s),active=harnessWorldActive(s);group.visible=visible;held.visible=active&&harnessWorldToolHeld(s);
  if(!visible)return projection={gap:false,inserted:false,shrunk:[]};
  const h=harnessWorldState(s),index=HARNESS_PHASES.indexOf(h.phase),locating=h.phase==='locate',confirmed=h.phase==='confirmed',selected=h.selected;
  for(const item of items){
   const {id,base,lamp,label,plug}=item,end=id==='harness-end-F1'||id==='harness-end-L1',node=id.startsWith('harness-node-')?id.slice('harness-node-'.length) as HarnessNode:null;
   base.visible=end||!!node||locating&&!id.startsWith('harness-tool-');label.visible=base.visible&&active&&(node?harnessWorldTarget(s,id):locating||end&&['checked','ready','sealed'].includes(h.phase));
   const tone=locating&&node?h.tones[node]:undefined;
   if(node)lamp.material.color.set(locating&&h.probe===node?'#f0c46d':tone?colors[tone]:colors.neutral);
   else if(end){const disconnected=h.ends.includes(id==='harness-end-F1'?'F1':'L1');if(plug)plug.position.x=disconnected ? .19 : .055;lamp.material.color.set(disconnected?'#e3b861':'#75d5a5');}
   else if(id==='harness-transmitter')lamp.material.color.set(h.transmitter?'#75d5a5':colors.neutral);
   else lamp.material.color.set(h.tool===(id==='harness-tool-receiver'?'receiver':'tester')?'#e3b861':colors.neutral);
   label.material.opacity=harnessWorldTarget(s,id)?1:.68;
  }
  for(const [id,mesh] of segmentWires){mesh.visible=!(id===selected&&index>=2);mesh.material.color.set((confirmed||locating)&&id===selected?'#e3b861':id==='n1'?'#677879':harnessServiced(h).includes(id)?'#63978b':'#343d3d');}
  for(const cut of cuts)cut.sprite.visible=active&&harnessWorldTarget(s,cut.id);
  const changed=!!selected&&index>=2;
  stubA.visible=stubB.visible=changed;insert.visible=changed&&!!h.wire;
  if(changed&&selected){
   const a=vec(harnessSegmentPoint(selected,0)),left=vec(harnessSegmentPoint(selected,.22)),right=vec(harnessSegmentPoint(selected,.78)),b=vec(harnessSegmentPoint(selected,1));
   positionPart(stubA,a,left);positionPart(stubB,right,b);
   const innerA=vec(harnessSegmentPoint(selected,index>=5 ? .22 : .25)),innerB=vec(harnessSegmentPoint(selected,index>=5 ? .78 : .75));positionPart(insert,innerA,innerB);
   const direction=b.clone().sub(a).normalize();
   for(const view of jointViews){
    const {joint,id,base,copper,crimp,loose,tight,inspection,hit,sprite}=view,p=vec(harnessWorldAnchor(id,selected)),worked=h.worked.includes(joint);
    base.position.copy(p);base.quaternion.setFromUnitVectors(Y,direction);hit.position.copy(p);sprite.position.copy(p).add(new T.Vector3(0,.18,0));
    base.visible=!!h.wire;sprite.visible=active&&harnessWorldTarget(s,id);
    const prepared=index>=3||index===2&&worked,sleeved=index>=4||index===3&&worked,joined=index>=5||index===4&&worked,sealed=index>=6||index===5&&worked,checked=index>=7||index===6&&worked;
    copper.visible=prepared&&!joined;crimp.visible=joined&&!sealed;loose.visible=sleeved&&!sealed;tight.visible=sealed;inspection.visible=checked&&active;
   }
  }else for(const view of jointViews){view.base.visible=false;view.sprite.visible=false;}
  heldLed.material.color.set(h.transmitter&&h.tool==='receiver'?'#75d5a5':h.tool==='tester'?'#e3b861':colors.neutral);
  // Read-only visible projection, not a second source of evidence.
  return projection={gap:changed&&!insert.visible,inserted:insert.visible,shrunk:jointViews.filter(v=>v.base.visible&&v.tight.visible).map(v=>v.joint)};
 };
 // The two adjacent joint labels are billboards, not click targets. Keep both
 // visible, with their original horizontal association, and only stagger when
 // their actual projected rectangles collide. Camera-only frames also lay out
 // the pair; nominal anchors come from the unchanged physical hit meshes.
 type ProjectedRect={x:number;y:number;hw:number;hh:number;depth:number};
 type LabelBox={joint:Joint;left:number;right:number;bottom:number;top:number};
 const jointLabelOffset=new T.Vector3(0,.18,0),cameraUp=new T.Vector3();
 const emptyBoxes:LabelBox[]=[],lastLabelCamera=new T.Matrix4(),lastLabelProjection=new T.Matrix4();
 let laidOutRevision=-1,lastBoxes=emptyBoxes;
 const layoutJointLabels=():LabelBox[]=>{
  if(!group.visible||!(camera instanceof T.PerspectiveCamera)||!jointViews.every(v=>v.sprite.visible))return emptyBoxes;
  if(laidOutRevision===labelRevision&&lastLabelCamera.equals(camera.matrixWorldInverse)&&lastLabelProjection.equals(camera.projectionMatrix))return lastBoxes;
  laidOutRevision=labelRevision;lastLabelCamera.copy(camera.matrixWorldInverse);lastLabelProjection.copy(camera.projectionMatrix);
  const [left,right]=jointViews;
  for(const view of jointViews)view.sprite.position.copy(view.hit.position).add(jointLabelOffset);
  const fx=camera.projectionMatrix.elements[0],fy=camera.projectionMatrix.elements[5],near=camera.near;
  const rect=(view:typeof left):ProjectedRect|null=>{
   // group is an untransformed scene child; local positions are world metres.
   const p=view.sprite.position.clone().applyMatrix4(camera.matrixWorldInverse),depth=-p.z;
   if(depth<=near)return null;
   const center=p.applyMatrix4(camera.projectionMatrix),hw=view.sprite.scale.x*fx/(2*depth),hh=view.sprite.scale.y*fy/(2*depth);
   return {x:center.x,y:center.y,hw,hh,depth};
  };
  const a=rect(left),b=rect(right);if(!a||!b)return lastBoxes=emptyBoxes;
  const gap=.018;
  if(Math.abs(a.x-b.x)<a.hw+b.hw+gap&&Math.abs(a.y-b.y)<a.hh+b.hh+gap){
   cameraUp.setFromMatrixColumn(camera.matrixWorld,1).normalize();
   const move=(view:typeof left,r:ProjectedRect,y:number)=>view.sprite.position.addScaledVector(cameraUp,(y-r.y)*r.depth/fy);
   const separated=a.hh+b.hh+gap,upper=a.y+separated,lower=a.y-separated;
   const fits=(y:number,h:number)=>y-h>=-.98&&y+h<=.98;
   if(fits(upper,b.hh))move(right,b,upper);
   else if(fits(lower,b.hh))move(right,b,lower);
   else {
    // Near the viewport edge distribute the pair only if both still fit.
    const span=2*a.hh+2*b.hh+gap;
    if(span<=1.96){
     const bottom=T.MathUtils.clamp(Math.min(a.y-a.hh,b.y-b.hh),-.98,.98-span);
     move(left,a,bottom+a.hh);move(right,b,bottom+2*a.hh+gap+b.hh);
    }
   }
  }
  // Actual final billboard bounds in normalized device coordinates, for
  // the existing wire browser screenshot assertion (never selects a hit).
  return lastBoxes=jointViews.flatMap(view=>{const r=rect(view);return r?[{joint:view.joint,left:r.x-r.hw,right:r.x+r.hw,bottom:r.y-r.hh,top:r.y+r.hh}]:[];});
 };
 return {update,layoutJointLabels,dispose(){for(const item of textures)item.dispose();for(const item of sprites)item.dispose();}};
}
