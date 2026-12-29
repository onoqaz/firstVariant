// Read-only editorial preparation; no assessment of quality or automatic review status.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { COURSE_DIR, readCourseRegistry } from '../../shared/course-registry.mjs';
import { EDITORIAL_DISTRACTORS } from './editorialDistractors.mjs';

const ids=process.argv.slice(2);
assert.ok(ids.length&&new Set(ids).size===ids.length,'Usage: node action/scripts/course-review-packet.mjs 51 52');
const registry=readCourseRegistry();
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const linked=[
 'action/scripts/courseEnrichmentBank.mjs',
 'action/src/features/course/EngineEvidenceWidgets.tsx',
 'action/src/features/course/glossaryData.ts',
 'action/src/features/course/subchapterPractice.ts',
 'action/src/features/games/data/puzzleGames.ts'
];
for(const id of ids){
 const row=registry.find(r=>r.id===id); assert.ok(row,'unknown module '+id);
 const source=fs.readFileSync(path.join(COURSE_DIR,row.file),'utf8');
 const questions=fs.readFileSync(path.join(COURSE_DIR,row.question),'utf8');
 const [prompts='',answers='']=questions.split(/<details>/i);
 const a=new Map([...answers.matchAll(/^-\s+\*\*Вопрос\s+(\d+):\*\*\s*(.+)$/gm)].map(m=>[m[1],m[2]]));
 console.log(`\n## M${id}: ${row.shortTitle}\nStatus currently: ${row.reviewStatus}; source ${row.sourceSha}; Q/A ${row.questionSha}\n${row.file}\n${row.question}\nmetadata/${id}.json (change only after human/agent editorial review)\n`);
 console.log('### Existing source references (not verified)');
 for(const m of source.matchAll(/\[([^\]\n]+)\]\((https?:\/\/[^)\n]+)\)/g)) console.log(`- ${m[1]}: ${m[2]}`);
 console.log('\n### Figures');
 for(const m of source.matchAll(/!\[([^\]\n]+)\]\((images\/[^)\n]+)\)/g)) console.log(`- ${m[1]}: ${m[2]} ${fs.existsSync(path.join(COURSE_DIR,decodeURIComponent(m[2])))?'':'[missing]'}`);
 console.log('\n### Stable Q/A and author choices (read only)');
 for(const m of prompts.matchAll(/^(\d+)\.\s+(.+)$/gm)){
   const qid=id+'-q'+m[1];
   console.log(`- ${qid} | Q: ${m[2]} | A: ${a.get(m[1])??'[missing]'} | distractors: ${JSON.stringify(EDITORIAL_DISTRACTORS[qid]??[])}`);
 }
 console.log('\n### Linked material locations (candidate matches)');
 for(const name of linked){
   const f=path.join(root,name);if(!fs.existsSync(f)) continue;
   const re=new RegExp(`(?:['"]${id}['"]\\s*[:,}]|(?:m|M)${id}[-_. ]|moduleId\\s*:\\s*['"]${id}['"])`);
   const hits=fs.readFileSync(f,'utf8').split(/\r?\n/).flatMap((line,i)=>re.test(line)?[i+1]:[]);
   if(hits.length)console.log(`- ${name}: ${hits.join(', ')}`);
 }
 console.log('\n### Editorial claim worksheet (must be filled independently before status update)\n- Claim: [not reviewed]\n- Primary source and edition/page: [not verified]\n- Conditions, limits, counterexample: [not reviewed]\n- Independent evidence and safety boundary: [not reviewed]\n- Affected questions, figures, widget/game: [not reviewed]\n');
}
