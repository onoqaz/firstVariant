import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const sha = value => createHash('sha256').update(value).digest('hex');
const fail = message => { throw new Error(message) };
const require = (ok,message) => { if(!ok)fail(message) };
const pos = [-3.23,.09,-2.45];
const yaw = 90;
const transform = p => [pos[0]+p[2],pos[1]+p[1],pos[2]-p[0]];
const excludes = new Set(['asset.scene.floor','asset.scene.back-wall','asset.scene.bench']);
const retained = [
  {min:[-3.60,.95,-2.21],max:[-3.30,1.145,-1.79]}, // current multimeter
  {min:[-4.225,.88,-3.56],max:[-3.375,1.83,-3.44]}, // current stand
];
const overlap=(a,b)=>a.min.every((x,i)=>a.max[i]>b.min[i]+1e-7&&b.max[i]>x+1e-7);
export function compile(sceneRaw,assetsRaw,provenanceRaw,modelsByUid){
  const scene=JSON.parse(sceneRaw),src=JSON.parse(assetsRaw),provenance=JSON.parse(provenanceRaw);
  require(scene.schema===1&&src.schema===1&&scene.coordinateSystem.units==='m'&&src.units==='m'&&src.up==='Y','unsupported scene/asset schema');
  const primitives = new Map(scene.primitiveAssets.map(a=>[a.uid,a]));
  const external = new Map(src.assets.map(a=>[a.uid,a]));
  const entities = scene.entities.filter(e=>!excludes.has(e.assetUid));
  const solids=[];
  for(const e of entities){
    require(e.rotationYDegrees===0&&e.scale.every(n=>n===1),'nonidentity local transform requires a new placement adapter');
    const a=primitives.get(e.assetUid)||external.get(e.assetUid);
    require(a,'missing asset '+e.assetUid);
    const parts=primitives.has(e.assetUid)?a.parts:[{center:[0,a.size[1]/2,0],size:a.size}];
    for(const p of parts){
      const c=transform(e.position.map((x,i)=>x+p.center[i])),size=[p.size[2],p.size[1],p.size[0]];
      const b={min:c.map((x,i)=>x-size[i]/2),max:c.map((x,i)=>x+size[i]/2)};
      require(b.min[0]>=-4.5&&b.max[0]<=-2.8&&b.min[2]>=-3.425&&b.max[2]<=-1.075&&b.min[1]>=.94-1e-7,'prop outside existing tabletop: '+e.uid);
      require(!retained.some(r=>overlap(b,r)),'prop overlaps retained instruments: '+e.uid);
      solids.push({entity:e.uid,box:b});
    }
  }
  for(let i=0;i<solids.length;i++)for(let j=i+1;j<solids.length;j++){
    require(solids[i].entity===solids[j].entity||!overlap(solids[i].box,solids[j].box),'projection overlap '+solids[i].entity+' / '+solids[j].entity);
  }
  const imports=[];
  for(const e of entities.filter(e=>external.has(e.assetUid))){
    const a=external.get(e.assetUid),p=provenance.assets[e.assetUid],model=modelsByUid[e.assetUid];
    require(p&&model&&sha(model.glb)===p.sha256&&model.glb.length===p.bytes&&sha(model.source)===p.sourceSHA256,'asset/source bytes differ: '+e.assetUid);
    require(model.glb.readUInt32LE(0)===0x46546c67&&model.glb.readUInt32LE(4)===2&&model.glb.readUInt32LE(8)===model.glb.length,'bad GLB container '+e.assetUid);
    imports.push({uid:a.uid,size:a.size,anchors:a.anchors,file:p.file,sha256:p.sha256,triangles:p.triangles});
  }
  const included = new Set(entities.map(e=>e.uid));
  const used = new Set(entities.map(e=>e.assetUid));
  const materials = new Set([...primitives.values()].filter(a=>used.has(a.uid)).flatMap(a=>a.parts.map(p=>p.materialUid)));
  const result={
    generated:'Do not edit: scene-lab/compile-workbench.mjs',
    schema:1,sceneUid:scene.scene.uid,
    sourceSHA256:{scene:sha(sceneRaw),assetManifest:sha(assetsRaw),provenance:sha(provenanceRaw)},
    placement:{position:pos,rotationYDegrees:yaw},
    entities:entities.map(({uid,assetUid,position,rotationYDegrees,scale,textKey,supportUid})=>({uid,assetUid,position,rotationYDegrees,scale,textKey,supportUid})),
    materials:scene.materials.filter(m=>materials.has(m.uid)),
    primitives:scene.primitiveAssets.filter(a=>used.has(a.uid)),
    imports,anchors:scene.anchors.filter(a=>scene.interactions.some(i=>included.has(i.entityUid)&&i.anchorUid===a.uid)),
    interactions:scene.interactions.filter(i=>included.has(i.entityUid)), visualOnly:true,
  };
  return JSON.stringify(result,null,2)+'\n';
}
async function main(){
  const get=p=>readFile(new URL(p,import.meta.url));
  const scene=await get('./scene.json'),assets=await get('../manifest.json'),provenance=await get('../../game/src/assets/workbench/provenance.json');
  const p=JSON.parse(provenance),s=JSON.parse(assets),models={};
  for(const [uid,meta] of Object.entries(p.assets)){
    const source=s.assets.find(a=>a.uid===uid);
    require(source,'unknown asset '+uid);
    models[uid]={glb:await get('../../game/src/assets/workbench/'+meta.file),source:await get('../models/'+source.file)};
  }
  const output=compile(scene,assets,provenance,models);
  const target=new URL('../../game/src/data/workbenchProjection.json',import.meta.url);
  if(process.argv.includes('--check')){
    require((await readFile(target,'utf8'))===output,'projection stale; run generator');
    console.log('workbench projection byte-identical');
  }else{await writeFile(target,output);console.log('workbench projection regenerated');}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await main();
