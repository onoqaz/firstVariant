// QA-only consumer of a separately verified immutable GitHub Actions artifact.
// This code cannot download, synthesize, repair, or overwrite a campaign.
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {existsSync,readFileSync} from 'node:fs';
import {lstat,readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';

const game=fileURLToPath(new URL('../../game/',import.meta.url));
// Single checked-in source pin is mounted read-only by the verification job.
const pinUrl=new URL('../campaign-fixture-source.json',import.meta.url);
const handles=[
 'career-04','career-19','career-20','career-25','mobile-wire','mobile-scope',
 'mobile-x2','mobile-ntc','mobile-trim','mobile-timing','portable-25-purchase-3'
];
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const hex=value=>typeof value==='string'&&/^[0-9a-f]{64}$/.test(value);
const req=(ok,message)=>{if(!ok)throw Error('Historical fixture not usable: '+message);};
const parse=bytes=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
async function regular(dir,name,limit=5_000_000){
 req(/^[a-z0-9-]+\.json$/.test(name),'unsafe artifact member name');
 const file=path.join(dir,name),stat=await lstat(file);
 req(stat.isFile()&&!stat.isSymbolicLink()&&stat.size>0&&stat.size<=limit,'invalid artifact member '+name);
 const content=await readFile(file);req(content.length===stat.size,'artifact member changed during read');return content;
}
export async function loadHistoricalCampaigns(requested,dir=process.env.CONTACT_CAMPAIGN_FIXTURE_DIR){
 req(Array.isArray(requested)&&requested.length>0&&new Set(requested).size===requested.length&&requested.every(handle=>handles.includes(handle)),'unknown or duplicate requested handle');
 const pin=JSON.parse(readFileSync(pinUrl,'utf8'));
 req(pin.schema===1&&Number.isSafeInteger(pin.artifactId)&&hex(pin.zipSha256)&&pin.source?.job==='docker-qa'&&/^[0-9a-f]{40}$/.test(pin.source?.sha||'')&&/^\d+$/.test(pin.source?.runId||'')&&/^\d+$/.test(pin.source?.attempt||'')&&typeof pin.source?.repository==='string','invalid approved source pin');
 req(typeof dir==='string'&&path.isAbsolute(dir),'verified artifact directory absent; retain full fallback');
 const stat=await lstat(dir);req(stat.isDirectory()&&!stat.isSymbolicLink(),'verified directory is not a regular directory');
 const receipt=parse(await regular(dir,'verified-source.json'));
 req(receipt.schema===1&&receipt.workflowConclusion==='success'&&receipt.artifactId===pin.artifactId&&receipt.zipSha256===pin.zipSha256&&hex(receipt.manifestSha256),'verified source receipt missing or does not match approved artifact');
 assert.deepEqual(receipt.source,pin.source,'verified source identity differs from approved source');
 const manifestBytes=await regular(dir,'manifest.json');
 req(digest(manifestBytes)===receipt.manifestSha256,'manifest digest differs from verified source');
 const manifest=parse(manifestBytes);
 req(manifest.schema===1&&manifest.kind==='normal-campaign-qa-checkpoints'&&manifest.proof?.fullBrowserPassed===true&&manifest.proof?.markers===92&&manifest.proof?.notReleaseReceipt===true&&manifest.proof?.validation==='production loadSave at source SHA','manifest provenance invalid');
 assert.deepEqual(manifest.source,pin.source,'manifest source differs from approved source');
 req(Array.isArray(manifest.fixtures)&&manifest.fixtures.length===handles.length,'incomplete artifact');
 assert.deepEqual(manifest.fixtures.map(row=>row.handle).sort(),[...handles].sort(),'fixture handle set differs');
 const alias=JSON.parse(readFileSync(path.join(game,'src/data/entities/legacy/orderAliasesV1.json'),'utf8'));
 // The generated course registry is a model dependency, not another validator.
 if(!existsSync(path.join(game,'src/data/generatedCourse.json')))execFileSync('node',['scripts/generate-course-map.mjs'],{cwd:game});
 const {createServer}=await import('../../game/node_modules/vite/dist/node/index.js');
 const server=await createServer({root:game,configFile:false,server:{middlewareMode:true,hmr:false,watch:null},appType:'custom',logLevel:'error'});
 try{
  const {loadSave}=await server.ssrLoadModule('/src/model.ts');
  const selected=new Map();
  for(const row of manifest.fixtures){
   req(row.file===row.handle+'.json'&&hex(row.sha256)&&hex(row.sourceSlotSha256)&&Number.isSafeInteger(row.bytes)&&row.bytes>0&&row.bytes<=5_000_000,'invalid fixture metadata');
   const portable=row.handle==='portable-25-purchase-3';
   req(portable?row.method==='ui-download-matches-dual-slots':row.method==='normal-ui-dual-slots'&&row.sha256===row.sourceSlotSha256,'unverified capture method');
   const bytes=await regular(dir,row.file);
   req(bytes.length===row.bytes&&digest(bytes)===row.sha256,'fixture bytes/digest mismatch: '+row.handle);
   const raw=new TextDecoder('utf-8',{fatal:true}).decode(bytes),state=loadSave(raw),a=alias[row.orderUid];
   req(state?.version===1&&!state.practice&&state.debugActivity===undefined,'current production loadSave rejected '+row.handle);
   req(a&&state.orderUid===row.orderUid&&state.seed===a.seed&&state.variant===a.fault&&row.caseId===a.caseId&&state.phase===row.phase,'UID/phase/alias mismatch '+row.handle);
   req(Array.isArray(state.completed)&&Array.isArray(state.history)&&state.completed.length===row.completed&&state.history.length===row.history&&state.xp===row.xp&&(state.purchaseCareer?.reports.length??0)===row.purchaseReports,'checkpoint values differ '+row.handle);
   const done=new Set(state.completed),archived=new Set(state.history.map(h=>h.seed));
   req(done.size===state.completed.length&&archived.size===state.history.length&&done.size===archived.size&&[...done].every(seed=>archived.has(seed)),'archive/progress mismatch '+row.handle);
   req(state.phase==='done'?done.has(state.seed):!done.has(state.seed),'current phase/achievement mismatch '+row.handle);
   if(portable)req(row.orderUid==='order.0025'&&row.phase==='done'&&row.xp===4520&&row.completed===25&&row.history===25&&row.purchaseReports===3,'portable checkpoint is not the exact expected real campaign');
   if(requested.includes(row.handle))selected.set(row.handle,{raw,bytes,state,row,source:receipt.source,artifactId:receipt.artifactId,zipSha256:receipt.zipSha256,manifestSha256:receipt.manifestSha256});
  }
  req(selected.size===requested.length,'selected fixture absent');
  return selected;
 }finally{await server.close();}
}

export async function loadHistoricalCampaign(handle,dir=process.env.CONTACT_CAMPAIGN_FIXTURE_DIR){
 return (await loadHistoricalCampaigns([handle],dir)).get(handle);
}
