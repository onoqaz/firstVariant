import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { EDITORIAL_DISTRACTORS } from './editorialDistractors.mjs';
import { PRIMARY_REVIEWED_MODULE_IDS } from './courseEditorialStatus.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const course=path.join(root,'курс по автоэлектрике');
const data=path.join(root,'action','public','data');
const sourceFiles=fs.readdirSync(course).filter(f=>/^Module_\d+[a-z]?_.+\.md$/i.test(f)&&!f.endsWith('_questions.md'));
const moduleId=f=>f.match(/^Module_(\d+[a-z]?)_/i)[1];
const reviewed=PRIMARY_REVIEWED_MODULE_IDS;
const authoredModules=new Set([...reviewed,'45','46','47','48','49','50','51','52']);
const blind=JSON.parse(fs.readFileSync(path.join(data,'blind-cases.json'),'utf8'));
assert.equal(blind.length,15,'M27 archive case count');
assert.deepEqual(blind.map(x=>x.id),Array.from({length:15},(_,i)=>'case-'+(i+1)),'M27 stable case IDs');
for(const c of blind){
 assert.ok(c.complaint&&c.dtc&&c.liveData&&c.measurements.length>0&&c.diagnosis&&c.logic&&c.rootCause,'M27 complete archive '+c.id);
}
const index=JSON.parse(fs.readFileSync(path.join(data,'course-index.json'),'utf8'));
assert.equal(index.length,sourceFiles.length,'all source modules must appear in course index');
assert.equal(new Set(index.map(x=>x.id)).size,index.length,'unique course module IDs');
assert.deepEqual(index.slice(-10).map(m=>m.id),['43','44','45','46','47','48','49','50','51','52'],'new specialist modules must follow all existing course modules');
const hashSource=fs.readFileSync(path.join(root,'android-vr','game','src','courseCoverage.ts'),'utf8');
const coverageMatch=hashSource.match(/export const COURSE_MODULES:CourseModule\[\]=([\s\S]*?\n\]);/);
assert.ok(coverageMatch,'game source coverage table cannot be read');
const coverage=JSON.parse(coverageMatch[1]);
assert.equal(coverage.length,sourceFiles.length,'game source coverage count');
const blobSha=file=>{const bytes=fs.readFileSync(file);return createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');};
let checkedQuestions=0,authoredQuestions=0,reviewedMcq=0;
for(const file of sourceFiles){
 const id=moduleId(file);
 const qfile=file.replace(/\.md$/,'_questions.md');
 const text=fs.readFileSync(path.join(course,file),'utf8');
 const raw=fs.readFileSync(path.join(course,qfile),'utf8').replace(/\r\n/g,'\n');
 const [qs,answers='']=raw.split(/<details>/i);
 const qids=[...qs.matchAll(/^(\d+)\.\s+(.+)$/gm)].map(m=>Number(m[1]));
 const aids=[...answers.matchAll(/^-\s+\*\*Вопрос\s+(\d+):\*\*\s*(.+)$/gm)].map(m=>Number(m[1]));
 assert.equal(qids.length,new Set(qids).size,'duplicate question '+id);
 assert.equal(aids.length,new Set(aids).size,'duplicate answers '+id);
 assert.deepEqual([...aids].sort((a,b)=>a-b),[...qids].sort((a,b)=>a-b),'question/answer mismatch '+id);
 const mod=JSON.parse(fs.readFileSync(path.join(data,'modules',id+'.json'),'utf8'));
 const quiz=JSON.parse(fs.readFileSync(path.join(data,'quizzes',id+'.json'),'utf8'));
 assert.equal(quiz.items.length,qids.length,'quiz sync '+id);
 for(const chapter of mod.subchapters){assert.equal(new Set(chapter.questions.map(q=>q.id)).size,chapter.questions.length,'duplicate subchapter question id '+chapter.id);}
 assert.ok(quiz.items.every(x=>x.answer&&x.answer!=='Ответ в процессе уточнения.'),'missing parsed answer '+id);
 const row=coverage.find(m=>String(m.id).padStart(2,'0')===id);
 assert.ok(row,'missing game mapping '+id);
 assert.equal(row.file,file,'source filename mismatch '+id);
 assert.equal(row.question,qfile,'question filename mismatch '+id);
 assert.equal(row.sourceSha,blobSha(path.join(course,file)),'source hash mismatch '+id);
 assert.equal(row.questionSha,blobSha(path.join(course,qfile)),'question hash mismatch '+id);
 assert.equal(Boolean(row.editorialReviewed),reviewed.has(id),'game editorial status '+id);
 checkedQuestions+=qids.length;
 assert.equal(Boolean(mod.editorialReviewed),reviewed.has(id),'editorial status '+id);
 if(!authoredModules.has(id))continue;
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
   const match=q.id.match(/^(\d+)-ch\d+-q(\d+)$/);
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
const m05Path=sourceFiles.find(f=>moduleId(f)==='05');
const m05sha256=createHash('sha256').update(fs.readFileSync(path.join(course,m05Path))).digest('hex');
for(const name of ['automotive-starter','automotive-alternator']){
 const html=fs.readFileSync(path.join(root,'action','public','models-3d',name+'.html'),'utf8');
 const match=html.match(/const STUDIO_CONFIG = (.+);/);
 assert.ok(match,'3D narrative configuration '+name);
 const config=JSON.parse(match[1]);
 assert.ok(config.evidence.sources.some(src=>src.id==='course-module05'&&src.sha256===m05sha256),'3D M05 evidence hash '+name);
 assert.ok(!html.includes('При отсоединении разъёма LIN на работающем моторе большинство'),'obsolete LIN advice '+name);
}
console.log('Course integrity:',sourceFiles.length,'modules;',checkedQuestions,'paired questions;',authoredQuestions,'questions with authored alternatives;',reviewedMcq,'generated MCQ with authored alternatives; all game source hashes match.');
