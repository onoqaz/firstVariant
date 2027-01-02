// Game-owned joins only: source discovery, titles, review and file hashes come from shared registry.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readCourseRegistry, courseSnapshot } from '../../../shared/course-registry.mjs';
const linkDir=new URL('../src/data/courseLinks/',import.meta.url);
const out=new URL('../src/data/generatedCourse.json',import.meta.url);
const registry=readCourseRegistry();
const rowsById=new Map(registry.map(row=>[row.id,row]));
const authored=new Map();
const allowed=['displayName','level','concepts','cases','advancedLabs','courseLabs','specializations','next'];
for(const file of fs.readdirSync(linkDir).filter(f=>f.endsWith('.json'))){
 const id=file.slice(0,-5),link=JSON.parse(fs.readFileSync(new URL(file,linkDir),'utf8'));
 assert.ok(rowsById.has(id),'unknown course ID in gameplay link '+id);
 assert.ok(Object.keys(link).every(k=>allowed.includes(k)),'source fields cannot be owned by gameplay '+id);
 assert.ok(Number.isInteger(link.level)&&link.level>=1&&link.level<=4&&typeof link.concepts==='string'&&typeof link.next==='string','invalid game link '+id);
 if(link.displayName!==undefined)assert.ok(typeof link.displayName==='string'&&link.displayName.trim(),'empty display name '+id);
 for(const key of ['cases','advancedLabs','courseLabs','specializations']){
  const values=link[key]??[];
  assert.ok(Array.isArray(values)&&values.every(x=>typeof x==='string'&&x.length)&&new Set(values).size===values.length,'invalid '+key+' for '+id);
 }
 authored.set(id,link);
}
const imageSource=new URL('../../../курс по автоэлектрике/images/',import.meta.url);
// Reserve the authored intrinsic ratio before a lazy image arrives, avoiding touch-target jumps.
const figuresFor=id=>{
 const dir=new URL('module_'+id+'/',imageSource);
 if(!fs.existsSync(dir))return [];
 return fs.readdirSync(dir).filter(name=>/^[A-Za-z0-9_-]+\.svg$/.test(name)).flatMap(name=>{
  const root=fs.readFileSync(new URL(name,dir),'utf8').match(/<svg\b[^>]*>/i)?.[0]??'';
  const viewBox=root.match(/\bviewBox=["']\s*[-\d.]+[ ,]+[-\d.]+[ ,]+([\d.]+)[ ,]+([\d.]+)\s*["']/i);
  const w=Number(viewBox?.[1]),h=Number(viewBox?.[2]);
  return w>0&&h>0&&Number.isFinite(w)&&Number.isFinite(h)?[{path:'module_'+id+'/'+name,width:w,height:h}]:[];
 });
};
const modules=registry.map(src=>{
 const l=authored.get(src.id);
 return {id:src.id,name:l?.displayName??src.shortTitle,level:l?.level??null,
  concepts:l?.concepts??'Игровые понятия пока не сопоставлены с модулем.',
  cases:l?.cases??[],labs:l?.advancedLabs??[],courseLabs:l?.courseLabs??[],specializations:l?.specializations??[],
  editorialReviewed:src.editorialReviewed,reviewStatus:src.reviewStatus,
  next:l?.next??'Игровой сценарий пока не назначен.',
  file:src.file,sourceSha:src.sourceSha,question:src.question,questionSha:src.questionSha,
  questionCount:src.questionCount,figures:figuresFor(src.id)};
});
// Reuse generated content only when actual bytes match the canonical input.
// This avoids rewriting unaffected outputs after each local edit, without
// trusting mtimes, stale receipts or changing any release qualification.
const counts={written:0,unchanged:0,removed:0};
const statMaybe=p=>{try{return fs.lstatSync(p);}catch(e){if(e.code==='ENOENT')return null;throw e;}};
const writeChanged=(target,bytes)=>{
 const previous=statMaybe(target);
 if(previous&&!previous.isFile())throw Error('Nonregular generated artifact '+target);
 if(previous&&fs.readFileSync(target).equals(bytes)){counts.unchanged++;return;}
 fs.writeFileSync(target,bytes);counts.written++;
};
writeChanged(out,Buffer.from(JSON.stringify(modules,null,2)+'\n'));
// Canonical illustrations stay in the course tree. The static web copy is
// regenerated file-by-file; only vanished destination children are removed.
const imageOutput=new URL('../public/course-images/',import.meta.url);
const syncTree=(source,target)=>{
 const current=statMaybe(target);if(current&&!current.isDirectory())throw Error('Non-directory generated destination '+target);
 fs.mkdirSync(target,{recursive:true});
 const expected=new Set();
 for(const row of fs.readdirSync(source,{withFileTypes:true})){
  expected.add(row.name);
  const src=new URL(encodeURIComponent(row.name)+(row.isDirectory()?'/':''),source),dst=new URL(encodeURIComponent(row.name)+(row.isDirectory()?'/':''),target);
  if(row.isDirectory())syncTree(src,dst);
  else if(row.isFile())writeChanged(dst,fs.readFileSync(src));
  else throw Error('Nonregular source illustration '+src);
 }
 for(const row of fs.readdirSync(target,{withFileTypes:true}))if(!expected.has(row.name)){
  // Only prune stale content of this generated subtree, not source assets.
  fs.rmSync(new URL(encodeURIComponent(row.name),target),{recursive:true,force:true});counts.removed++;
 }
};
syncTree(imageSource,imageOutput);
console.log('Course source registry:',JSON.stringify(courseSnapshot(registry)), 'game links:',authored.size,'generated:',JSON.stringify(counts));
