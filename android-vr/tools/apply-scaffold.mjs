#!/usr/bin/env node
// Consume the reviewed append-only plan; does not implement runtime or QA.
import {readFileSync,writeFileSync,existsSync,realpathSync,renameSync,unlinkSync} from 'node:fs';
import {resolve,dirname,relative,isAbsolute} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
const args=process.argv.slice(2);
const value=name=>{const i=args.indexOf(name);return i<0?undefined:args[i+1];};
const need=(v,message)=>{if(!v)throw Error(message);};
const hash=b=>createHash('sha256').update(b).digest('hex');
const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
const enc=x=>Buffer.from(JSON.stringify(x,null,2)+'\n');
const under=(base,target)=>{const r=relative(base,target);return !!r&&!r.startsWith('..')&&!isAbsolute(r);};
const validKey=k=>typeof k==='string'&&k!==''&&!['__proto__','constructor','prototype'].includes(k);
try{
 const stage=realpathSync(value('--stage')??'');
 const repo=realpathSync(value('--repo')??process.cwd());
 const apply=args.includes('--apply');
 const plan=JSON.parse(readFileSync(resolve(stage,'merge-plan.json'),'utf8'));
 need(plan.status==='structural-scaffold-not-runtime-ready'&&Array.isArray(plan.recordPaths)&&Array.isArray(plan.intents),'Invalid scaffold plan');
 const pathFor=rel=>{
  need(typeof rel==='string'&&/^android-vr\/game\/src\/data\/[A-Za-z0-9._/-]+\.json$/.test(rel)&&!rel.split('/').includes('..'),'Unexpected plan path');
  const p=resolve(repo,rel);need(under(repo,p)&&under(repo,realpathSync(dirname(p))),'Path outside repository');
  if(existsSync(p))need(under(repo,realpathSync(p)),'Linked path outside repository');
  return p;
 };
 const changes=new Map();
 for(const spec of plan.recordPaths){
  const target=pathFor(spec.path),staged=resolve(stage,spec.stagedPath);
  need(spec.expectedAbsent===true&&!existsSync(target)&&!changes.has(target),'Record already exists: '+spec.path);
  need(spec.stagedPath==='records/'+spec.path&&under(stage,realpathSync(staged)),'Invalid staged record path');
  const bytes=readFileSync(staged);need(hash(bytes)===spec.sha256,'Staged record changed: '+spec.path);JSON.parse(bytes.toString());
  changes.set(target,{rel:spec.path,bytes,previous:null});
 }
 const edits=new Map();
 for(const intent of plan.intents){
  const target=pathFor(intent.path);need(intent.expectedAbsent===true&&existsSync(target)&&!changes.has(target),'Invalid append target '+intent.path);
  if(!edits.has(target)){
   const previous=readFileSync(target);need(hash(previous)===intent.expectedFileSha256,'Source changed: '+intent.path);
   edits.set(target,{rel:intent.path,previous,document:JSON.parse(previous.toString())});
  }
  const edit=edits.get(target),doc=edit.document;
  need(hash(edit.previous)===intent.expectedFileSha256,'Inconsistent source hash '+intent.path);
  if(intent.operation==='add-key'){
   need(doc&&typeof doc==='object'&&!Array.isArray(doc)&&validKey(intent.key)&&!own(doc,intent.key),'Existing/invalid key '+intent.key);
   doc[intent.key]=intent.value;
  }else if(intent.operation==='append-unique'){
   need(validKey(intent.field)&&own(doc,intent.field)&&Array.isArray(doc[intent.field])&&!doc[intent.field].includes(intent.value),'Existing/invalid member '+intent.field);
   doc[intent.field].push(intent.value);
  }else if(intent.operation==='insert-after'){
   need(Array.isArray(doc)&&!doc.includes(intent.value),'Existing campaign member');
   const at=intent.anchor===null?doc.length-1:doc.indexOf(intent.anchor);
   need(intent.anchor===null||at>=0,'Missing campaign anchor');doc.splice(at+1,0,intent.value);
  }else throw Error('Unsupported intent '+intent.operation);
 }
 for(const [target,edit] of edits)changes.set(target,{rel:edit.rel,previous:edit.previous,bytes:enc(edit.document)});
 const result={mode:apply?'apply-reviewed-structure':'dry-run',orderUid:plan.orderUid,files:changes.size,records:plan.recordPaths.length,intents:plan.intents.length,paths:[...changes.values()].map(x=>x.rel),pendingReview:plan.pendingReview};
 if(apply){
  // Recheck every original before any write, then replace atomically per file.
  for(const [target,item] of changes)need(item.previous?existsSync(target)&&hash(readFileSync(target))===hash(item.previous):!existsSync(target),'Changed during review: '+item.rel);
  const applied=[],temps=[];
  try{
   for(const [target,item] of changes){
    if(item.previous===null){writeFileSync(target,item.bytes,{flag:'wx'});applied.push([target,item]);}
    else{const tmp=target+'.scaffold-'+randomUUID();temps.push(tmp);writeFileSync(tmp,item.bytes,{flag:'wx'});renameSync(tmp,target);applied.push([target,item]);}
   }
  }catch(error){
   for(const [target,item] of applied.reverse())if(item.previous===null)unlinkSync(target);else writeFileSync(target,item.previous);
   throw error;
  }finally{for(const tmp of temps)if(existsSync(tmp))unlinkSync(tmp);}
 }
 console.log(JSON.stringify(result,null,2));
}catch(error){console.error('Scaffold apply stopped: '+String(error.message));process.exitCode=1;}
