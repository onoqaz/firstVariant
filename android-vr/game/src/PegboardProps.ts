import * as T from 'three';
import pegboard from './data/scenes/workshop-pegboard.json';

type Part=(typeof pegboard.details)[number]|(typeof pegboard.tools)[number]['parts'][number];

// Original low-poly wall silhouettes. No registration with electrical points,
// selectable targets, collision or order state. Batches replace the old rack
// bars, rather than creating another physical work area.
export function addPegboardProps(scene:T.Scene){
 const root=new T.Group();root.name=pegboard.uid;
 root.userData={visualOnly:true,assetUids:pegboard.tools.map(t=>t.uid)};
 root.position.set(pegboard.board.origin[0],pegboard.board.origin[1],pegboard.board.origin[2]);
 root.rotation.y=T.MathUtils.degToRad(pegboard.board.rotationYDegrees);scene.add(root);
 const base:Record<string,T.BufferGeometry>={
  box:new T.BoxGeometry(1,1,1),
  ring:new T.TorusGeometry(1,.18,5,12),
  cable:new T.TorusGeometry(1,.05,5,12),
  disc:new T.CircleGeometry(1,8)
 };
 const batches=new Map<string,{parts:Part[];ids:string[]}>();
 const add=(p:Part,uid:string)=>{
  const key=p.shape+'|'+p.color;
  const b:{parts:Part[];ids:string[]}=batches.get(key)||{parts:[],ids:[]};
  b.parts.push(p);b.ids.push(uid);batches.set(key,b);
 };
 for(const t of pegboard.tools)for(const p of t.parts)add(p,t.uid);
 for(const p of pegboard.details)add(p,pegboard.uid+'.detail');
 const transform=new T.Object3D();
 for(const b of batches.values()){
  const p=b.parts[0];
  const m=new T.InstancedMesh(base[p.shape].clone(),new T.MeshStandardMaterial({color:p.color,roughness:.86}),b.parts.length);
  b.parts.forEach((part,i)=>{
   transform.position.set(part.center[0],part.center[1],part.center[2]);
   transform.rotation.set(0,0,T.MathUtils.degToRad(part.rotation));
   if('size' in part&&part.size)transform.scale.set(part.size[0],part.size[1],part.size[2]);
   else if('radius' in part&&part.radius)transform.scale.setScalar(part.radius);
   else transform.scale.setScalar(1);
   transform.updateMatrix();m.setMatrixAt(i,transform.matrix);
  });
  m.instanceMatrix.needsUpdate=true;m.computeBoundingBox();m.computeBoundingSphere();
  m.userData={visualOnly:true,assetUids:b.ids};root.add(m);
 }
 for(const geometry of Object.values(base))geometry.dispose();
}
