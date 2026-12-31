// Isolated course-browser QA. Real generated app data and UI, no user account or
// course/game save. The route fixture represents an already-unlocked reader only.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';

const courseScope=process.env.CONTACT_COURSE_SCOPE;
if(!['legacy','m52','backref'].includes(courseScope))throw Error('Unknown course browser scope');
const base=process.env.BASE_URL||'http://web/';
const out=process.env.ARTIFACTS||'../artifacts/course-reading';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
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
 if(courseScope==='backref'){
  const [index,m33,m05]=await Promise.all([data('/data/course-index.json'),data('/data/modules/33.json'),data('/data/modules/05.json')]);
  assert.equal(index.length,52);assert.equal(new Set(index.map(m=>m.id)).size,52);
  assert.equal(m33.id,'33');assert.equal(m05.id,'05');
  const ordered=[...index].sort((a,b)=>(a.order??999)-(b.order??999)||a.level-b.level||a.id.localeCompare(b.id,undefined,{numeric:true}));
  const pos=ordered.findIndex(m=>m.id==='33');assert.ok(pos>0);
  const completedModules=ordered.slice(0,pos).map(m=>m.id);assert.ok(completedModules.includes('05'));
  const ch=m33.subchapters.findIndex(c=>c.content.includes('(/course/05)'));assert.ok(ch>=0,'actual generated M33 back-reference chapter');
  const chosen=m33.subchapters[ch];assert.ok(chosen.id&&chosen.title);
  const fixture={theme:'dark',xp:0,garageBalance:50000,completedModules,completedChapters:{'33':m33.subchapters.slice(0,ch).map(c=>c.id)},
   questionStats:{},gameResults:{},solvedCases:{},completedLabs:[],completedMissions:[],checklists:{}};
  await context.route('**/api/progress',route=>route.fulfill({json:route.request().method()==='GET'?{exists:true,state:fixture}:{ok:true}}));
  mark('Actual course reader precondition: generated M33/M05, prerequisite modules and preceding chapter fixture');
  await goto('/course/33');
  const chapterHeading=page.getByRole('heading',{name:chosen.title,exact:true});
  await page.locator('article').first().waitFor({state:'visible'});
  if(!(await chapterHeading.isVisible())){
   const chapterButton=page.getByRole('button').filter({has:page.getByText(chosen.index+'. '+chosen.title,{exact:true})});
   await chapterButton.waitFor({state:'visible'});assert.equal(await chapterButton.count(),1);
   await chapterButton.click();
  }
  await chapterHeading.waitFor({state:'visible'});
  const link=page.locator('article a[href="/course/05"]').filter({hasText:'М05'});
  await link.waitFor({state:'visible'});assert.equal(await link.count(),1);
  await link.click();await page.waitForURL(url=>url.pathname.endsWith('/course/05'));
  await page.locator('article').first().waitFor({state:'visible'});
  await page.getByText('Модуль 05',{exact:true}).waitFor({state:'visible'});
  await snap('m33-backref-m05');
  mark('C02 M33 actual chapter back-reference to M05, normal unlocked-reader navigation; no progress bypass');
  assert.deepEqual(errors,[]);
  await writeFile(path.join(out,'course-reading-result.json'),JSON.stringify({passed:true,scope:courseScope,browserScenarios:['m33-backref-m05'],marks,errors},null,2));
 }else{
 const groups=[['27','42',20],['14','15',20],['16','25',16],['40','41',18,15],['38','39',12]];
 const ids=courseScope==='legacy'?groups.flatMap(g=>g.slice(0,2)):[];
 const [index,cases,...modules]=await Promise.all([
  data('/data/course-index.json'),courseScope==='legacy'?data('/data/blind-cases.json'):Promise.resolve([]),
  ...ids.map(async id=>[id,await data('/data/modules/'+id+'.json'),await data('/data/quizzes/'+id+'.json')])
 ]);
 const byId=Object.fromEntries(modules.map(([id,m])=>[id,m]));
 const m52=await data('/data/modules/52.json');assert.equal(m52.id,'52');
 const lpgChapterIdx=m52.subchapters.findIndex(c=>c.content.includes('fig_02_lpg_diagnostics.svg'));
 assert.ok(lpgChapterIdx>=0,'actual generated LPG chapter');
 const {27:m27,42:m42,14:m14,15:m15,16:m16,25:m25,40:m40,41:m41,38:m38,39:m39}=byId;
 if(courseScope==='legacy'){
 const quizCounts=Object.fromEntries(groups.flatMap(([a,b,_checks,n=20])=>[[a,n],[b,n]]));
 assert.equal(index.length,52);assert.equal(new Set(index.map(m=>m.id)).size,52);
 for(const [id,m,q] of modules){
  assert.equal(m.id,id);assert.equal(q.moduleId,id);assert.equal(q.items.length,quizCounts[id]);
  assert.deepEqual(q.items.map(x=>x.id),Array.from({length:quizCounts[id]},(_,i)=>id+'-q'+(i+1)));
  assert.ok(q.items.every(x=>x.question&&x.answer));
  const entry=index.find(x=>x.id===id);assert.equal(entry.subchapterCount,m.subchapters.length);
  assert.ok(m.subchapters.every(c=>c.id&&c.questions.length));
 }
 for(const [a,b,total] of groups)
  assert.equal([byId[a],byId[b]].flatMap(m=>m.subchapters).reduce((n,c)=>n+c.questions.length,0),total);
 const preservedLinks={
  '16':['03','04','40','23','05','27','38','25','27','36'],
  '25':['49'],
  '40':['01','03','08','10','21','27','38','41','41'],
  '41':['40','01','02','03','27','38','40'],
  '38':['25','27','04','39'],
  '39':['25','27','38','43','44','05']
 };
 for(const [id,links] of Object.entries(preservedLinks)){
  const actual=[...byId[id].content.matchAll(/\]\(\/course\/(\d+[a-z]?)\)/g)].map(m=>m[1]);
  assert.deepEqual(actual.sort(),links.slice().sort(),'preserved cross-module links '+id);
 }
 assert.deepEqual(cases.map(c=>c.id),Array.from({length:15},(_,i)=>'case-'+(i+1)));
 for(const c of cases){for(const key of ['complaint','dtc','liveData','diagnosis','logic','rootCause'])assert.ok(c[key]?.trim(),c.id+' '+key);assert.ok(c.measurements.length>0);}
 mark('Actual course map 52 IDs, M27/M42, M14/M15, M16/M25, M40/M41, M38/M39 190 preserved quiz IDs/Q-A, 86 subchapter checks and 37 C03–C05 cross-module links, 15 complete blind cases');
 }else{assert.ok(Array.isArray(index)&&index.some(m=>m.id==='52'));mark('Actual course reader precondition: generated '+index.length+' module IDs, M52 chapter from source');}
 // Test-only unlocked-reader precondition from actual generated IDs; no earned
 // grades/XP/diagnostic evidence claimed, and no PUT reaches a real progress DB.
 const fixture={theme:'dark',xp:0,garageBalance:50000,completedModules:index.map(m=>m.id),
  completedChapters:{...Object.fromEntries(Object.values(byId).map(m=>[m.id,m.subchapters.map(c=>c.id)])),
   '52':m52.subchapters.slice(0,lpgChapterIdx).map(c=>c.id)},
  questionStats:{},gameResults:{},solvedCases:{},completedLabs:[],completedMissions:[],checklists:{}};
 await context.route('**/api/progress',route=>route.fulfill({json:route.request().method()==='GET'?{exists:true,state:fixture}:{ok:true}}));
 const openChapter=async(m,needle)=>{
  const chosen=m.subchapters.find(c=>c.content.includes(needle));assert.ok(chosen,'generated chapter contains '+needle);
  await goto('/course/'+m.id);
  await page.getByRole('button',{name:chosen.index+'. '+chosen.title,exact:true}).click();
 };
 if(courseScope==='legacy'){
 await openChapter(m27,'Открыть 15 слепых кейсов в тренажёре заказов');
 const link=page.getByRole('link',{name:'Открыть 15 слепых кейсов в тренажёре заказов',exact:true});
 await link.waitFor({state:'visible'});assert.equal(await link.getAttribute('href'),'/garage-sim');
 const mandatoryBank=page.locator('article [data-reference-key="27:blind-case-bank"]');
 await mandatoryBank.waitFor({state:'visible'});assert.ok((await mandatoryBank.innerText()).includes('Обязательный практический материал'));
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
 await checkReference(m16,'Справочник выбора семи классов инструмента','tbody tr',7,'Амперметр не вольтметр: опасно параллельно источнику');
 await checkReference(m16,'Шесть частых жалоб: причина и первый разделяющий вопрос','tbody tr',6,'не обходить защиту');
 await checkReference(m16,'Пять коротких ответов: AGM, P0300, MAF, Limp Mode, 0 В','ol li',5,'Не отключать защиту');
 await checkReference(m25,'Классические сервисы SAE J1979 и условия применимости','p',1,'не ремонт');
 await checkReference(m25,'Классы сканеров, примеры и границы возможностей','tbody tr',3,'не считать программу разрешением на изменение конфигурации');
 for(const [m,id] of [[m16,'40'],[m25,'49']]){
  await openChapter(m,'(/course/'+id+')');
  await page.locator('article a[href="/course/'+id+'"]').first().waitFor({state:'visible'});
 }
 mark('M16/M25 five actual native collapsed references with 7+6+3 table rows, 5 answers, J1979 scope and safety; representative preserved cross-module links visible');
 await checkReference(m40,'Открыть справочник: девять семейств деталей','tbody tr',9,'обязательные световые приборы — отдельная категория');
 await checkReference(m40,'Открыть бланк: карточка найденной детали','tbody tr',9,'не доказано / отклонено');
 await checkReference(m41,'Открыть практику: пять полных сценариев адаптации','h3',5,'Неподтверждённый переходник');
 mark('M40/M41 three actual native collapsed references: 9 detail families, 9 passport fields, 5 adaptation scenarios and safety boundary');
 await checkReference(m38,'Открыть первичные документы: три разных TSB по P0420/P0430','tbody tr',3,'Не универсальная прошивка либо замена катализатора по коду');
 await openChapter(m39,'39:starter-example');
 const required=page.locator('article details[data-reference-key="39:starter-example"]');
 const requiredSummary=required.locator('summary'),rows=required.locator('tbody tr');
 await requiredSummary.waitFor({state:'visible'});
 assert.ok((await requiredSummary.innerText()).includes('Обязательный практический материал'));
 assert.equal(await required.evaluate(el=>el.open),true);assert.equal(await rows.count(),7);
 await rows.first().waitFor({state:'visible'});
 assert.ok((await required.innerText()).includes('Само по себе не тест ёмкости'));
 await required.locator('img[alt="Пример синтетической трассы для отчёта"]').waitFor({state:'visible'});
 // Native details are accessible by keyboard; optional references still start collapsed.
 await requiredSummary.focus();await page.keyboard.press('Enter');
 assert.equal(await required.evaluate(el=>el.open),false);assert.equal(await rows.first().isVisible(),false);
 await page.keyboard.press('Enter');await rows.first().waitFor({state:'visible'});
 await snap('m39-required-evidence');
 await checkReference(m39,'Дополнительный справочник: Ориентиры: проекты других уровней','ul li',3,'Требуется проверка условий квалифицированным специалистом');
 mark('M38/M39 TSB reference and optional project guides collapsed; required keyed M39 evidence opens visibly with 7 rows and SVG, keyboard toggle; M27 practice link explicitly required');
 await goto('/quiz/27');await page.getByRole('heading',{name:'6 шагов Шерлока',exact:true}).waitFor();await snap('m27-quiz');
 mark('M27 original quiz UI reachable; both M27/M42 generated quiz IDs retained');
 }
 // The owner-provided M52 model is tested only as its actual course
 // replacement (no direct simulator-state injection, no real gas procedure).
 // Validate the genuine list across all levels: archival work orders omit
 // rewardRub intentionally; no fabricated numeric reward or prize.
 const noReward=m=>m.workOrderSummary&&!(typeof m.workOrderSummary.rewardRub==='number'&&Number.isFinite(m.workOrderSummary.rewardRub)&&m.workOrderSummary.rewardRub>=0);
 const absent=index.filter(noReward);assert.ok(absent.some(m=>m.id==='52'));
 await goto('/course');await page.getByRole('heading',{name:/Ранг:/}).waitFor({state:'visible'});
 for(const level of [1,2,3,4]){
  await page.getByRole('button',{name:new RegExp('^Уровень '+level+':')}).click();
  const visibleModules=index.filter(m=>m.level===level);
  await page.waitForFunction(n=>document.querySelectorAll('article').length===n,visibleModules.length);
  assert.equal(await page.getByText('Разбор без начисления',{exact:true}).count(),visibleModules.filter(noReward).length);
  const real=visibleModules.find(m=>m.workOrderSummary&&!noReward(m));
  if(real)await page.getByText('+'+real.workOrderSummary.rewardRub.toLocaleString('ru-RU')+' ₽',{exact:true}).first().waitFor({state:'visible'});
 }
 mark('Actual course list all four levels: '+absent.length+' reference work orders without reward visible; explicit numeric rewards preserved');
 // Only actual preceding chapter IDs are in the gated, test-only reader fixture.
 await goto('/course/52');
 const orderCard=page.getByRole('button').filter({hasText:'Заказ-наряд на посту:'});
 await orderCard.getByText('Разбор без начисления',{exact:true}).waitFor({state:'visible'});const lpgChapter=m52.subchapters[lpgChapterIdx];
 const chapterButton=page.getByRole('button').filter({has:page.getByText(lpgChapter.index+'. '+lpgChapter.title,{exact:true})});
 await chapterButton.waitFor({state:'visible'});assert.equal(await chapterButton.count(),1);
 assert.ok(await chapterButton.isEnabled(),'actual preceding reader chapters unlock this chapter');
 await chapterButton.click();
 const title='3D-стенд: Послойное устройство ГБО-4 и коррекции LTFT';
 const figure=page.getByText(title,{exact:true}).locator('xpath=ancestor::div[contains(concat(" ",normalize-space(@class)," ")," rounded-2xl ")][1]');
 const activation=figure.getByRole('button',{name:'Запустить интерактивный 3D-разрез',exact:true});
 const iframe=page.locator('iframe[title="'+title+'"]');
 await activation.waitFor({state:'visible'});assert.equal(await iframe.count(),0);
 assert.equal(await figure.getByRole('link',{name:'На весь экран',exact:true}).getAttribute('href'),'/models-3d/automotive-lpg-layers.html');
 const outside=[];
 const track=request=>{
  try{const origin=new URL(request.url()).origin;if(/^https?:/.test(request.url())&&origin!==new URL(base).origin&&request.frame().url().includes('/models-3d/automotive-lpg-layers.html'))outside.push(origin);}
  catch{/* Navigation request can have no frame yet. Its iframe URL is checked separately. */}
 };
 page.on('request',track);
 await activation.click();await iframe.waitFor({state:'visible'});
 assert.equal(await iframe.getAttribute('src'),'/models-3d/automotive-lpg-layers.html');
 const model=page.frameLocator('iframe[title="'+title+'"]');
 const canvas=model.locator('#studio-canvas'),telemetry=model.locator('#sd-telemetry');
 await canvas.waitFor({state:'visible'});await telemetry.locator('.sd-tel-val').first().waitFor({state:'visible'});
 assert.ok(await canvas.evaluate(el=>el.width>0&&el.height>0&&!!globalThis.__studio&&!!el.getContext('webgl2')));
 assert.ok((await model.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content')).includes("connect-src 'none'"));
 assert.ok(await model.locator('script').evaluateAll(els=>els.some(el=>el.textContent.includes('SPDX-License-Identifier: MIT'))));
 const publicValue=async value=>telemetry.getByText(value,{exact:true}).waitFor({state:'visible'});
 await model.getByRole('button',{name:'Interactive',exact:true}).click();
 await model.locator('[data-variant="lpg_normal"]').click();await publicValue('ГАЗ · Модель');await publicValue('1.15 бар');
 const ensureTune=async()=>{const tune=model.getByRole('button',{name:'Tune',exact:true});await tune.waitFor({state:'visible'});
  if((await tune.getAttribute('aria-pressed'))!=='true')await tune.click();
  await model.locator('#sd-tune-btn[aria-pressed="true"]').waitFor({state:'visible'});
 };
 await ensureTune();
 const layer=model.getByRole('slider',{name:'Слои ГБО',exact:true});await layer.waitFor({state:'visible'});
 await layer.press('Home');await publicValue('1/4');await layer.press('End');await publicValue('4/4');
 await model.locator('[data-variant="membrane_leak"]').click();await publicValue('Утечка · Вакуум');await publicValue('-20%');await publicValue('1.15 бар');
 await canvas.screenshot({path:path.join(out,'m52-lpg-canvas.png')});await snap('m52-lpg-layers-actual-leak');
 await model.locator('[data-variant="petrol_test"]').click();await publicValue('Архив: бензин');await publicValue('-20%');await publicValue('0.00 бар');
 await ensureTune();const temp=model.getByRole('slider',{name:'Т редуктора',exact:true});await temp.press('Home');await publicValue('Условия не совпадают');
 // The same active preset does not discard an explicitly adjusted control.
 // Restore the comparable archived condition through its real range input.
 await temp.press('End');await temp.press('ArrowLeft');assert.equal(await temp.inputValue(),'85');
 await publicValue('Архив: бензин');await publicValue('-20%');await publicValue('0.00 бар');
 await snap('m52-lpg-archive-retained-ltft');assert.deepEqual(outside,[]);
 page.off('request',track);
 await figure.getByRole('button',{name:'SVG',exact:true}).click();await figure.locator('img').waitFor({state:'visible'});
 await iframe.waitFor({state:'detached'});assert.equal(await iframe.count(),0);
 mark('M52 actual click-activated self-contained WebGL course model, layer selector 1→4, distinct virtual presets, archived LTFT -20 retained and incomparable conditions marked, SVG fallback and offline CSP/license marker');
 assert.deepEqual(errors,[]);
 await writeFile(path.join(out,'course-reading-result.json'),JSON.stringify({passed:true,scope:courseScope,browserScenarios:courseScope==='m52'?['m52-list','m52-reader-model']:[],marks,errors},null,2));
 }
}catch(error){
 console.error('[course browser collected errors]',JSON.stringify(errors));
 console.error('[course browser actual buttons]',(await page.getByRole('button').allTextContents().catch(()=>[])).slice(0,25));
 console.error('[course browser failure page]',page.url(),(await page.locator('article').count()?await page.locator('article').first().innerText({timeout:1000}).catch(()=>''):await page.locator('body').innerText({timeout:1000}).catch(()=>'')).slice(0,1600));
 await page.screenshot({path:path.join(out,'course-reading-failure.png')}).catch(()=>{});
 await writeFile(path.join(out,'course-reading-result.json'),JSON.stringify({passed:false,marks,errors,error:String(error)},null,2));
 throw error;
}finally{await browser.close();}
