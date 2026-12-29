export function validate(scene, dictionary, source, documents) {
  const fail = (message) => { throw new Error(message) };
  const ok=(condition,message)=>{if(!condition)fail(message)};
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const vec=(v)=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
  const eps=1e-7;
  const seen=new Set();
  function map(rows,prefix) {
    const m=new Map();
    for(const row of rows) {
      ok(typeof row.uid==="string"&&row.uid.startsWith(prefix)&&/^[a-z][a-z0-9-]*(?:\.[a-zA-Z0-9_-]+)+$/.test(row.uid),"invalid uid "+row.uid);
      ok(!seen.has(row.uid),"duplicate uid "+row.uid); seen.add(row.uid); m.set(row.uid,row);
    }
    return m;
  }
  function fk(m,k,where) {ok(m.has(k),"unresolved FK "+k+" in "+where);return m.get(k)}
  const textKeys=new Set();
  function txt(k,where) {ok(typeof dictionary.entries[k]==="string"&&dictionary.entries[k].trim(),"missing textKey "+k+" in "+where);textKeys.add(k)}
  const bounds=(c,size)=>({min:c.map((n,i)=>n-size[i]/2),max:c.map((n,i)=>n+size[i]/2)});
  const intersect=(a,b)=>a.min.every((n,i)=>a.max[i]>b.min[i]+eps&&b.max[i]>n+eps);
  const inside=(a,b)=>a.min.every((n,i)=>n>=b.min[i]-eps&&a.max[i]<=b.max[i]+eps);
  const shift=(b,p)=>({min:b.min.map((n,i)=>n+p[i]),max:b.max.map((n,i)=>n+p[i])});
  const combine=(arr)=>({min:[0,1,2].map(i=>Math.min(...arr.map(b=>b.min[i]))),max:[0,1,2].map(i=>Math.max(...arr.map(b=>b.max[i])))});
  ok(scene.schema===1&&dictionary.schema===1&&source.schema===1,"unsupported schema");
  ok(scene.coordinateSystem.units==="m"&&scene.coordinateSystem.up==="Y"&&source.units==="m"&&source.up==="Y","incompatible coordinate convention");
  const sceneMap=map([scene.scene],"scene."), refs=new Map();
  for(const ref of scene.catalogRefs) {
    ok(!refs.has(ref.id),"duplicate design ref");
    const doc=documents[ref.document];
    ok(typeof doc==="string"&&doc.split("\n").some(l=>l.startsWith("| "+ref.id+" |")),"unverified design ref "+ref.id);
    refs.set(ref.id,ref);
  }
  ok(fk(refs,scene.scene.placeRef,scene.scene.uid).kind==="place","wrong place kind");
  txt(scene.scene.textKey,scene.scene.uid);
  const m=map(scene.materials,"material."), primitives=map(scene.primitiveAssets,"asset."), external=map(source.assets,"asset.");
  const entities=map(scene.entities,"entity."), anchors=map(scene.anchors,"anchor."), interactions=map(scene.interactions,"interaction.");
  fk(anchors,scene.scene.entryUid,scene.scene.uid);
  let triangles=0; const geometry=new Map();
  for(const e of scene.entities){
    fk(sceneMap,e.sceneUid,e.uid);
    ok(vec(e.position)&&same(e.scale,[1,1,1])&&e.rotationYDegrees===0,"pilot requires finite position, identity scale/yaw "+e.uid);
    if(e.objectRef)ok(fk(refs,e.objectRef,e.uid).kind==="workshopObject","wrong design ref kind "+e.uid);
    if(e.kind==="inspectable")txt(e.textKey,e.uid);else ok(e.textKey===null,"unexpected textKey "+e.uid);
    let boxes=[],colliders=[],a=primitives.get(e.assetUid);
    if(a) {
      ok(a.parts.length&&["parts","none"].includes(a.colliderMode),"invalid primitive asset "+a.uid);
      const names=new Set();
      for(const p of a.parts) {
        ok(!names.has(p.name),"duplicate part "+p.name);names.add(p.name);
        ok(vec(p.center)&&vec(p.size)&&p.size.every(n=>n>0),"invalid box "+p.name);
        fk(m,p.materialUid,p.name);boxes.push(shift(bounds(p.center,p.size),e.position));
      }
      triangles+=12*a.parts.length; if(a.colliderMode==="parts")colliders=boxes;
    } else {
      a=fk(external,e.assetUid,e.uid);
      ok(vec(a.size)&&a.size.every(n=>n>0)&&Number.isInteger(a.maxTriangles)&&a.maxTriangles>0,"invalid imported asset "+a.uid);
      boxes=[shift(bounds([0,a.size[1]/2,0],a.size),e.position)];colliders=boxes;triangles+=a.maxTriangles;
      for(const [name,point] of Object.entries(a.anchors)){ok(vec(point)&&inside(bounds(point,[0,0,0]),bounds([0,a.size[1]/2,0],a.size)),"asset anchor outside declared bounds "+name)}
    }
    const box=combine(boxes);
    const envelope={min:[scene.scene.bounds.min[0], e.assetUid==="asset.scene.floor"?-.08:scene.scene.bounds.min[1],scene.scene.bounds.min[2]],max:scene.scene.bounds.max};
    ok(inside(box,envelope),"entity outside scene "+e.uid);
    geometry.set(e.uid,{box,boxes,colliders,surface:a.surface});
  }
  for(const e of scene.entities){
    if(!e.supportUid){ok(e.position[1]===0,"unsupported floating entity "+e.uid);continue;}
    const parent=fk(entities,e.supportUid,e.uid), support=geometry.get(parent.uid).surface;
    ok(parent.uid!==e.uid&&support,"missing support surface "+e.uid);
    const chain=new Set([e.uid]);let next=parent;while(next){ok(!chain.has(next.uid),"cyclic support "+e.uid);chain.add(next.uid);next=next.supportUid?fk(entities,next.supportUid,e.uid):null;}
    const b=geometry.get(e.uid).box,c=support.center.map((n,i)=>n+parent.position[i]);
    ok(Math.abs(b.min[1]-c[1])<=eps,"floating or penetrating supported object "+e.uid);
    for(const [i,j] of [[0,0],[2,1]])ok(b.min[i]>=c[i]-support.sizeXZ[j]/2-eps&&b.max[i]<=c[i]+support.sizeXZ[j]/2+eps,"overhang "+e.uid);
  }
  const rows=scene.entities;
  for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
    ok(!geometry.get(rows[i].uid).boxes.some(a=>geometry.get(rows[j].uid).boxes.some(b=>intersect(a,b))),"geometry overlap "+rows[i].uid+" / "+rows[j].uid);
  }
  const used=new Set();
  for(const i of interactions.values()){
    const e=fk(entities,i.entityUid,i.uid);
    ok(e.kind==="inspectable","interaction on inaccessible entity "+i.uid);
    ok(["inspect","read"].includes(i.kind),"unimplemented pilot action "+i.kind);
    ok(Boolean(i.anchorUid)!==Boolean(i.assetAnchor),"exactly one action anchor "+i.uid);
    if(i.anchorUid)fk(anchors,i.anchorUid,i.uid);
    else ok(Object.hasOwn(fk(external,e.assetUid,i.uid).anchors,i.assetAnchor),"invalid asset anchor "+i.uid);
    txt(i.textKey,i.uid);used.add(e.uid);
  }
  for(const e of rows)if(e.kind==="inspectable")ok(used.has(e.uid),"unbound inspectable "+e.uid);
  const r=scene.constraints.playerRadius,h=scene.constraints.playerHeight;
  const walk={min:[scene.walkZone.min[0]-r,0,scene.walkZone.min[2]-r],max:[scene.walkZone.max[0]+r,h,scene.walkZone.max[2]+r]};
  ok(inside(walk,scene.scene.bounds),"walk zone reaches beyond scene");
  for(const g of geometry.values())ok(!g.colliders.some(b=>intersect(b,walk)),"walk zone blocked");
  for(const anchor of anchors.values()) {
    ok(vec(anchor.position)&&Number.isFinite(anchor.yawDegrees)&&inside(bounds(anchor.position,[0,0,0]),scene.scene.bounds),"bad scene anchor "+anchor.uid);
    if(anchor.position[1]===0)ok(inside(bounds(anchor.position,[0,0,0]),scene.walkZone),"walk anchor outside clear zone");
  }
  ok(triangles<=scene.constraints.triangleBudget,"triangle budget exceeded");
  ok(Object.keys(dictionary.entries).every(k=>textKeys.has(k)),"unused text keys");
  return {sceneUid:scene.scene.uid,entities:rows.length,interactions:interactions.size,anchors:anchors.size,designRefs:refs.size,usedTextKeys:textKeys.size,maxTriangles:triangles,clearWalkAreaM2:(scene.walkZone.max[0]-scene.walkZone.min[0])*(scene.walkZone.max[2]-scene.walkZone.min[2]),boxParts:rows.reduce((n,e)=>n+(primitives.get(e.assetUid)?.parts.length??0),0),glbInstances:rows.filter(e=>external.has(e.assetUid)).length};
}
