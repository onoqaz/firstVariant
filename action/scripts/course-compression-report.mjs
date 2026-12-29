// Read-only editorial utility, deliberately not a mandatory CI test.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { splitCourseReading, unicodeChars } from './course-reading.mjs';
import { readCourseRegistry, COURSE_DIR } from '../../shared/course-registry.mjs';
const root = execFileSync('git', ['rev-parse', '--show-toplevel'], {encoding:'utf8'}).trim();
const baseline = process.argv[2];
if (!baseline) throw new Error('Usage: node action/scripts/course-compression-report.mjs <baseline-ref> [module IDs]');
const ids = new Set(process.argv.slice(3));
const gitText = file => execFileSync('git',['show',baseline+':'+path.relative(root,file)], {cwd:root,encoding:'utf8'});
const mandatory = refs => refs.filter(x=>x.kind!=='details').reduce((n,x)=>n+unicodeChars(x.body),0);
const links = s => [...s.matchAll(/\]\(([^)]+)\)/g)].map(m=>m[1]);
const rows = readCourseRegistry().map(r=>{
  const source = path.join(COURSE_DIR,r.file), question = path.join(COURSE_DIR,r.question);
  const before=gitText(source), after=fs.readFileSync(source,'utf8'), {core,references}=splitCourseReading(after);
  const beforeSplit=splitCourseReading(before);
  const newLinks=new Set(links(after));
  return {id:r.id, baseline:unicodeChars(before), baselineMain:unicodeChars(beforeSplit.core), baselineReference:beforeSplit.references.reduce((n,x)=>n+unicodeChars(x.body),0), baselineMandatory:mandatory(beforeSplit.references), source:unicodeChars(after), main:unicodeChars(core), mandatory:mandatory(references), reference:references.reduce((n,x)=>n+unicodeChars(x.body),0), references:references.map(x=>({kind:x.kind,key:x.key||null,label:x.label||null, chars:unicodeChars(x.body)})), missingLinks:[...new Set(links(before).filter(x=>!newLinks.has(x)))], quizUnchanged:gitText(question)===fs.readFileSync(question,'utf8')};
});
const sum = keys => Object.fromEntries(keys.map(k=>[k,rows.reduce((n,r)=>n+r[k],0)]));
console.log(JSON.stringify({baseline,totals:sum(['baseline','baselineMain','baselineReference','baselineMandatory','source','main','mandatory','reference']), modules:rows.filter(r=>!ids.size||ids.has(r.id))},null,2));
