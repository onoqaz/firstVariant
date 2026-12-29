import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import projection from './data/workbenchProjection.json';

// Machine-compiled scene projection: no collision, gameplay or selectable target
// registration in this adapter. The existing workshop's stand and tools remain.
const localUrls: Readonly<Record<string, string>> = {
  'relay.glb': new URL('./assets/workbench/relay.glb', import.meta.url).href,
  'connector.glb': new URL('./assets/workbench/connector.glb', import.meta.url).href,
  'toolbox.glb': new URL('./assets/workbench/toolbox.glb', import.meta.url).href,
};
function put(o:T.Object3D,p:number[]) { o.position.set(p[0],p[1],p[2]); }
function dispose(o:T.Object3D) {
  o.traverse(node=>{
    if(node instanceof T.Mesh){
      node.geometry.dispose();
      const mats=Array.isArray(node.material)?node.material:[node.material];
      for(const mat of mats)mat.dispose();
    }
  });
}
function mesh(size:number[],color:string,roughness:number) {
  return new T.Mesh(new T.BoxGeometry(size[0],size[1],size[2]),new T.MeshStandardMaterial({color,roughness}));
}

/** Add the small decorative pilot once. Returns cleanup for pending async loads.
 *  Scene traversal in Workshop owns completed meshes; this callback only guards
 *  late loads and allows their resources to be freed if the scene was unmounted. */
export function addWorkbenchProps(scene:T.Scene,canvas:HTMLCanvasElement):()=>void {
  const root=new T.Group();root.name=projection.sceneUid;
  root.userData.visualOnly=true;
  put(root,projection.placement.position);
  root.rotation.y=T.MathUtils.degToRad(projection.placement.rotationYDegrees);
  scene.add(root);
  const loader=new GLTFLoader();
  const imports=new Map(projection.imports.map(a=>[a.uid,a]));
  const primitives=new Map(projection.primitives.map(a=>[a.uid,a]));
  const materials=new Map(projection.materials.map(m=>[m.uid,m]));
  let active=true, loaded=0, failed=0;
  const total=projection.imports.length;
  const status=()=>{
    if(!active)return;
    canvas.dataset.workbenchModels=String(loaded);
    canvas.dataset.workbenchModelState=loaded+failed<total?'loading':failed?'degraded':'ready';
  };
  canvas.dataset.workbenchProps=String(projection.entities.length);
  status();
  for(const a of projection.anchors){
    const node=new T.Group();node.name=a.uid;put(node,a.position);node.rotation.y=T.MathUtils.degToRad(a.yawDegrees);
    root.add(node);
  }
  for(const e of projection.entities){
    const instance=new T.Group();instance.name=e.uid;
    instance.userData={assetUid:e.assetUid,textKey:e.textKey,visualOnly:true,
      plannedActions:projection.interactions.filter(i=>i.entityUid===e.uid).map(i=>i.uid)};
    put(instance,e.position);
    instance.rotation.y=T.MathUtils.degToRad(e.rotationYDegrees);
    instance.scale.set(e.scale[0],e.scale[1],e.scale[2]);
    root.add(instance);
    const primitive=primitives.get(e.assetUid);
    if(primitive){
      for(const part of primitive.parts){
        const m=materials.get(part.materialUid);
        if(!m)continue;
        const node=mesh(part.size,m.baseColor,m.roughness);
        node.name=part.name;put(node,part.center);instance.add(node);
      }
      continue;
    }
    const asset=imports.get(e.assetUid);
    if(!asset)continue;
    // Local semantic attachment points from the source asset manifest; they are
    // neither the game's electrical points nor live interactions.
    for(const [name,point] of Object.entries(asset.anchors)){
      const node=new T.Group();node.name=name;node.userData.anchorUid=asset.uid+'.'+name;
      if(point){put(node,point);instance.add(node);}
    }
    // A bounded, non-interactive placeholder keeps placement coherent on an
    // asset loading error. Actual GLB success is separately observable.
    const proxy=mesh(asset.size,'#49504d',.88);proxy.name='fallback';
    proxy.position.y=asset.size[1]/2;instance.add(proxy);
    const url=localUrls[asset.file];
    if(!url){failed++;status();continue;}
    void loader.loadAsync(url).then(gltf=>{
      if(!active){dispose(gltf.scene);return;}
      instance.remove(proxy);dispose(proxy);
      gltf.scene.name=asset.uid;instance.add(gltf.scene);loaded++;status();
    }).catch(()=>{if(active){failed++;status();}});
  }
  return ()=>{active=false;};
}
