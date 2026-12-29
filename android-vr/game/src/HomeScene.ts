import * as T from 'three';
import home from './data/scenes/home.json';
import type {TextUid} from './data/texts';

type Box=(x:number,y:number,z:number,w:number,h:number,d:number,color:string,parent?:T.Object3D)=>T.Mesh;
type Surface=(m:T.Mesh,kind:'wood'|'concrete'|'paint'|'asphalt',repeatX:number,repeatY:number)=>T.Mesh;
type TextMesh=(message:string,w:number,h:number,x:number,y:number,z:number,rot?:number,fg?:string,bg?:string,fontPx?:number)=>T.Mesh;
type ReadText=(uid:TextUid)=>string;
type Context={scene:T.Scene;box:Box;surface:Surface;txt:TextMesh;readText:ReadText;occluders:T.Object3D[]};

// Compact home room: original authored geometry, no external assets. Shared
// data drives collision through homeAccess.ts. Batch small opaque props by
// material; walls stay individual ray occluders like the existing cafe/shop.
export function addHomeScene({scene,box,surface,txt,readText,occluders}:Context){
  const root=new T.Group();root.name=home.uid;root.userData.placeUid=home.placeUid;scene.add(root);
  const batches=new Map<string,typeof home.entities>();
  for(const e of home.entities) {
    const [x,y,z]=e.center,[w,h,d]=e.size;
    if(e.kind==='wall'||e.surface){
      const m=box(x,y,z,w,h,d,e.color,root);m.name=e.uid;
      if(e.surface==='wood'||e.surface==='paint'||e.surface==='concrete'||e.surface==='asphalt')surface(m,e.surface,Math.max(1,w),Math.max(1,d));
      if(e.kind==='wall')occluders.push(m);
    }else{
      const list=batches.get(e.color)||[];list.push(e);batches.set(e.color,list);
    }
  }
  const unit=new T.BoxGeometry(1,1,1),tmp=new T.Object3D();
  for(const [color,rows] of batches){
    const m=new T.InstancedMesh(unit.clone(),new T.MeshStandardMaterial({color,roughness:.85}),rows.length);
    rows.forEach((e,i)=>{tmp.position.set(e.center[0],e.center[1],e.center[2]);tmp.scale.set(e.size[0],e.size[1],e.size[2]);tmp.updateMatrix();m.setMatrixAt(i,tmp.matrix);});
    m.instanceMatrix.needsUpdate=true;m.computeBoundingBox();m.computeBoundingSphere();
    m.userData.entityUids=rows.map(e=>e.uid);root.add(m);
  }
  unit.dispose();
  for(const s of home.signs) {
    const t=txt(readText(s.textKey as TextUid),s.size[0],s.size[1],s.position[0],s.position[1],s.position[2],s.yaw,s.foreground,s.background,34);
    t.name=s.uid;
  }
  const warm=new T.PointLight('#ffe2aa',4.5,5,2);warm.position.set(18.1,2.55,2.45);root.add(warm);
}
