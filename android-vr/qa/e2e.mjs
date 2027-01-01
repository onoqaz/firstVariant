import {openNtcInspection,closeNtcInspection,openHarnessInspection,closeHarnessInspection} from './family/spatial.mjs';
import {compatFitmentFlow} from './family/fitmentFlow.mjs';
import {shortFlow} from './family/shortFlow.mjs';
import {mobileArrivalFlow} from './family/mobileArrivalFlow.mjs';
import {campaignFixtureCollector} from './family/campaignFixtures.mjs';
import {chromium} from 'playwright';
import {readCourseRegistry} from '../../shared/course-registry.mjs';
import {existsSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile,mkdtemp,rm} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {createServer,request as httpRequest} from 'node:http';
import {request as httpsRequest} from 'node:https';

const expectedCourse=readCourseRegistry();
const expectedUnmapped=expectedCourse.filter(row=>{
 const p=new URL('../game/src/data/courseLinks/'+row.id+'.json',import.meta.url);
 if(!existsSync(p))return true;
 const link=JSON.parse(readFileSync(p,'utf8'));
 return ['cases','advancedLabs','courseLabs','specializations'].every(k=>!(link[k]?.length));
});
const base=process.env.BASE_URL||'http://localhost:8082/';
const artifacts=process.env.ARTIFACTS||'../artifacts';
const fixtureCollector=campaignFixtureCollector(artifacts);
const portableDir=await mkdtemp(path.join(tmpdir(),'contact-save-qa-'));const portablePath=path.join(portableDir,'actual-export.json');
await mkdir(artifacts,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const context=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1});
await context.tracing.start({screenshots:true,snapshots:true,sources:true});
let page=await context.newPage();const errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const button=label=>page.getByRole('button',{name:label,exact:true});
const openCourseMap=async()=>{
 await page.getByTestId('course-map-open').click();
 const cards=page.locator('.course-panel [data-module-id]');await cards.first().waitFor();
 const actual=await cards.evaluateAll(xs=>xs.map(x=>({id:x.dataset.moduleId,sourceSha:x.dataset.sourceSha,questionSha:x.dataset.questionSha,reviewStatus:x.dataset.reviewStatus})));
 const expected=expectedCourse.map(({id,sourceSha,questionSha,reviewStatus})=>({id,sourceSha,questionSha,reviewStatus}));
 assert.deepEqual(actual,expected,'UI source IDs and provenance match independently read source registry');
 assert.ok((await page.getByTestId('course-editorial-summary').textContent()).includes(expectedCourse.filter(m=>m.editorialReviewed).length+'/'+expectedCourse.length),'visible editorial summary matches source registry');
 // Check actual no-evidence UI for authored or automatically pending modules.
 for(const row of expectedUnmapped)assert.ok((await page.locator('.course-panel [data-module-id="'+row.id+'"]').textContent()).includes('Пока нет подтверждённой практики'),'unmapped practice '+row.id);
};
const openPanel=async p=>{const toggle=p.getByTestId('panel-toggle');if(await toggle.getAttribute('aria-expanded')!=='true')await toggle.click();await p.getByTestId('diagnostic-panel').waitFor({state:'visible'});};
const click=async label=>{await openPanel(page);if(label==='Принять первый заказ'&&!(await button(label).count()))return button('Принять заказ').click();return button(label).click();};
const nextLegacy=async()=>{const select=page.getByLabel('Выбор следующего заказа');const seeds=await select.locator('option').evaluateAll(xs=>xs.map(x=>Number(x.value)));await select.selectOption(String(Math.min(...seeds)));await click('Следующий заказ');};
const careerLanguage=async()=>{const selected=page.locator('.tabs button.selected');if(!(await selected.count())||!(await selected.getByText('Заказ',{exact:true}).count()))return;const content=await page.locator('.console').innerText();const hud=await page.locator('.world-bottom').innerText();const labels=await page.locator('.console [aria-label],.world-bottom [aria-label]').evaluateAll(nodes=>nodes.map(x=>x.getAttribute('aria-label')).join(' '));assert.ok(!/учебн/iu.test(content+' '+hud+' '+labels),'Career copy should not label customer jobs as training: '+(content+' '+hud+' '+labels).match(/.{0,30}учебн.{0,40}/iu)?.[0]);};
const phase=async expected=>{await page.waitForFunction(x=>document.querySelector('[data-testid="phase"]')?.textContent?.includes(x),expected);await careerLanguage();};
const snap=async name=>{await page.screenshot({path:path.join(artifacts,name+'.png')});console.log('[QA screenshot] '+name);};
const measure=async(red,black,expected)=>{
 await click('Снять щупы');await page.getByTestId('point-'+red).click();await page.getByTestId('point-'+black).click();
 const value=await page.getByTestId('meter-reading').textContent();assert.ok(value.includes(expected),`expected ${expected}, got ${value}`);
 await page.getByTestId('measure').click();
};
let trimMobileSave=null,timingMobileSave=null,harnessMobileSave=null,connectorMobileSave=null,ntcMobileSave=null,scopeMobileSave=null;
const harnessPlay=async(fault,repairLabel)=>{
 const box=page.getByTestId('harness-repair'),stage=page.getByTestId('harness-stage');
 const hclick=id=>page.getByTestId('harness-'+id).click();
 const [a,b,section]=fault==='wire'?['X2','X3','s2']:['X3','X4','s3'];
 await click(repairLabel);await phase('Согласованный ремонт');
 assert.ok((await page.getByTestId('message').textContent()).includes('Закончи поиск секции'));await openHarnessInspection(page);
 await hclick('end-F1');await hclick('transmitter');assert.ok((await page.getByTestId('message').textContent()).includes('оба конца'));
 await hclick('end-L1');await hclick('transmitter');
 await hclick('node-N1');await hclick('node-'+a);await hclick('node-'+b);
 assert.ok((await page.getByTestId('harness-tone-N1').textContent()).includes('Слабая наводка'));
 assert.ok((await page.getByTestId('harness-tone-'+a).textContent()).includes('Устойчивый тон'));
 assert.ok((await page.getByTestId('harness-tone-'+b).textContent()).includes(fault==='wire'?'Тона нет':'Устойчивый тон'));
 await hclick('segment-'+section);await click('Подтвердить повреждённую секцию');assert.ok((await stage.textContent()).includes('Найди'));
 await hclick('transmitter');await hclick('tool-tester');await hclick('node-'+a);await hclick('node-'+b);
 assert.ok((await page.getByTestId('harness-reading-'+section).textContent()).includes(fault==='wire'?'OL':'Повышенное сопротивление'));
 await hclick('segment-s0');await click('Подтвердить повреждённую секцию');assert.ok((await stage.textContent()).includes('Найди'));
 await hclick('segment-'+section);await click('Подтвердить повреждённую секцию');assert.ok((await stage.textContent()).includes('Удали'));
 await snap(fault==='wire'?'62-tracer-open':'63-tracer-resistive');
 if(fault==='wire')harnessMobileSave=await page.evaluate(()=>localStorage.getItem('contact-save-v1'));
 if(fault==='wire')await fixtureCollector.capture('mobile-wire',page,{priorRaw:harnessMobileSave});
 await hclick('tool-cutters');await hclick('segment-s0');assert.ok((await stage.textContent()).includes('Удали'));
 await hclick('segment-'+section);await hclick('wire-B');assert.ok((await page.getByTestId('message').textContent()).includes('не соответствует'));
 await hclick('wire-A');await hclick('tool-stripper');await hclick('joint-left');
 // Refresh in the middle of repair, with real campaign writer/storage.
 if(fault==='wire'){await page.reload({waitUntil:'networkidle'});await openHarnessInspection(page);await box.waitFor();assert.ok((await page.getByTestId('harness-joint-left').textContent()).includes('✓'));}
 await hclick('joint-right');assert.ok((await stage.textContent()).includes('термоусадку'));
 await hclick('tool-crimper');await hclick('joint-left');assert.ok((await stage.textContent()).includes('термоусадку'));
 await hclick('tool-sleeve');await hclick('joint-left');await hclick('joint-right');
 await hclick('tool-pliers');await hclick('joint-left');assert.ok((await page.getByTestId('message').textContent()).includes('Пассатижи'));
 await hclick('tool-crimper');await hclick('joint-left');await hclick('joint-right');
 await hclick('tool-heater');await hclick('joint-left');await hclick('joint-right');await snap(fault==='wire'?'64-splice-sealed':'65-splice-sealed');
 await hclick('tool-inspect');await hclick('joint-left');await hclick('joint-right');assert.ok((await stage.textContent()).includes('разъёма'));
 await closeHarnessInspection(page);await openPanel(page);await click('Подключить питание цепи');assert.ok((await page.getByTestId('message').textContent()).includes('Жгут разъединён'));await openHarnessInspection(page);
 await hclick('end-F1');await hclick('end-L1');assert.ok((await stage.textContent()).includes('подтвердить'));
 await closeHarnessInspection(page);await openPanel(page);await click(repairLabel);await phase('Контроль результата');await click('Выдать автомобиль');await phase('Контроль результата');
};
const takeMeter=async()=>{const b=button('Взять мультиметр');if(await b.count())await b.click();};
const chooseMode=async mode=>{await takeMeter();await page.getByTestId('meter-mode-'+mode).click();if(mode==='clamp'&&(await page.getByTestId('clamp-status').innerText()).includes('ZERO нужен'))await page.getByTestId('clamp-zero').click();};
const sampleVoltage=async(mode,red,black,expected)=>{await chooseMode(mode);await page.getByTestId('point-'+red).click();await page.getByTestId('point-'+black).click();if(expected!==undefined)assert.ok((await page.getByTestId('meter-reading').textContent()).includes(expected));await page.getByTestId('measure').click();await click('Снять щупы');};
const sampleClamp=async(wire,expected)=>{await chooseMode('clamp');await page.getByTestId('wire-'+wire).click();if(expected!==undefined)assert.ok((await page.getByTestId('meter-reading').textContent()).includes(expected));await page.getByTestId('measure').click();await click('Снять щупы');};
const labProbe=async(mode,red,black,expected,diagram=false)=>{
 await page.getByTestId('lab-mode-'+mode).click();
 await page.getByTestId((diagram?'lab-diagram-':'lab-point-')+red).click();
 assert.ok(await page.getByTestId('lab-record').isDisabled());
 await page.getByTestId((diagram?'lab-diagram-':'lab-point-')+black).click();
 assert.ok((await page.getByTestId('lab-meter-reading').textContent()).includes(expected));
 await page.getByTestId('lab-record').click();
};
const labClamp=async(wire,expected)=>{
 await page.getByTestId('lab-mode-clamp').click();assert.ok(await page.getByTestId('lab-record').isDisabled());
 await page.getByTestId('lab-wire-'+wire).click();assert.ok((await page.getByTestId('lab-meter-reading').textContent()).includes(expected));await page.getByTestId('lab-record').click();
};
const pose=async()=>{
 const c=page.getByTestId('workshop-canvas');
 await page.waitForFunction(()=>document.querySelector('canvas')?.dataset.yaw!==undefined);
 return [(await c.getAttribute('data-position')).split(',').map(Number),Number(await c.getAttribute('data-yaw')),Number(await c.getAttribute('data-pitch'))];
};
const aimAt=async(x,y,z)=>{
 const [[px,py,pz],yaw,pitch]=await pose();
 const desired=Math.atan2(-(x-px),-(z-pz)),delta=Math.atan2(Math.sin(desired-yaw),Math.cos(desired-yaw));
 const pitchDelta=Math.atan2(y-py,Math.hypot(x-px,z-pz))-pitch;
 const c=page.getByTestId('workshop-canvas'),b=await c.boundingBox(),cx=b.x+b.width/2,cy=b.y+b.height/2;
 const pixels=(Math.abs(delta)+Math.abs(pitchDelta))/.0032;
 if(pixels<3)return;
 const parts=Math.min(3,Math.max(1,Math.floor(pixels/8)));
 for(let i=0;i<parts;i++){
  await page.mouse.move(cx,cy);await page.mouse.down();await page.mouse.move(cx-delta/(.0032*parts),cy-pitchDelta/(.0032*parts),{steps:10});await page.mouse.up();
 }
 await page.waitForTimeout(500);
};
const walkTo=async(x,z)=>{
 const c=page.getByTestId('workshop-canvas'),deadline=Date.now()+85000;
 while(Date.now()<deadline){
  const [[px,,pz]]=await pose();if(Math.hypot(x-px,z-pz)<.45){await page.waitForTimeout(450);return;}
  await aimAt(x,1.65,z);await c.focus();await page.keyboard.down('w');
  try{await page.waitForFunction(([tx,tz])=>{const [x,,z]=document.querySelector('canvas')?.dataset.position?.split(',').map(Number)||[];return Math.hypot(tx-x,tz-z)<.45;},[x,z],{timeout:7000});return;}
  catch(error){if(error.name!=='TimeoutError')throw error;}
  finally{await page.keyboard.up('w');}
 }
 throw new Error('Cannot reach physical waypoint '+[x,z]+' from '+JSON.stringify(await pose()));
};
const result={tests:[],errors};const report=(...checks)=>{result.tests.push(...checks);for(const name of checks)console.log('[browser QA '+result.tests.length+'] '+name);};let traceClosed=false,mainClosed=false;
try{
 await page.goto(base,{waitUntil:'networkidle'});
 await page.locator('canvas[data-ready="true"]').waitFor({timeout:30000});
 assert.equal(await page.locator('canvas').count(),1);await snap('01-workshop');
 const canvas=page.getByTestId('workshop-canvas');await canvas.focus();
 await page.waitForFunction(()=>document.querySelector('canvas')?.dataset.position);
 const before=await canvas.getAttribute('data-position');
 await page.keyboard.down('w');await page.waitForTimeout(650);await page.keyboard.up('w');
 await page.waitForFunction(x=>document.querySelector('canvas')?.dataset.position!==x,before);
 report('WebGL workshop rendered, FPS movement responds to keyboard');
 await click('Стенд');await click('Колхозим по уму');await page.getByTestId('compat-locked').waitFor();await click('Заказ');report('Expert compatibility career is locked at start');
 await click('КПК');await click('Площадка осмотра · М37/42');await page.getByTestId('purchase-locked').waitFor();await click('Заказ');report('Independent buyer career is locked before four main orders and 400 XP');
 await click('Принять первый заказ');await phase('Диагностика');
 const stale=await context.newPage();await stale.goto(base,{waitUntil:'networkidle'});await openPanel(stale);await page.bringToFront();
 await click('Включить фары');await click('Взять мультиметр');
 await click('Плохая масса');await phase('Диагностика');
 assert.ok((await page.getByTestId('message').textContent()).includes('Нет достаточного доказательства'));
 assert.ok((await page.getByTestId('order-feedback').textContent()).includes('масса фары ↔ АКБ −'));
 assert.ok((await page.getByTestId('order-checklist').textContent()).includes('0/4 записано (не все обязательны)'));
 assert.equal(await page.getByTestId('evidence-light-ground').getAttribute('data-recorded'),'false');
 await click('Схема текущего заказа');await click('Схема: Питание правой фары');await click('Схема: Масса правой фары (31)');assert.ok((await page.getByTestId('schematic-meter').textContent()).includes('9.20'));await click('Записать показание со схемы');await snap('33-live-schematic');await click('Вернуться к заказу');
 report('Actual order wiring diagram chooses probes and records real model voltage');
 await measure('lampPlus','lampMinus','9.20');
 await page.getByTestId('workshop-canvas').focus();await page.keyboard.press('q');
 await aimAt(.88,1.10,.90);await page.getByTestId('workshop-canvas').click();
 assert.ok((await page.locator('.meter-probes .red').textContent()).includes('Масса правой фары'));
 await page.getByTestId('point-batteryMinus').click();
 assert.ok((await page.getByTestId('meter-reading').textContent()).includes('3.20'));
 await page.getByTestId('workshop-canvas').focus();await page.keyboard.press('r');
 assert.ok((await page.getByTestId('message').textContent()).includes('3.20'));
 await page.waitForFunction(()=>document.querySelector('canvas')?.dataset.handheld==='true');
 await snap('13-handheld-meter');report('3D probe targeting, camera-mounted live meter and keyboard record/clear');
 assert.equal(await page.getByTestId('evidence-light-ground').getAttribute('data-recorded'),'true');
 assert.equal(await page.getByTestId('evidence-light-supply').getAttribute('data-recorded'),'false');
 const groundRepairWorld=async()=>{const panel=page.getByTestId('diagnostic-panel');if(await panel.isVisible()){await page.getByTestId('panel-close').click();await panel.waitFor({state:'hidden'});}await aimAt(.88,1.24,.90);await page.waitForFunction(()=>document.querySelector('.scene-help')?.textContent.includes('Контакт массы'));await page.getByTestId('workshop-canvas').click();};
 const closeGroundPopup=async()=>{const popup=page.getByRole('dialog',{name:'Осмотр контакта массы'});await popup.waitFor();await popup.getByRole('button',{name:'Вернуться к машине',exact:true}).click();await popup.waitFor({state:'hidden'});};
 await click('Плохая масса');await phase('Согласованный ремонт');
 await groundRepairWorld();await phase('Согласованный ремонт');
 assert.ok((await page.getByTestId('message').textContent()).includes('Выключи фары'));
 await click('Выключить фары');await click('Снять щупы');await groundRepairWorld();await phase('Согласованный ремонт');
 assert.ok((await page.getByTestId('message').textContent()).includes('Отключи питание цепи'));
 const contactPlay=async(method='clean')=>{
  for(const area of ['face','seat'])await page.getByTestId('contact-area-'+area).click();
  await page.getByTestId('contact-method-'+method).click();if(method==='replace')await page.getByTestId('contact-part-A').click();
  for(let i=0;i<2;i++)for(const area of ['face','seat'])await page.getByTestId('contact-area-'+area).click();
 };
 await click('Отключить питание цепи');await groundRepairWorld();await phase('Согласованный ремонт');await contactPlay();await closeGroundPopup();await groundRepairWorld();await phase('Контроль результата');assert.ok((await page.locator('.meter-probes .red').textContent()).includes('Красный щуп'));assert.ok((await page.locator('.meter-probes .black').textContent()).includes('Чёрный щуп'));report('Agreed repair target clicked directly in 3D after power isolation');
 await click('Выдать автомобиль');await phase('Контроль результата');assert.ok((await page.getByTestId('order-feedback').textContent()).includes('Напряжение фары: питание ↔ масса фары'));
 assert.ok((await page.getByTestId('order-checklist').textContent()).includes('0/1'));
 await click('Подключить питание цепи');await click('Включить фары');await measure('lampPlus','lampMinus','12.40');assert.ok((await page.getByTestId('order-checklist').textContent()).includes('1/1'));await snap('02-retest');
 report('Checklist distinguishes optional branch checks, exact missing pair and independent loaded after-repair evidence');
 await click('Выдать автомобиль');await phase('Заказ выдан');await snap('03-completed');
 // A completed a real job while B was already open. B must not overwrite A.
 await stale.getByRole('button',{name:'Спросить у мастера',exact:true}).click();
 await stale.waitForFunction(()=>{const t=document.querySelector('[data-testid="save-status"]')?.textContent||'';return /Старое действие не выполнено|Действие не выполнено/.test(t);});
 const fresh=await context.newPage();await fresh.goto(base,{waitUntil:'networkidle'});await openPanel(fresh);
 assert.ok((await fresh.locator('.status').textContent()).includes('100 XP'));
 await fresh.getByRole('button',{name:'КПК',exact:true}).click();assert.equal(await fresh.locator('.archive-order').count(),1);
 await fresh.close();await stale.close();await page.bringToFront();
 report('Actual first completed order survives stale B interaction; fresh C retains 100 XP and one archive record');

 await page.reload({waitUntil:'networkidle'});await openPanel(page);await phase('Заказ выдан');assert.ok((await page.locator('.status').textContent()).includes('100 XP'));
 report('Ground variant: proof, safety, repair, retest, persistence');
 assert.equal(await page.getByLabel('Выбор следующего заказа').inputValue(),'4');
 report('Recommended next order after the first headlight is starter diagnosis; no forced repetition');

 await click('Сумка');assert.ok((await page.locator('.inventory').textContent()).includes('Каталог пока закрыт'));await click('Вернуться к заказу');
 await walkTo(-2.8,7.5);await walkTo(9.9,7.5);assert.equal(await page.getByTestId('world-zone').textContent(),'Улица Мира');
 await walkTo(17.85,7.5);await walkTo(17.85,12.0);assert.ok((await page.getByTestId('world-zone').textContent()).includes('Радиатор'));
 await aimAt(19.27,1.51,13.88);const shopCanvas=page.getByTestId('workshop-canvas');await shopCanvas.click();
 await page.waitForFunction(()=>document.querySelector('.world-dialog')?.textContent.includes('Сергей'));
 await snap('09-shop');await click('Купить контрольную лампу · 450 ₽');
 assert.ok((await page.getByTestId('lamp-owned').textContent()).includes('В твоём наборе'));
 assert.equal((await page.locator('.cash').textContent()).replace(/\D/g,''),'1050');
 assert.equal(await button('Уже куплена').isDisabled(),true);
 await walkTo(17.85,7.5);await walkTo(13.7,7.5);await walkTo(13.7,11.65);assert.ok((await page.getByTestId('world-zone').textContent()).includes('Кафе'));
 await aimAt(12.52,1.51,12.55);await page.getByTestId('workshop-canvas').click();await page.waitForFunction(()=>document.querySelector('.world-dialog')?.textContent.includes('Лена'));const [[cafeX,,cafeZ]]=await pose();assert.ok(Math.hypot(cafeX-12.52,cafeZ-12.55)>=.64,'camera must not enter Lena mesh');await snap('25-cafe');
 report('Continuous shop-to-cafe route and real dialogue with Lena');
 await page.reload({waitUntil:'networkidle'});await openPanel(page);await phase('Заказ выдан');await click('Сумка');
 assert.ok((await page.getByTestId('lamp-owned').textContent()).includes('В твоём наборе'));await click('Вернуться к заказу');
 report('Walk through gate and street into shop, real NPC click, inventory purchase and persistence');
 await nextLegacy();await phase('Знакомство');await click('Принять первый заказ');
 await click('Проверить контрольной лампой');assert.ok((await page.getByTestId('lamp-result').textContent()).includes('Тускло'));
 await click('Включить фары');await click('Проверить контрольной лампой');await snap('10-control-lamp');
 await click('Взять мультиметр');report('Control lamp adds independent load, does not replace recorded voltage proof');
 await measure('lampPlus','lampMinus','9.20');await measure('batteryPlus','lampPlus','3.20');
 await click('Питающий контакт');await phase('Согласованный ремонт');
 await click('Выключить фары');await click('Снять щупы');await click('Восстановить согласованный контакт');await phase('Согласованный ремонт');
 assert.ok((await page.getByTestId('message').textContent()).includes('Отключи питание цепи'));
 await click('Отключить питание цепи');await harnessPlay('supply','Восстановить согласованный контакт');
 report('Corroded supply-harness section: tone still passes, isolated sectional evidence, incompatible wire and tool rejected, two physical joints and powered retest required');
 await click('Подключить питание цепи');await click('Включить фары');await measure('lampPlus','lampMinus','12.40');await click('Выдать автомобиль');await phase('Заказ выдан');
 assert.ok((await page.locator('.status').textContent()).includes('200 XP'));
 report('Supply variant: same symptom, distinct proof, cumulative reward');
 await snap('04-second-order');
 for(const [name,wrong,red,black,repair,xp] of [['Разрыв в F1','Обрыв после F1','fuseIn','fuseOut','Восстановить цепь F1','300'],['Обрыв после F1','Разрыв в F1','fuseOut','lampPlus','Восстановить провод','400']]){
  await nextLegacy();await click('Принять первый заказ');await phase('Диагностика');
  assert.ok((await page.locator('.order h2').textContent()).includes('не горит'));
  await click('Включить фары');await click('Взять мультиметр');
  assert.equal(await page.locator('.lights span').nth(1).locator('i').getAttribute('class'),'');
  await measure('lampPlus','lampMinus','0.00');
  await measure('batteryPlus','lampPlus','12.40');await click('Питающий контакт');await phase('Диагностика');
  await measure(red,black,'12.40');await click(wrong);await phase('Диагностика');await click(name);await phase('Согласованный ремонт');
  await click('Выключить фары');await click('Снять щупы');await click('Отключить питание цепи');if(name==='Обрыв после F1'){await harnessPlay('wire',repair);report('Open harness: actual SVG probe/cut/joint interaction, weak neighbor rejected, saved mid-repair reload and independent post-repair check');}else {await shortFlow(page,{checkpoint:async()=>{await page.reload({waitUntil:'networkidle'});await openPanel(page);await phase('Согласованный ремонт');assert.equal(await page.getByTestId('short-records').locator('li').count(),3);assert.ok((await page.getByTestId('short-sheet-title').textContent()).includes('Лист 2'));}});await click(repair);}await phase('Контроль результата');
  await click('Подключить питание цепи');await click('Включить фары');await measure('lampPlus','lampMinus','12.40');await click('Выдать автомобиль');await phase('Заказ выдан');
  assert.ok((await page.locator('.status').textContent()).includes(xp+' XP'));
  report(name+': distinct proof, isolation, repair, retest and cumulative reward');
  if(xp==='300'){
   const hud=page.getByTestId('campaign-progress');assert.ok((await hud.textContent()).includes('3/25 заказов · 12%'));
   assert.ok((await hud.textContent()).includes('Ещё 100 XP'));assert.ok(!(await page.locator('.status').textContent()).includes('СМЕНА 01'));
   await hud.click();const overview=page.getByTestId('career-overview');assert.ok((await overview.textContent()).includes('3/25 заказов'));
   assert.equal(await overview.getByRole('progressbar',{name:'Базовые заказы'}).getAttribute('aria-valuenow'),'3');
   assert.ok((await page.getByTestId('goal-rank400').textContent()).includes('Ещё 100 XP'));
   assert.ok((await page.getByTestId('goal-compat').textContent()).includes('Ещё 17 основных заказов'));
   await snap('51-career-3-orders');await click('Заказ');report('Three completed jobs show 3/25 (12%), next rank 100 XP, actual compatibility requirements and no fake day counter');
  }

 }
 // Close the actual tab (not just reload), then open a fresh one in the same browser profile.
 assert.ok((await page.locator('.status').textContent()).includes('400 XP'));
 await fixtureCollector.capture('career-04',page);
 await page.close();page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.goto(base,{waitUntil:'networkidle'});await openPanel(page);await phase('Заказ выдан');
 assert.ok((await page.locator('.status').textContent()).includes('400 XP'));
 assert.ok((await page.getByTestId('campaign-progress').textContent()).includes('4/25 заказов · 16%'));
 await click('КПК');assert.equal(await page.locator('.archive-order').count(),4);await click('Заказ');
 // Force a damaged primary copy; a fresh tab must recover the newest complete backup.
 await page.evaluate(()=>localStorage.setItem('contact-save-v1','{broken'));
 await page.reload({waitUntil:'networkidle'});await openPanel(page);await phase('Заказ выдан');
 assert.ok((await page.locator('.status').textContent()).includes('400 XP'));
 assert.ok((await page.getByTestId('save-status').textContent()).includes('резервной'));
 report('Four completed jobs survive tab close/reopen; corrupt primary restores 400 XP and all four history records');
 for(const [seed,name,repair,xp] of [[4,'Недозаряд АКБ','Восстановить заряд АКБ','500'],[5,'Потери по плюсу стартера','Восстановить силовой плюс','600'],[6,'Потери по массе двигателя','Восстановить массу двигателя','700']]){
  await nextLegacy();await click('Принять первый заказ');await phase('Диагностика');
  assert.ok((await page.locator('.order h2').textContent()).includes('Стартер'));
  await click('Взять мультиметр');
  await measure('batteryPlus','batteryMinus',seed===4?'12.00':'12.60');
  await click('Включить пусковую нагрузку');
  if(seed===4){await chooseMode('clamp');await aimAt(-.51,1.10,.50);await page.getByTestId('workshop-canvas').click();assert.ok((await page.locator('.meter-probes').textContent()).includes('Силовой провод стартера'));assert.ok((await page.getByTestId('meter-reading').textContent()).includes('77.42'));await page.getByTestId('measure').click();await snap('58-starter-clamp');await click('Снять щупы');await chooseMode('V');report('Starter current clamp placed on the actual 3D cable under synthetic load');}
  await measure('batteryPlus','batteryMinus',seed===4?'7.74':'11.42');
  if(seed!==4){await click(name);await phase('Диагностика');assert.ok((await page.getByTestId('order-feedback').textContent()).includes(seed===5?'АКБ + ↔ плюс стартера':'масса двигателя ↔ АКБ −'));await measure(seed===5?'batteryPlus':'starterMinus',seed===5?'starterPlus':'batteryMinus','3.54');}
  assert.ok((await page.getByTestId('order-checklist').textContent()).includes('не все обязательны'));
  await click(name);await phase('Согласованный ремонт');
  await click('Остановить пуск');await click('Снять щупы');await click('Отключить питание цепи');if(seed===6)await contactPlay('replace');await click(repair);await phase('Контроль результата');
  // Progressive mentor hints now reveal the actionable retest on level 3.
  // An actual premature handover still names the missing evidence independently.
  const starterMissing='Напряжение стартера: 30 ↔ 31 (плюс ↔ масса двигателя)';
  await click('Выдать автомобиль');await phase('Контроль результата');
  assert.ok((await page.getByTestId('order-feedback').textContent()).includes(starterMissing));
  for(const level of ['1','2','3']){await click('Спросить у мастера');assert.equal(await page.getByTestId('mentor-hint-state').getAttribute('data-hint-level'),level);}
  assert.ok((await page.getByTestId('order-feedback').textContent()).includes(starterMissing));
  await click('Подключить питание цепи');await click('Включить пусковую нагрузку');await measure('starterPlus','starterMinus','10.96');await click('Выдать автомобиль');await phase('Заказ выдан');
  assert.ok((await page.locator('.status').textContent()).includes(xp+' XP'));
  report(name+': distinct starter proof, safe repair and retest');
 }
 await snap('08-starter-campaign');
 for(const [name,wrong,coil,repair,xp] of [['Не замыкается контакт K1','Нет напряжения на выводе обмотки реле K1','12.40','Восстановить контакт реле','800'],['Нет напряжения на выводе обмотки реле K1','Не замыкается контакт K1','0.00','Восстановить командную цепь','900']]){
  await nextLegacy();await click('Принять первый заказ');await phase('Диагностика');
  assert.ok((await page.locator('.order h2').textContent()).includes('Обе фары'));
  await click('Включить фары');await click('Взять мультиметр');
  assert.equal(await page.locator('.lights span').nth(0).locator('i').getAttribute('class'),'');
  await measure('relayIn','relayOut','12.40');await click(name);await phase('Диагностика');
  assert.ok((await page.getByTestId('order-feedback').textContent()).includes('Обмотка реле K1: 86 ↔ 85'));
  assert.ok((await page.getByTestId('order-checklist').textContent()).includes('1/3'));
  await measure('relayIn','batteryMinus','12.40');
  if(xp==='800'){await click('Схема текущего заказа');assert.ok((await page.getByTestId('relay-command-source').textContent()).includes('Выключатель S1'));assert.ok(!/катушк/i.test(await page.locator('.console').innerText()));await click('Снять щупы со схемы');await page.getByTestId('schematic-point-relayCoil').click();await page.getByTestId('schematic-point-relayReturn').click();assert.ok((await page.getByTestId('schematic-meter').textContent()).includes(coil));await click('Записать показание со схемы');for(const point of ['relayIn','relayOut','relayCoil','relayReturn'])await page.getByTestId('schematic-point-'+point).waitFor();
   const scheme=page.locator('.wiring-diagram');for(const code of ['K1/30','K1/87','K1/86','K1/85'])assert.ok((await scheme.textContent()).includes(code));
   await page.waitForFunction(()=>['K1/30','K1/87','K1/86','K1/85','30','31'].every(t=>document.querySelector('[data-testid="workshop-canvas"]')?.dataset.terminalMarkings?.split(',').includes(t)));
   await snap('66-relay-command-source');await click('Справочник клемм · КПК');
   await page.getByTestId('terminal-query').fill('15');await page.getByTestId('terminal-15').waitFor();assert.ok((await page.getByTestId('terminal-15').textContent()).includes('зажигания'));
   await page.getByTestId('terminal-query').fill('87а');await page.getByTestId('terminal-87a').waitFor();assert.ok((await page.getByTestId('terminal-87a').textContent()).includes('замкнутый'));
   await page.getByTestId('terminal-query').fill('');await page.getByRole('button',{name:'Реле',exact:true}).click();assert.equal(await page.locator('.terminal-row').count(),5);
   await page.locator('.terminal-quick summary').click();await page.getByRole('button',{name:'5 выводов · переключение',exact:true}).click();assert.ok((await page.getByTestId('relay-reference-state').textContent()).includes('30–87a замкнуты'));await page.getByTestId('relay-reference-toggle').click();assert.ok((await page.getByTestId('relay-reference-state').textContent()).includes('30–87 замкнуты'));
   await snap('76-terminal-reference-relay');await click('Назад в КПК');await click('Заказ');assert.ok((await page.getByTestId('order-checklist').textContent()).includes('3/3'));
   report('Relay schematic separates S1 command source and marked K1 30/87/86/85; actual 86–85 measurement, visible 3D marker numbers, searchable DIN reference with NC/NO state, return to unchanged evidence');}else await measure('relayCoil','batteryMinus',coil);
  assert.ok(!/катушк/i.test(await page.locator('.console').innerText()));
  await click(wrong);await phase('Диагностика');await click(name);await phase('Согласованный ремонт');
  await click('Выключить фары');await click('Снять щупы');await click('Отключить питание цепи');await click(repair);
  await click('Подключить питание цепи');await click('Включить фары');await measure('lampPlus','lampMinus','12.40');
  assert.equal(await page.locator('.lights span').nth(0).locator('i').getAttribute('class'),'on');
  await click('Выдать автомобиль');await phase('Заказ выдан');assert.ok((await page.locator('.status').textContent()).includes(xp+' XP'));
  report(name+': supply, coil and contact evidence, both lamps retested');
 }
 await snap('11-relay-campaign');

 const trimCapturePids=async()=>{for(const pid of ['stft','ltft','upstream','request']){await page.getByTestId('trim-pid-'+pid).click();await page.getByTestId('trim-capture').click();}};
 const trimObserve=async(after,supplyFault)=>{
  await chooseMode('V');
  for(const mode of ['idle','load']){
   await page.getByTestId('trim-mode-'+mode).click();
   if(after){assert.ok((await page.getByTestId('trim-pid-ltft').textContent()).includes('%'));await page.getByTestId('trim-adapt').click();}
   await trimCapturePids();await click('Записать независимый отчёт подачи');
   const bad=!after&&supplyFault&&mode==='load';
   for(const [red,black,value] of [['trimSource','trimGround','12.40'],['trimFeed','trimGround',bad?'9.80':'12.40'],['trimSource','trimFeed',bad?'2.60':'0.00']]){
    await page.getByTestId('trim-node-'+red).click();await page.getByTestId('trim-node-'+black).click();assert.ok((await page.getByTestId('meter-reading').textContent()).includes(value));
    await page.getByTestId('measure').click();await click('Снять щупы');
   }
  }
 };
 const traceIntake=async(expectLeak=false,shot=false)=>{
  await page.getByTestId('tracer-station').scrollIntoViewIfNeeded();
  assert.ok(await page.getByTestId('tracer-record').isDisabled());
  await page.getByTestId('tracer-power').click();assert.ok((await page.getByTestId('tracer-message').textContent()).includes('Нужны'));
  await page.getByTestId('tracer-tool-hose').click();await page.getByTestId('tracer-target-wrong').click();assert.ok((await page.getByTestId('tracer-message').textContent()).includes('только'));
  await page.getByTestId('tracer-target-port').click();await page.getByTestId('tracer-target-cap').click();await page.getByTestId('tracer-power').click();
  for(const zone of ['joint','vacuum','filter']){
   await page.getByTestId('tracer-target-'+zone).click();assert.ok(!(await page.getByTestId('tracer-record').isDisabled()));
   assert.equal(await page.getByTestId('tracer-plume').count(),expectLeak&&zone==='joint'?1:0);
   if(shot&&zone==='joint'){await page.getByTestId('tracer-station').scrollIntoViewIfNeeded();await snap('86-tracer-plume');}
   await page.getByTestId('tracer-record').click();
  }
  await page.getByTestId('tracer-power').click();assert.ok(await page.getByTestId('tracer-record').isDisabled());
 };
 for(const [answer,wrong,repair,xp,supplyFault] of [
  ['Неучтённый воздух во впуске','Подтверждена потеря подачи под нагрузкой','Восстановить подтверждённый участок впуска','1000',false],
  ['Подтверждена потеря подачи под нагрузкой','Неучтённый воздух во впуске','Восстановить доказанную питающую ветвь','1100',true]]){
  await nextLegacy();await click('Принять первый заказ');await phase('Диагностика');
  await page.getByTestId('trim-capture').click();assert.ok((await page.getByTestId('message').textContent()).includes('активный'));
  await page.getByTestId('scanner-dlc').click();await click('Запустить двигатель');await page.getByTestId('scanner-block-engine').click();await page.getByTestId('trim-bank-B2').click();assert.ok((await page.getByTestId('trim-loop').textContent()).includes('не поддерживается'));await page.getByTestId('trim-capture').click();assert.ok((await page.getByTestId('message').textContent()).includes('банк'));
  await page.getByTestId('trim-bank-B1').click();await page.getByTestId('trim-mode-warmup').click();assert.ok((await page.getByTestId('trim-loop').textContent()).includes('OPEN LOOP'));await page.getByTestId('trim-capture').click();assert.ok((await page.getByTestId('message').textContent()).includes('замкнутого контура'));
  await trimObserve(false,supplyFault);
  await click(answer);await phase('Диагностика');assert.ok((await page.getByTestId('mixture-checklist').textContent()).includes('6/9'));const missing=await page.getByTestId('order-feedback').textContent();assert.ok(missing.includes('Трассер: впускной стык')&&missing.includes('двигатель остановлен, питание отключено'));
  await click('Записать независимый отчёт подачи');assert.ok((await page.getByTestId('mixture-checklist').textContent()).includes('6/9'));
  if(!supplyFault){trimMobileSave=await page.evaluate(()=>localStorage.getItem('contact-save-v1'));await fixtureCollector.capture('mobile-trim',page,{priorRaw:trimMobileSave});await snap('81-trim-before');await page.reload({waitUntil:'networkidle'});await openPanel(page);await phase('Диагностика');assert.ok((await page.getByTestId('mixture-checklist').textContent()).includes('6/9'));}
  await page.getByTestId('tracer-power').click();assert.ok((await page.getByTestId('tracer-message').textContent()).includes('Останови двигатель'));assert.ok(await page.getByTestId('tracer-record').isDisabled());await click('Остановить двигатель');await click('Отключить питание цепи');await traceIntake(!supplyFault,!supplyFault);
  await click(wrong);await phase('Диагностика');assert.ok((await page.getByTestId('order-feedback').textContent()).includes('выбранная гипотеза не подтверждается'));assert.ok((await page.getByTestId('mixture-checklist').textContent()).includes('9/9'));
  await click(answer);await phase('Согласованный ремонт');await click(repair);await phase('Контроль результата');assert.ok((await page.getByTestId('mixture-checklist').textContent()).includes('0/9'));
  await traceIntake(false);
  await click('Выдать автомобиль');await phase('Контроль результата');assert.ok((await page.getByTestId('order-feedback').textContent()).includes('STFT/LTFT'));if(!supplyFault)await snap('59-mixture-retest-missing');
  await click('Подключить питание цепи');await click('Запустить двигатель');await page.getByTestId('scanner-block-engine').click();await trimObserve(true,supplyFault);
  await click('Выдать автомобиль');await phase('Заказ выдан');assert.ok((await page.locator('.status').textContent()).includes(xp+' XP'));
  report(answer+': supported B1/closed-loop PIDs, real probe pairs, independent flow and leak evidence, retained adaptation and full before/after');
 }
 report('Mixture checklist: duplicate observation does not advance count, B2/open loop unavailable; wrong hypothesis rejected and old case IDs retained');
 report('Smoke tracer scene: unsafe start, wrong connector and absent setup refused; fit virtual hose/plug, inspect actual plume vs no leak, record and repeat after repair');
 await snap('22-mixture-orders');

 const mechanicalFixture=async()=>{
  await click('Остановить двигатель');await click('Снять щупы осциллографа');await click('Отключить питание цепи');
  await page.getByTestId('mechanical-profile-matched').click();
  for(const [i,peak] of [3,4,5,3].entries()){
   const graph=page.getByTestId('mechanical-trace-'+(i+1));await graph.scrollIntoViewIfNeeded();
   const b=await graph.boundingBox();await graph.click({position:{x:(30+peak*30)/300*b.width,y:b.height*.48}});
  }
  await page.getByTestId('mechanical-record').click();assert.ok((await page.getByTestId('mechanical-control-value').textContent()).includes('Записанный индекс'));
 };
 const motorFixture=async()=>{
  const record=page.getByTestId('motor-record');assert.ok(await record.isDisabled());
  await page.getByTestId('motor-capture').click();await page.getByTestId('motor-port-marker').click();await page.getByTestId('motor-port-contribution').click();
  await page.getByTestId('motor-mode-pressure').click();await page.getByTestId('motor-capture').click();assert.ok(await record.isDisabled());
  await page.getByTestId('motor-mode-relative').click();await page.getByTestId('motor-capture').click();assert.ok(!(await record.isDisabled()));await record.click();
 };
 for(const [answer,wrong,repair,xp] of [['Непостоянный контакт сигнальной цепи','Подтверждено отклонение цилиндра, нужна механическая часть','Восстановить сигнальный контакт','1200'],['Подтверждено отклонение цилиндра, нужна механическая часть','Непостоянный контакт сигнальной цепи','Передать механику и принять результат','1300']]){
  await nextLegacy();await click('Принять первый заказ');await phase('Диагностика');await click('Запустить двигатель');
  await click('A + B');await click('Записать два канала осциллографа');assert.ok((await page.getByTestId('message').textContent()).includes('два канала'));await click('Только A');
  await click('Записать два канала осциллографа');assert.ok((await page.getByTestId('message').textContent()).includes('Подключи два канала'));
  assert.ok((await page.getByTestId('scope-capture-status').textContent()).includes('опору к массе'));assert.equal(await page.getByTestId('scope-trace-A').count(),0);
  if(xp==='1200'){scopeMobileSave=await page.evaluate(()=>localStorage.getItem('contact-save-v1'));await fixtureCollector.capture('mobile-scope',page,{priorRaw:scopeMobileSave});await page.getByTestId('scope-instrument').scrollIntoViewIfNeeded();await snap('78-scope-disconnected');}
  for(const node of ['scopeSource','scopeReceived','scopeGround'])await page.getByTestId('scope-node-'+node).click();
  assert.ok((await page.getByTestId('scope-capture-status').textContent()).includes('можно записывать'));
  assert.equal(await page.getByTestId('scope-trace-A').count(),1);assert.equal(await page.getByTestId('scope-trace-B').count(),1);
  if(xp==='1200'){
   const original=await page.getByTestId('scope-trace-A').getAttribute('d');
   await page.getByTestId('scope-voltage').selectOption('2');assert.notEqual(await page.getByTestId('scope-trace-A').getAttribute('d'),original);
   await page.getByTestId('scope-trigger').click();assert.ok((await page.getByTestId('scope-trigger-state').textContent()).includes('Синхронизировано'));
   await page.getByTestId('scope-time').selectOption('0.5');await click('Записать два канала осциллографа');assert.ok((await page.getByTestId('message').textContent()).includes('2–5 мс'));
   await page.getByTestId('scope-time').selectOption('2');await page.getByTestId('scope-voltage').selectOption('1');
   await page.getByTestId('scope-instrument').scrollIntoViewIfNeeded();await snap('79-scope-connected');report('Oscilloscope instrument: visible connection status, correct traces, actual voltage scale and trigger, invalid sweep rejected');
  }
  await click('Записать два канала осциллографа');await motorFixture();await click(answer);await phase('Диагностика');assert.ok((await page.getByTestId('signal-checklist').textContent()).includes('2/3'));assert.ok((await page.getByTestId('order-feedback').textContent()).includes('Независимый механический контроль'));
  await mechanicalFixture();await click(wrong);await phase('Диагностика');await click(answer);await phase('Согласованный ремонт');
  await click(repair);await phase('Контроль результата');
  await click('Подключить питание цепи');await click('Запустить двигатель');for(const node of ['scopeSource','scopeReceived','scopeGround'])await page.getByTestId('scope-node-'+node).click();await click('Записать два канала осциллографа');await motorFixture();await click('Выдать автомобиль');await phase('Контроль результата');assert.ok((await page.getByTestId('order-feedback').textContent()).includes('Независимый механический контроль'));await mechanicalFixture();
  await click('Подключить питание цепи');await click('Запустить двигатель');await click('Выдать автомобиль');await phase('Заказ выдан');assert.ok((await page.locator('.status').textContent()).includes(xp+' XP'));
  report(answer+': scope, motor tester and independent confirmation before/after');
 }
 report('Signal checklist: missing independent check after scope and contribution is named both before diagnosis and after repair');
 await snap('23-signal-orders');
 for(const [answer,wrong,repair,xp] of [['Паразитная нагрузка при спящей сети','Аудиомодуль не засыпает','Устранить паразитную нагрузку','1400'],['Аудиомодуль не засыпает','Паразитная нагрузка при спящей сети','Восстановить штатное засыпание','1500']]){
  await nextLegacy();await click('Принять первый заказ');await phase('Диагностика');
  await sampleClamp('batteryCable');await click(answer);await phase('Диагностика');assert.ok((await page.getByTestId('order-feedback').textContent()).includes('Общий ток после ожидания'));assert.ok((await page.getByTestId('order-feedback').textContent()).includes('20 минут'));
  await click('Подождать 20 минут');await sampleClamp('batteryCable');await click('Сканер · записать статус сна');
  for(const branch of ['Body','Audio','Comfort'])await sampleVoltage('mV','sleep'+branch+'In','sleep'+branch+'Out');
  await click(wrong);await phase('Диагностика');await click(answer);await phase('Согласованный ремонт');await click('Отключить питание цепи');await click(repair);await phase('Контроль результата');
  await click('Подключить питание цепи');await click('Подождать 20 минут');await sampleClamp('batteryCable');await click('Сканер · записать статус сна');
  for(const branch of ['Body','Audio','Comfort'])await sampleVoltage('mV','sleep'+branch+'In','sleep'+branch+'Out');
  await click('Пробудить сеть');await click('Выдать автомобиль');await phase('Контроль результата');assert.ok((await page.getByTestId('order-feedback').textContent()).includes('Подожди 20 минут'));await click('Подождать 20 минут');
  await click('Выдать автомобиль');await phase('Заказ выдан');assert.ok((await page.locator('.status').textContent()).includes(xp+' XP'));
  report(answer+': active vs sleep, current and fuse voltage proof and retest');
 }
 report('Sleep retest accepts existing valid records after required wait; wake blocks issue with explicit timing rather than a headlamp prompt');
 await snap('30-sleep-orders');
 const chargeObserve=async()=>{await click('Двигатель остановлен');await sampleVoltage('V','batteryPlus','batteryMinus');await click('Холостой ход');await sampleVoltage('V','batteryPlus','batteryMinus');await click('Работа под нагрузкой');await sampleVoltage('V','batteryPlus','batteryMinus');await sampleVoltage('V','generatorPlus','generatorCase');await sampleVoltage('AC','generatorPlus','generatorCase');};
 for(const [answer,wrong,repair,xp] of [['Низкое DC при нормальных пульсациях','Избыточная переменная составляющая','Восстановить работу регулятора','1600'],['Избыточная переменная составляющая','Низкое DC при нормальных пульсациях','Восстановить выпрямитель','1700']]){
  await nextLegacy();await click('Принять первый заказ');await phase('Диагностика');
  assert.ok((await page.getByTestId('charge-checklist').textContent()).includes('0/5'));
  assert.equal(await button('Записать DC на АКБ').count(),0);
  if(xp==='1600'){
   await page.reload({waitUntil:'networkidle'});await openPanel(page);await phase('Диагностика');await takeMeter();
   await aimAt(-.26,1.35,.67);await page.getByTestId('workshop-canvas').click();
   assert.ok((await page.locator('.meter-probes .red').textContent()).includes('Генератор B+'));
   await page.getByTestId('point-generatorCase').click();assert.ok((await page.getByTestId('meter-reading').textContent()).includes('12.40'));
   await snap('57-generator-real-probes');await click('Снять щупы');
   report('Generator B+ selected by physical 3D probe; voltage appears only after second point');
  }
  await chargeObserve();
  assert.ok((await page.getByTestId('charge-checklist').textContent()).includes('5/5'));
  await click(wrong);await phase('Диагностика');assert.ok((await page.getByTestId('charge-feedback').textContent()).includes(xp==='1600'?'0,12 В':'0,75 В'));await click(answer);await phase('Согласованный ремонт');
  await click('Двигатель остановлен');await click('Отключить питание цепи');await click(repair);await phase('Контроль результата');await click('Подключить питание цепи');
  // Reproduce screenshot: three measurements at idle and load, no battery resting reading after repair.
  for(const mode of ['Холостой ход','Работа под нагрузкой']){await click(mode);await sampleVoltage('V','batteryPlus','batteryMinus');await sampleVoltage('V','generatorPlus','generatorCase');await sampleVoltage('AC','generatorPlus','generatorCase');}
  assert.ok((await page.getByTestId('charge-checklist').textContent()).includes('4/5'));await click('Выдать автомобиль');await phase('Контроль результата');
  assert.ok((await page.getByTestId('message').textContent()).includes('АКБ DC · Двигатель остановлен'));
  if(xp==='1600')await snap('54-charge-missing-rest');
  await click('Двигатель остановлен');await sampleVoltage('V','batteryPlus','batteryMinus');
  assert.ok((await page.getByTestId('charge-checklist').textContent()).includes('5/5'));await click('Выдать автомобиль');await phase('Заказ выдан');assert.ok((await page.locator('.status').textContent()).includes(xp+' XP'));
  report(answer+': DC and ripple proof, exact missing resting battery record and safe completion without redundant restart');
 }
 await snap('31-charge-orders');
 const bodyObserve=async()=>{for(const pos of ['A','B']){await click('Положение двери '+pos);await sampleVoltage('V','doorMotorPlus','doorMotorMinus');await sampleClamp('motorWire');await click('Записать движение');}};
 for(const [answer,wrong,repair,xp] of [['Потеря питания в жгуте двери','Подтверждённое механическое препятствие','Восстановить соединение жгута','1800'],['Подтверждённое механическое препятствие','Потеря питания в жгуте двери','Устранить механическое препятствие','1900']]){
  await nextLegacy();await click('Принять первый заказ');await phase('Диагностика');
  assert.ok((await page.getByTestId('body-checklist').textContent()).includes('0/7'));
  assert.equal(await button('Независимый контроль направляющей').isDisabled(),true);
  await click('Подать команду приводу');await bodyObserve();
  const door=page.getByTestId('door-motion');await door.scrollIntoViewIfNeeded();const db=await door.boundingBox();await page.mouse.move(db.x+db.width*.8,db.y+db.height*.7);await page.mouse.down();await page.mouse.move(db.x+db.width*.25,db.y+db.height*.7,{steps:5});await page.mouse.up();
  assert.equal(await page.getByLabel('Открытие двери').inputValue(),'0');await sampleVoltage('V','doorMotorPlus','doorMotorMinus');if(xp==='1800'){await sampleClamp('motorWire');await click('Записать движение');}assert.ok((await page.getByTestId('door-trace').textContent()).includes('3/3'));
  assert.ok((await page.getByTestId('body-checklist').textContent()).includes('6/7'));
  assert.ok((await page.locator('details.journal summary').textContent()).includes('6 уникальных'));
  await click(wrong);await phase('Диагностика');
  const explanation=await page.getByTestId('body-feedback').textContent();
  assert.ok(explanation.includes(xp==='1800'?'0 В и 0 А':'12,4 В, повышенный ток 10 А'));
  assert.ok(explanation.includes('Независимый контроль направляющей'));
  assert.ok(!explanation.includes('Измерь падение под нагрузкой'));
  if(xp==='1800')await snap('49-body-missing-evidence');
  await click(answer);await phase('Диагностика');assert.ok((await page.getByTestId('body-feedback').textContent()).includes('направляющей'));
  await click('Остановить привод');await click('Отключить питание цепи');
  assert.equal(await button('Записать напряжение привода').count(),0);assert.equal(await page.getByTestId('measure').isDisabled(),true);
  assert.equal(await button('Независимый контроль направляющей').isDisabled(),false);
  await click('Независимый контроль направляющей');
  assert.ok((await page.getByTestId('body-checklist').textContent()).includes('7/7'));
  await click(wrong);await phase('Диагностика');await click(answer);await phase('Согласованный ремонт');
  if(xp==='1800'){
   const c=id=>page.getByTestId('connector-'+id).click(),stage=page.getByTestId('connector-stage');
   await click(repair);await phase('Согласованный ремонт');await c('unplug');await c('confirm-1');assert.ok((await page.getByTestId('message').textContent()).includes('четыре'));
   const testContacts=async()=>{const slider=page.getByTestId('connector-bend');for(const pos of ['A','B']){await slider.press(pos==='A'?'Home':'End');assert.equal(await slider.inputValue(),pos==='A'?'0':'1');for(const pin of ['1','2']){await c(pin+'-front');await c(pin+'-rear');}}};
   await testContacts();assert.equal(await page.getByTestId('connector-read-0-1-B').textContent(),'OL');assert.equal(await page.getByTestId('connector-read-0-2-B').textContent(),'Замкнута');
   await c('confirm-2');assert.ok((await stage.textContent()).includes('выбери контакт'));await c('confirm-1');await c('lock');await c('tool-pick');await c('1-front');assert.ok((await stage.textContent()).includes('экстрактор'));await c('tool-extractor');await c('2-front');await c('1-front');
   await c('part-B');assert.ok((await page.getByTestId('message').textContent()).includes('не соответствует'));await c('part-A');
   connectorMobileSave=await page.evaluate(()=>localStorage.getItem('contact-save-v1'));await fixtureCollector.capture('mobile-x2',page,{priorRaw:connectorMobileSave});await page.getByTestId('connector-repair').scrollIntoViewIfNeeded();await snap('69-connector-extracted');
   await page.reload({waitUntil:'networkidle'});await openPanel(page);await page.getByTestId('connector-repair').waitFor();assert.equal(await page.getByTestId('connector-part-A').getAttribute('aria-pressed'),'true');
   await c('tool-stripper');await c('wire');await c('tool-pliers');await c('wire');assert.ok((await page.getByTestId('message').textContent()).includes('Пассатижи'));await c('tool-crimper');await c('wire');await c('tool-inspect');await c('wire');await c('1-front');await c('pull');
   await c('lock');assert.ok((await page.getByTestId('message').textContent()).includes('четыре'));await c('tool-tester');await testContacts();assert.equal(await page.getByTestId('connector-read-1-1-B').textContent(),'Замкнута');
   await click('Подключить питание цепи');assert.ok((await page.getByTestId('message').textContent()).includes('X2 разъединён'));
   await c('lock');await c('unplug');await page.getByTestId('connector-stage').scrollIntoViewIfNeeded();await snap('70-connector-controlled');
   report('Door X2 on actual campaign: wrong contact/tool/part rejected, four isolated readings before and after, lock/retention, reload, reconnect gate');
  }else assert.equal(await page.getByTestId('connector-repair').count(),0);
  await click(xp==='1800'?'Подтвердить ремонт X2':repair);await phase('Контроль результата');
  await click('Подключить питание цепи');await click('Подать команду приводу');await bodyObserve();await click('Положение двери A');await sampleVoltage('V','doorMotorPlus','doorMotorMinus');await click('Выдать автомобиль');await phase('Контроль результата');
  assert.ok((await page.getByTestId('message').textContent()).includes('направляющей'));
  await click('Остановить привод');await click('Отключить питание цепи');await click('Независимый контроль направляющей');
  assert.ok((await page.getByTestId('body-checklist').textContent()).includes('7/7'));
  if(xp==='1800')await snap('50-body-retest-complete');
  await click('Выдать автомобиль');await phase('Заказ выдан');assert.ok((await page.locator('.status').textContent()).includes(xp+' XP'));
  report('Window '+xp+': exact missing guide notification, distinct observations, rejected contrary diagnosis and safe final control');
  report(answer+': two door positions, voltage/current/motion and independent mechanical proof');
  if(xp==='1900')await fixtureCollector.capture('career-19',page);
 }
 await snap('32-body-orders');
 const sensorNodes=['sensorRefSource','sensorRefA','sensorRefB','sensorGndA','sensorGndB','sensorASignal','sensorAInput','sensorBSignal','sensorBInput'];
 const sensorObserve=async(pos)=>{await click('Положение датчиков '+pos);await click('Записать Сканер: входы A/B');await chooseMode('V');for(const point of sensorNodes){await page.getByTestId('point-'+point).click();await page.getByTestId('point-batteryMinus').click();await page.getByTestId('measure').click();}await click('Снять щупы');};
 for(const [answer,wrong,repair,xp] of [['Локальная потеря сигнала A в соединении','Потеря общей опоры после источника','Восстановить сигнальный контакт','2000'],['Потеря общей опоры после источника','Локальная потеря сигнала A в соединении','Восстановить общую опору','2100']]){
  await nextLegacy();await click('Принять первый заказ');await phase('Диагностика');
  await click('Записать Сканер: входы A/B');assert.ok((await page.getByTestId('message').textContent()).includes('Включи'));
  await click('Причина пока не доказана');assert.ok((await page.getByTestId('message').textContent()).includes('штрафа нет'));
  await click('Схема текущего заказа');assert.ok(await page.getByRole('group',{name:'Общая опора и две независимые сигнальные ветви'}).isVisible());await click('Вернуться к заказу');
  await click('Включить датчики');await click('Записать Сканер: входы A/B');await click(answer);await phase('Диагностика');
  await sensorObserve('A');await click(answer);await phase('Диагностика');assert.ok((await page.getByTestId('sensor-checklist').textContent()).includes('5/10'));assert.ok((await page.getByTestId('order-feedback').textContent()).includes('Положение B'));assert.equal(await page.getByTestId('evidence-A-reference').getAttribute('data-recorded'),'true');assert.equal(await page.getByTestId('evidence-B-reference').getAttribute('data-recorded'),'false');
  await sensorObserve('B');await click(wrong);await phase('Диагностика');await snap(xp==='2000'?'36-sensor-local':'37-sensor-reference');
  await click(answer);await phase('Согласованный ремонт');await click(repair);await phase('Согласованный ремонт');await click('Остановить датчики');await click('Отключить питание цепи');await click(repair);await phase('Контроль результата');
  await click('Подключить питание цепи');await click('Включить датчики');await sensorObserve('A');await click('Выдать автомобиль');await phase('Контроль результата');assert.ok((await page.getByTestId('sensor-checklist').textContent()).includes('5/10'));const partial=await page.getByTestId('order-feedback').textContent();assert.ok(partial.includes('после ремонта')&&partial.includes('Положение B')&&partial.includes('Опора A'));if(xp==='2000')await snap('60-sensor-retest-missing');
  await sensorObserve('B');await click('Выдать автомобиль');await phase('Заказ выдан');assert.ok((await page.locator('.status').textContent()).includes(xp+' XP'));
  report(answer+': scanner and both branch values in two modes, defer, safe repair and independent retest');
  if(xp==='2000')await fixtureCollector.capture('career-20',page);
 }
 report('Analog sensor checklist shows both positions independently, exact missing groups and probes after repair');
 await snap('38-sensor-orders');
 const thermal=async(temp)=>{const t=page.getByTestId('ntc-thermal');await t.scrollIntoViewIfNeeded();const box=await t.boundingBox();await page.mouse.move(box.x+box.width*(temp===20?.85:.15),box.y+box.height*.54);await page.mouse.down();await page.mouse.move(box.x+box.width*(temp===20?.15:.85),box.y+box.height*.54,{steps:4});await page.mouse.up();};
 const ntcPowered=async(values)=>{await chooseMode('V');for(const [temp,signal,ret] of values){await thermal(temp);await page.getByTestId('ntc-thermometer').click();await page.getByTestId('ntc-scan').click();for(const [p,value] of [['ntcSupply','5.00'],['ntcInput',signal],['ntcReturn',ret]]){await page.getByTestId('ntc-node-'+p).click();await page.getByTestId('ntc-node-ntcGround').click();assert.ok((await page.getByTestId('meter-reading').textContent()).includes(value));await page.getByTestId('measure').click();}await click('Снять щупы');}};
 const ntcResistance=async(values)=>{await chooseMode('ohm');for(const [temp,value] of values){await thermal(temp);await page.getByTestId('ntc-node-ntcPin1').click();await page.getByTestId('ntc-node-ntcPin2').click();assert.ok((await page.getByTestId('meter-reading').textContent()).includes(value));await page.getByTestId('measure').click();}await click('Снять щупы');};
 for(const [answer,wrong,repair,xp,before,ohms] of [
  ['Смещена характеристика NTC','Потери в обратной цепи ECT','Заменить NTC на деталь по паспорту','2200',[[20,'3.33','0.00'],[80,'1.05','0.00']],[[20,'4980.00'],[80,'660.00']]],
  ['Потери в обратной цепи ECT','Смещена характеристика NTC','Восстановить обратную цепь ECT','2300',[[20,'2.92','0.84'],[80,'1.74','1.31']],[[20,'2490.00'],[80,'330.00']]]]){
  await nextLegacy();await click('Принять первый заказ');await phase('Диагностика');
  await click('Схема текущего заказа');assert.ok(await page.getByRole('img',{name:'Схема датчика температуры ECT: точки измерения'}).isVisible());await click('Вернуться к заказу');await openNtcInspection(page);
  await page.getByTestId('ntc-scan').click();assert.ok((await page.getByTestId('message').textContent()).includes('сканера'));
  await click('Включить цепь ECT');assert.ok((await page.getByTestId('ntc-world-status').textContent()).includes('ВКЛЮЧЕНА'));assert.equal(await page.getByLabel('Состояние фар').count(),0);await chooseMode('ohm');await page.getByTestId('ntc-node-ntcPin1').click();await page.getByTestId('ntc-node-ntcPin2').click();assert.ok(await page.getByTestId('measure').isDisabled());await click('Снять щупы');
  await page.getByTestId('ntc-unplug').click();assert.ok((await page.getByTestId('message').textContent()).toLowerCase().includes('отключи питание'));
  await ntcPowered(before);assert.ok((await page.getByTestId('ntc-checklist').textContent()).includes('10/12'));await closeNtcInspection(page);await openPanel(page);await click(answer);await phase('Диагностика');assert.ok((await page.getByTestId('order-feedback').textContent()).includes('Сопротивление'));await openNtcInspection(page);
  await click('Выключить цепь ECT');await click('Отключить питание цепи');await page.getByTestId('ntc-unplug').click();await click('Подключить питание цепи');assert.ok((await page.getByTestId('message').textContent()).includes('Соедини')||(await page.getByTestId('message').textContent()).includes('соедини'));
  await ntcResistance(ohms);assert.ok((await page.getByTestId('ntc-checklist').textContent()).includes('12/12'));await closeNtcInspection(page);await openPanel(page);await click(wrong);await phase('Диагностика');
  if(xp==='2200'){ntcMobileSave=await page.evaluate(()=>localStorage.getItem('contact-save-v1'));await fixtureCollector.capture('mobile-ntc',page,{priorRaw:ntcMobileSave});await snap('72-ntc-proof');await page.reload({waitUntil:'networkidle'});await openPanel(page);await phase('Диагностика');assert.ok((await page.getByTestId('ntc-checklist').textContent()).includes('12/12'));}
  await click(answer);await phase('Согласованный ремонт');await click(repair);await phase('Контроль результата');await openNtcInspection(page);
  await ntcResistance([[20,'2490.00'],[80,'330.00']]);await closeNtcInspection(page);await openPanel(page);await click('Выдать автомобиль');await phase('Контроль результата');await openNtcInspection(page);
  await page.getByTestId('ntc-unplug').click();await click('Подключить питание цепи');await click('Включить цепь ECT');await ntcPowered([[20,'2.50','0.00'],[80,'0.59','0.00']]);await snap(xp==='2200'?'73-ntc-bias-retest':'74-ntc-return-retest');await closeNtcInspection(page);await openPanel(page);
  await click('Выдать автомобиль');await phase('Заказ выдан');assert.ok((await page.locator('.status').textContent()).includes(xp+' XP'));report(answer+': two actual temperature states, independent thermometer/scan, direct voltage and isolated resistance, distinct proof and retest');
 }

 const timingCursor=async(kind,ms)=>{await page.getByTestId('timing-cursor-'+kind).click();const graph=page.getByTestId('scope-display');await graph.scrollIntoViewIfNeeded();const pt=await graph.evaluate((el,t)=>{const p=el.createSVGPoint();p.x=32+t/20*280;p.y=58;const q=p.matrixTransform(el.getScreenCTM());return {x:q.x,y:q.y};},ms);await page.mouse.click(pt.x,pt.y);};
 const timingObserve=async(after,referenceFault)=>{
  for(const mode of ['idle','load']){
   await page.getByTestId('timing-mode-'+mode).click();await click('Подключить питание модели');await click('Включить просмотр архива');
   await click('Записать целевой угол');await click('Записать температуру ЭБУ');await click('Записать отдельный термометр');await click('Записать CKP/CMP и эталон');
   for(const node of ['scopeSource','scopeReceived','scopeGround'])await page.getByTestId('scope-node-'+node).click();
   await click('Записать измеренный угол');assert.ok((await page.getByTestId('message').textContent()).includes('Курсоры'));
   const spark=mode==='idle'?(referenceFault&&!after?9:8):referenceFault&&!after?9.5:(!after?9:8.45);
   await timingCursor('spark',spark);await timingCursor('tdc',10);
   assert.ok((await page.getByTestId('scope-capture-status').textContent()).includes('можно записывать'));
   await click('Записать измеренный угол');assert.ok((await page.getByTestId('message').textContent()).includes('Записано'));
   if(!after&&mode==='load'&&!referenceFault){timingMobileSave=await page.evaluate(()=>localStorage.getItem('contact-save-v1'));await fixtureCollector.capture('mobile-timing',page,{priorRaw:timingMobileSave});await snap('82-timing-cursors');}
   await click('Остановить просмотр архива');await click('Снять щупы осциллографа');await click('Отключить питание модели');await click('Принять независимый отчёт входа');
  }
 };
 for(const [answer,wrong,repair,xp,referenceFault] of [
 ['Команда реализуется, но искажён вход ограничения','Искра не совпадает с целью: нарушение угловой опоры','Принять восстановление доказанного входа','2400',false],
 ['Искра не совпадает с целью: нарушение угловой опоры','Команда реализуется, но искажён вход ограничения','Принять документированное восстановление опоры','2500',true]]){
  await nextLegacy();await click('Принять первый заказ');await phase('Диагностика');await click(answer);await phase('Диагностика');
  await click('Отключить питание модели');await timingObserve(false,referenceFault);
  assert.ok((await page.getByTestId('timing-checklist').textContent()).includes('12/12'));await click(wrong);await phase('Диагностика');
  await click(answer);await phase('Согласованный ремонт');await click(repair);await phase('Контроль результата');await click('Выдать автомобиль');await phase('Контроль результата');
  await timingObserve(true,referenceFault);await click('Подключить питание модели');await click('Включить просмотр архива');await click('Выдать автомобиль');await phase('Заказ выдан');assert.ok((await page.locator('.status').textContent()).includes(xp+' XP'));
  report(answer+': real scope cursor event, known compression TDC, signed timing and independent corroboration A/B, safe documented repair and retest');
 }
 await page.getByTestId('campaign-end').waitFor();assert.equal(await button('Следующий заказ').count(),0);
 await click('КПК');assert.ok((await page.locator('.progress-book').textContent()).includes('25/25 заказов'));
 assert.equal(await page.locator('.archive-order').count(),25);await page.locator('.archive-order button').first().click();
 assert.ok((await page.locator('.archive-order').first().textContent()).includes('3.20 В'));
 assert.ok((await page.locator('.archive-order').first().textContent()).includes('12.40 В'));
 await page.locator('.archive-order button').nth(20).click();assert.ok((await page.locator('.archive-order').nth(20).textContent()).includes('Опора: источник / A / B'));await page.locator('.archive-order button').nth(22).click();assert.ok((await page.locator('.archive-order').nth(22).textContent()).includes('Сопротивление снятого с цепи NTC'));await page.locator('.archive-order button').last().click();assert.ok((await page.locator('.archive-order').last().textContent()).includes('CKP/CMP'));await snap('15-progress-book');await page.reload({waitUntil:'networkidle'});await openPanel(page);await click('КПК');assert.equal(await page.locator('.archive-order').count(),25);
 report('RPG skills, actual completed measurement archives and persistence');
 await fixtureCollector.capture('career-25',page);
 const campaignCash=(await page.locator('.cash').textContent()).replace(/\D/g,'');
 await click('Заказ 1 · Правая фара светит тускло');await phase('Знакомство');await click('Принять первый заказ');await click('Включить фары');await click('Взять мультиметр');await measure('lampMinus','batteryMinus','3.20');await click('Плохая масса');
 await click('Выключить фары');await click('Снять щупы');await click('Отключить питание цепи');await groundRepairWorld();await contactPlay();await closeGroundPopup();await groundRepairWorld();await click('Подключить питание цепи');await click('Включить фары');await measure('lampPlus','lampMinus','12.40');await click('Выдать автомобиль');
 await phase('Заказ выдан');assert.equal((await page.locator('.cash').textContent()).replace(/\D/g,''),campaignCash);assert.ok((await page.locator('.status').textContent()).includes('2500 XP'));
 await click('Вернуться к основной смене');await click('КПК');assert.equal(await page.locator('.archive-order').count(),25);await snap('16-practice');
 report('Replay training without overwriting completed campaign, XP or funds');await click('Заказ');
 await click('Стенд');await click('Потери');assert.ok(/УЧЕБНЫЙ СТЕНД/u.test(await page.locator('.console').innerText()));report('Career orders use diegetic labels while independent training bench remains explicit');
 assert.ok(await page.getByTestId('lab-record').isDisabled());
 await labProbe('V','output','gnd','12.00',true);
 await click('Подключить нагрузку');
 await labProbe('V','source','output','6.00',true);
 await labProbe('V','output','source','-6.00');
 await labClamp('branch','1.00');await labClamp('pair','0.00');
 await click('Обрыв');await labClamp('branch','0.00');
 await snap('05-bench');
 report('Independent voltage stand: actual SVG terminals, signed polarity, mode and two leads required, clamp one vs both conductors');
 await click('Защита F2');await click('Восстановить F2 · 5 А');await click('Включить питание стенда');
 assert.equal(await page.getByTestId('fuse-trips').textContent(),'1');assert.equal(await page.getByTestId('fuse-state').textContent(),'ОТКРЫТ');
 await click('Исследовать ветвь без питания');assert.ok((await page.getByTestId('protection-message').textContent()).includes('не измеряется'));
 await page.getByTestId('lab-mode-ohm').click();await page.getByTestId('lab-point-load').click();await page.getByTestId('lab-point-gnd').click();assert.ok(await page.getByTestId('lab-record').isDisabled());assert.ok((await page.getByTestId('lab-meter-hint').textContent()).includes('не измеряется'));
 await click('Отключить питание стенда');await click('Исследовать ветвь без питания');await click('Устранить учебный дефект');assert.ok((await page.getByTestId('protection-message').textContent()).includes('измерь сопротивление'));
 await labProbe('ohm','load','gnd','0.20');await click('Устранить учебный дефект');
 await labProbe('ohm','load','gnd','6.00');await click('Восстановить F2 · 5 А');await click('Включить питание стенда');
 await click('Записать контроль защиты');assert.ok((await page.getByTestId('protection-message').textContent()).includes('Не записано'));
 await labProbe('V','source','gnd','12.00');await labClamp('pair','0.00');
 await click('Записать контроль защиты');assert.ok((await page.getByTestId('protection-message').textContent()).includes('напряжение на нагрузке'));
 await labProbe('V','load','gnd','12.00');await labClamp('branch','2.00');
 await click('Записать контроль защиты');await click('Завершить упражнение');
 assert.ok((await page.getByTestId('protection-message').textContent()).includes('✓'));await snap('12-protection-bench');
 report('Protection stand: repeated fuse trip, isolate, manually prove branch resistance, reject source voltage and paired conductors as evidence, fix and verify without larger fuse');
 await click('Лаборатория');await click('Запись 2');await click('Записать осциллограмму');await click('Выпадает импульс');assert.ok((await page.getByTestId('scope-message').textContent()).includes('✓'));await snap('17-scope');
 await click('Запись 3');await click('Каналы A + B');await click('Записать осциллограмму');await click('Необычный сдвиг двух каналов');assert.ok((await page.getByTestId('scope-message').textContent()).includes('✓'));
 await click('Мотортестер');await click('Записать вклад цилиндров');await click('Отклонение: цилиндр 3');assert.ok((await page.getByTestId('motor-message').textContent()).includes('✓'));await snap('18-motor');
 await click('Дымогенератор');assert.equal(await button('Включить трассер').isDisabled(),true);await click('Остановить учебный двигатель');await click('Включить трассер');
 for(const z of ['1. Осмотреть участок: впускной стык','2. Осмотреть участок: вакуумная ветвь','3. Осмотреть участок: корпус фильтра'])await click(z);
 await click('Утечка: впускной стык');assert.ok((await page.getByTestId('smoke-message').textContent()).includes('✓'));await snap('19-smoke');
 await click('Сканер');await click('Записать параметры');await click('Повышенные обороты');await click('Записать параметры');await click('Проверить герметичность впуска');assert.ok((await page.getByTestId('scanner-message').textContent()).includes('✓'));await snap('20-scanner');
 await click('Чип-тюнинг');await click('Сохранить учебную калибровку');assert.ok((await page.getByTestId('tuning-message').textContent()).includes('запрещено'));
 await click('Записать штатный эталон');const high=page.getByRole('slider',{name:'Высокая нагрузка',exact:true});await high.focus();await high.press('End');
 for(const label of ['Низкая нагрузка','Средняя нагрузка','Высокая нагрузка'])await click('Тест: '+label);
 await click('Сохранить учебную калибровку');assert.ok((await page.getByTestId('tuning-message').textContent()).includes('запрещено'));
 await click('Вернуть штатную карту');const graphPoint=page.getByTestId('tune-graph-point-0');await graphPoint.focus();await graphPoint.press('ArrowUp');assert.equal(await graphPoint.getAttribute('aria-valuenow'),'101');assert.ok((await page.getByTestId('tune-plot-result-0').textContent()).includes('Не испытано'));await click('Вернуть штатную карту');assert.equal(await graphPoint.getAttribute('aria-valuenow'),'100');const low=page.getByRole('slider',{name:'Низкая нагрузка',exact:true});await low.focus();for(let n=0;n<4;n++)await low.press('ArrowRight');for(const label of ['Низкая нагрузка','Средняя нагрузка','Высокая нагрузка'])await click('Тест: '+label);
 await click('Сохранить учебную калибровку');assert.ok((await page.getByTestId('tuning-message').textContent()).includes('✓'));await snap('21-tuning');
 await click('КПК');assert.ok((await page.locator('.progress-book').textContent()).includes('Специализация · 5/5'));
 await page.reload({waitUntil:'networkidle'});await openPanel(page);await click('КПК');assert.ok((await page.locator('.progress-book').textContent()).includes('Специализация · 5/5'));
 report('Five specialist instruments, scope evidence, safe simulated tuning, credential persistence');
 await click('Стенд');await click('Калибровка');await click('Согласовать цель заказа');await click('Проверить исходное состояние');
 for(const label of ['Низкая нагрузка','Средняя нагрузка','Высокая нагрузка'])await click('Эталон: '+label);
 for(const label of ['Низкая нагрузка','Средняя нагрузка','Высокая нагрузка'])await click('Испытать кандидат: '+label);
 await click('Сдать согласованный заказ');assert.ok((await page.getByTestId('career-message').textContent()).includes('не соответствует'));
 const middle=page.getByRole('slider',{name:'Кандидат: Средняя нагрузка',exact:true});await middle.focus();for(let i=0;i<4;i++)await middle.press('ArrowRight');
 for(const label of ['Низкая нагрузка','Средняя нагрузка','Высокая нагрузка'])await click('Испытать кандидат: '+label);
 await click('Сдать согласованный заказ');assert.ok((await page.getByTestId('career-message').textContent()).includes('✓'));assert.ok((await page.locator('.status').textContent()).includes('2700 XP'));await snap('24-tuning-contract');
 await click('Следующий заказ калибровки');await click('Согласовать цель заказа');await click('Проверить исходное состояние');assert.ok((await page.getByTestId('career-message').textContent()).includes('Первичный дефект'));
 await click('Отказать в тюнинге, направить на диагностику');await page.getByTestId('tuning-career-complete').waitFor();assert.ok((await page.locator('.status').textContent()).includes('2820 XP'));
 await page.reload({waitUntil:'networkidle'});await openPanel(page);await click('Стенд');await click('Калибровка');await page.getByTestId('tuning-career-complete').waitFor();
 report('Two optional tuning contracts: target, conservative validation, primary fault referral and persistence');
 await click('КПК');await click('Задача Лены · пропадает питание');await click('Помочь Лене');await click('Обосновать дефект кабеля');assert.ok((await page.getByTestId('cafe-message').textContent()).includes('Нужны'));
 await click('Осмотреть кабель');await labProbe('V','source','load','0.00');await labProbe('V','load','gnd','5.00');await click('Обосновать дефект кабеля');assert.ok((await page.getByTestId('cafe-message').textContent()).includes('Нужны'));
 await labProbe('V','source','gnd','5.00');await click('Положение кабеля B');await labProbe('V','load','gnd','2.10');await click('Обосновать дефект кабеля');await click('Заменить кабель');
 await click('Положение кабеля A');await labProbe('V','load','gnd','5.00');await click('Закрыть задачу Лены');assert.ok((await page.getByTestId('cafe-message').textContent()).includes('Нужны'));
 await click('Положение кабеля B');await labProbe('V','load','gnd','5.00');await click('Закрыть задачу Лены');await page.getByTestId('cafe-complete').waitFor();assert.ok((await page.locator('.status').textContent()).includes('2900 XP'));await snap('26-cafe-side-quest');
 report('Optional cafe job, before-after evidence and independent reward');
 await click('КПК');await openCourseMap();assert.ok((await page.locator('.course-panel').textContent()).includes('М02 · Домашний стенд'));assert.ok((await page.locator('.course-panel').textContent()).includes('М42 · Хитрости перекупов'));assert.ok((await page.locator('.course-panel').textContent()).includes('М43 · Угол опережения зажигания'));assert.ok((await page.locator('.course-panel').textContent()).includes('М44 · Топливные коррекции'));assert.ok((await page.locator('.course-panel .archive-order').filter({hasText:'М43 ·'}).textContent()).includes('Доказательств: 2'));assert.ok((await page.locator('.course-panel .archive-order').filter({hasText:'М44 ·'}).textContent()).includes('Доказательств: 2'));await snap('27-course-map');
 await click('Лабораторные из курса');await click('0 Ом');assert.ok(await page.getByTestId('lab-record').isDisabled());
 await labProbe('V','source','gnd','12.00');await click('Завершить лабораторную');assert.ok((await page.getByTestId('course-lab-message').textContent()).includes('Сначала запиши'));
 for(const [x,v] of [[0,'0.00'],[1000,'6.00'],[5000,'10.00'],[10000,'10.91']]){await click(x+' Ом');await labProbe('V','mid','gnd',v);}
 await click('Завершить лабораторную');assert.ok((await page.getByTestId('course-lab-message').textContent()).includes('✓'));await snap('28-divider-lab');
 await click('Pull-Up ЭБУ');for(const [x,v] of [['Нормальная модель','1.00'],['Обрыв','5.00'],['Условное КЗ','0.00']]){await click(x);await labProbe('V','mid','gnd',v);}
 await click('Завершить лабораторную');assert.ok((await page.getByTestId('course-lab-message').textContent()).includes('✓'));await snap('29-pullup-lab');
 await click('ШИМ · среднее/RMS');await click('Завершить сравнение');assert.ok((await page.getByTestId('wave-lab-message').textContent()).includes('Нужны'));
 for(const [label,avg,rms] of [['12,4 В · 25%','3.10','6.20'],['12,4 В · 50%','6.20','8.77'],['6,2 В · постоянный уровень','6.20','6.20'],['12,4 В · 75%','9.30','10.74']]){
  await click(label);const data=await page.getByTestId('wave-metrics').textContent();assert.ok(data.includes('Среднее '+avg));assert.ok(data.includes('RMS '+rms));await click('Записать форму и величины');
 }
 await click('Сигналы одинаковы, ток мотора одинаков');await click('Завершить сравнение');assert.ok((await page.getByTestId('wave-lab-message').textContent()).includes('Нужны'));
 await click('RMS и форма отличаются; ток мотора не доказан');await click('Завершить сравнение');assert.ok((await page.getByTestId('wave-lab-message').textContent()).includes('✓'));await snap('47-pwm');
 report('M02 PWM: all four measured modes, average versus RMS, reject false equivalence');
 await click('Реверс · реле');
 assert.ok((await page.getByTestId('reverse-metrics').textContent()).includes('A — В'));
 await labProbe('V','a','b','0.00');await click('Завершить сравнение');assert.ok((await page.getByTestId('wave-lab-message').textContent()).includes('Нужны'));
 for(const [id,a,b,d] of [['00',0,0,0],['10',12,0,12],['01',0,12,-12],['11',12,12,0]]){
  await click('K1='+id[0]+' · K2='+id[1]);await labProbe('V','a','gnd',a.toFixed(2));await labProbe('V','b','gnd',b.toFixed(2));await labProbe('V','a','b',d.toFixed(2));
  assert.ok((await page.getByTestId('reverse-metrics').textContent()).includes('A '+a+' В · B '+b+' В · A−B '+d+' В'));
 }
 await click('Ноль на моторе доказывает обесточивание');await click('Завершить сравнение');assert.ok((await page.getByTestId('wave-lab-message').textContent()).includes('Нужны'));
 await click('Разность 0 В, но потенциалы различны');await click('Завершить сравнение');assert.ok((await page.getByTestId('wave-lab-message').textContent()).includes('✓'));await snap('48-reverse');
 report('M02 reversed polarity: all four terminal states, zero differential does not prove isolation');
 await page.reload({waitUntil:'networkidle'});await openPanel(page);await click('Стенд');await click('Лабораторные курса');
 // Rare CourseLabs mounts on demand after a reload. Wait for the actual persisted
 // badge buttons rather than sampling an unmounted Suspense subtree.
 for(const name of ['✓ Делитель NTC','✓ Pull-Up ЭБУ','✓ ШИМ · среднее/RMS','✓ Реверс · реле']){
  const badge=button(name);await badge.waitFor({state:'visible'});assert.equal(await badge.count(),1);
 }
 report('Canonical '+expectedCourse.length+'-module course map, divider and Pull-Up laboratory models and save persistence');
 await click('Чтение схем · М10–13');await click('F2 · соседняя');assert.ok((await page.getByTestId('schema-message').textContent()).includes('не очередной'));
 for(const x of ['30 · питание','F1','K1','X1','L1 · лампа','31 · масса'])await click(x);
 assert.ok((await page.getByTestId('schema-message').textContent()).includes('✓'));await snap('34-german-diagram');
 await click('Японская/корейская школа');for(const x of ['B+ · питание','J/B · F1','R1','J/C · C1','L1 · лампа','E1 · масса'])await click(x);
 assert.ok((await page.getByTestId('schema-message').textContent()).includes('✓'));
 await click('Американская школа');for(const x of ['HOT ALL TIMES','Fuse F1','Relay R1','C101','Lamp L1','G101'])await click(x);
 assert.ok((await page.getByTestId('schema-message').textContent()).includes('✓'));await snap('35-us-diagram');
 report('Three original schematic school exercises and wrong-branch evidence');
 await click('Колхозим по уму');await click('Согласовать требования клиента');await page.getByTestId('compat-part-L-24').click();await click('Заполнить паспорт совместимости');
 await click('Испытать: Номинальный режим');assert.ok((await page.getByTestId('compat-message').textContent()).includes('не разрешено'));
 const compatTestAll=async()=>{for(const label of ['Номинальный режим','Переходный режим','Тепловой и циклический контроль','Выключение и ток покоя'])await click('Испытать: '+label);};
 // Walk continuously from the workshop to the donor yard and inspect an actual shell label.
 await walkTo(-2.8,7.5);await walkTo(9.9,7.5);await walkTo(17.85,7.5);await walkTo(23,7.8);await walkTo(26.6,8.0);
 assert.ok((await page.getByTestId('world-zone').textContent()).includes('Вторая жизнь'));
 await aimAt(26.6,1.32,10.50);await page.getByTestId('workshop-canvas').click();
 await page.getByTestId('donor-record').waitFor();assert.ok((await page.getByTestId('donor-record').textContent()).includes('VZ-008'));await snap('45-salvage-shell');
 await walkTo(30.9,8.2);await aimAt(32.4,1.51,8.9);await page.getByTestId('workshop-canvas').click();
 await page.waitForFunction(()=>document.querySelector('.world-dialog')?.textContent.includes('Павел'));
 await click('S-28 · VZ-021');assert.equal(await button('Взять карточку в текущий заказ').isDisabled(),true);
 await click('S-17 · VZ-014');assert.ok((await page.getByTestId('donor-record').textContent()).includes('Ревизия: B'));
 await click('S-17U · VZ-008');assert.ok((await page.getByTestId('donor-record').textContent()).includes('История нагрузки неизвестна'));await snap('46-salvage-ledger');
 await click('Взять карточку в текущий заказ');assert.ok((await page.getByTestId('compat-part-S-17U').getAttribute('class')).includes('active-control'));
 report('Continuous salvage route, physical donor label, Pavel dialogue, revision and provenance, matching expert card transfer');
 await click('Прямая замена');await compatFitmentFlow(page);await click('Заполнить паспорт совместимости');await compatTestAll();await click('Сдать обоснованную замену');assert.ok((await page.getByTestId('compat-message').textContent()).includes('четыре успешных'));
 await page.getByTestId('compat-part-S-17').click();await click('Прямая замена');await compatFitmentFlow(page);await click('Заполнить паспорт совместимости');assert.equal(await page.getByTestId('compat-total').textContent(),'1200 ₽');await compatTestAll();await click('Сдать обоснованную замену');assert.ok((await page.getByTestId('compat-message').textContent()).includes('✓'));await snap('39-donor-direct');
 report('Direct donor: reject voltage and worn part, full cost and four tests');
 for(const [id,setup,method,label] of [['L-31','Согласованный переходник и крепление','Обратимая адаптация','40-donor-adapter'],['V-44','Согласованный переходник и крепление','Функциональная замена','41-donor-functional'],['KIT-6','Документированный компонентный набор','Инженерная самоделка','42-donor-design']]){
  await click('Следующий заказ совместимости');await click('Согласовать требования клиента');await page.getByTestId('compat-part-'+id).click();await click(method);await click('Заполнить паспорт совместимости');await click('Испытать: Номинальный режим');assert.ok((await page.getByTestId('compat-message').textContent()).includes('не разрешено'));
  await click(setup);await compatFitmentFlow(page);await click('Заполнить паспорт совместимости');await click('Испытать: Номинальный режим');await click('Сдать обоснованную замену');assert.ok((await page.getByTestId('compat-message').textContent()).includes('четыре успешных'));await compatTestAll();await click('Сдать обоснованную замену');assert.ok((await page.getByTestId('compat-message').textContent()).includes('✓'));await snap(label);
  report(method+': documented setup and independent bench evidence');
 }
 await click('Следующий заказ совместимости');await click('Согласовать требования клиента');await click('Обосновать отказ и направить в сервис');assert.ok((await page.getByTestId('compat-message').textContent()).includes('обосновать'));await click('Проверить допустимость работ');await click('Обосновать отказ и направить в сервис');await page.getByTestId('compat-career-complete').waitFor();assert.ok((await page.locator('.status').textContent()).includes('3860 XP'));await snap('43-donor-refusal');
 report('Documented refusal for safety-critical request, no installation');
 await page.reload({waitUntil:'networkidle'});await openPanel(page);await click('Стенд');await click('Колхозим по уму');await page.getByTestId('compat-career-complete').waitFor();assert.equal(await page.locator('.compat .archive-order').count(),5);
 await click('КПК');await openCourseMap();assert.ok((await page.locator('.course-panel .archive-order').filter({hasText:'М41 ·'}).textContent()).includes('Доказательств: 4'));await snap('44-donor-course');
 report('Five expert reports persist and new M40/41 evidence maps to course');
 await click('Заказ');await phase('Заказ выдан');
 report('Standalone bench: load switch, voltage drop, current, no effect on order');
 // W29: visit the physical buyer in the same settlement, then gather actual fictional report documents.
 await page.reload({waitUntil:'networkidle'});await openPanel(page);await page.locator('canvas[data-ready="true"]').waitFor({timeout:30000});
 await walkTo(-2.8,7.35);await walkTo(-4.8,7.35);await walkTo(-4.8,8.18);
 await aimAt(-5.0,1.51,9.45);await page.getByTestId('workshop-canvas').click();
 await page.locator('.purchase-panel').waitFor();assert.ok((await page.locator('.world-dialog').textContent()).includes('Валерий'));
 await click('Согласовать независимый осмотр');await phase('Сбор и выводы');
 await aimAt(-7.2,1.36,8.05);await page.getByTestId('workshop-canvas').click();
 await page.waitForFunction(()=>document.querySelector('[data-testid="purchase-source-condition"]')?.textContent?.includes('✓'));
 await snap('52-purchase-yard');
 await page.getByTestId('purchase-decision-continue').click();assert.ok((await page.getByTestId('purchase-message').textContent()).includes('Не хватает источников'));
 const cases=[
  {id:'P-01',amount:668000,answers:[['history',1],['readiness',0],['cost',2],['limit',1]],decision:'continue',wrong:'postpone'},
  {id:'P-02',amount:610000,answers:[['history',1],['readiness',0],['condition',2],['cost',0]],decision:'postpone',wrong:'continue'},
  {id:'P-03',amount:440000,answers:[['history',0],['safety',1],['cost',2],['pressure',0]],decision:'refuse',wrong:'continue'}
 ];
 for(let i=0;i<cases.length;i++){
  const job=cases[i];
  if(i){await click('Следующий клиент осмотра');await click('Согласовать независимый осмотр');}
  await page.getByTestId('purchase-map-history').click();assert.ok((await page.getByTestId('purchase-source-history').textContent()).includes('✓'));for(const source of ['offer','scan','condition','cost'])await page.getByTestId('purchase-source-'+source).click();
  if(i===1){
   await page.reload({waitUntil:'networkidle'});await openPanel(page);await click('КПК');await click('Площадка осмотра · М37/42');
   assert.ok((await page.locator('.purchase-panel').textContent()).includes('Источники · 5/5'));
  }
  await page.getByTestId('purchase-amount').fill('1');await page.getByTestId('purchase-calc').click();assert.ok((await page.getByTestId('purchase-message').textContent()).includes('не сходится'));
  await page.getByTestId('purchase-amount').fill(String(job.amount));await page.getByTestId('purchase-calc').click();assert.ok((await page.getByTestId('purchase-message').textContent()).includes('сумма рассчитана'));
  for(const [id,right] of job.answers){
   await page.getByTestId('purchase-answer-'+id+'-'+((right+1)%3)).click();assert.ok((await page.getByTestId('purchase-message').textContent()).includes('Пока неверно'));
   await page.getByTestId('purchase-answer-'+id+'-'+right).click();assert.ok((await page.getByTestId('purchase-message').textContent()).includes('Обоснование записано'));
  }
  await page.getByTestId('purchase-decision-'+job.wrong).click();await phase('Сбор и выводы');
  assert.ok((await page.getByTestId('purchase-message').textContent()).includes('не соответствует'));
  await page.getByTestId('purchase-decision-'+job.decision).click();await phase('Отчёт выдан');
  assert.equal(await page.locator('.purchase-report').count(),i+1);await snap('53-purchase-'+job.id);
  report(job.id+': five evidence sources, numeric cost, four reasoned conclusions, incorrect action rejected, independent report issued');
 }
 await page.getByTestId('purchase-career-complete').waitFor();assert.ok((await page.locator('.status').textContent()).includes('4520 XP'));
 await page.reload({waitUntil:'networkidle'});await openPanel(page);await click('КПК');await click('Площадка осмотра · М37/42');await page.getByTestId('purchase-career-complete').waitFor();
 assert.equal(await page.locator('.purchase-report').count(),3);assert.ok((await page.locator('.status').textContent()).includes('4520 XP'));
 assert.ok((await page.getByTestId('purchase-memo-P-03-current').textContent()).includes('Михаил:'));
 const prior=page.locator('.purchase-report').filter({hasText:'P-01'});await prior.locator('summary').first().click();const memo=page.getByTestId('purchase-memo-P-01-archive');await memo.getByText('На чём основан вывод',{exact:false}).click();assert.ok((await memo.textContent()).includes('1,609344'));await snap('56-purchase-debrief');
 report('Buyer reaction and saved reasoning debrief are readable after reopening, with source and budget limitations');
 await click('КПК');await openCourseMap();
 for(const id of ['М37 ·','М42 ·'])assert.ok((await page.locator('.course-panel .archive-order').filter({hasText:id}).textContent()).includes('Доказательств: 3'));
 report('Three pre-purchase reports grant rewards once, survive reload, map actual evidence to M37 and M42');
 const actualDownload=page.waitForEvent('download');await page.getByRole('button',{name:'Скачать сохранение',exact:true}).click();
 const exported=await actualDownload;assert.equal(exported.suggestedFilename(),'contact-progress.json');await exported.saveAs(portablePath);
 await fixtureCollector.capture('portable-25-purchase-3',page,{downloadPath:portablePath});


 // New browser save: interact with the actual master mesh through the camera.
 await page.getByRole('button',{name:'Новая игра'}).scrollIntoViewIfNeeded();
 page.once('dialog',d=>d.accept());await click('Новая игра');await phase('Знакомство');
 await page.reload({waitUntil:'networkidle'});await openPanel(page);await page.locator('canvas[data-ready="true"]').waitFor({timeout:30000});
 const rect=await page.getByTestId('workshop-canvas').boundingBox();
 const focal=rect.height/(2*Math.tan(35*Math.PI/180));
 await page.getByTestId('workshop-canvas').click({position:{x:rect.width/2-.313*focal,y:rect.height/2+.041*focal}});
 await phase('Диагностика');await snap('06-world-interaction');
 report('Real 3D click on master accepts order');
 // Walk from the workshop through the actual opening into the yard.
 const worldCanvas=page.getByTestId('workshop-canvas');await worldCanvas.focus();
 await page.keyboard.down('s');
 try{await page.waitForFunction(()=>Number(document.querySelector('canvas')?.dataset.position?.split(',')[2])>6.7,{},{timeout:25000});}finally{await page.keyboard.up('s');}
 await page.waitForTimeout(500);
 assert.equal(await page.getByTestId('world-zone').textContent(),'Двор СТО');
 const [px,py,pz]=(await worldCanvas.getAttribute('data-position')).split(',').map(Number);
 const yaw=Math.atan2(-(-3.7-px),-(8.55-pz));const fromYaw=-.24;
 const turn=Math.atan2(Math.sin(yaw-fromYaw),Math.cos(yaw-fromYaw));
 const pitch=Math.atan2(1.51-py,Math.hypot(-3.7-px,8.55-pz));
 const bounds=await worldCanvas.boundingBox();const cx=bounds.x+bounds.width/2,cy=bounds.y+bounds.height/2;
 for(let i=0;i<2;i++){
  await page.mouse.move(cx,cy);await page.mouse.down();
  await page.mouse.move(cx-turn/.0064,cy-pitch/.0064,{steps:12});await page.mouse.up();
 }
 await page.mouse.click(cx,cy);await page.waitForFunction(()=>document.querySelector('.world-dialog')?.textContent.includes('Дима'));
 await snap('07-yard-dialogue');
 await walkTo(3.7,7.8);await aimAt(4.95,1.51,8.55);await page.getByTestId('workshop-canvas').click();
 await page.waitForFunction(()=>document.querySelector('.world-dialog')?.textContent.includes('Валентина'));
 assert.ok((await page.getByTestId('client-card').textContent()).includes('Валентина'));
 assert.equal(await page.getByTestId('client-card').getAttribute('data-order-uid'),'order.0001');
 assert.equal(await worldCanvas.getAttribute('data-order-uid'),'order.0001');
 report('Workshop doorway, yard traversal, mechanic and consistent catalog customer dialogue/UID');
 // Explicit player checkpoint for progress lost in the old version; no fabricated measurements.
 const recovery=await browser.newContext({viewport:{width:1024,height:768},acceptDownloads:true});
 try{
  let rp=await recovery.newPage();await rp.goto(base,{waitUntil:'networkidle'});await openPanel(rp);
  rp.once('dialog',d=>d.accept());await rp.getByTestId('recover-intro').click();
  assert.ok((await rp.locator('.status').textContent()).includes('400 XP'));
  assert.ok((await rp.getByTestId('client-card').textContent()).includes('Марина'));
  await rp.waitForFunction(()=>document.querySelector('canvas')?.dataset.carColor==='#a58b6e');
  assert.ok((await rp.getByTestId('save-status').textContent()).includes('основная и резервная'));
  await rp.getByRole('button',{name:'КПК',exact:true}).click();
  assert.ok((await rp.locator('.progress-book').textContent()).includes('4/25'));
  assert.equal(await rp.locator('.archive-order').count(),0);
  const downloadPromise=rp.waitForEvent('download');await rp.getByRole('button',{name:'Скачать сохранение',exact:true}).click();const download=await downloadPromise;
  assert.equal(download.suggestedFilename(),'contact-progress.json');
  const restored=await rp.evaluate(()=>localStorage.getItem('contact-save-v1'));
  await rp.close();rp=await recovery.newPage();await rp.goto(base,{waitUntil:'networkidle'});await openPanel(rp);
  assert.ok((await rp.locator('.status').textContent()).includes('400 XP'));
  assert.equal(await rp.getByTestId('recover-intro').count(),0);
  rp.once('dialog',d=>d.accept());await rp.getByLabel('Загрузить сохранение',{exact:true}).setInputFiles({name:'contact-progress.json',mimeType:'application/json',buffer:Buffer.from(restored)});
  await rp.waitForFunction(()=>document.querySelector('[data-testid="save-status"]')?.textContent.includes('Сохранено'));
  assert.ok((await rp.locator('.status').textContent()).includes('400 XP'));
  report('One-time 400 XP recovery, exported portable save, import and reopen; no fabricated archive');
 }finally{await recovery.close();}

 // Actual Chromium mobile emulation, not a physical Android/VR device.
 const mobile=await browser.newContext({viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 try{
  const mp=await mobile.newPage();mp.on('pageerror',x=>errors.push(x.message));
  await mp.goto(base,{waitUntil:'networkidle'});await mp.locator('canvas[data-ready="true"]').waitFor({timeout:30000});
  await mobileArrivalFlow(mp);
  await mp.screenshot({path:path.join(artifacts,'14-mobile-touch.png')});
  report('Mobile fresh arrival: real touch shortcut, actual workshop master hit, sustained movement and touch drag look');
 }finally{await mobile.close();}
 // Restore an actual incomplete signal order from the campaign, then connect in reverse A/B order like the author's screenshot.
 assert.ok(scopeMobileSave,'Valid signal campaign checkpoint');
 const mobileScope=await browser.newContext({viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 try{
  await mobileScope.addInitScript(raw=>{localStorage.setItem('contact-save-v1',raw);localStorage.setItem('contact-save-backup-v1',raw);},scopeMobileSave);
  const sp=await mobileScope.newPage();sp.on('pageerror',x=>errors.push('mobile-scope: '+x.message));await sp.goto(base,{waitUntil:'networkidle'});await openPanel(sp);await sp.getByTestId('scope-instrument').waitFor();
  await sp.locator('.scope-wiring-graphic').scrollIntoViewIfNeeded();
  await sp.getByTestId('scope-lead-B').tap();await sp.getByTestId('scope-node-scopeSource').tap();assert.equal(await sp.getByTestId('scope-node-scopeSource').getAttribute('data-attached'),'B');
  const sCDP=await mobileScope.newCDPSession(sp);
  const dragScope=async(lead,node)=>{
   const from=await sp.getByTestId('scope-lead-'+lead).boundingBox(),to=await sp.getByTestId('scope-node-'+node).boundingBox();
   const x=from.x+from.width/2,y=from.y+from.height/2,dx=to.x+to.width/2,dy=to.y+to.height/2;
   await sCDP.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
   await sCDP.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:(x+dx)/2,y:(y+dy)/2}]});
   await sCDP.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:dx,y:dy}]});await sCDP.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  };
  await dragScope('A','scopeReceived');assert.equal(await sp.getByTestId('scope-node-scopeReceived').getAttribute('data-attached'),'A');
  await dragScope('ref','scopeGround');assert.equal(await sp.getByTestId('scope-node-scopeGround').getAttribute('data-attached'),'ref');
  assert.ok((await sp.getByTestId('scope-capture-status').textContent()).includes('можно записывать'));assert.equal(await sp.getByTestId('scope-trace-A').count(),1);assert.equal(await sp.getByTestId('scope-trace-B').count(),1);
  await sp.getByTestId('scope-instrument').scrollIntoViewIfNeeded();assert.ok(await sp.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await sp.getByTestId('scope-instrument').screenshot({path:path.join(artifacts,'80-mobile-scope-connected.png')});
  await sp.getByRole('button',{name:'Записать два канала осциллографа',exact:true}).tap();assert.ok((await sp.getByTestId('signal-checklist').textContent()).includes('1/3'));
  report('Mobile 390×844 scope: real touch selection B to source then cable drag A to receiver and reference to ground, visible traces, record, no horizontal overflow');
 }finally{await mobileScope.close();}
 // Replay the actual saved in-progress harness order on a mobile-sized touch browser.
 assert.ok(harnessMobileSave,'Valid campaign checkpoint collected from wire minigame');
 const mobileHarness=await browser.newContext({viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 try{
  await mobileHarness.addInitScript(raw=>{localStorage.setItem('contact-save-v1',raw);localStorage.setItem('contact-save-backup-v1',raw);},harnessMobileSave);
  const hp=await mobileHarness.newPage();hp.on('pageerror',x=>errors.push('mobile-harness: '+x.message));
  await hp.goto(base,{waitUntil:'networkidle'});await openHarnessInspection(hp,{touch:true});await hp.getByTestId('harness-repair').waitFor();await hp.locator('canvas[data-ready="true"]').waitFor({timeout:30000});
  const route=hp.locator('.harness-route').first();await route.scrollIntoViewIfNeeded();const rb=await route.boundingBox();assert.ok(rb&&rb.x>=0&&rb.x+rb.width<=391,'Harness route fits narrow viewport');
  await hp.screenshot({path:path.join(artifacts,'67-mobile-harness-route.png')});
  await hp.getByTestId('harness-tool-cutters').tap();await hp.getByTestId('harness-segment-s2').tap();
  assert.ok((await hp.getByTestId('harness-stage').textContent()).includes('Подбери вставку'));
  await hp.getByTestId('harness-wire-A').tap();await hp.getByTestId('harness-tool-stripper').tap();await hp.getByTestId('harness-joint-left').tap();
  assert.ok((await hp.getByTestId('harness-joint-left').textContent()).includes('✓'));
  const splice=hp.locator('.harness-splice');await splice.scrollIntoViewIfNeeded();const sb=await splice.boundingBox();assert.ok(sb&&sb.x>=0&&sb.x+sb.width<=391,'Splice fits narrow viewport');
  await hp.screenshot({path:path.join(artifacts,'68-mobile-harness-splice.png')});
  report('Mobile touch harness: actual valid in-progress save, route fits, touch cuts proven segment and prepares first joint, splice fits');
 }finally{await mobileHarness.close();}
  assert.ok(connectorMobileSave,'Valid X2 campaign checkpoint');
 const mobileConnector=await browser.newContext({viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 try{
   await mobileConnector.addInitScript(raw=>{localStorage.setItem('contact-save-v1',raw);localStorage.setItem('contact-save-backup-v1',raw);},connectorMobileSave);
   const cp=await mobileConnector.newPage();cp.on('pageerror',x=>errors.push('mobile-connector: '+x.message));await cp.goto(base,{waitUntil:'networkidle'});await openPanel(cp);await cp.getByTestId('connector-repair').waitFor();
   await cp.getByTestId('connector-tool-stripper').tap();await cp.getByTestId('connector-wire').tap();assert.ok((await cp.getByTestId('connector-stage').textContent()).includes('матрицей X2'));
   await cp.getByTestId('connector-tool-crimper').tap();await cp.getByTestId('connector-wire').tap();assert.ok((await cp.getByTestId('connector-stage').textContent()).includes('Осмотри обжим'));
   await cp.getByTestId('connector-stage').scrollIntoViewIfNeeded();const fits=await cp.getByTestId('connector-repair').evaluate(el=>el.scrollWidth<=el.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1);assert.ok(fits);
   await cp.screenshot({path:path.join(artifacts,'71-mobile-connector-crimp.png')});
   report('Mobile touch X2: restored extracted terminal checkpoint, preparation and crimp by pointer, no horizontal overflow');
 }finally{await mobileConnector.close();}
 assert.ok(ntcMobileSave,'Valid NTC checkpoint');
 const mobileNtc=await browser.newContext({viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 try{
  await mobileNtc.addInitScript(raw=>{localStorage.setItem('contact-save-v1',raw);localStorage.setItem('contact-save-backup-v1',raw);},ntcMobileSave);
  const np=await mobileNtc.newPage();np.on('pageerror',x=>errors.push('mobile-ntc: '+x.message));await np.goto(base,{waitUntil:'networkidle'});await openPanel(np);await np.getByTestId('ntc-order').waitFor();await openNtcInspection(np,{touch:true});
  await np.getByTestId('ntc-node-ntcPin1').tap();await np.getByTestId('ntc-node-ntcPin2').tap();assert.ok((await np.getByTestId('meter-reading').textContent()).includes('660.00'));await np.getByTestId('measure').tap();
  assert.ok(await np.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await np.getByTestId('ntc-work').locator('svg.ntc-schematic').scrollIntoViewIfNeeded();await np.screenshot({path:path.join(artifacts,'75-mobile-ntc-probes.png')});await closeNtcInspection(np,{touch:true});await openPanel(np);
  report('Mobile 390×844 NTC: direct actual touchscreen probes, reading and record, no horizontal overflow');
  await np.getByRole('button',{name:'КПК',exact:true}).tap();await np.getByTestId('terminal-reference-open').tap();await np.getByTestId('terminal-query').tap();await np.getByTestId('terminal-query').fill('31');await np.getByTestId('terminal-31').waitFor();assert.ok((await np.getByTestId('terminal-31').textContent()).includes('Масса'));assert.ok(await np.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await np.getByTestId('terminal-31').scrollIntoViewIfNeeded();await np.screenshot({path:path.join(artifacts,'77-mobile-terminal-reference.png')});
  await np.getByRole('button',{name:'Назад в КПК',exact:true}).tap();await np.getByRole('button',{name:'Заказ',exact:true}).tap();await np.getByTestId('ntc-order').waitFor();
  report('Mobile КПК terminal reference opens and searches 31 during NTC without modifying diagnostic state');
 }finally{await mobileNtc.close();}


 assert.ok(trimMobileSave&&timingMobileSave,'M43/M44 actual campaign checkpoints');
 const engineMobile=await browser.newContext({viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 try{
  await engineMobile.addInitScript(raw=>{localStorage.setItem('contact-save-v1',raw);localStorage.setItem('contact-save-backup-v1',raw);},trimMobileSave);
  const ep=await engineMobile.newPage();ep.on('pageerror',x=>errors.push('mobile-trim: '+x.message));await ep.goto(base,{waitUntil:'networkidle'});await openPanel(ep);await ep.getByTestId('trim-order').waitFor();
  await ep.getByTestId('trim-bank-B2').tap();assert.ok((await ep.getByTestId('trim-loop').textContent()).includes('не поддерживается'));await ep.getByTestId('trim-bank-B1').tap();await ep.getByTestId('trim-pid-stft').tap();await ep.getByTestId('trim-capture').tap();
  assert.ok((await ep.getByTestId('message').textContent()).includes('Записано'));assert.ok(await ep.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await ep.getByTestId('trim-scanner').screenshot({path:path.join(artifacts,'83-mobile-fuel-trims.png')});
  report('Mobile M44 scan: B2 unsupported, actual B1 PID touch and recording, narrow viewport fits');
 }finally{await engineMobile.close();}
 const timingMobile=await browser.newContext({viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 try{
  await timingMobile.addInitScript(raw=>{localStorage.setItem('contact-save-v1',raw);localStorage.setItem('contact-save-backup-v1',raw);},timingMobileSave);
  const tp=await timingMobile.newPage();tp.on('pageerror',x=>errors.push('mobile-timing: '+x.message));await tp.goto(base,{waitUntil:'networkidle'});await openPanel(tp);await tp.getByTestId('timing-order').waitFor();
  for(const [kind,ms] of [['spark',9],['tdc',10]]){await tp.getByTestId('timing-cursor-'+kind).tap();const graph=tp.getByTestId('scope-display');await graph.scrollIntoViewIfNeeded();const pt=await graph.evaluate((el,t)=>{const p=el.createSVGPoint();p.x=32+t/20*280;p.y=58;const q=p.matrixTransform(el.getScreenCTM());return {x:q.x,y:q.y};},ms);await tp.touchscreen.tap(pt.x,pt.y);}
  assert.ok((await tp.getByTestId('scope-capture-status').textContent()).includes('можно записывать'));await tp.getByRole('button',{name:'Записать измеренный угол',exact:true}).tap();assert.ok((await tp.getByTestId('message').textContent()).includes('Записано'));
  assert.ok(await tp.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await tp.getByTestId('scope-instrument').screenshot({path:path.join(artifacts,'84-mobile-timing-cursors.png')});
  report('Mobile M43: actual cursor selection and touch on two independent rising events, angle capture and no overflow');
 }finally{await timingMobile.close();}
 // Serve the exact Compose web build behind a strict project subpath, matching GitHub Pages.
 // Reject root-relative requests so accidental /assets paths cannot pass against a root server.
 const projectPrefix='/firstVariant/';
 const projectTarget=new URL(base);
 const projectServer=createServer((req,res)=>{
  const requestUrl=new URL(req.url||'/', 'http://127.0.0.1');
  if(!requestUrl.pathname.startsWith(projectPrefix)){res.writeHead(404);res.end('Project path required');return;}
  const relative=requestUrl.pathname.slice(projectPrefix.length);
  const dest=new URL(relative+requestUrl.search,projectTarget);
  if(dest.origin!==projectTarget.origin){res.writeHead(400);res.end();return;}
  const f=(dest.protocol==='https:'?httpsRequest:httpRequest)(dest,{method:req.method,headers:{...req.headers,host:dest.host}},up=>{res.writeHead(up.statusCode||502,up.headers);up.pipe(res);});
  f.on('error',()=>{res.writeHead(502);res.end();});req.pipe(f);
 });
 await new Promise(resolve=>projectServer.listen(0,'127.0.0.1',resolve));
 const projectUrl='http://127.0.0.1:'+projectServer.address().port+projectPrefix;
 const projectContext=await browser.newContext({viewport:{width:1024,height:768}});
 try{
  const pp=await projectContext.newPage();const projectErrors=[];
  pp.on('pageerror',err=>projectErrors.push(err.message));pp.on('console',msg=>{if(msg.type()==='error')projectErrors.push(msg.text());});
  pp.on('response',response=>{if(response.status()>=400)projectErrors.push(response.status()+' '+response.url());});
  await pp.goto(projectUrl,{waitUntil:'networkidle'});await openPanel(pp);
  await pp.locator('canvas[data-ready="true"]').waitFor({timeout:30000});
  const first=pp.getByRole('button',{name:'Принять первый заказ',exact:true});await (await first.count()?first:pp.getByRole('button',{name:'Принять заказ',exact:true})).click();
  await pp.waitForFunction(()=>document.querySelector('[data-testid="phase"]')?.textContent.includes('Диагностика'));
  await pp.reload({waitUntil:'networkidle'});await openPanel(pp);await pp.locator('canvas[data-ready="true"]').waitFor({timeout:30000});
  assert.equal(await pp.getByTestId('phase').getAttribute('data-phase'),'diagnose');
  const deployedAssets=await pp.evaluate(()=>performance.getEntriesByType('resource').map(x=>new URL(x.name).pathname).filter(p=>p.includes('/assets/')&&(p.endsWith('.js')||p.endsWith('.css'))));
  assert.ok(deployedAssets.some(p=>p.endsWith('.js'))&&deployedAssets.some(p=>p.endsWith('.css')), 'Build JS and CSS loaded at project subpath');
  assert.ok(deployedAssets.every(p=>p.startsWith(projectPrefix+'assets/')),'No absolute-root build asset paths');
  assert.deepEqual(projectErrors,[]);
  await pp.screenshot({path:path.join(artifacts,'61-project-subpath.png')});
  report('GitHub Pages project subpath: actual built JS/CSS, WebGL, accepting order and saved reload; root asset requests rejected');
 }finally{await projectContext.close();projectServer.closeAllConnections();await new Promise(resolve=>projectServer.close(resolve));}
 // Complete the WebGL run and release all GPU contexts before the panel-only save isolation tests.
 await context.tracing.stop({path:path.join(artifacts,'trace.zip')});traceClosed=true;await browser.close();mainClosed=true;
 // Test the trusted localhost origin inside the QA container, with real browser locks and
 // an actual downloaded file brought into a fresh browser context. The proxy serves only
 // this Compose web service; http://web above exercises the non-secure LAN-style guard.
 const target=new URL(base);
 const relay=createServer((req,res)=>{
  const dest=new URL(req.url||'/',target);
  if(dest.origin!==target.origin){res.writeHead(400);res.end();return;}
  const forward=(dest.protocol==='https:'?httpsRequest:httpRequest)(dest,{method:req.method,headers:{...req.headers,host:dest.host}},up=>{res.writeHead(up.statusCode||502,up.headers);up.pipe(res);});
  forward.on('error',()=>{res.writeHead(502);res.end();});req.pipe(forward);
 });
 await new Promise(resolve=>relay.listen(0,'127.0.0.1',resolve));
 const local='http://127.0.0.1:'+relay.address().port+'/';
 const secureBrowser=await chromium.launch({headless:true,args:['--disable-webgl','--disable-dev-shm-usage']});
 const secure=await secureBrowser.newContext({viewport:{width:1024,height:768},acceptDownloads:true});
 const secureState=async p=>p.evaluate(()=>({mode:document.querySelector('[data-testid="save-writer"]')?.getAttribute('data-mode'),status:document.querySelector('[data-testid="save-status"]')?.textContent,xp:document.querySelector('.status strong')?.textContent}));
 const secureWait=async (p,label,fn)=>{console.log('[secure QA begin] '+label);try{await p.waitForFunction(fn,undefined,{timeout:30000,polling:250});console.log('[secure QA ok] '+label,await secureState(p));}catch(e){console.error('[secure QA failed] '+label,await secureState(p).catch(()=>({})));await p.screenshot({path:path.join(artifacts,'failure-secure-'+label.replace(/[^a-z0-9-]/g,'-')+'.png')}).catch(()=>{});throw e;}};
 const securePage=async()=>{const p=await secure.newPage();p.on('pageerror',err=>errors.push('localhost: '+err.message));await p.goto(local,{waitUntil:'networkidle'});await openPanel(p);try{await p.locator('.status').waitFor({timeout:30000});}catch(err){await p.screenshot({path:path.join(artifacts,'failure-localhost.png')}).catch(()=>{});console.error('Localhost page body:',(await p.locator('body').textContent().catch(()=>''))?.slice(0,1000));throw err;}return p;};
 try{
  const aa=await securePage();
  assert.equal(await aa.evaluate(()=>window.isSecureContext&&!!navigator.locks),true);
  await secureWait(aa,'initial-owner',()=>document.querySelector('[data-testid="save-writer"]')?.getAttribute('data-mode')==='owner');
  const bb=await securePage();
  await bb.getByTestId('writer-notice').waitFor();
  const importInto=async (p,label,file=portablePath)=>{p.once('dialog',d=>d.accept());await p.getByLabel('Загрузить сохранение',{exact:true}).setInputFiles(file);await secureWait(p,label,()=>document.querySelector('.status')?.textContent.includes('4520 XP')||document.querySelector('[data-testid="save-status"]')?.textContent.includes('Файл не является'));assert.ok((await p.locator('.status').textContent()).includes('4520 XP'),JSON.stringify(await secureState(p)));};
  const modern=JSON.parse(await readFile(portablePath,'utf8'));
   assert.equal(modern.orderUid,'order.0025');assert.equal(modern.history.length,25);assert.ok(modern.history.every(r=>typeof r.orderUid==='string'));
   // Same actual exported archive, stripped only of new optional UIDs: import pre-W41 v1 without rewriting or losing evidence.
   const legacy=JSON.parse(JSON.stringify(modern));delete legacy.orderUid;for(const row of legacy.history)delete row.orderUid;
   const legacyPath=path.join(portableDir,'legacy-without-uids.json');await writeFile(legacyPath,JSON.stringify(legacy));
   await aa.bringToFront();await importInto(aa,'fresh-profile-import-legacy',legacyPath);assert.ok((await aa.getByTestId('save-status').textContent()).includes('Сохранено'));
   const beforeInvalid=await aa.evaluate(()=>[localStorage.getItem('contact-save-v1'),localStorage.getItem('contact-save-backup-v1')]);
   const wrong=JSON.parse(JSON.stringify(modern));wrong.history[0].caseId='L3-UOZ-B';
   await aa.getByLabel('Загрузить сохранение',{exact:true}).setInputFiles({name:'mismatched.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(wrong))});
   await secureWait(aa,'mismatched-legacy-case-id',()=>document.querySelector('[data-testid="save-status"]')?.textContent.includes('Файл не является'));
   assert.deepEqual(await aa.evaluate(()=>[localStorage.getItem('contact-save-v1'),localStorage.getItem('contact-save-backup-v1')]),beforeInvalid);
   assert.ok((await aa.locator('.status').textContent()).includes('4520 XP'));
   report('Stable catalog UID, legacy v1 export without UID imports unchanged, inconsistent archive alias rejected without touching either save slot');
  await bb.getByRole('button',{name:'Принять первый заказ',exact:true}).click();
  assert.ok((await bb.getByTestId('save-status').textContent()).includes('только чтение'));
  const cc=await securePage();assert.ok((await cc.locator('.status').textContent()).includes('4520 XP'));
  await cc.getByRole('button',{name:'КПК',exact:true}).click();assert.equal(await cc.locator('.archive-order').count(),25);
  await cc.getByRole('button',{name:'Площадка осмотра · М37/42',exact:true}).click();await cc.getByTestId('purchase-career-complete').waitFor();assert.equal(await cc.locator('.purchase-report').count(),3);
  // Explicit reset cannot be undone by B, nor can B undo a subsequent explicit import.
  await aa.bringToFront();aa.once('dialog',d=>d.accept());await aa.getByRole('button',{name:'Новая игра',exact:true}).click();await secureWait(aa,'explicit-reset',()=>document.querySelector('.status strong')?.textContent==='0 XP');
  await bb.getByRole('button',{name:'Принять первый заказ',exact:true}).click();await cc.reload({waitUntil:'networkidle'});await openPanel(cc);
  assert.equal(await cc.locator('.status strong').textContent(),'0 XP');
  await aa.bringToFront();await importInto(aa,'reimport-actual-export');await bb.getByRole('button',{name:'Принять первый заказ',exact:true}).click();await cc.reload({waitUntil:'networkidle'});await openPanel(cc);
  assert.ok((await cc.locator('.status').textContent()).includes('4520 XP'));
  await aa.close();await bb.bringToFront();
  // A closed page's lock can be released asynchronously. Verify that the actual browser owner
  // is gone before the explicit activation; the waiting tab still cannot write early.
  await secureWait(bb,'released-owner-lock',async()=>!(await navigator.locks.query()).held.some(l=>l.name==='contact-campaign-writer-v1'));
  await bb.getByRole('button',{name:'Активировать вкладку',exact:true}).click();
  await secureWait(bb,'ownership-transfer',()=>document.querySelector('[data-testid="save-writer"]')?.getAttribute('data-mode')==='owner');
  assert.ok((await bb.locator('.status').textContent()).includes('4520 XP'));
  await bb.getByRole('button',{name:'КПК',exact:true}).click();assert.equal(await bb.locator('.archive-order').count(),25);
  await bb.screenshot({path:path.join(artifacts,'55-restored-localhost.png')});await bb.close();await cc.close();
  report('Trusted localhost writer lock, real downloaded JSON imported in fresh profile, 25 archive and three purchase reports, stale B cannot undo reset or import, ownership transfers');
 }finally{await secure.close();await secureBrowser.close();relay.closeAllConnections();await new Promise(resolve=>relay.close(resolve));}
 assert.deepEqual(errors,[]);result.passed=true;
 await fixtureCollector.finish(result);
 console.log(JSON.stringify(result,null,2));
}catch(e){
 result.passed=false;result.failure=String(e);await snap('failure').catch(()=>{});console.error(e);process.exitCode=1;
}finally{
 await writeFile(path.join(artifacts,'e2e-result.json'),JSON.stringify(result,null,2));
 if(!traceClosed)await context.tracing.stop({path:path.join(artifacts,'trace.zip')});if(!mainClosed)await browser.close();await rm(portableDir,{recursive:true,force:true});
}
