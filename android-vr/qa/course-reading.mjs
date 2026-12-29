// Isolated course-browser QA. Real generated app data and UI, no user account or
// course/game save. The route fixture represents an already-unlocked reader only.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';

const base=process.env.BASE_URL||'http://web/';
const out=process.env.ARTIFACTS||'../artifacts/course-reading';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--disable-dev-shm-usage']});
const context=await browser.newContext({viewport:{width:1280,height:900}});
const page=await context.newPage();
const errors=[],marks=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
const data=async pathname=>{const r=await context.request.get(new URL(pathname,base).href);assert.ok(r.ok(),pathname+' HTTP '+r.status());return r.json();};
const goto=pathname=>page.goto(new URL(pathname,base).href,{waitUntil:'domcontentloaded'});
const snap=async name=>page.screenshot({path:path.join(out,name+'.png'),fullPage:false});
const mark=message=>{marks.push(message);console.log('[course browser] '+message);};
const plain=s=>s.replace(/\*\*/g,'').replace(/\s+/g,' ').trim();
const visible=async text=>{await page.getByText(text,{exact:false}).first().waitFor({state:'visible'});};
const actualField=async value=>{
 const prefix=plain(value).slice(0,32).trim();
 assert.ok(prefix.length>0);
 await page.waitForFunction(p=>document.body.innerText.replace(/\s+/g,' ').includes(p),prefix);
};
try{
 const [index,m27,m42,q27,q42,cases,m14,m15,q14,q15]=await Promise.all([
  data('/data/course-index.json'),data('/data/modules/27.json'),data('/data/modules/42.json'),
  data('/data/quizzes/27.json'),data('/data/quizzes/42.json'),data('/data/blind-cases.json'),
  data('/data/modules/14.json'),data('/data/modules/15.json'),data('/data/quizzes/14.json'),data('/data/quizzes/15.json')
 ]);
 assert.equal(index.length,52);assert.equal(new Set(index.map(m=>m.id)).size,52);
 for(const [id,m,q] of [['27',m27,q27],['42',m42,q42],['14',m14,q14],['15',m15,q15]]){
  assert.equal(m.id,id);assert.equal(q.moduleId,id);assert.equal(q.items.length,20);
  assert.deepEqual(q.items.map(x=>x.id),Array.from({length:20},(_,i)=>id+'-q'+(i+1)));
  assert.ok(q.items.every(x=>x.question&&x.answer));
  const entry=index.find(x=>x.id===id);assert.equal(entry.subchapterCount,m.subchapters.length);
  assert.ok(m.subchapters.every(c=>c.id&&c.questions.length));
 }
 assert.equal(m27.subchapters.reduce((n,c)=>n+c.questions.length,0)+m42.subchapters.reduce((n,c)=>n+c.questions.length,0),20);
 assert.equal(m14.subchapters.reduce((n,c)=>n+c.questions.length,0)+m15.subchapters.reduce((n,c)=>n+c.questions.length,0),20);
 assert.deepEqual(cases.map(c=>c.id),Array.from({length:15},(_,i)=>'case-'+(i+1)));
 for(const c of cases){for(const key of ['complaint','dtc','liveData','diagnosis','logic','rootCause'])assert.ok(c[key]?.trim(),c.id+' '+key);assert.ok(c.measurements.length>0);}
 mark('Actual course map 52 IDs, M27/M42 and M14/M15 80 preserved quiz IDs/Q-A, 40 subchapter checks, 15 complete blind cases');
 // Test-only unlocked-reader precondition from actual generated IDs; no earned
 // grades/XP/diagnostic evidence claimed, and no PUT reaches a real progress DB.
 const fixture={theme:'dark',xp:0,garageBalance:50000,completedModules:index.map(m=>m.id),
  completedChapters:Object.fromEntries([m27,m42,m14,m15].map(m=>[m.id,m.subchapters.map(c=>c.id)])),
  questionStats:{},gameResults:{},solvedCases:{},completedLabs:[],completedMissions:[],checklists:{}};
 await context.route('**/api/progress',route=>route.fulfill({json:route.request().method()==='GET'?{exists:true,state:fixture}:{ok:true}}));
 const openChapter=async(m,needle)=>{
  const chosen=m.subchapters.find(c=>c.content.includes(needle));assert.ok(chosen,'generated chapter contains '+needle);
  await goto('/course/'+m.id);
  await page.getByRole('button',{name:chosen.index+'. '+chosen.title,exact:true}).click();
 };
 await openChapter(m27,'Открыть 15 слепых кейсов в тренажёре заказов');
 const link=page.getByRole('link',{name:'Открыть 15 слепых кейсов в тренажёре заказов',exact:true});
 await link.waitFor({state:'visible'});assert.equal(await link.getAttribute('href'),'/garage-sim');
 await snap('m27-reference-link');await link.click();
 await page.getByRole('heading',{name:'Симулятор автосервиса «Почини с минимальным бюджетом»'}).waitFor();
 for(const c of cases)await page.getByRole('button',{name:'#'+c.number+' Новый',exact:true}).waitFor({state:'visible'});
 const sample=cases[0];await actualField(sample.complaint);
 await page.getByRole('button',{name:'1. Подключить сканер (DTC)',exact:true}).click();await actualField(sample.dtc);
 await page.getByRole('button',{name:'2. Открыть Live Data',exact:true}).click();await actualField(sample.liveData);
 for(let i=0;i<sample.measurements.length;i++){await page.getByRole('button',{name:'Замерить №'+(i+1),exact:true}).click();await actualField(sample.measurements[i]);}
 await page.getByRole('button',{name:'Сдаться и посмотреть разбор',exact:true}).click();
 for(const key of ['diagnosis','logic','rootCause'])await actualField(sample[key]);
 await visible('без начисления премии и XP');await snap('garage-original-case-reference');
 mark('M27 actual reader link navigates to original 15-case simulator; complaint/DTC/live data/measurements/diagnosis/logic/root cause shown without reward');
 await openChapter(m42,'Открыть полный справочник: 48 признаков, проверок и альтернатив');
 const details=page.locator('article details').filter({has:page.locator('summary').filter({hasText:'Открыть полный справочник: 48 признаков, проверок и альтернатив'})});
 await details.locator('summary').waitFor({state:'visible'});
 assert.equal(await details.count(),1);assert.equal(await details.getAttribute('open'),null);
 assert.equal(await details.locator('tbody tr').count(),48);
 assert.equal(await details.locator('tbody tr').first().isVisible(),false);
 await details.locator('summary').click();
 await details.locator('tbody tr').first().waitFor({state:'visible'});
 const nums=await details.locator('tbody tr td:first-child').allTextContents();
 assert.deepEqual(nums.map(Number),Array.from({length:48},(_,i)=>i+1));
 assert.ok((await details.locator('tbody tr').first().textContent()).includes('Слишком низкая цена'));
 await snap('m42-expanded-catalog');await details.locator('summary').click();assert.equal(await details.getAttribute('open'),null);
 mark('M42 actual native collapsed/expanded reference, all 48 numbered catalog rows and alternatives preserved');
 const checkReference=async(module,label,selector,count,safetyPhrase)=>{
  await openChapter(module,label);
  const ref=page.locator('article details').filter({has:page.locator('summary').filter({hasText:label})});
  const summary=ref.locator('summary'),items=ref.locator(selector);
  await summary.waitFor({state:'visible'});assert.equal(await ref.count(),1);assert.equal(await ref.getAttribute('open'),null);
  assert.equal(await items.count(),count);assert.equal(await items.first().isVisible(),false);
  await summary.click();await items.first().waitFor({state:'visible'});
  assert.ok((await ref.innerText()).includes(safetyPhrase));
  await summary.click();assert.equal(await ref.getAttribute('open'),null);
 };
 await checkReference(m14,'Карточка регламента: шесть групп контроля','tbody tr',6,'не стирать для красоты');
 await checkReference(m14,'Справочник: все 18 фактов об эксплуатации ДВС','ol li',18,'не прогревать двигатель в закрытом гараже');
 await checkReference(m15,'Таблица электронных функций после механического обслуживания','tbody tr',6,'только специалист с разрешением');
 mark('M14/M15 actual native collapsed reference tables 6+6 rows and full 18-item list; safety conditions visible, all close again');
 await goto('/quiz/27');await page.getByRole('heading',{name:'6 шагов Шерлока',exact:true}).waitFor();await snap('m27-quiz');
 mark('M27 original quiz UI reachable; both M27/M42 generated quiz IDs retained');
 assert.deepEqual(errors,[]);
 await writeFile(path.join(out,'course-reading-result.json'),JSON.stringify({passed:true,marks,errors},null,2));
}catch(error){
 console.error('[course browser failure page]',page.url(),(await page.locator('article').count()?await page.locator('article').first().innerText({timeout:1000}).catch(()=>''):await page.locator('body').innerText({timeout:1000}).catch(()=>'')).slice(0,1600));
 await page.screenshot({path:path.join(out,'course-reading-failure.png')}).catch(()=>{});
 await writeFile(path.join(out,'course-reading-result.json'),JSON.stringify({passed:false,marks,errors,error:String(error)},null,2));
 throw error;
}finally{await browser.close();}
