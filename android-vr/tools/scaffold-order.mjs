#!/usr/bin/env node
// Structural authoring assistant for the relational catalog: existing W47
// headlamp profiles and explicitly authored physical vehicle/order packets.
// No gameplay build, runtime writes or research claims.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';

const DATA='android-vr/game/src/data';
const TEMPLATE={
 orderUid:'order.<NEW_UID>',
 legacy:{seed:null,caseId:'L1-<NEW_CASE>',fault:'<newLegacyFaultAlias>'},
 faultUid:'fault.<NEW_UID>',
 fault:{familyUid:'family.voltage-drop',lampSegmentUid:'circuit.headlamp.<EXISTING_SEGMENT>',voltageDrop:null,title:{uid:'text.fault.<NEW_UID>.title',value:'<author verified model fault label>'}},
 customer:{uid:'customer.<NEW_UID>',name:{uid:'text.customer.<NEW_UID>.name',value:'<author customer name>'}},
 vehicle:{uid:'vehicle.<NEW_UID>',color:null,name:{uid:'text.vehicle.<NEW_UID>.name',value:'<author vehicle label>'}},
 skillUid:'skill.voltage-drop',
 complaint:{uid:'text.complaint.<EXISTING_OR_NEW_UID>',value:'<author customer symptom; omit value to reuse an existing text UID>'},
 quote:{uid:'text.order.<NEW_UID>.quote',value:'<author customer quote>'},
 requiresCompleted:[],
 campaignAfterUid:null,
 courseModuleIds:['<existing mapped module ID>'],
 research:{sources:[{reference:'<source path or URL>',claim:'<checked claim>',scope:'<which model/condition>'}],proofRationale:'<why selected observation distinguishes cause>',repairRationale:'<safe author checked repair>',retestRationale:'<what confirms correction>'}
};
const VEHICLE_TEMPLATE={...TEMPLATE,workflow:'physical',
 legacy:{seed:null,caseId:'L2-<NEW_CASE>',fault:'<newLegacyFaultAlias>'},
 fault:{familyUid:'family.<new-or-existing>',title:TEMPLATE.fault.title},
 vehicle:{uid:'vehicle.<NEW_UID>',color:null,modelUid:'vehicle.model.<model>'},
 skillUid:'skill.<existing-or-new>',
 catalog:{texts:[{domain:'vehicles',uid:'text.vehicle.model.<model>.name',value:'<verified model name>'}],entities:[{table:'vehicleModels',uid:'vehicle.model.<model>',row:{nameTextUid:'text.vehicle.model.<model>.name',engineUid:'engine.<engine>',transmissionUid:'gearbox.<gearbox>',bodyProfile:'<existing profile>',visualStyle:'<implemented style>',compatibleFamilyUids:['family.<new-or-existing>'],capabilities:{electrical:'12v',onboardDiagnostics:null,engineControlUnit:null,genericObd2:null},noteTextUid:'<text UID>',historySource:'<primary source>',diagnosticsTextUid:'<text UID>'}}]}};
