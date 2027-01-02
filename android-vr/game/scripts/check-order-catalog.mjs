// One dependency-free relational data guard before Docker build; no unit suite.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const base=new URL('../src/data/',import.meta.url);
const read=p=>readFileSync(new URL(p,base),'utf8');
const json=p=>JSON.parse(read(p));
const keys=o=>Object.keys(o).sort();
const owns=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k);
const unique=(a,label)=>assert.equal(new Set(a).size,a.length,label);
const nonempty=(s,label)=>assert.ok(typeof s==='string'&&s.trim(),label);
const schema=json('entitySchema.json');
const visualStyles=json('vehicleVisualStyles.json');
for(const [key,profile] of Object.entries(visualStyles))assert.ok(['classic','rounded','utility'].includes(profile.surface)&&Number.isFinite(profile.cabinRaise)&&profile.cabinRaise>=0&&profile.cabinRaise<=.6,'vehicle visual surface '+key);
assert.equal(schema.version,1);
const allUids=new Set();
function register(uid,pattern,kind){
 assert.match(uid,new RegExp(pattern));
 assert.ok(!allUids.has(uid),'duplicate UID '+uid+' in '+kind);
 allUids.add(uid);
}
const tables={};
for(const [name,spec] of Object.entries(schema.tables)){
 const rows=spec.dir?Object.fromEntries(readdirSync(new URL(spec.dir+'/',base)).filter(f=>f.endsWith('.json')).map(f=>[f.slice(0,-5),json(spec.dir+'/'+f)])):json(spec.file);
 assert.ok(keys(rows).length,'empty table '+name);
 for(const [uid,row] of Object.entries(rows)){
  register(uid,spec.uidPattern,name);
  assert.ok(row&&typeof row==='object'&&!Array.isArray(row),'invalid record '+uid);
  for(const field of spec.required)assert.ok(Object.hasOwn(row,field),'missing field '+uid+'/'+field);
 }
 tables[name]=rows;
}
const textRows={};
const dictionaryFiles=readdirSync(new URL(schema.texts.dir+'/',base)).filter(f=>new RegExp(schema.texts.filePattern).test(f));
assert.ok(dictionaryFiles.length,'no dictionaries');
for(const file of dictionaryFiles){
 const raw=read(schema.texts.dir+'/'+file),rows=JSON.parse(raw);
 // These authored dictionaries are flat objects of canonical unescaped text UIDs;
 // reject repeated keys even though JSON.parse would keep the final value.
 const written=[...raw.matchAll(/"([A-Za-z0-9.-]+)"\s*:/g)].map(m=>m[1]);
 assert.equal(written.length,keys(rows).length,'duplicate/non-canonical dictionary property '+file);
 for(const [uid,value] of Object.entries(rows)){
  register(uid,schema.texts.uidPattern,file);
  nonempty(value,'missing text '+uid);
  textRows[uid]=value;
 }
}
tables.texts=textRows;
for(const ref of schema.foreignKeys){
 assert.ok(tables[ref.from]&&tables[ref.to],'unknown FK table');
 for(const [uid,row] of Object.entries(tables[ref.from])){
  const value=row[ref.field];
  if(value===undefined&&ref.optional)continue;
  const values=ref.many?value:[value];
  assert.ok(Array.isArray(values),'FK cardinality '+uid+'/'+ref.field);
  unique(values,'duplicate FK '+uid+'/'+ref.field);
  for(const id of values)assert.ok(owns(tables[ref.to],id),'orphan FK '+uid+'/'+ref.field+' -> '+id);
 }
}
const {orders,faults,customers,vehicles,skills,families,npcs,tools,circuits,circuitSegments}=tables;
const legacyV1=json(schema.legacy.orders),faultAliases=json(schema.legacy.faults),npcAliases=json(schema.legacy.npcs),campaignOrder=json(schema.legacy.campaign);
assert.deepEqual(keys(orders),keys(legacyV1),'all v1 aliases belong to a known order');
assert.deepEqual(Object.values(faultAliases).sort(),keys(faults),'every fault UID has one compatibility alias');
assert.deepEqual(Object.values(npcAliases).sort(),keys(npcs),'every NPC UID has one legacy role alias');
for(const [uid,row]of Object.entries(orders)){
 const alias=legacyV1[uid];
 assert.ok(owns(faultAliases,alias.fault)&&faultAliases[alias.fault]===row.faultUid,'legacy fault alias differs from canonical fault '+uid);
 assert.ok(Number.isSafeInteger(alias.seed)&&alias.seed>=0,'invalid legacy seed '+uid);
 nonempty(alias.caseId,'case alias '+uid);
 assert.ok(!row.requiresCompleted.includes(uid),'self prerequisite '+uid);
}
const debugVisualPresets=json('debugVisualPresets.json');
assert.ok(Object.keys(debugVisualPresets).length,'missing authored visual presets');
for(const [id,preset] of Object.entries(debugVisualPresets)){
 assert.match(id,/^[a-z]+(?:-[a-z]+)+$/,'visual preset UID');
 assert.deepEqual(keys(preset),['pitch','position','yaw'],'visual preset shape '+id);
 assert.ok(Array.isArray(preset.position)&&preset.position.length===3&&preset.position.every(Number.isFinite)&&Number.isFinite(preset.yaw)&&Math.abs(preset.yaw)<=Math.PI&&Number.isFinite(preset.pitch)&&Math.abs(preset.pitch)<=1.35,'visual pose range '+id);
}
const visualProfiles=json('vehicleProfiles.json');
// Rear cab only: all physical chassis/measurement/collision anchors remain fixed.
assert.ok(owns(visualProfiles.profiles,visualProfiles.default),'unknown default body profile');
for(const [id,row] of Object.entries(visualProfiles.profiles)){
 assert.match(id,/^[a-z]+$/,'body profile key');
 assert.ok([row.roofRearZ,row.rearWindowLowerZ,row.rearWindowUpperZ].every(x=>Number.isFinite(x)&&x>=-1.95&&x<=-.95)
  &&row.rearWindowLowerZ<row.rearWindowUpperZ&&row.roofRearZ<=row.rearWindowUpperZ,'rear cab within shared body envelope '+id);
 for(const [part,rows] of [['pillar',row.rearPillars],['window',row.rearSideWindows]]){
  assert.ok(Array.isArray(rows)&&rows.length,'missing rear '+part+' '+id);
  for(const q of rows)assert.ok(Array.isArray(q)&&q.length===4&&q.every(x=>Number.isFinite(x)&&x>=-1.95&&x<=-.49)&&q[0]>q[1]&&q[3]>q[2],'invalid rear '+part+' '+id);
 }
}
for(const [uid,v]of Object.entries(vehicles)){
 assert.match(v.color,/^#[0-9a-f]{6}$/i,'vehicle color '+uid);
 assert.ok(owns(visualProfiles.profiles,v.bodyProfile??visualProfiles.default),'unknown body profile '+uid);
}
// Real models are assigned only to an explicitly audited diagnostic family.
// This rejects a future accidental OBD/injection order for a stock 2101.
for(const [uid,m] of Object.entries(tables.vehicleModels)){
 assert.ok(owns(visualProfiles.profiles,m.bodyProfile),'unknown model body '+uid);
 assert.ok(owns(visualStyles,m.visualStyle),'unknown model visual style '+uid);
 assert.ok(m.compatibleFamilyUids.length&&typeof m.capabilities?.onboardDiagnostics==='boolean'&&typeof m.capabilities?.engineControlUnit==='boolean'&&typeof m.capabilities?.genericObd2==='boolean','missing model diagnostic capabilities '+uid);
}
const sandbox=json('diagnosticSandbox.json');
assert.ok(owns(sandbox.modelProfiles,sandbox.vehicleModelUid),'sandbox default model');
for(const [uid,profile] of Object.entries(sandbox.modelProfiles)){
 assert.ok(owns(tables.vehicleModels,uid),'unknown sandbox vehicle '+uid);
 assert.ok(owns(sandbox.architectures,profile.architecture),'unknown sandbox architecture '+uid);
 assert.ok(['classic-carburetor','mono-jetronic','ke-jetronic','vaz-2111-mpi','simos-bfq'].includes(profile.architecture),'architecture requires a real simulation adapter '+uid);
 const architecture=sandbox.architectures[profile.architecture],engine=tables.engines[tables.vehicleModels[uid].engineUid];
 assert.equal(engine.fuelUid,architecture.fuelUid,'sandbox fuel architecture '+uid);
 assert.equal(engine.ignitionUid,architecture.ignitionUid,'sandbox ignition architecture '+uid);
 if(architecture.charging==='integrated-regulator'){
  const charge=architecture.chargeSpec;assert.ok(charge&&charge.loadConductance>0&&charge.ratedCurrent>0&&charge.loadCurrentBaseA>0&&charge.batteryAcceptanceOhms>0&&architecture.systems.includes('charging'),'sandbox integrated charge profile '+uid);
  assert.ok(owns(textRows,charge.sourceLabelTextUid)&&owns(textRows,charge.componentSourceLabelTextUid),'sandbox charge source labels '+uid);
 }
 if(profile.architecture==='mono-jetronic'){assert.equal(architecture.rpmSignal,'tsz-to-mono','sandbox RPM path '+uid);assert.equal(architecture.charging,'integrated-regulator','sandbox charge architecture '+uid);assert.equal(architecture.cooling,'electric-thermoswitch','sandbox cooling architecture '+uid);assert.ok(architecture.coolingSpec?.switchOff<architecture.coolingSpec?.switchOn&&architecture.systems.includes('cooling'),'sandbox thermal switching '+uid);assert.ok(architecture.systems.includes('oil')&&architecture.oilPressureSpec?.switches?.F22?.normallyClosed===true&&architecture.oilPressureSpec?.switches?.F1?.normallyClosed===false,'sandbox pressure switching '+uid);assert.ok(architecture.systems.includes('lighting')&&architecture.lighting==='low-beam-functional'&&architecture.lightingSpec?.fuseStyle==='blade','sandbox low beam '+uid);}
 if(profile.architecture==='vaz-2111-mpi'){const m=architecture.mpiSpec;assert.ok(architecture.cooling==='ecu-relay'&&architecture.coolingSpec?.drive==='ecu-relay'&&architecture.coolingSpec?.temperaturePoint==='head'&&architecture.coolingSpec?.coilConductance>0&&architecture.coolingSpec?.switchOff<architecture.coolingSpec?.switchOn&&architecture.systems.includes('cooling'),'MPI independent ECU-controlled relay cooling '+uid);assert.equal(architecture.rpmSignal,'vaz-ckp','MPI crank adapter '+uid);assert.ok(m&&[m.ignitionPairs,m.injectionPairs].every(p=>p.length===2&&p.every(row=>row.length===2)&&p.flat().sort().join(',')==='1,2,3,4')&&architecture.systems.includes('fuel')&&architecture.systems.includes('ignition'),'MPI independent paired component descriptors '+uid);}
 if(architecture.mpiSpec){const m=architecture.mpiSpec;assert.ok(['ecu','module','fuelSource','ignitionSource'].every(k=>typeof m[k]==='string')&&['fuelSourceLabel','ignitionSourceLabel'].every(k=>m[k]===undefined||typeof m[k]==='string')&&(m.commandHarness===undefined||typeof m.commandHarness==='boolean'),'MPI descriptor fields '+uid);}
 if(architecture.coolingSpec)assert.ok(architecture.coolingSpec.coilConductance===undefined||typeof architecture.coolingSpec.coilConductance==='number'&&architecture.coolingSpec.coilConductance>0,'cooling descriptor conductance '+uid);
 if(profile.architecture==='simos-bfq')assert.ok(architecture.cooling==='mapped-thermostat'&&architecture.systems.includes('cooling')&&architecture.mpiSpec.commandHarness===true&&architecture.dfMonitor===true&&architecture.systems.includes('charging'),'BFQ mapped cooling, separate command adapter and DFM monitor');
 assert.ok(owns(textRows,profile.labelTextUid),'sandbox label '+uid);
}
unique(sandbox.cases.map(c=>c.uid),'sandbox case UIDs');
for(const c of sandbox.cases)assert.ok(owns(sandbox.modelProfiles,c.vehicleModelUid??sandbox.vehicleModelUid),'unknown sandbox case model '+c.uid);
for(const [uid,g] of Object.entries(tables.transmissions))assert.ok(['manual','automatic','cvt'].includes(g.kind),'unknown transmission kind '+uid);
for(const [uid,e] of Object.entries(tables.engines)){
 assert.ok([e.displacementCc,e.cylinders,e.powerKw,e.torqueNm,e.boreMm,e.strokeMm].every(n=>Number.isFinite(n)&&n>0),'invalid engine specs '+uid);
 assert.ok(typeof e.source==='string'&&e.source.startsWith('https://'),'missing source '+uid);
}
for(const [uid,o] of Object.entries(orders)){
 const v=vehicles[o.vehicleUid];if(!v.modelUid)continue;
 const m=tables.vehicleModels[v.modelUid];
 assert.ok(m.compatibleFamilyUids.includes(faults[o.faultUid].familyUid),'incompatible real model for order '+uid);
 assert.equal(v.nameTextUid,m.nameTextUid,'vehicle instance should share real model name '+uid);
}
for(const [uid,f]of Object.entries(faults))if(f.voltageDrop!==undefined)assert.ok(Number.isFinite(f.voltageDrop)&&f.voltageDrop>=0,'invalid modeled voltage drop '+uid);
// Circuit-local contract: one referenced branch defines the modeled effect,
// diagnostic pair and stable checklist ID. Invalid parameters cannot create
// impossible evidence gates or unknown measurement nodes.
const circuitProofIds=[];
for(const [uid,c] of Object.entries(circuits)){
 assert.ok(Number.isFinite(c.sourceVoltage)&&c.sourceVoltage>0&&Number.isFinite(c.filamentOhms)&&c.filamentOhms>0,'circuit positive parameters '+uid);
 assert.ok(c.nodes&&Object.values(c.nodes).every(role=>role==='source'||role==='ground'),'circuit node roles '+uid);
 const pair=points=>Array.isArray(points)&&points.length===2&&points[0]!==points[1]&&points.every(point=>owns(c.nodes,point));
 assert.ok(pair(c.retestPoints),'retest pair '+uid);
 assert.ok([c.proofResistiveMin,c.proofResistiveMaxExclusive,c.proofOpenMin,c.retestMinVoltage].every(v=>Number.isFinite(v)&&v>0&&v<=c.sourceVoltage),'circuit evidence thresholds '+uid);
 assert.ok(c.proofResistiveMin<c.proofResistiveMaxExclusive,'resistive range '+uid);
 nonempty(c.retestId,'retest row '+uid);circuitProofIds.push(c.retestId);
 const branches=Object.entries(circuitSegments).filter(([,row])=>row.circuitUid===uid);
 assert.ok(branches.length,'no branches '+uid);unique(branches.map(([,row])=>row.displayOrder),'duplicate branch order '+uid);
 for(const [segmentUid,row]of branches){
  assert.ok(Number.isSafeInteger(row.displayOrder)&&row.displayOrder>0&&pair(row.points),'branch order/pair '+segmentUid);
  nonempty(row.evidenceId,'branch evidence '+segmentUid);circuitProofIds.push(row.evidenceId);
  if(row.effect==='resistive'){
   assert.ok(row.deltaNodes&&Object.keys(row.deltaNodes).length&&Object.entries(row.deltaNodes).every(([point,sign])=>owns(c.nodes,point)&&(sign===1||sign===-1))&&row.zeroNodes===undefined,'branch delta '+segmentUid);
  }else{
   assert.equal(row.effect,'open','unknown branch effect '+segmentUid);
   assert.ok(Array.isArray(row.zeroNodes)&&row.zeroNodes.length&&row.zeroNodes.every(point=>owns(c.nodes,point))&&row.deltaNodes===undefined,'branch open nodes '+segmentUid);
   unique(row.zeroNodes,'duplicate open node '+segmentUid);
  }
 }
}
unique(circuitProofIds,'duplicate circuit evidence IDs');
for(const [uid,f]of Object.entries(faults)){
 const familyNeedsLamp=f.familyUid==='family.voltage-drop'||f.familyUid==='family.open';
 assert.equal(f.lampSegmentUid!==undefined,familyNeedsLamp,'lamp family correspondence '+uid);
 if(!familyNeedsLamp)continue;
 const seg=circuitSegments[f.lampSegmentUid],c=circuits[seg.circuitUid];
 assert.equal(seg.effect,f.familyUid==='family.open'?'open':'resistive','fault/branch effect mismatch '+uid);
 if(seg.effect==='open')assert.equal(f.voltageDrop,c.sourceVoltage,'open branch drop '+uid);
 else assert.ok(Number.isFinite(f.voltageDrop)&&f.voltageDrop>=c.proofResistiveMin&&f.voltageDrop<c.proofResistiveMaxExclusive&&f.voltageDrop<c.sourceVoltage,'resistive parameter outside playable proof range '+uid);
}
for(const [uid,n]of Object.entries(npcs))if(n.visual!==undefined){
 const v=n.visual;assert.ok(Number.isFinite(v.x)&&Number.isFinite(v.z)&&typeof v.rotatingClearance==='boolean','NPC visual component '+uid);
 assert.match(v.color,/^#[0-9a-f]{6}$/i);assert.match(v.capColor,/^#[0-9a-f]{6}$/i);
}
// Portable bag tools have no world marker. If a fixed marker is authored, validate all coordinates.
for(const [uid,t]of Object.entries(tools))if(t.marker!==undefined)assert.ok(['x','y','z'].every(axis=>Number.isFinite(t.marker?.[axis])),'tool marker '+uid);
// The story must be reachable by a varied subset of the existing career;
// no fictional rewards, required all-catalog grind or dangling final skills.
for(const [uid,story] of Object.entries(tables.stories)){
 const {firstOrders,trustOrders,trustSystems,readyOrders,readySystems}=story;
 assert.ok([firstOrders,trustOrders,trustSystems,readyOrders,readySystems].every(n=>Number.isSafeInteger(n)&&n>0),'story thresholds '+uid);
 assert.ok(firstOrders<=trustOrders&&trustOrders<=readyOrders&&readyOrders<keys(orders).length&&trustSystems<=readySystems&&trustSystems<=trustOrders&&readySystems<=readyOrders&&readySystems<=keys(skills).length,'unreachable/redundant story milestone '+uid);
 assert.ok(story.finalSkillUids.length&&Object.values(orders).some(order=>story.finalSkillUids.includes(order.skillUid)),'no playable final report '+uid);
 assert.equal(tables.npcs[story.mentorNpcUid].placeUid,story.mentorPlaceUid,'story mentor place '+uid);
 assert.ok(Object.values(tables.storyEndings).filter(e=>e.storyUid===uid).length>=2,'meaningful story choices '+uid);
}
unique(Object.values(legacyV1).map(a=>a.caseId),'case aliases');
unique(Object.values(legacyV1).map(a=>a.seed),'seed aliases');
assert.deepEqual(Object.values(legacyV1).map(a=>a.seed).sort((a,b)=>a-b),keys(orders).map((_,i)=>i),'current v1 facade expects dense stable seeds');
assert.deepEqual(Object.values(legacyV1).map(a=>a.fault).sort(),keys(faultAliases),'current v1 CASES facade expects one order per legacy fault');
assert.deepEqual([...campaignOrder].sort(),keys(orders),'campaign is exact permutation of order UIDs');
const completed=new Set(),pending=new Set(keys(orders));
while(pending.size){
 const ready=[...pending].filter(id=>orders[id].requiresCompleted.every(p=>completed.has(p)));
 assert.ok(ready.length,'cyclic order prerequisites');
 for(const id of ready){pending.delete(id);completed.add(id);}
}
// W42 generated once from canonical course source + separately authored links.
const modules=json('generatedCourse.json');
const ids=new Set(Object.values(legacyV1).map(a=>a.caseId));
const linked=new Set(modules.flatMap(m=>m.cases));
assert.ok([...linked].every(id=>ids.has(id)),'course map contains orphan order');
assert.ok([...ids].every(id=>linked.has(id)),'unmapped order in course map');
console.log('Relational catalog:',keys(orders).length,'orders,',keys(skills).length,'skills,',modules.length,'course modules,',keys(npcs).length,'NPC roles,',allUids.size,'globally unique UIDs,',keys(textRows).length,'texts;',schema.foreignKeys.length,'FK declarations; legacy aliases and links consistent.');
