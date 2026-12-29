// Course-owned source registry. No dependencies, no game imports, no edited hash table.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

export const COURSE_DIR=fileURLToPath(new URL('../курс по автоэлектрике/',import.meta.url));
const sourcePattern=/^Module_(\d+[a-z]?)_.+\.md$/i;
export const sortModuleId=(a,b)=>{
 const pa=a.match(/^(\d+)([a-z]?)$/i),pb=b.match(/^(\d+)([a-z]?)$/i);
 return Number(pa[1])-Number(pb[1])||pa[2].localeCompare(pb[2]);
};
export function gitBlobSha(bytes){
 return createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
}
const canonicalId=id=>{
 const m=id.match(/^(\d+)([a-z]?)$/i);
 return m&&String(Number(m[1])).padStart(2,'0')+m[2].toLowerCase()===id;
};
const parseMeta=(dir,id)=>{
 const p=path.join(dir,'metadata',id+'.json');
 if(!fs.existsSync(p))return {order:999,level:4,track:'Экспертиза и финал',reviewStatus:'pending'};
 const data=JSON.parse(fs.readFileSync(p,'utf8'));
 assert.ok(Object.keys(data).every(k=>['order','level','track','reviewStatus'].includes(k)),'unknown course metadata key '+id);
 assert.ok(Number.isInteger(data.order)&&data.order>0&&Number.isInteger(data.level)&&data.level>=1&&data.level<=4&&typeof data.track==='string'&&data.track.trim(),'invalid curriculum metadata '+id);
 assert.ok(['reviewed','imported','pending'].includes(data.reviewStatus),'invalid review status '+id);
 return data;
};
export function readCourseRegistry(dir=COURSE_DIR){
 const files=fs.readdirSync(dir,{withFileTypes:true}).filter(entry=>entry.isFile()).map(entry=>entry.name);
 const moduleFiles=files.filter(f=>sourcePattern.test(f)&&!f.endsWith('_questions.md'));
 const questionFiles=new Set(files.filter(f=>sourcePattern.test(f)&&f.endsWith('_questions.md')));
 const ids=new Set(),orders=new Set();
 const rows=moduleFiles.map(file=>{
  const id=file.match(sourcePattern)[1];
  assert.ok(canonicalId(id)&&!ids.has(id),'duplicate/non-canonical module ID '+id);ids.add(id);
  const question=file.replace(/\.md$/,'_questions.md');
  assert.ok(questionFiles.delete(question),'missing paired questions '+id);
  const bytes=fs.readFileSync(path.join(dir,file)),qBytes=fs.readFileSync(path.join(dir,question));
  const raw=bytes.toString('utf8').replace(/\r\n/g,'\n'),qRaw=qBytes.toString('utf8').replace(/\r\n/g,'\n');
  const fullTitle=raw.match(/^#\s+(.+)$/m)?.[1].trim();
  assert.ok(fullTitle,'missing module H1 '+id);
  const shortTitle=fullTitle.replace(/^Модуль\s+\d+[a-z]?\.\s*/i,'').trim();
  const [questions='',answers='']=qRaw.split(/<details>/i);
  const qids=[...questions.matchAll(/^(\d+)\.\s+(.+)$/gm)].map(m=>Number(m[1]));
  const aids=[...answers.matchAll(/^-\s+\*\*Вопрос\s+(\d+):\*\*\s*(.+)$/gm)].map(m=>Number(m[1]));
  assert.ok(qids.length,'no questions '+id);
  assert.equal(new Set(qids).size,qids.length,'duplicate question '+id);
  assert.equal(new Set(aids).size,aids.length,'duplicate answers '+id);
  assert.deepEqual([...qids].sort((a,b)=>a-b),[...aids].sort((a,b)=>a-b),'question/answer mismatch '+id);
  const meta=parseMeta(dir,id);
  if(meta.order!==999){assert.ok(!orders.has(meta.order),'duplicate curriculum order '+meta.order);orders.add(meta.order);}
  const editorialReviewed=meta.reviewStatus==='reviewed';
  return {id,file,question,fullTitle,shortTitle,sourceSha:gitBlobSha(bytes),questionSha:gitBlobSha(qBytes),
    questionCount:qids.length,answerCount:aids.length,...meta,editorialReviewed,authoredAlternatives:editorialReviewed||meta.reviewStatus==='imported'};
 });
 assert.ok(rows.length,'empty course registry');
 assert.equal(questionFiles.size,0,'orphan question files: '+[...questionFiles].join(','));
 const metadataDir=path.join(dir,'metadata');
 if(fs.existsSync(metadataDir))for(const file of fs.readdirSync(metadataDir).filter(f=>f.endsWith('.json'))){
  assert.ok(ids.has(file.slice(0,-5)),'orphan module metadata '+file);
 }
 return rows.sort((a,b)=>sortModuleId(a.id,b.id));
}
export function curriculumOrder(registry){
 return [...registry].sort((a,b)=>a.order-b.order||sortModuleId(a.id,b.id));
}
export function courseSnapshot(registry){
 return {modules:registry.length,reviewed:registry.filter(m=>m.editorialReviewed).length,
  imported:registry.filter(m=>m.reviewStatus==='imported').length,
  questions:registry.reduce((n,m)=>n+m.questionCount,0),moduleIds:registry.map(m=>m.id)};
}

// Read-only machine snapshot for planning/agents; no committed running counters.
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 console.log(JSON.stringify(courseSnapshot(readCourseRegistry()),null,2));
}
