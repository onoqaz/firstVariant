import * as T from 'three';
import {HARNESS_SEGMENTS,type HarnessNode} from './harnessModel';
import {HARNESS_WORLD_IDS,harnessWorldActive,harnessWorldAnchor,harnessWorldLabel,harnessWorldLayout,harnessWorldState,harnessWorldTarget,harnessWorldToolHeld,type HarnessWorldId} from './harnessWorld';
import type {GameState} from './model';

type Register=(mesh:T.Object3D,id:HarnessWorldId,label:string)=>void;
const colors={neutral:'#8eada9',signal:'#75d5a5',weak:'#deb36d',silent:'#546d79'};
const shortLabel=(id:HarnessWorldId)=>id.startsWith('harness-node-')?id.slice(13):id==='harness-end-F1'?'Разъём F1':id==='harness-end-L1'?'Разъём L1':id==='harness-transmitter'?'TX':id==='harness-tool-receiver'?'RX':'Ω';
function vec(x:readonly number[]){return new T.Vector3(x[0],x[1],x[2]);}

/** A physical but fictional service harness projection: positions are scene
 * anchors, the cable topology and every observation remain in harnessModel. */
export function addHarnessScene(scene:T.Scene,camera:T.Camera,register:Register){
 const group=new T.Group();group.name='service-harness';group.visible=false;scene.add(group);
 const textures:T.Texture[]=[],sprites:T.SpriteMaterial[]=[];
 const pigment=(color:string)=>new T.MeshStandardMaterial({color,roughness:.8});
 const box=(parent:T.Object3D,w:number,h:number,d:number,color:string,x=0,y=0,z=0)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),pigment(color));m.position.set(x,y,z);parent.add(m);return m;};
 const wire=(a:T.Vector3,b:T.Vector3,color:string,r=.024)=>{
  const length=a.distanceTo(b),m=new T.Mesh(new T.CylinderGeometry(r,r,length,8),pigment(color));m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize());group.add(m);
 };
 for(const seg of HARNESS_SEGMENTS){
  const a=vec(harnessWorldLayout.nodes[seg.a]),b=vec(harnessWorldLayout.nodes[seg.b]);
  if(seg.id==='n1'){// A nearby separate conductor, not a connection to X2.
   a.lerp(b,.28);a.x-=.10;wire(a,b,'#677879',.019);
  }else wire(a,b,'#343d3d');
 }
 // Physical service tray attached beside the exposed harness; instruments are not floating labels.
 box(group,.44,.08,.78,'#506969',1.42,.96,1.89);box(group,.11,.16,.11,'#536260',1.18,.88,1.89);
 box(group,.31,.06,.28,'#506969',-1.14,1.13,.83);
 for(const end of ['F1','L1'] as const)wire(vec(harnessWorldLayout.nodes[end]),vec(harnessWorldLayout.ends[end]),'#475252',.02);
 const label=(text:string,p:T.Vector3)=>{
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=72;const ctx=canvas.getContext('2d')!;
  ctx.fillStyle='#162a2df2';ctx.fillRect(0,0,256,72);ctx.strokeStyle='#a7c1b8';ctx.lineWidth=3;ctx.strokeRect(3,3,250,66);ctx.fillStyle='#e6ece2';ctx.font='bold 30px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,128,37,240);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;textures.push(texture);
  const material=new T.SpriteMaterial({map:texture,depthWrite:false});sprites.push(material);
  const m=new T.Sprite(material);m.scale.set(text.length>5 ? .55 : .31,text.length>5 ? .15 : .11,1);m.position.copy(p).add(new T.Vector3(0,.19,0));group.add(m);return m;
 };
 type Item={id:HarnessWorldId;base:T.Group;lamp:T.Mesh<T.SphereGeometry,T.MeshBasicMaterial>;label:T.Sprite;plug?:T.Mesh};
 const items:Item[]=[];
 for(const id of HARNESS_WORLD_IDS){
  const p=vec(harnessWorldAnchor(id)),base=new T.Group();base.position.copy(p);group.add(base);
  const point=id.startsWith('harness-node-'),end=id.startsWith('harness-end-'),tool=id.startsWith('harness-tool-');
  if(point){
   box(base,.15,.10,.13,'#596362');box(base,.04,.115,.14,'#95a39e',.04,0,0);
  }else if(end){
   box(base,.12,.16,.15,'#607775',-.07,0,0);
  }else{
   box(base,tool ? .15 : .20,tool ? .24 : .16,.10,tool?'#715a42':'#4c6160');
   box(base,.10,.05,.014,'#203b39',0,.03,.058);
  }
  const plug=end?box(base,.10,.13,.12,'#9a9b89',.055,0,0):undefined;
  const lamp=new T.Mesh(new T.SphereGeometry(point ? .048 : .032,9,7),new T.MeshBasicMaterial({color:colors.neutral}));lamp.position.set(0,.065,.065);base.add(lamp);
  const hit=new T.Mesh(new T.SphereGeometry(point ? .135 : .16,8,7),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));hit.position.copy(p);group.add(hit);
  register(hit,id,harnessWorldLabel(id));const sprite=label(shortLabel(id),p);items.push({id,base,lamp,label:sprite,plug});
 }
 // Stylized hand-held receiver/checker. Not a real branded instrument or pinout.
 const held=new T.Group();held.position.set(-.27,-.25,-.63);held.rotation.set(-.08,.13,.03);held.visible=false;camera.add(held);
 box(held,.12,.24,.06,'#775b40');box(held,.092,.076,.012,'#24403c',0,.048,.036);
 box(held,.027,.13,.027,'#84928a',0,.17,.005);
 const heldLed=new T.Mesh(new T.SphereGeometry(.018,8,6),new T.MeshBasicMaterial({color:colors.neutral}));heldLed.position.set(0,.048,.048);held.add(heldLed);
 const update=(s:GameState)=>{
  const active=harnessWorldActive(s);group.visible=active;held.visible=active&&harnessWorldToolHeld(s);
  if(!active)return;const h=harnessWorldState(s);
  const locating=h.phase==='locate';
  for(const item of items){
   const {id,base,lamp,label,plug}=item;
   const end=id==='harness-end-F1'||id==='harness-end-L1',node=id.startsWith('harness-node-')?id.slice('harness-node-'.length) as HarnessNode:null;
   base.visible=locating||end;label.visible=base.visible;
   const tone=node?h.tones[node]:undefined;
   if(node)lamp.material.color.set(h.probe===node?'#f0c46d':tone?colors[tone]:colors.neutral);
   else if(end){const disconnected=h.ends.includes(id==='harness-end-F1'?'F1':'L1');if(plug)plug.position.x=disconnected ? .19 : .055;lamp.material.color.set(disconnected?'#e3b861':'#75d5a5');}
   else if(id==='harness-transmitter')lamp.material.color.set(h.transmitter?'#75d5a5':colors.neutral);
   else lamp.material.color.set(h.tool===(id==='harness-tool-receiver'?'receiver':'tester')?'#e3b861':colors.neutral);
   // Already detached endpoints remain visible, but cannot be selected twice.
   label.material.opacity=harnessWorldTarget(s,id)?1:.68;
  }
  heldLed.material.color.set(h.transmitter&&h.tool==='receiver'?'#75d5a5':h.tool==='tester'?'#e3b861':colors.neutral);
 };
 return {update,dispose(){for(const item of textures)item.dispose();for(const item of sprites)item.dispose();}};
}
