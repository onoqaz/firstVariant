import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { EDITORIAL_DISTRACTORS } from './editorialDistractors.mjs';
import { readCourseRegistry, curriculumOrder, courseSnapshot } from '../../shared/course-registry.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const course=path.join(root,'курс по автоэлектрике');
const data=path.join(root,'action','public','data');
const registry=readCourseRegistry(course);
const stats=courseSnapshot(registry);
const blind=JSON.parse(fs.readFileSync(path.join(data,'blind-cases.json'),'utf8'));
assert.equal(blind.length,15,'M27 archive case count');
assert.deepEqual(blind.map(x=>x.id),Array.from({length:15},(_,i)=>'case-'+(i+1)),'M27 stable case IDs');
for(const c of blind){
 assert.ok(c.complaint&&c.dtc&&c.liveData&&c.measurements.length>0&&c.diagnosis&&c.logic&&c.rootCause,'M27 complete archive '+c.id);
}
const index=JSON.parse(fs.readFileSync(path.join(data,'course-index.json'),'utf8'));
assert.equal(index.length,registry.length,'all source modules must appear in course index');
assert.deepEqual(index.map(m=>m.id),curriculumOrder(registry).map(m=>m.id),'canonical curriculum order');
let checkedQuestions=0,authoredQuestions=0,reviewedMcq=0;
for(const source of registry){
 const {id,file,questionCount,authoredAlternatives}=source;
 const text=fs.readFileSync(path.join(course,file),'utf8');
 const mod=JSON.parse(fs.readFileSync(path.join(data,'modules',id+'.json'),'utf8'));
 const quiz=JSON.parse(fs.readFileSync(path.join(data,'quizzes',id+'.json'),'utf8'));
 assert.equal(quiz.items.length,questionCount,'quiz sync '+id);
 for(const chapter of mod.subchapters){assert.equal(new Set(chapter.questions.map(q=>q.id)).size,chapter.questions.length,'duplicate subchapter question id '+chapter.id);}
 assert.ok(quiz.items.every(x=>x.answer&&x.answer!=='Ответ в процессе уточнения.'),'missing parsed answer '+id);
 const row=index.find(m=>m.id===id);
 assert.ok(row,'missing index row '+id);
 for(const field of ['sourceSha','questionSha','reviewStatus','editorialReviewed']){
  assert.equal(row[field],source[field],'index '+field+' mismatch '+id);
  assert.equal(mod[field],source[field],'module '+field+' mismatch '+id);
 }
 checkedQuestions+=questionCount;
 if(!authoredAlternatives)continue;
 // Validate requested/edited internal material, without claiming the other modules are reviewed.
 for(const match of text.matchAll(/\]\(((?:Module_|images\/)[^)#]+)(?:#[^)]*)?\)/g)){
  const relative=decodeURIComponent(match[1]);
  assert.ok(fs.existsSync(path.join(course,relative)),'broken local link '+id+': '+relative);
 }
 for(const q of quiz.items){
  const authored=EDITORIAL_DISTRACTORS[q.id];
  assert.ok(Array.isArray(authored)&&authored.length===2&&new Set(authored).size===2,'missing authored distractors '+q.id);
  authoredQuestions++;
 }
 for(const chapter of mod.subchapters){
  for(const q of chapter.questions){
   if(q.kind!=='mcq')continue;
   const match=q.id.match(/^(\d+[a-z]?)-ch\d+-q(\d+)$/);
   assert.ok(match,'reviewed MCQ source id '+q.id);
   const authored=EDITORIAL_DISTRACTORS[match[1]+'-q'+match[2]];
   assert.ok(authored,'reviewed MCQ missing authored choices '+q.id);
   assert.equal(q.options.length,3,'three choices '+q.id);
   assert.equal(new Set(q.options.map(o=>o.text)).size,3,'duplicate choices '+q.id);
   const correct=q.options.find(o=>o.id===q.correctOptionId);
   assert.ok(correct&&!authored.includes(correct.text),'correct choice '+q.id);
   assert.deepEqual(q.options.filter(o=>o.id!==q.correctOptionId).map(o=>o.text).sort(),[...authored].sort(),'authored alternatives '+q.id);
   reviewedMcq++;
  }
 }
}
// The standalone 3D models contain their own narrative and evidence metadata.
const m05Path=registry.find(m=>m.id==='05').file;
const m05sha256=createHash('sha256').update(fs.readFileSync(path.join(course,m05Path))).digest('hex');
for(const name of ['automotive-starter','automotive-alternator']){
 const html=fs.readFileSync(path.join(root,'action','public','models-3d',name+'.html'),'utf8');
 const match=html.match(/const STUDIO_CONFIG = (.+);/);
 assert.ok(match,'3D narrative configuration '+name);
 const config=JSON.parse(match[1]);
 assert.ok(config.evidence.sources.some(src=>src.id==='course-module05'&&src.sha256===m05sha256),'3D M05 evidence hash '+name);
 assert.ok(!html.includes('При отсоединении разъёма LIN на работающем моторе большинство'),'obsolete LIN advice '+name);
}
const m07Path=registry.find(m=>m.id==='07').file;
const wiperHtml=fs.readFileSync(path.join(root,'action','public','models-3d','automotive-wiper-park.html'),'utf8');
const wiperConfig=JSON.parse(wiperHtml.match(/const STUDIO_CONFIG = (.+);/)[1]);
assert.ok(wiperConfig.evidence.sources.some(src=>src.id==='course-module07'&&src.sha256===createHash('sha256').update(fs.readFileSync(path.join(course,m07Path))).digest('hex')),'3D M07 evidence source hash');
console.log('Course integrity:',stats.modules,'modules;',stats.reviewed,'primary reviewed;',stats.imported,'imported;',checkedQuestions,'paired questions;',authoredQuestions,'questions with authored alternatives;',reviewedMcq,'generated MCQ with authored alternatives; canonical source hashes match.');
