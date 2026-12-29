// Controlled Docker QA benchmark: original saveCampaign.ts versus exactly one
// deduplication substitution, using a normal browser-generated portable save.
// Not shipped in the game and no product change until measurements are reviewed.
import {createServer} from '../../game/node_modules/vite/dist/node/index.js';
import {execFileSync} from 'node:child_process';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';

const game=fileURLToPath(new URL('../../game/',import.meta.url));
const before='const p0=loadSave(raw),b0=loadSave(backup);';
const after='const p0=loadSave(raw),b0=raw===backup?p0:loadSave(backup);';
const primary='contact-save-v1',backup='contact-save-backup-v1';
const snapshot=(a,b)=>({primary:a,backup:b});
function storage(a,b,failWrite){
 const map=new Map([[primary,a],[backup,b]]);
 return {getItem:k=>map.get(k)??null,setItem(k,v){if(k===failWrite)throw Error('intentional partial-write fixture');map.set(k,v);}};
}
function equal(a,b,label){assert.deepEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)),label);}
function countParses(fn){
 const parse=JSON.parse;let count=0;
 JSON.parse=function(value,...rest){count++;return parse(value,...rest);};
 try{return {result:fn(),count};}finally{JSON.parse=parse;}
}
function stats(samples){const sorted=[...samples].sort((a,b)=>a-b);return {n:sorted.length,medianMs:sorted[Math.floor(sorted.length*.5)],p95Ms:sorted[Math.floor(sorted.length*.95)]};}
export async function measureSaveDedup(file,reportPath){
 if(!existsSync(game+'src/data/generatedCourse.json'))execFileSync('node',['scripts/generate-course-map.mjs'],{cwd:game});
 const raw=readFileSync(file,'utf8'),genuine=JSON.parse(raw);
 assert.equal(genuine.version,1);assert.equal(genuine.history.length,6);assert.equal(genuine.completed.length,6);
 const next={...genuine,saveRevision:(genuine.saveRevision??0)+1};
 const expected=snapshot(raw,raw);
 let baselineChecked=0,optimizedChecked=0,base,opt;
 try{
  const options={root:game,configFile:false,server:{middlewareMode:true,hmr:false,watch:null},appType:'custom',logLevel:'error'};
  function compareVersion(wanted){
   return {name:'qa-only-save-dedup-'+wanted,enforce:'pre',transform(code,id){
    if(!id.replaceAll('\\','/').endsWith('/src/saveCampaign.ts'))return;
    const original=code.split(before).length-1,optimized=code.split(after).length-1;
    assert.equal(original+optimized,1,'exact original or optimized substitution must occur once');
    if(wanted==='baseline')baselineChecked++;else optimizedChecked++;
    const match=original?before:after,target=wanted==='baseline'?before:after;
    return {code:code.replace(match,target),map:null};
   }};
  }
  base=await createServer({...options,plugins:[compareVersion('baseline')]});
  opt=await createServer({...options,plugins:[compareVersion('optimized')]});
  const [old,newer]=await Promise.all([base.ssrLoadModule('/src/saveCampaign.ts'),opt.ssrLoadModule('/src/saveCampaign.ts')]);
  assert.equal(baselineChecked,1);assert.equal(optimizedChecked,1);assert.equal(old.readCampaign(storage(raw,raw)).state.history.length,6);
  const later=JSON.stringify(next),bad='{invalid';
  const scenarios=[
   ['equal valid',()=>storage(raw,raw)],
   ['valid primary invalid backup',()=>storage(raw,bad)],
   ['invalid primary valid backup',()=>storage(bad,raw)],
   ['equal corrupt',()=>storage(bad,bad)],
   ['missing both',()=>storage(null,null)],
   ['older primary newer backup',()=>storage(raw,later)],
   ['newer primary older backup',()=>storage(later,raw)],
   ['practice',()=>storage(JSON.stringify({...genuine,practice:true}),null)],
   ['debug',()=>storage(JSON.stringify({...genuine,debugActivity:'compatibility'}),null)]
  ];
  for(const [name,make] of scenarios)equal(old.readCampaign(make()),newer.readCampaign(make()),name);
  const writes=[
   ['healthy',()=>storage(raw,raw),expected,next,false],
   ['stale',()=>storage(later,later),expected,next,false],
   ['partial primary',()=>storage(raw,raw,primary),expected,next,false],
   ['partial backup',()=>storage(raw,raw,backup),expected,next,false],
   ['blocked',()=>storage(bad,bad),snapshot(bad,bad),next,false],
   ['explicit recovery',()=>storage(bad,bad),snapshot(bad,bad),next,true],
   ['practice rejection',()=>storage(raw,raw),expected,{...next,practice:true},false],
   ['debug rejection',()=>storage(raw,raw),expected,{...next,debugActivity:'compatibility'},false]
  ];
  for(const [name,make,exp,st,replace] of writes){
   const a=make(),b=make();
   equal(old.guardedCampaignWrite(a,exp,st,replace),newer.guardedCampaignWrite(b,exp,st,replace),name);
   assert.equal(a.getItem(primary),b.getItem(primary),name+' primary');
   assert.equal(a.getItem(backup),b.getItem(backup),name+' backup');
  }
  const read=mod=>mod.readCampaign(storage(raw,raw));
  const write=mod=>mod.guardedCampaignWrite(storage(raw,raw),expected,next);
  const counts={
   oldRead:countParses(()=>read(old)).count,newRead:countParses(()=>read(newer)).count,
   oldWrite:countParses(()=>write(old)).count,newWrite:countParses(()=>write(newer)).count
  };
  assert.equal(counts.oldRead-counts.newRead,1);assert.equal(counts.oldWrite-counts.newWrite,2);
  // Counter instrumentation stays outside elapsed samples. Interleave versions,
  // warm both equally; no time threshold or claimed browser frame improvement.
  for(let i=0;i<50;i++){read(old);read(newer);write(old);write(newer);}
  const samples={oldRead:[],newRead:[],oldWrite:[],newWrite:[]};
  function timed(k,fn){const t=performance.now();fn();samples[k].push(performance.now()-t);}
  for(let i=0;i<200;i++){
   if(i%2){timed('oldRead',()=>read(old));timed('newRead',()=>read(newer));timed('oldWrite',()=>write(old));timed('newWrite',()=>write(newer));}
   else{timed('newRead',()=>read(newer));timed('oldRead',()=>read(old));timed('newWrite',()=>write(newer));timed('oldWrite',()=>write(old));}
  }
  const report={source:'actual normal story export; 6 closed orders; no artificial archive',bytes:Buffer.byteLength(raw),completed:genuine.completed.length,history:genuine.history.length,counts,cases:scenarios.length+writes.length,elapsed:Object.fromEntries(Object.entries(samples).map(([k,v])=>[k,stats(v)])),platform:'Node/Vite SSR in existing QA container, not end-device browser frame time'};
  writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n');console.log('SAVE DEDUP BENCHMARK '+JSON.stringify(report));
  return report;
 }finally{await Promise.all([base?.close(),opt?.close()]);}
}
