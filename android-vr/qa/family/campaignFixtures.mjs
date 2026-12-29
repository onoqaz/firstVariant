// QA-only collector. Capture actual normal browser bytes, validate with the
// real model and publish only after the already required full browser pass.
import {createHash} from 'node:crypto';
import {chmod,mkdir,mkdtemp,readFile,rename,rm,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const game=fileURLToPath(new URL('../../game/',import.meta.url));
const plans=Object.freeze({
 'career-04':['order.0004','done',4,400],
 'career-19':['order.0019','done',19,1900],
 'career-20':['order.0020','done',20,2000],
 'career-25':['order.0025','done',25,2500],
 'mobile-wire':['order.0004','repair',3],
 'mobile-scope':['order.0012','diagnose',11],
 'mobile-x2':['order.0018','repair',17],
 'mobile-ntc':['order.0022','diagnose',21],
 'mobile-trim':['order.0010','diagnose',9],
 'mobile-timing':['order.0024','diagnose',23],
 'portable-25-purchase-3':['order.0025','done',25,4520,3]
});
const sha256=raw=>createHash('sha256').update(raw,'utf8').digest('hex');
const require=(ok,reason)=>{if(!ok)throw Error(reason);};
const json=raw=>{try{return JSON.parse(raw);}catch{throw Error('invalid JSON');}};
const safeRaw=raw=>typeof raw==='string'&&Buffer.byteLength(raw,'utf8')>0&&Buffer.byteLength(raw,'utf8')<=5_000_000;
const slotView=page=>page.evaluate(()=>({
 primary:localStorage.getItem('contact-save-v1'),backup:localStorage.getItem('contact-save-backup-v1'),
 debug:typeof window.contactDebug!=='undefined'
}));
// Keep mkdtemp private until all files are complete; the isolated host runner
// must then be able to traverse the atomic export made by Docker root.
export async function makeFixtureExportReadable(root,stage,names){
 await chmod(root,0o755);
 for(const name of names)await chmod(path.join(stage,name),0o644);
 await chmod(stage,0o755);
}
export function campaignFixtureCollector(artifacts,env=process.env){
 const enabled=env.CONTACT_CAPTURE_FIXTURES==='1',entries=new Map(),errors=[];
 const source={repository:env.GITHUB_REPOSITORY,sha:env.GITHUB_SHA,runId:env.GITHUB_RUN_ID,attempt:env.GITHUB_RUN_ATTEMPT,job:env.GITHUB_JOB};
 const capture=async(name,page,{priorRaw,downloadPath}={})=>{
  if(!enabled)return;
  try{
   require(Object.hasOwn(plans,name)&&!entries.has(name),'unknown or duplicate handle');
   require(!(priorRaw!==undefined&&downloadPath!==undefined),'ambiguous capture');
   const {primary,backup,debug}=await slotView(page);
   require(!debug&&safeRaw(primary)&&primary===backup,'normal campaign requires byte-identical dual slots');
   if(priorRaw!==undefined)require(priorRaw===primary,'existing mobile checkpoint no longer equals saved bytes');
   const raw=downloadPath!==undefined?await readFile(downloadPath,'utf8'):primary;
   require(safeRaw(raw),'missing or oversized save');
   if(downloadPath!==undefined)require(JSON.stringify(json(raw))===JSON.stringify(json(primary)),'real portable export differs from current dual slots');
   entries.set(name,{raw,capturedAt:new Date().toISOString(),method:downloadPath!==undefined?'ui-download-matches-dual-slots':'normal-ui-dual-slots',slotDigest:sha256(primary)});
  }catch(e){errors.push(name+': '+(e instanceof Error?e.message:'capture error'));}
 };
 const finish=async result=>{
  if(!enabled||result.passed!==true)return;
  let server,stage;
  try{
   require(/^[\w.-]+\/[\w.-]+$/.test(source.repository||'')&&/^[0-9a-f]{40}$/.test(source.sha||'')&&/^\d+$/.test(source.runId||'')&&/^\d+$/.test(source.attempt||'')&&source.job==='docker-qa','missing exact CI workflow identity');
   require(!errors.length&&entries.size===Object.keys(plans).length,'incomplete genuine captures: '+errors.join('; '));
   const {createServer}=await import('../../game/node_modules/vite/dist/node/index.js');
   server=await createServer({root:game,configFile:false,server:{middlewareMode:true,hmr:false,watch:null},appType:'custom',logLevel:'error'});
   const {loadSave}=await server.ssrLoadModule('/src/model.ts');
   const aliases=json(await readFile(path.join(game,'src/data/entities/legacy/orderAliasesV1.json'),'utf8'));
   const rows=[];
   for(const [name,[uid,phase,count,xp,purchaseCount]] of Object.entries(plans)){
    const entry=entries.get(name),state=loadSave(entry.raw),alias=aliases[uid];
    require(!!state&&!state.practice&&state.debugActivity===undefined,name+': actual campaign validator rejected raw');
    require(alias&&state.orderUid===uid&&state.seed===alias.seed&&state.variant===alias.fault&&state.phase===phase,name+': wrong UID/phase');
    require(Array.isArray(state.completed)&&Array.isArray(state.history)&&state.completed.length===count&&state.history.length===count,name+': wrong genuine archive length');
    const completed=new Set(state.completed),archived=new Set(state.history.map(row=>row.seed));
    require(completed.size===count&&archived.size===count&&[...completed].every(seed=>archived.has(seed)),name+': archive/achievement mismatch');
    require(phase==='done'?completed.has(state.seed):!completed.has(state.seed),name+': phase/achievement mismatch');
    require(xp===undefined||state.xp===xp,name+': wrong actual XP');
    require(purchaseCount===undefined||state.purchaseCareer?.reports.length===purchaseCount,name+': actual purchase archive mismatch');
    rows.push({handle:name,file:name+'.json',orderUid:uid,caseId:alias.caseId,phase,completed:count,history:state.history.length,xp:state.xp,purchaseReports:state.purchaseCareer?.reports.length??0,bytes:Buffer.byteLength(entry.raw,'utf8'),sha256:sha256(entry.raw),sourceSlotSha256:entry.slotDigest,capturedAt:entry.capturedAt,method:entry.method});
   }
   // Atomic new run-specific directory; no overwrite or partial receipt.
   const destRoot=path.join(artifacts,'campaign-fixtures');
   await mkdir(destRoot,{recursive:true,mode:0o755});stage=await mkdtemp(path.join(destRoot,'.stage-'));
   const exportFile=async(name,raw)=>{const file=path.join(stage,name);await writeFile(file,raw,{flag:'wx',mode:0o644});};
   for(const row of rows)await exportFile(row.file,entries.get(row.handle).raw);
   await exportFile('manifest.json',JSON.stringify({schema:1,kind:'normal-campaign-qa-checkpoints',source,proof:{fullBrowserPassed:true,markers:result.tests.length,validation:'production loadSave at source SHA',notReleaseReceipt:true},fixtures:rows},null,2)+'\n');
   // mkdtemp is 0700 under Docker root. Make only the completed QA export
   // traversable by the Actions uploader, after validation and all writes.
   await makeFixtureExportReadable(destRoot,stage,[...rows.map(row=>row.file),'manifest.json']);
   const dest=path.join(destRoot,source.runId+'-'+source.attempt+'-'+source.sha.slice(0,12));
   await rename(stage,dest);stage=undefined;
   console.log('[QA fixtures] '+rows.length+' validated genuine handles; exact source '+source.sha);
  }catch(e){console.warn('[QA fixtures] no new manifest: '+(e instanceof Error?e.message:'capture error'));}
  finally{if(stage)await rm(stage,{recursive:true,force:true}).catch(()=>{});if(server)await server.close().catch(()=>{});}
 };
 return {capture,finish};
}