const CATALOG_TABLES=new Set(['vehicleModels','engines','fuelSystems','ignitionSystems','ecuSystems','transmissions','families','skills']);
const CATALOG_TEXT_DOMAINS=new Set(['vehicles','skills','hints']);
const fail=message=>{throw new Error(message)};
const need=(condition,message)=>{if(!condition)fail(message)};
const own=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k);
const unique=(a,label)=>need(Array.isArray(a)&&new Set(a).size===a.length,'Duplicate/invalid '+label);
const object=(x,label)=>{need(x!==null&&typeof x==='object'&&!Array.isArray(x),'Expected object: '+label);return x;};
const fields=(x,allowed,label)=>{object(x,label);need(Object.keys(x).every(k=>allowed.includes(k)),'Unknown field in '+label+': '+Object.keys(x).filter(k=>!allowed.includes(k)).join(', '));return x;};
const filled=(v,label)=>{need(typeof v==='string'&&v.trim()&&!/<[^>]+>|\b(?:TODO|TBD|PLACEHOLDER)\b/i.test(v),'Missing author value: '+label);return v;};
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const encode=value=>JSON.stringify(value,null,2)+'\n';
function args(argv){
 const opts={};
 for(let i=0;i<argv.length;i++){
  const a=argv[i];
  if(a==='--template'||a==='--vehicle-template'||a==='--help'){opts[a.slice(2)]=true;continue;}
  if(!['--repo','--ref','--input','--out'].includes(a)||i+1>=argv.length)fail('Unknown/missing option '+a);
  need(opts[a.slice(2)]===undefined,'Duplicate option '+a);opts[a.slice(2)]=argv[++i];
 }
 return opts;
}
function source(repo,ref){
 const git=(args,options={})=>execFileSync('git',['-C',repo,...args],{maxBuffer:16*1024*1024,...options});
 let exact,blobs;
 if(ref){
  need(/^[0-9a-f]{40}$/i.test(ref),'--ref must be an exact 40-character Git commit');exact=git(['rev-parse',ref+'^{commit}'],{encoding:'utf8'}).trim();need(exact===ref.toLowerCase(),'Ref must name an exact commit');
  // Read this narrow data subtree in one Git batch, rather than one subprocess
  // per record. The exact blob bytes also supply append-only merge preconditions.
  const entries=git(['ls-tree','-rz',exact,'--',DATA+'/'],{encoding:'utf8'}).split('\0').filter(Boolean).map(entry=>{
   const tab=entry.indexOf('\t'),[mode,type,sha]=entry.slice(0,tab).split(' ');
   need(type==='blob'&&/^100(644|755)$/.test(mode),'Unexpected non-file in data subtree');
   return {sha,rel:entry.slice(tab+1)};
  });
  const shas=[...new Set(entries.map(e=>e.sha))];
  const batch=git(['cat-file','--batch'],{input:shas.join('\n')+'\n'});
  let offset=0;const bySha=new Map();
  for(const sha of shas){
   const end=batch.indexOf(10,offset);need(end>=offset,'Truncated Git blob header');
   const [found,type,size]=batch.subarray(offset,end).toString('ascii').split(' ');
   const bytes=Number(size);need(found===sha&&type==='blob'&&Number.isSafeInteger(bytes)&&bytes>=0,'Invalid Git blob result '+sha);
   const from=end+1,to=from+bytes;need(to<batch.length&&batch[to]===10,'Truncated Git blob '+sha);
   bySha.set(sha,batch.subarray(from,to));offset=to+1;
  }
  need(offset===batch.length,'Unexpected trailing Git batch data');
  blobs=new Map(entries.map(e=>[e.rel,bySha.get(e.sha)]));
 }
 const read=rel=>{if(!exact)return fs.readFileSync(path.join(repo,rel));need(blobs.has(rel),'File absent in exact data tree: '+rel);return blobs.get(rel);};
 const json=rel=>JSON.parse(read(rel).toString('utf8'));
 const list=rel=>exact?[...blobs.keys()].filter(p=>p.startsWith(rel+'/')&&!p.slice(rel.length+1).includes('/')).map(p=>p.slice(rel.length+1)):fs.readdirSync(path.join(repo,rel),{withFileTypes:true}).filter(e=>e.isFile()).map(e=>e.name);
 return {read,json,list,ref:exact||'working tree'};
}
function loadCatalog(src){
 const data=rel=>DATA+'/'+rel,schema=src.json(data('entitySchema.json'));
 need(schema.version===1,'Unsupported entity schema');
 const tables={},global=new Set();
 function register(uid){need(!global.has(uid),'Existing catalog has duplicate UID '+uid);global.add(uid);}
 for(const [name,spec]of Object.entries(schema.tables)){
  const rows=spec.dir?Object.fromEntries(src.list(data(spec.dir)).filter(f=>f.endsWith('.json')).map(f=>[f.slice(0,-5),src.json(data(spec.dir+'/'+f))])):src.json(data(spec.file));
  tables[name]=rows;for(const uid of Object.keys(rows))register(uid);
 }
 const texts={};for(const filename of src.list(data(schema.texts.dir)).filter(f=>new RegExp(schema.texts.filePattern).test(f))){
  for(const [uid,value]of Object.entries(src.json(data(schema.texts.dir+'/'+filename)))){register(uid);texts[uid]=value;}
 }
 tables.texts=texts;
 return {schema,tables,global,data};
}
function scaffold(src,input){
 fields(input,['orderUid','legacy','faultUid','fault','customer','vehicle','skillUid','complaint','quote','requiresCompleted','campaignAfterUid','courseModuleIds','research','workflow','catalog'],'author input');
 const physical=input.workflow==='physical';need(input.workflow===undefined||physical,'Unknown workflow');
 const {schema,tables,global,data}=loadCatalog(src);
 need(tables.circuits&&tables.circuitSegments,'W47 declarative circuit entities not present in selected source; use an exact qualified W47-compatible tree');
 const {orders,faults,customers,vehicles,skills,families,circuitSegments,circuits,texts}=tables;
 const legacy=src.json(data(schema.legacy.orders)),faultAliases=src.json(data(schema.legacy.faults)),campaign=src.json(data(schema.legacy.campaign));
 const records={},intents=[],requiredEvidence=[],newTexts={};
 const nextUid=(table,uid)=>{
  filled(uid,table+' UID');need(new RegExp(schema.tables[table].uidPattern).test(uid),'Invalid '+table+' UID '+uid);
  need(!global.has(uid),'UID already exists: '+uid);global.add(uid);return uid;
 };
 const uidFile=(table,uid,row)=>{
  const spec=schema.tables[table];need(spec.dir,'Cannot create a file record for '+table);
  const p=data(spec.dir+'/'+uid+'.json');need(!Object.hasOwn(records,p),'Duplicated target '+p);records[p]=row;tables[table][uid]=row;
 };
 const textRef=(ref,domain,label)=>{
  fields(ref,['uid','value','distinctMeaningReason'],label);const uid=filled(ref.uid,label+' text UID');
  need(new RegExp(schema.texts.uidPattern).test(uid),'Invalid text UID '+uid);
  if(own(texts,uid)||own(newTexts,uid)){need(ref.value===undefined,'Cannot overwrite existing text UID '+uid+'; omit value to reuse explicitly');return uid;}
  const value=filled(ref.value,label+' text');
  const same=Object.entries({...texts,...newTexts}).filter(([,v])=>v===value).map(([k])=>k);
  if(same.length)filled(ref.distinctMeaningReason,'Identical text already exists '+same.join(', ')+'; reuse UID or author distinctMeaningReason');
  need(!global.has(uid),'UID collides '+uid);global.add(uid);newTexts[uid]=value;
  intents.push({path:data(schema.texts.dir+'/ru.'+domain+'.json'),operation:'add-key',key:uid,value,expectedAbsent:true,...(same.length?{distinctMeaningReason:ref.distinctMeaningReason}:{})});
  return uid;
 };
 // Optional catalog packet uses the same append-only manifest, text collision
 // checks and foreign-key audit as the existing order scaffold.
 if(input.catalog!==undefined){
  const c=fields(input.catalog,['texts','entities'],'catalog');need(Array.isArray(c.texts)&&Array.isArray(c.entities),'Catalog lists required');
  for(const x of c.texts){fields(x,['domain','uid','value','distinctMeaningReason'],'catalog text');need(CATALOG_TEXT_DOMAINS.has(x.domain),'Unsupported catalog text domain '+x.domain);const {domain,...ref}=x;textRef(ref,domain,'catalog text');}
  for(const entry of c.entities){fields(entry,['table','uid','row'],'catalog entity');const {table,uid,row}=entry;need(CATALOG_TABLES.has(table)&&schema.tables[table]?.file,'Unsupported catalog table '+table);nextUid(table,uid);object(row,'catalog row');tables[table][uid]=row;intents.push({path:data(schema.tables[table].file),operation:'add-key',key:uid,value:row,expectedAbsent:true});}
 }
 const person=fields(input.customer,['uid','name'],'customer'),vehicle=fields(input.vehicle,['uid','name','color','modelUid'],'vehicle'),fault=fields(input.fault,['familyUid','lampSegmentUid','voltageDrop','title'],'fault'),alias=fields(input.legacy,['seed','caseId','fault'],'legacy');
 const orderUid=nextUid('orders',input.orderUid),faultUid=nextUid('faults',input.faultUid);
 const seeds=Object.values(legacy).map(a=>a.seed).sort((a,b)=>a-b);
 need(Number.isSafeInteger(alias.seed)&&alias.seed===seeds.length&&seeds.every((seed,i)=>seed===i),'Legacy seed must be the next unchanged dense index');
 filled(alias.caseId,'caseId');need(/^L[1-4]-[A-Z0-9-]+$/.test(alias.caseId)&&!Object.values(legacy).some(a=>a.caseId===alias.caseId),'Invalid/duplicate case alias '+alias.caseId);
 filled(alias.fault,'legacy fault alias');need(/^[a-z][A-Za-z0-9]*$/.test(alias.fault)&&!own(faultAliases,alias.fault),'Invalid/duplicate fault alias '+alias.fault);
 need(own(families,fault.familyUid)&&own(skills,input.skillUid),'Unknown family or skill');
 let segment,circuit;
 if(physical){need(fault.lampSegmentUid===undefined&&fault.voltageDrop===undefined,'Physical workflow must not inherit a generic headlamp parameter');}
 else{ segment=circuitSegments[fault.lampSegmentUid];need(segment&&segment.circuitUid==='circuit.headlamp','Only existing W47 headlamp segment profiles are supported by this scaffold');
 circuit=circuits[segment.circuitUid];need(circuit,'Missing circuit profile');
 need((segment.effect==='open'&&fault.familyUid==='family.open'&&input.skillUid==='skill.open')||(segment.effect==='resistive'&&fault.familyUid==='family.voltage-drop'&&input.skillUid==='skill.voltage-drop'),'Fault effect, family and skill disagree');
 need(Number.isFinite(fault.voltageDrop),'Author must supply the modeled voltage drop; no invented value');
 if(segment.effect==='open')need(fault.voltageDrop===circuit.sourceVoltage,'Open model drop must equal authored source voltage');
 else need(fault.voltageDrop>=circuit.proofResistiveMin&&fault.voltageDrop<circuit.proofResistiveMaxExclusive&&fault.voltageDrop<circuit.sourceVoltage,'Modeled resistive drop outside existing playable proof range');
 }

 const customerUid=filled(person.uid,'customer UID'),vehicleUid=filled(vehicle.uid,'vehicle UID');
 if(own(customers,customerUid))need(person.name===undefined,'Cannot overwrite existing customer '+customerUid);
 else{nextUid('customers',customerUid);uidFile('customers',customerUid,{nameTextUid:textRef(person.name,'customers','customer name')});}
 if(own(vehicles,vehicleUid))need(vehicle.name===undefined&&vehicle.color===undefined&&vehicle.modelUid===undefined,'Cannot overwrite existing vehicle '+vehicleUid);
 else{nextUid('vehicles',vehicleUid);need(typeof vehicle.color==='string'&&/^#[a-f0-9]{6}$/i.test(vehicle.color),'Vehicle color must be author-supplied #RRGGBB');const model=vehicle.modelUid?tables.vehicleModels[vehicle.modelUid]:undefined;need(!vehicle.modelUid||model,'Unknown model '+vehicle.modelUid);const nameTextUid=vehicle.name?textRef(vehicle.name,'vehicles','vehicle name'):model?.nameTextUid;need(nameTextUid,'A vehicle needs a name or canonical model');uidFile('vehicles',vehicleUid,{nameTextUid,color:vehicle.color,...(model?{modelUid:vehicle.modelUid}:{})});}
 const modelUid=vehicles[vehicleUid].modelUid;if(modelUid)need(tables.vehicleModels[modelUid]?.compatibleFamilyUids.includes(fault.familyUid),'Vehicle model incompatible with fault family');
 const order={customerUid,vehicleUid,faultUid,skillUid:input.skillUid,complaintTextUid:textRef(input.complaint,'orders','complaint'),quoteTextUid:textRef(input.quote,'orders','quote'),requiresCompleted:input.requiresCompleted};
 unique(order.requiresCompleted,'prerequisites');need(order.requiresCompleted.every(uid=>own(orders,uid)&&uid!==orderUid),'Unknown/self prerequisite');
 uidFile('faults',faultUid,{familyUid:fault.familyUid,...(!physical?{lampSegmentUid:fault.lampSegmentUid,voltageDrop:fault.voltageDrop}:{}),titleTextUid:textRef(fault.title,'faults','fault label')});
 uidFile('orders',orderUid,order);
 intents.push({path:data(schema.legacy.faults),operation:'add-key',key:alias.fault,value:faultUid,expectedAbsent:true});
 intents.push({path:data(schema.legacy.orders),operation:'add-key',key:orderUid,value:{seed:alias.seed,caseId:alias.caseId,fault:alias.fault},expectedAbsent:true});
 need(Array.isArray(campaign)&&campaign.length===Object.keys(legacy).length&&new Set(campaign).size===campaign.length,'Current campaign mismatch');
 need(input.campaignAfterUid===null||campaign.includes(input.campaignAfterUid),'Unknown campaign anchor; use explicit null to append');
 intents.push({path:data(schema.legacy.campaign),operation:'insert-after',anchor:input.campaignAfterUid,value:orderUid,expectedAbsent:true});
 unique(input.courseModuleIds,'course modules');need(input.courseModuleIds.length>0,'Link at least one independently authored course module');
 for(const id of input.courseModuleIds){
  need(/^\d{2,}[a-z]?$/.test(id),'Invalid course module ID '+id);
  const rel=data('courseLinks/'+id+'.json'),link=src.json(rel);
  need(Array.isArray(link.cases)&&!link.cases.includes(alias.caseId),'Duplicate/invalid course mapping '+id);
  intents.push({path:rel,operation:'append-unique',field:'cases',value:alias.caseId,expectedAbsent:true});
 }
 const research=fields(input.research,['sources','proofRationale','repairRationale','retestRationale'],'research');
 need(Array.isArray(research.sources)&&research.sources.length>0,'At least one author supplied source/claim/scope is required; not verified automatically');
 for(const [i,r]of research.sources.entries()){fields(r,['reference','claim','scope'],'source '+i);for(const key of ['reference','claim','scope'])filled(r[key],'source '+i+'/'+key);}
 for(const k of ['proofRationale','repairRationale','retestRationale'])filled(research[k],k);
 tables.texts={...texts,...newTexts};
 for(const [name,spec]of Object.entries(schema.tables))for(const [uid,row]of Object.entries(tables[name])){
  need(new RegExp(spec.uidPattern).test(uid),'Invalid canonical entity '+uid);
  for(const field of spec.required)need(Object.hasOwn(row,field),'Missing field '+uid+'/'+field);
 }
 for(const ref of schema.foreignKeys)for(const [uid,row]of Object.entries(tables[ref.from])){
  const value=row[ref.field];if(value===undefined&&ref.optional)continue;
  const values=ref.many?value:[value];unique(values,uid+'/'+ref.field);
  for(const fk of values)need(own(tables[ref.to],fk),'Unresolved FK '+uid+'/'+ref.field+' -> '+fk);
 }
 for(const intent of intents)intent.expectedFileSha256=hash(src.read(intent.path));
 if(!physical){requiredEvidence.push({phase:'before',id:segment.evidenceId,points:segment.points,condition:'loaded',modelRange:segment.effect==='open'?{min:circuit.proofOpenMin}:{min:circuit.proofResistiveMin,maxExclusive:circuit.proofResistiveMaxExclusive}});
 requiredEvidence.push({phase:'after',id:circuit.retestId,points:circuit.retestPoints,condition:'loaded after safe repair',modelRange:{min:circuit.retestMinVoltage}});}
 const recordPaths=Object.entries(records).map(([path,row])=>({path,stagedPath:'records/'+path,expectedAbsent:true,sha256:hash(Buffer.from(encode(row)))}));
 return {status:'structural-scaffold-not-runtime-ready',sourceRef:src.ref,orderUid,legacyCaseId:alias.caseId,records,recordPaths,intents,requiredEvidence,research,
  pendingReview:['Author source/claim/scope and safety must be independently reviewed; this tool does not verify research facts.',
   physical?'Implement the authored physical model, world interaction, instrument behavior, safe repair and functional submission. No evidence checklist is generated.':'Confirm the selected model profile and actual playable diagnosis/repair labels for the new fault alias. Existing W47 proof logic is reusable, but legacy UI choices and specialised repair handlers may still need explicit author integration.',
   'Apply append-only merge intents only against matching expectedFileSha256 and absent keys; re-read if anything changed.',
   'Run catalog FK/integrity build, then one real browser scenario through manual observations, wrong repair/recovery, and actual functional submission. No evidence, XP, tests or claims of passing were generated.']};
}
function stage(repo,out,result){
 const requested=path.resolve(out),dest=path.join(fs.realpathSync(path.dirname(requested)),path.basename(requested)),srcRoot=fs.realpathSync(path.resolve(repo,DATA));
 const atSource=path.relative(srcRoot,dest);need(atSource.startsWith('..'+path.sep)&&!dest.startsWith(srcRoot+path.sep),'Staging directory must not be inside runtime data');
 need(!fs.existsSync(dest),'Staging directory already exists; refusing overwrite '+dest);
 fs.mkdirSync(dest); // No recursive creation of the staging root.
 const write=(relative,value)=>{const target=path.join(dest,relative);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,encode(value),{flag:'wx'});};
 for(const [rel,row]of Object.entries(result.records))write('records/'+rel,row);
 const {records,...manifest}=result;write('merge-plan.json',manifest);
 const notes=['# Review required — not a runtime order','',...result.pendingReview.map(x=>'- '+x),'','Evidence contract (fictional model, not real specifications):',...result.requiredEvidence.map(e=>'- '+e.phase+' '+e.id+': '+e.points.join(' ↔ ')+' ('+e.condition+')')].join('\n')+'\n';
 fs.writeFileSync(path.join(dest,'REVIEW.md'),notes,{flag:'wx'});
 return dest;
}
const help='Usage: node android-vr/tools/scaffold-order.mjs --template | --vehicle-template | --input <author.json> [--repo <repo>] [--ref <40hex>] [--out <new staging directory>]';
try{
 const opts=args(process.argv.slice(2));
 if(opts.help){console.log(help);process.exit(0);}
 if(opts.template||opts['vehicle-template']){console.log(encode(opts['vehicle-template']?VEHICLE_TEMPLATE:TEMPLATE));process.exit(0);}
 need(opts.input,'Provide explicit author input; '+help);
 const repo=path.resolve(opts.repo||fileURLToPath(new URL('../../',import.meta.url)));
 const bytes=fs.readFileSync(opts.input==='-'?0:opts.input);need(bytes.length<=200000,'Input too large');
 const start=performance.now(),result=scaffold(source(repo,opts.ref),object(JSON.parse(bytes.toString('utf8')),'author input'));
 const staged=opts.out?stage(repo,opts.out,result):null;
 console.log(JSON.stringify({mode:staged?'staged-only':'dry-run',staged,elapsedMs:Math.round(performance.now()-start),...result},null,2));
}catch(e){console.error('Scaffold stopped: '+(e?.message||e));process.exitCode=1;}
