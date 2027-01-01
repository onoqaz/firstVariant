import {readableLabelGeometry} from './readableLabelGeometry';
import * as T from 'three';
import route from './data/scenes/route.json';
import village from './data/scenes/village.json';
import type {TextUid} from './data/texts';
import {addVillageScene} from './VillageScene';

type ReadText=(uid:TextUid)=>string;
type TextMesh=(message:string,w:number,h:number,x:number,y:number,z:number,rot?:number,fg?:string,bg?:string,fontPx?:number)=>T.Mesh;
type Context={scene:T.Scene;readText:ReadText;txt:TextMesh;marker?:Parameters<typeof addVillageScene>[0]['marker'];occluders?:T.Object3D[]};

// One non-interactive map showing the existing walkable locations, not order
// solutions or objective arrows. The stop's existing marker opens timetable.
function mapSign(scene:T.Scene,readText:ReadText,location:{uid:string;center:number[];size:number[];yaw:number;here:string}) {
  const spec=route.map,c=document.createElement('canvas');c.width=1000;c.height=720;
  const ctx=c.getContext('2d')!;
  ctx.fillStyle='#ded5b8';ctx.fillRect(0,0,c.width,c.height);
  ctx.strokeStyle='#4f635a';ctx.lineWidth=12;ctx.strokeRect(12,12,c.width-24,c.height-24);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#435b53';ctx.font='bold 52px sans-serif';
  ctx.fillText(readText(spec.titleTextKey as TextUid),500,87,906);
  const positions=new Map(spec.nodes.map(n=>[n.uid,[n.point[0]*1000,n.point[1]*720] as const]));
  ctx.strokeStyle='#7f8c78';ctx.lineWidth=12;ctx.lineCap='round';
  for(const [a,b] of spec.edges){
    const from=positions.get(a),to=positions.get(b);if(!from||!to)continue;
    ctx.beginPath();ctx.moveTo(from[0],from[1]);ctx.lineTo(to[0],to[1]);ctx.stroke();
  }
  for(const n of spec.nodes){
    const p=positions.get(n.uid)!;
    const here=n.uid===location.here;
    ctx.fillStyle=here?'#b08143':'#577267';ctx.beginPath();ctx.arc(p[0],p[1],here?20:15,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#34493f';ctx.font='bold 35px sans-serif';
    ctx.fillText(readText(n.textKey as TextUid),p[0],p[1]+55,174);
    if(here){
      ctx.fillStyle='#986b35';ctx.font='bold 30px sans-serif';ctx.fillText(readText(spec.hereTextKey as TextUid),p[0],p[1]-55,180);
    }
  }
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Mesh(readableLabelGeometry(location.size[0],location.size[1]),new T.MeshBasicMaterial({map:texture,side:T.FrontSide}));
  mesh.name=location.uid;mesh.position.set(location.center[0],location.center[1],location.center[2]);mesh.rotation.y=location.yaw;
  mesh.userData={visualOnly:true,mapNodeUids:spec.nodes.map(n=>n.uid)};scene.add(mesh);
}

export function addRouteScenery({scene,readText,txt,marker,occluders}:Context){
  const root=new T.Group();root.name=route.uid;root.userData.visualOnly=true;scene.add(root);
  const batches=new Map<string,typeof route.boxes>();
  for(const e of route.boxes){const rows=batches.get(e.color)||[];rows.push(e);batches.set(e.color,rows);}
  const unit=new T.BoxGeometry(1,1,1),tmp=new T.Object3D();
  for(const [color,rows] of batches){
    const m=new T.InstancedMesh(unit.clone(),new T.MeshStandardMaterial({color,roughness:.87}),rows.length);
    rows.forEach((e,i)=>{tmp.position.set(e.center[0],e.center[1],e.center[2]);tmp.scale.set(e.size[0],e.size[1],e.size[2]);tmp.updateMatrix();m.setMatrixAt(i,tmp.matrix);});
    m.instanceMatrix.needsUpdate=true;m.computeBoundingBox();m.computeBoundingSphere();
    m.userData.entityUids=rows.map(r=>r.uid);root.add(m);
  }
  unit.dispose();
  for(const s of route.signs){
    const m=txt(readText(s.textKey as TextUid),s.size[0],s.size[1],s.center[0],s.center[1],s.center[2],s.yaw,s.ink,s.color,32);m.name=s.uid;
  }
  // Single recognizable birch at the home approach, outside walkable bounds.
  const tree=route.tree,g=new T.Group();g.name=tree.uid;g.position.set(tree.position[0],tree.position[1],tree.position[2]);root.add(g);
  const mesh=(geom:T.BufferGeometry,color:string,x:number,y:number,z:number)=>{
    const m=new T.Mesh(geom,new T.MeshStandardMaterial({color,roughness:.94}));m.position.set(x,y,z);g.add(m);return m;
  };
  mesh(new T.CylinderGeometry(tree.radius*.6,tree.radius,tree.trunkHeight,9),'#dbd8cb',0,tree.trunkHeight/2,0);
  for(let n=0;n<8;n++){const y=.31+n*.38;const bark=mesh(new T.BoxGeometry(tree.radius*.84,.09,.025),'#636d61',0,y,tree.radius*.75);bark.rotation.y=n*.72;}
  for(const n of tree.canopy)mesh(new T.IcosahedronGeometry(n.radius,1),n.color,n.center[0],n.center[1],n.center[2]);
  mapSign(scene,readText,{...route.map,here:'world.object.busStop'});
  const board=village.features.find(f=>f.uid==='visual.village.mapBack')!;
  mapSign(scene,readText,{uid:'sign.village.routeMap',center:[board.center[0],board.center[1]-.11,board.center[2]+board.size[2]/2+.012],size:[board.size[0]-.12,board.size[1]-.27],yaw:0,here:'place.square'});
  return addVillageScene({scene,readText,txt,marker,occluders});
}
