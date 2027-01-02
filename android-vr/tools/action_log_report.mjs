#!/usr/bin/env node
// Dependency-free, offline report for manually supplied Contact action-log exports.
// Input contents never leave process memory; no writes, no network, no raw texts/IDs.
import {lstat,open} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const MAX_BYTES=1024*1024,MAX_EVENTS=1200,MAX_FILES=20;
const phases=new Set(['intro','diagnose','repair','retest','done']);
const modes=new Set(['normal','practice','debug']);
const names=JSON.parse(readFileSync(new URL('../game/src/data/actionLogNames.json',import.meta.url),'utf8'));
const allowed=Object.fromEntries(Object.entries(names.events).map(([k,v])=>[k,new Set(Object.keys(v))]));
const meterModes=new Set(['off','V','AC','ac','mV','ohm','clamp']);
const sandboxData=JSON.parse(readFileSync(new URL('../game/src/data/diagnosticSandbox.json',import.meta.url),'utf8'));
const complaintCodes=new Set(Object.keys(sandboxData.complaints));
const sandboxViews=new Set(names.sandboxViews),sandboxActions=new Set(names.sandboxActions);
const outcomes=new Set(['applied','feedback-only','unchanged','not-applied']);
const units=new Set(['В','мВ','А','мА','Ω','Ом','В AC','V','mV','A','mA']);
const tools=new Set('tester extractor pick stripper crimper pliers inspect cutters sleeve heater transmitter lens hose plug clean replace meter scanner scope clamp multimeter'.split(' '));
const tabs=new Set(Object.keys(names.tabs));
const origins=new Set(['world','panel','popup','unknown']);
const inputs=new Set(['key','touch','mouse','unknown']);
const token=v=>typeof v==='string'&&/^[A-Za-z0-9._-]{1,100}$/.test(v);
const choose=(set,v)=>set.has(v)?v:'other';
const uid=v=>typeof v==='string'&&/^order\.\d{4}$/.test(v)?v:null;
const asset=v=>typeof v==='string'&&/^index-[A-Za-z0-9_-]{6,64}\.js$/.test(v)?v:null;
const sha=v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v)?v:null;
const finite=v=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=1e8;
const obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const increment=(o,k,n=1)=>{o[k]=(o[k]??0)+n;};
const round=n=>Math.round(n*1000)/1000;
const top=(m,n=8)=>Object.entries(m).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,n).map(([key,count])=>({key,count}));
const req=(ok,msg)=>{if(!ok)throw new Error(msg);};
const stable=v=>Array.isArray(v)?v.map(stable):obj(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v;
const canonical=v=>JSON.stringify(stable(v));
// Feedback is classified, never echoed. 'feedback-only' can mean an ordinary
// hint, not a refusal; only explicitly refused words are classified as such.
const feedbackCategory=v=>{
 if(typeof v!=='string'||!v)return null;
 if(/недостаточ|не хватает|нужн[аоы]|сначала|не записано|не доказан|повтори/i.test(v))return 'missing-prerequisite';
 if(/запрещ|отказ|не выполнен|не соответств|нельзя|действие отменен/i.test(v))return 'explicit-refusal-or-mismatch';
 if(/сохранено|записано|✓|заверш[её]н/i.test(v))return 'recorded-or-completed-message';
 return 'other-public-feedback';
};
const sandboxScope=e=>{
 const c=e.context;
 if(c.scope==='sandbox'&&complaintCodes.has(c.complaint)&&Number.isSafeInteger(c.attempt)&&c.attempt>0)return {scope:'sandbox',complaint:c.complaint,attempt:c.attempt,...(typeof c.vehicleModel==='string'&&Object.hasOwn(sandboxData.modelProfiles,c.vehicleModel)?{vehicleModel:c.vehicleModel}:{})};
 // Logs exported before W177 used the ordinary order context for sandbox actions.
 if(e.kind==='action'&&e.name==='sandboxWork'||c.scope==='sandbox')return {scope:'sandbox-legacy',complaint:null,attempt:null};
 return null;
};
const newGroup=()=>({sandboxOperations:{},sandboxZones:{},meterDisplays:{},events:0,actions:0,kinds:{},names:{},outcomes:{},feedback:{},toolSelections:{},meterSelections:{},temperatures:{},panels:{},world:{},surfaces:{},inputModes:{},measurements:new Map(),captures:[],repeatedRuns:[],maxGapSeconds:0,gaps:[],last:null});
function consume(g,e,previous){
 const {kind,context:c}=e,detail=obj(e.detail)?e.detail:{},name=choose(allowed[kind],e.name);
 if(kind==='action'||kind==='world'){
  const origin=choose(origins,detail.origin);
  // Only a fixed category is emitted; never arbitrary control/target strings.
  const surface=origin==='world'&&typeof detail.control==='string'&&detail.control.startsWith('hud-')?'hud':origin;
  increment(g.surfaces,kind+':'+surface);
  increment(g.inputModes,kind+':'+choose(inputs,detail.input));
 }
 g.events++;increment(g.kinds,kind);increment(g.names,kind+':'+name);
 const fb=feedbackCategory(e.feedback);if(fb)increment(g.feedback,fb);
 const outcome=choose(outcomes,detail.outcome);
 if(kind==='action'){
  g.actions++;increment(g.outcomes,outcome);
  if(name==='mode')increment(g.meterSelections,choose(meterModes,detail.action?.mode));
  if(name==='sandboxWork'){
   const action=detail.action?.action,operation=choose(sandboxActions,action?.type);
   increment(g.sandboxOperations,operation);
   if(operation==='meter'&&action?.action?.type==='mode')increment(g.meterSelections,choose(meterModes,action.action.mode));
   if(['takeMeter','returnMeter','takeFeeler','returnFeeler','takeTracer','returnTracer','returnHarnessTool'].includes(operation))increment(g.toolSelections,operation);
   if(detail.meterDisplay==='OL')increment(g.meterDisplays,'OL');
  }
  if(['takeTool','returnTool','takeLamp','returnLamp','takeJumper','returnJumper','clearJumper'].includes(name))increment(g.toolSelections,name);
  const tool=detail.action?.action?.tool??detail.action?.tool;
  if(tool!==undefined)increment(g.toolSelections,choose(tools,tool));
  if(name==='ntcTemp'&&finite(detail.action?.temp)&&detail.action.temp>=-100&&detail.action.temp<=250)increment(g.temperatures,String(detail.action.temp));
 }
 if(kind==='ui'){
  increment(g.panels,name);
  if(name==='sandbox-zone')increment(g.sandboxZones,choose(sandboxViews,detail.view));
  if(detail.tab!==undefined)increment(g.panels,'tab:'+choose(tabs,detail.tab));
  if((name==='popup-open'||name==='popup-close')&&detail.popup!==undefined)increment(g.panels,name+':'+choose(tabs,detail.popup));
  if(name==='smoke-action'&&detail.tool!==undefined)increment(g.toolSelections,choose(tools,detail.tool));
 }
 if(kind==='world'||kind==='scene')increment(g.world,kind+':'+name);
 const m=detail.observed;
 // An observed measurement may have been recorded without meeting the
 // evidence checklist; do not equate a numeric sample with valid diagnosis.
 if(kind==='action'&&outcome!=='not-applied'&&obj(m)&&finite(m.value)&&units.has(m.unit)){
  const row={action:name,...(name==='sandboxWork'?{operation:choose(sandboxActions,detail.action?.action?.type),recorded:detail.recorded===true}:{}),value:m.value,unit:m.unit,meterMode:choose(meterModes,c.meterMode),phase:choose(phases,c.phase),load:c.load===true,outcome};
  const key=JSON.stringify(row);const prior=g.measurements.get(key);
  if(prior)prior.count++;else g.measurements.set(key,{...row,count:1});
 }
 if(kind==='action'&&outcome==='applied'&&name==='recordSignal'&&obj(detail.captured)){
  const publicCounts={};for(const key of ['sourcePulses','missingPulses','cylinder1','cylinder2','cylinder3','cylinder4'])if(finite(detail.captured[key]))publicCounts[key]=detail.captured[key];
  if(Object.keys(publicCounts).length)g.captures.push({phase:choose(phases,c.phase),...publicCounts});
 }
 const sandbox=sandboxScope(e);g.last={seq:e.seq,mode:e.mode,order:sandbox?null:uid(c.orderUid),...(sandbox||{}),phase:choose(phases,c.phase),toolHeld:c.tool===true,meterMode:choose(meterModes,c.meterMode),probeCount:Number(c.red!=null)+Number(c.black!=null),clampAttached:c.wire!=null,load:c.load===true,isolated:c.isolated===true};
 if(previous){const dt=(Date.parse(e.at)-Date.parse(previous.at))/1000;if(dt>=0){g.maxGapSeconds=Math.max(g.maxGapSeconds,dt);g.gaps.push({fromSeq:previous.seq,toSeq:e.seq,seconds:round(dt)});}}
}
function compact(g){
 return {events:g.events,actions:g.actions,...(Object.keys(g.sandboxOperations).length?{sandboxOperations:g.sandboxOperations}:{}),...(Object.keys(g.sandboxZones).length?{sandboxZones:g.sandboxZones}:{}),...(Object.keys(g.meterDisplays).length?{meterDisplays:g.meterDisplays}:{}),kinds:g.kinds,actionCounts:Object.fromEntries(Object.entries(g.names).filter(([name])=>name.startsWith('action:')).map(([name,count])=>[name.slice(7),count])),frequentEvents:top(g.names,10),outcomes:g.outcomes,feedbackCategories:g.feedback,toolSelections:g.toolSelections,meterSelections:g.meterSelections,temperatures:g.temperatures,panels:g.panels,world:g.world,surfaces:g.surfaces,inputModes:g.inputModes,maxInterEventGapSeconds:round(g.maxGapSeconds),largestInterEventGaps:g.gaps.sort((a,b)=>b.seconds-a.seconds).slice(0,5),repeatedActions:g.repeatedRuns,observations:[...g.measurements.values()],publicSignalCaptures:g.captures,lastKnownState:g.last};
}
function parseExport(input){
 req(obj(input)&&input.schema==='contact.action-log'&&input.version===1,'unsupported schema/version');
 req(Array.isArray(input.events)&&input.events.length<=MAX_EVENTS,'invalid event count');
 req(obj(input.retention)&&obj(input.build),'missing export metadata');
 const sessions=new Map(),identities=new Map();let duplicates=0;
 for(const e of input.events){
  req(obj(e)&&token(e.session)&&Number.isSafeInteger(e.seq)&&e.seq>=1&&typeof e.at==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(e.at)&&Number.isFinite(Date.parse(e.at))&&modes.has(e.mode)&&Object.hasOwn(allowed,e.kind)&&token(e.name)&&obj(e.context),'invalid event');
  const key=e.session+':'+e.seq,signature=canonical(e);
  if(identities.has(key)){req(identities.get(key)===signature,'conflicting duplicate event');duplicates++;continue;}
  identities.set(key,signature);const rows=sessions.get(e.session)??[];rows.push(e);sessions.set(e.session,rows);
 }
 const result=[];let index=0,clockReversals=0,sequenceGaps=0;
 for(const rows of sessions.values()){
  rows.sort((a,b)=>a.seq-b.seq);
  const all=newGroup(),groups=new Map();let previous=null,run=null;
  const flush=()=>{if(run?.count>1){const row={action:run.name,count:run.count,spanSeconds:round(Math.max(0,(run.end-run.begin)/1000))};all.repeatedRuns.push(row);run.group.repeatedRuns.push(row);}run=null;};
  for(const e of rows){
   const c=e.context,from=e.detail?.orderBefore,sandbox=sandboxScope(e),order=sandbox?null:uid(from)||uid(c.orderUid),build=asset(e.buildAsset);
   // Context is post-action; orderBefore is the real action's source order.
   // Group by session+mode+order+loaded asset, never by exported Pages SHA.
   const gkey=JSON.stringify([e.mode,order,build,sandbox]);let bucket=groups.get(gkey);
   if(!bucket){bucket={mode:e.mode,order,loadedAsset:build,...(sandbox||{}),value:newGroup(),previous:null};groups.set(gkey,bucket);}
   if(previous){if(Date.parse(e.at)<Date.parse(previous.at))clockReversals++;if(e.seq>previous.seq+1)sequenceGaps+=e.seq-previous.seq-1;}
   consume(all,e,previous);consume(bucket.value,e,bucket.previous);bucket.previous=e;
   if(e.kind==='action'){
    // Compare selected parameters internally, without displaying arbitrary
    // values, hypotheses, feedback or raw session IDs.
    const signature=canonical([gkey,e.name,e.detail?.action??null]),name=choose(allowed.action,e.name);
    if(run&&run.signature===signature){run.count++;run.end=Date.parse(e.at);}
    else{flush();run={signature,name,count:1,begin:Date.parse(e.at),end:Date.parse(e.at),group:bucket.value};}
   }
   previous=e;
  }
  flush();
  result.push({session:'session-'+(++index),...compact(all),orders:[...groups.values()].filter(g=>!g.scope).map(({mode,order,loadedAsset,value})=>({mode,order,loadedAsset,...compact(value)})),sandboxAttempts:[...groups.values()].filter(g=>!!g.scope).map(({mode,scope,complaint,attempt,vehicleModel,loadedAsset,value})=>({mode,scope,complaint,attempt,...(vehicleModel?{vehicleModel}:{}),loadedAsset,...compact(value)}))});
 }
 const report={events:identities.size,duplicateEventsWithinFile:duplicates,sessionCount:result.length,sequenceGaps,clockReversals,storageError:input.retention.storageError===true,retentionLimit:{events:MAX_EVENTS,bytes:512*1024},exportBuild:{pagesManifestShaAtExport:sha(input.build.sha),loadedAsset:asset(input.build.asset)},sessions:result};
 return {report,identities};
}
export function summarizeActionLog(input){return parseExport(input).report;}
async function readInput(path){
 const initial=await lstat(path);req(initial.isFile()&&initial.size>0&&initial.size<=MAX_BYTES,'not a regular bounded file');
 const file=await open(path,'r');
 try{
  const stat=await file.stat();req(stat.isFile()&&stat.size>0&&stat.size<=MAX_BYTES,'not a regular bounded file');
  const buffer=Buffer.alloc(MAX_BYTES+1);let used=0;
  while(used<buffer.length){const {bytesRead}=await file.read(buffer,used,buffer.length-used,used);if(!bytesRead)break;used+=bytesRead;}
  req(used<=MAX_BYTES&&used===stat.size,'input changed or exceeds size limit');
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buffer.subarray(0,used)));
 }finally{await file.close();}
}
const HELP=`Usage: node android-vr/tools/action_log_report.mjs [--aggregate] FILE.json [FILE.json …]
Offline JSON report. 1–20 files, 1 MiB/file, contact.action-log v1, ≤1200 events.
File names, raw session IDs, feedback text and hypotheses are never shown.
Each input has separate sessions/orders/sandbox attempts/builds; overlap is reported, not merged.
--aggregate adds arithmetic totals by file (may double-count overlap), not combined progress.
Gaps/spans are timestamp intervals, NOT active gameplay time. Log can truncate or omit actions.
Observed values are public recorded samples, NOT proof of a diagnosis. No network or file writes.
`;
async function main(args){
 if(args.includes('--help')||args.includes('-h')){process.stdout.write(HELP);return;}
 const aggregate=args.includes('--aggregate'),files=args.filter(v=>v!=='--aggregate');
 req(files.length>0&&files.length<=MAX_FILES&&!files.some(v=>v.startsWith('--')),'expected 1–20 input files (see --help)');
 const results=[],seen=new Map(),overlap=[];let i=0;
 for(const file of files){
  i++;let parsed;try{parsed=parseExport(await readInput(file));}catch(err){const safe=['unsupported schema/version','invalid event count','missing export metadata','invalid event','conflicting duplicate event','not a regular bounded file','input changed or exceeds size limit'].includes(err?.message)?err.message:'unreadable or invalid JSON';throw new Error('input-'+i+': '+safe);}
  results.push({input:'input-'+i,...parsed.report});
  for(const [key,signature] of parsed.identities){
   let prior=seen.get(key);if(!prior){prior=[];seen.set(key,prior);}
   for(const other of prior){let row=overlap.find(x=>x.inputA===other.input&&x.inputB===i);if(!row){row={inputA:other.input,inputB:i,identical:0,conflicting:0};overlap.push(row);}row[signature===other.signature?'identical':'conflicting']++;}
   prior.push({input:i,signature});
  }
 }
 const out={schema:'contact.action-log-report',version:1,notes:['Session labels are local to each input; order context is post-action unless orderBefore is provided. Sandbox attempts are local to the session; old sandbox logs lack attempt context.','Gaps/spans are elapsed timestamp intervals, never active time. Missing/truncated actions and concurrent tabs are possible.','Observations are recorded public samples; no hidden fault or proof inference.','Feedback categories are heuristic; feedback-only does not necessarily mean rejection.','Pages manifest SHA describes export time; loaded asset identifies the actual entry script.'],inputs:results,overlap};
 if(aggregate)out.arithmeticTotals={events:results.reduce((s,r)=>s+r.events,0),sessions:results.reduce((s,r)=>s+r.sessionCount,0),actions:results.reduce((s,r)=>s+r.sessions.reduce((a,b)=>a+b.actions,0),0),overlapMayDoubleCount:true};
 process.stdout.write(JSON.stringify(out,null,2)+'\n');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main(process.argv.slice(2)).catch(err=>{process.stderr.write((typeof err?.message==='string'&&/^(input-\d+: |expected 1–20)/.test(err.message)?err.message:'Report failed')+'\n');process.exitCode=1;});
