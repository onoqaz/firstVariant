import { test, expect } from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import {readCourseRegistry} from '../../shared/course-registry.mjs';

import {controls,openPanel,closePanel,bagTool,watchErrors,captureWorkshopSpawn} from './family/support.mjs';
import {groundRepairTarget,closeGroundInspection,cleanGroundContact,walkToFast,aimAndUseFast,acceptFirstOrder} from './family/spatial.mjs';

const worldData=rel=>JSON.parse(readFileSync(new URL('../game/src/data/'+rel,import.meta.url),'utf8'));
const relaySource=worldData('relayService.json'),groundSource=worldData('vehicleProfiles.json').serviceAnchors.ground;
const rareChunk=/(?:^|\/)(?:CoursePanel|CourseLabs|AdvancedLab|TuningCareer|PurchasePanel|CompatCareerPanel|DonorYard)-[^/]+\.js$/;
const browserLoad=page=>page.evaluate(()=>{
  const nav=performance.getEntriesByType('navigation')[0];
  const js=performance.getEntriesByType('resource').filter(r=>new URL(r.name).pathname.endsWith('.js')).map(r=>({path:new URL(r.name).pathname,encodedBytes:r.encodedBodySize,decodedBytes:r.decodedBodySize,transferBytes:r.transferSize,responseEndMs:Math.round(r.responseEnd)}));
  return {observedAtMs:Math.round(performance.now()),domContentLoadedMs:Math.round(nav?.domContentLoadedEventEnd||0),js,encodedJsBytes:js.reduce((n,r)=>n+r.encodedBytes,0),decodedJsBytes:js.reduce((n,r)=>n+r.decodedBytes,0),transferJsBytes:js.reduce((n,r)=>n+r.transferBytes,0)};
});

const scrollGeometry=page=>page.evaluate(()=>{
  const root=document.scrollingElement,panel=document.querySelector('.console'),world=document.querySelector('.world'),footer=panel.querySelector('footer'),note=document.querySelector('.bottom-note'),header=document.querySelector('.top');
  const box=e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,height:r.height};};
  const metrics=e=>({clientHeight:e.clientHeight,scrollHeight:e.scrollHeight,scrollTop:e.scrollTop,overflowY:getComputedStyle(e).overflowY,...box(e)});
  const file=footer.querySelector('input[type=file]'),layout=document.querySelector('.game-layout'),app=document.querySelector('.app');
  const positionedBelow=[...document.querySelectorAll('*')].filter(e=>{const p=getComputedStyle(e).position;return (p==='absolute'||p==='fixed')&&e.getBoundingClientRect().bottom>innerHeight+1;}).map(e=>({tag:e.tagName,className:e.getAttribute('class'),offsetParent:e.offsetParent?.tagName+':'+(e.offsetParent?.getAttribute('class')||''),...box(e)}));
  return {viewport:{width:innerWidth,height:innerHeight},root:metrics(root),panel:metrics(panel),world:box(world),header:box(header),footer:box(footer),note:box(note),layout:metrics(layout),app:metrics(app),fileInput:file?{...box(file),offsetParent:file.offsetParent?.tagName+':'+(file.offsetParent?.getAttribute('class')||'')}:null,positionedBelow};
});

test('desktop: real normal campaign, proof/retest and reload', async ({page},testInfo) => {
  // Slow shared runners can exceed two minutes even after every functional step;
  // preserve all assertions and per-action timeouts, allow wall-clock headroom.
  test.setTimeout(240000);page.setDefaultTimeout(15000);
  const started=Date.now(),timing=label=>console.log('Desktop smoke '+label+': '+(Date.now()-started)+' ms');
  const errors = watchErrors(page),{click,phase,measure}=controls(page);
  await page.setViewportSize({width:1280,height:900});
  await page.goto('/');
  expect(await page.evaluate(()=>typeof window.contactDebug)).toBe('undefined');
  const canvas = page.locator('canvas[data-ready="true"]');
  await expect(canvas).toHaveCount(1);
  await expect(page.locator('.scene-location,.scene-control')).toHaveCount(0);
  await expect(page.locator('.world-bottom')).not.toContainText('Мастерская · Берёзовка');
  await expect(canvas).toHaveAttribute('data-zone-uid',/^place\./);
  await expect(canvas).toHaveAttribute('aria-keyshortcuts','C');
  await expect(canvas).not.toHaveAttribute('data-visual-preset',/.+/);
  await expect(canvas).not.toHaveAttribute('data-visual-frame',/.+/);
  await expect(page.getByTestId('diagnostic-panel')).toBeHidden();
  await expect(page.getByTestId('panel-toggle')).toHaveAttribute('aria-expanded','false');
  const closedWidth=(await canvas.boundingBox()).width;
  const cold=await browserLoad(page);
  expect(cold.js.length).toBeGreaterThan(0);
  expect(cold.js.filter(r=>rareChunk.test(r.path))).toEqual([]);
  await testInfo.attach('initial-browser-load',{body:JSON.stringify(cold,null,2),contentType:'application/json'});
  console.log(`Cold browser sample: ${cold.encodedJsBytes} encoded JS bytes, ${cold.decodedJsBytes} decoded bytes, ready canvas observed at ${cold.observedAtMs} ms`);
  await canvas.focus();
  await expect(canvas).toHaveAttribute('data-position', /\d/);
  await expect(canvas).toHaveAttribute('data-spawn','arrival');
  const before = await canvas.getAttribute('data-position');
  expect(before).toBeTruthy();
  await page.keyboard.down('w');
  try { await expect(canvas).not.toHaveAttribute('data-position', before); }
  finally { await page.keyboard.up('w'); }
  // Deliberate empty-sky interaction: native camera drag, then real E.
  // No target/coordinates are injected in the logger or reducer.
  const emptyAim=await canvas.boundingBox();
  await page.mouse.move(emptyAim.x+emptyAim.width/2,emptyAim.y+emptyAim.height*.85);
  await page.mouse.down();await page.mouse.move(emptyAim.x+emptyAim.width/2,emptyAim.y+emptyAim.height*.15,{steps:5});await page.mouse.up();
  await expect(page.locator('.scene-help')).not.toContainText('E / клик •');
  await canvas.focus();await page.keyboard.press('e');
  await canvas.focus();
  await page.keyboard.press('KeyI');
  await expect(page.getByTestId('diagnostic-panel')).toBeVisible();
  expect((await canvas.boundingBox()).width).toBeLessThan(closedWidth);
  await expect(page.locator('.panel-tabs button[aria-current="page"]')).toHaveText(/Заказ/);
  await click('Журнал 0');await expect(page.locator('.panel-tabs button[aria-current="page"]')).toHaveText(/Журнал/);
  await click('Заказ');await page.keyboard.press('Escape');
  await expect(page.getByTestId('diagnostic-panel')).toBeHidden();await expect(canvas).toBeFocused();
  await testInfo.attach('desktop-immersive-closed',{body:await page.screenshot(),contentType:'image/png'});
  await openPanel(page);
  await expect.poll(async()=>['owner','guarded'].includes(await page.getByTestId('save-writer').getAttribute('data-mode'))).toBe(true);
  await acceptFirstOrder(page,{onWorkshop:()=>captureWorkshopSpawn(page,testInfo,'desktop-vaz-2101-workshop-spawn')});
  await expect(page.getByTestId('phase')).toHaveAttribute('data-phase','diagnose');await expect(page.getByTestId('phase')).toContainText('Заказ в работе');await expect(page.locator('.phase .steps')).toHaveCount(0);await expect(page.getByTestId('order-issue')).toBeVisible();
  await expect(canvas).toHaveAttribute('data-spawn','workshop');
  await expect(canvas).toHaveAttribute('data-car-model','vehicle.model.vaz-2101');
  await expect(page.getByTestId('client-card')).toContainText('ВАЗ-2101');
  const passport=page.getByTestId('vehicle-passport');await expect(passport).toHaveAttribute('data-model-uid','vehicle.model.vaz-2101');
  await passport.locator('summary').click();
  await expect(passport).toContainText('Карбюратор');await expect(passport).toContainText('Контактное зажигание с распределителем');
  await expect(passport).toContainText('43,2 кВт');await expect(passport).toContainText('Нет в штатной комплектации');
  await expect(passport).toContainText('не заводская схема проводки');
  await passport.locator('summary').click();
  const desktop=await scrollGeometry(page);
  await testInfo.attach('desktop-scroll-before',{body:JSON.stringify(desktop,null,2),contentType:'application/json'});
  console.log('Desktop scroll before: '+JSON.stringify(desktop));
  expect(desktop.fileInput?.offsetParent).toBe('LABEL:text-button');
  expect(desktop.root.scrollHeight).toBeLessThanOrEqual(desktop.root.clientHeight+1);
  expect(desktop.note.bottom).toBeLessThanOrEqual(desktop.viewport.height+1);
  expect(desktop.panel.overflowY).toBe('auto');
  expect(desktop.panel.scrollHeight).toBeGreaterThanOrEqual(desktop.panel.clientHeight);
  await page.locator('.console').evaluate(e=>{e.scrollTop=e.scrollHeight;});
  const desktopBottom=await scrollGeometry(page);
  if(desktop.panel.scrollHeight>desktop.panel.clientHeight+1)expect(desktopBottom.panel.scrollTop).toBeGreaterThan(0);else expect(desktopBottom.panel.scrollTop).toBe(0);
  expect(desktopBottom.footer.bottom).toBeLessThanOrEqual(desktopBottom.panel.bottom+1);
  expect(desktopBottom.root.scrollTop).toBe(0);
  expect(desktopBottom.world.top).toBe(desktop.world.top);
  expect(desktopBottom.header.top).toBe(desktop.header.top);
  await testInfo.attach('desktop-scroll-geometry',{body:JSON.stringify({before:desktop,after:desktopBottom},null,2),contentType:'application/json'});
  await testInfo.attach('desktop-single-scrollbar',{body:await page.screenshot(),contentType:'image/png'});
  await page.locator('.console').evaluate(e=>{e.scrollTop=0;});
  timing('geometry');
  await expect(page.getByTestId('ground-world-info')).toBeVisible();
  await expect(page.getByRole('button',{name:'Плохая масса',exact:true})).toHaveCount(0);
  await closePanel(page);
  // Optional actual hand-held observation; no panel/diagram measurement or proof gate.
  const worldScheme=page.getByTestId('scheme-open-world');await expect(worldScheme).toHaveText('Схема');await worldScheme.click();await expect(page.getByRole('dialog',{name:'Схема текущего заказа'})).toBeVisible();await page.getByTestId('panel-close').click();await expect(page.getByTestId('diagnostic-panel')).toBeHidden();await bagTool(page,'meter',{restore:false});
  const meterMode=page.getByTestId('hud-meter-mode'),meterSettings=page.getByTestId('hud-settings-meter'),railToggle=page.getByTestId('hud-rail-toggle');
  await expect(meterMode).toBeHidden();await expect(meterSettings).toHaveAttribute('aria-expanded','false');
  await meterSettings.click();await expect(meterMode).toBeVisible();await expect(meterMode).toHaveValue('V');await meterSettings.click();await expect(meterMode).toBeHidden();
  await railToggle.click();await expect(railToggle).toHaveAttribute('aria-expanded','false');await expect(page.getByTestId('hud-meter')).toBeHidden();
  await canvas.focus();await page.keyboard.press('KeyM');await expect(railToggle).toHaveAttribute('aria-expanded','true');await expect(meterMode).toBeFocused();await expect(meterMode).toHaveValue('V');
  await meterSettings.click();await expect(meterMode).toBeHidden();
  await walkToFast(page,-1.9,3.5);await walkToFast(page,-2.8,4.4);
  const loadSwitch=page.getByTestId('hud-load-switch');await expect(loadSwitch).toHaveAttribute('aria-pressed','false');await loadSwitch.click();await expect(loadSwitch).toHaveAttribute('aria-pressed','true');await expect(page.getByTestId('right-headlamp-status')).toHaveClass('dim');
  // Current from the same resistive branch as the 9.20 V measurement.
  await meterSettings.click();await meterMode.selectOption('clamp');
  await page.getByTestId('hud-clamp-zero').click();await meterSettings.click();
  await aimAndUseFast(page,.68,1.01,.80,'Провод правой фары');
  await expect(page.getByTestId('hud-meter')).toContainText('3.07');
  await canvas.focus();await page.keyboard.press('q');await meterSettings.click();await meterMode.selectOption('V');await meterSettings.click();
  await aimAndUseFast(page,...relaySource.jumper.extraPoint.position,relaySource.jumper.extraPoint.label);
  await aimAndUseFast(page,...groundSource.probe.position,groundSource.probe.label);
  await expect(page.getByTestId('hud-meter')).toContainText('9.20');
  await canvas.focus();await page.keyboard.press('r');await expect(page.getByTestId('hud-meter-records')).toContainText('1');
  await testInfo.attach('desktop-held-meter-drawer-closed',{body:await page.screenshot(),contentType:'image/png'});
  await openPanel(page);await expect(page.getByRole('button',{name:'Журнал 1',exact:true})).toBeVisible();
  // Simulate one genuine old v1 observation by removing only its new
  // optional metadata before reload; game slots and event identity stay real.
  const older=await page.evaluate(()=>{const key='contact-action-log-v1',log=JSON.parse(localStorage.getItem(key));const event=log.events.find(e=>e.kind==='session'&&e.name==='page-load');delete event.detail.viewport;localStorage.setItem(key,JSON.stringify(log));return {id:event.session+':'+event.seq};});
  await page.reload();
  await expect(canvas).toHaveCount(1);
  await expect(page.getByTestId('diagnostic-panel')).toBeHidden();await openPanel(page);
  await phase('Диагностика');
  timing('initial measurement and reload');
  // The ordinary journey checks only a readable local JSON save and actual
  // reload. Cross-tab/backup stress scenarios remain optional diagnostics.
  await groundRepairTarget(page);
  const ground=id=>page.getByTestId('ground-'+id);
  await ground('detach').click();await expect(page.getByTestId('message')).toContainText('Выключи фары');await phase('Диагностика');
  await ground('load').click();await ground('clear').click();await ground('power').click();await ground('detach').click();await phase('Ремонт');
  await cleanGroundContact(page);await phase('Контроль результата');
  await page.getByTestId('contact-back-order').click();await page.getByTestId('order-issue').click();await expect(page.getByTestId('message')).toContainText('включи фары');
  await groundRepairTarget(page);await ground('power').click();await ground('load').click();await expect(page.getByTestId('right-headlamp-status')).toHaveAttribute('class','on');
  // Reopen a healthy connection, inspect it and reseat without undoing the prior repair.
  await ground('load').click();await ground('power').click();await ground('detach').click();await page.getByTestId('contact-area-face').click();await expect(page.getByTestId('contact-inspection')).toContainText('Видимых повреждений и следов перегрева нет');await page.getByTestId('contact-method-reseat').click();await page.getByTestId('contact-assemble').click();await ground('power').click();await ground('load').click();await expect(page.getByTestId('right-headlamp-status')).toHaveAttribute('class','on');
  await page.getByTestId('contact-back-order').click();await page.getByTestId('order-issue').click();await phase('Заказ выдан');
  await expect(page.locator('.status')).toContainText('100 XP');
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('contact-save-v1')||'null'));
  expect(saved?.xp).toBe(100);
  timing('normal repair, retest and handover');
  await page.reload();await openPanel(page);await phase('Заказ выдан');
  await expect(page.locator('.status')).toContainText('100 XP');
  await expect(page.getByLabel('Выбор следующего заказа')).toHaveCount(0);await expect(page.getByTestId('next-order-guidance')).toBeVisible();
  await phase('Заказ выдан');expect(await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('contact-save-v1')||'null');return s&&{xp:s.xp,phase:s.phase,history:s.history};})).toEqual({xp:saved.xp,phase:saved.phase,history:saved.history});
  await page.getByRole('button',{name:'КПК',exact:true}).click();
  await expect(page.locator('.archive-order')).toHaveCount(1);
  timing('same-tab reload and archive');
  const beforeCourse=await browserLoad(page);
  expect(beforeCourse.js.filter(r=>rareChunk.test(r.path))).toEqual([]);
  const worldHandle=await canvas.elementHandle();
  // Hold just the requested lazy chunk so the localized loading affordance is exercised.
  let release;
  const gate=new Promise(resolve=>{release=resolve;});
  await page.route('**/CoursePanel-*.js',async route=>{await gate;await route.continue();});
  try {
    await page.getByTestId('course-map-open').click();
    await expect(page.getByTestId('panel-loading')).toBeVisible();
    await expect(page.getByRole('button',{name:'Заказ',exact:true})).toBeVisible();
    expect(await worldHandle.evaluate(el=>el.isConnected)).toBeTruthy();
    await expect(page.locator('.status')).toContainText('100 XP');
  } finally {release();}
  const source=readCourseRegistry();
  const expected=source.map(({id,sourceSha,questionSha,reviewStatus})=>({id,sourceSha,questionSha,reviewStatus}));
  const cards=page.locator('.course-panel [data-module-id]');
  await expect(cards).toHaveCount(expected.length);
  expect(await cards.evaluateAll(xs=>xs.map(x=>({id:x.dataset.moduleId,sourceSha:x.dataset.sourceSha,questionSha:x.dataset.questionSha,reviewStatus:x.dataset.reviewStatus})))).toEqual(expected);
  await expect(page.getByTestId('course-editorial-summary')).toContainText(source.filter(m=>m.editorialReviewed).length+'/'+source.length);
  const afterCourse=await browserLoad(page);
  expect(afterCourse.js.some(r=>/\/CoursePanel-[^/]+\.js$/.test(r.path))).toBeTruthy();
  await testInfo.attach('demand-loaded-course',{body:JSON.stringify({before:beforeCourse,after:afterCourse},null,2),contentType:'application/json'});
  timing('lazy course');
  await page.getByRole('button',{name:'Заказ',exact:true}).click();
  await phase('Заказ выдан');
  await expect(page.locator('.status')).toContainText('100 XP');
  expect(await worldHandle.evaluate(el=>el.isConnected)).toBeTruthy();
  // Export the actual retained local journal after the real refusal,
  // measurement, repair and multiple reloads. No synthetic records or save edits.
  await page.getByRole('button',{name:/^Журнал \d+$/}).click();
  await expect(page.getByTestId('journal-action-log')).toBeVisible();
  const [logDownload]=await Promise.all([page.waitForEvent('download'),page.getByTestId('journal-action-log').click()]);
  expect(logDownload.suggestedFilename()).toBe('contact-actions.json');
  const log=JSON.parse(await readFile(await logDownload.path(),'utf8'));
  expect(log.schema).toBe('contact.action-log');expect(log.version).toBe(1);
  expect(log.build.asset).toMatch(/^index-[A-Za-z0-9_-]+\.js$/);
  expect(log.build.sha).toBeNull();expect(log.build.provenance).toBe('entry-asset-only');
  expect(log.events.length).toBeGreaterThan(8);expect(log.events.length).toBeLessThanOrEqual(log.retention.maxEvents);
  expect(log.events.filter(e=>e.kind==='session'&&e.name==='page-load'&&e.mode==='normal').length).toBeGreaterThanOrEqual(2);
  const ids=log.events.map(e=>e.session+':'+e.seq);expect(new Set(ids).size).toBe(ids.length);
  const seq=new Map(),invalidOrder=[];for(const event of log.events){if(!(event.seq>(seq.get(event.session)||0))||!Number.isFinite(Date.parse(event.at)))invalidOrder.push(event.session+':'+event.seq);seq.set(event.session,event.seq);}expect(invalidOrder).toEqual([]);
  const accepted=log.events.filter(e=>e.kind==='action'&&e.name==='start'&&e.detail?.outcome==='applied');expect(accepted).toHaveLength(1);expect(accepted[0].detail).toMatchObject({origin:'world',input:'key',target:'master'});
  const rejected=log.events.find(e=>e.kind==='action'&&e.name==='groundDetach'&&e.detail?.outcome==='feedback-only'&&e.feedback?.includes('Выключи фары'));
  expect(rejected).toBeTruthy();expect(rejected.context.orderUid).toBe('order.0001');expect(rejected.context.phase).toBe('diagnose');expect(rejected.detail.origin).toBe('popup');expect(rejected.detail.input).toBe('unknown');
  const measured=log.events.find(e=>e.kind==='action'&&e.name==='measure'&&e.detail?.observed?.value===9.2&&e.context.red==='lampPlus'&&e.context.black==='lampMinus');
  expect(measured).toBeTruthy();expect(measured.context.meterMode).toBe('V');expect(measured.detail.observed.unit).toBe('В');expect(measured.feedback).toContain('Записано');
  expect(measured.detail).toMatchObject({origin:'world',input:'key',control:'record',target:'recordMeter'});
  expect(log.events.filter(e=>e.kind==='action'&&e.name==='measure'&&e.detail?.origin==='world'&&e.detail?.input==='key'&&e.detail?.observed?.value===9.2)).toHaveLength(1);
  const misses=log.events.filter(e=>e.kind==='world'&&e.name==='interaction-miss'&&e.detail?.input==='key');
  expect(misses).toHaveLength(1);expect(misses[0].detail).toMatchObject({origin:'world',control:'use',reason:'no-target',outcome:'not-applied'});
  expect(log.events.find(e=>e.session+':'+e.seq===older.id).detail.viewport).toBeUndefined();
  expect(log.events.some(e=>e.name==='page-load'&&e.detail?.viewport?.widthBucket===1300&&e.detail?.viewport?.heightBucket===900)).toBeTruthy();
  expect(log.events.some(e=>e.name==='popup-open'&&e.detail?.popup==='contact'&&e.detail?.anchor==='groundService')).toBeTruthy();
  expect(log.events.some(e=>e.name==='popup-close'&&e.detail?.popup==='contact')).toBeTruthy();
  expect(log.events.some(e=>e.kind==='ui'&&e.name==='panel-open')).toBe(true);
  expect(log.events.some(e=>e.kind==='save')).toBe(true);
  const forbidden=new Set(['variant','guess','fault','history','saveRevision','customerUid','vehicleUid','raw','password','email','cash','xp','clientX','clientY','coordinates','keyCode','key']);
  const leaked=[];const checkKeys=v=>{if(v&&typeof v==='object')for(const [key,value] of Object.entries(v)){if(forbidden.has(key))leaked.push(key);checkKeys(value);}};
  checkKeys(log);expect(leaked).toEqual([]);
  await expect(page.locator('.status')).toContainText('100 XP');
  await testInfo.attach('actual-local-action-log',{body:JSON.stringify(log,null,2),contentType:'application/json'});
  expect(errors).toEqual([]);
  timing('journal export and errors');
});

test.describe('mobile', () => {
  test.use({isMobile:true, hasTouch:true, viewport:{width:390,height:844}, screen:{width:390,height:844}, deviceScaleFactor:1});
  test('real touch: PDA reference and specialist accessibility baseline', async ({page}, testInfo) => {
    const errors = watchErrors(page);
    await page.goto('/');
    await expect(page.locator('canvas[data-ready="true"]')).toHaveCount(1);
    await expect(page.getByTestId('diagnostic-panel')).toBeHidden();
    await expect.poll(async()=>['owner','guarded'].includes(await page.getByTestId('save-writer').getAttribute('data-mode'))).toBe(true);
    for(const width of [390,360]){
      await page.setViewportSize({width,height:844});
      const header=await page.locator('.top').evaluate(el=>{
        const box=e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height};};
        const save=el.querySelector('[data-testid="save-writer"]');
        return {brand:box(el.querySelector('.brand')),panel:box(el.querySelector('.panel-toggle')),status:box(el.querySelector('.status')),header:box(el),save:box(save),saveClip:getComputedStyle(save).clipPath,mode:save.dataset.mode,overflow:document.documentElement.scrollWidth>innerWidth+1};
      });
      expect(header.overflow).toBe(false);
      expect(Math.abs((header.brand.top+header.brand.bottom)-(header.panel.top+header.panel.bottom))/2).toBeLessThanOrEqual(1);
      expect(header.panel.height).toBeGreaterThanOrEqual(44);
      expect(header.status.top).toBeGreaterThanOrEqual(Math.max(header.brand.bottom,header.panel.bottom)-1);
      expect(header.header.bottom-header.status.bottom).toBeLessThanOrEqual(8);
      expect(header.save.width).toBeLessThanOrEqual(1);expect(header.save.height).toBeLessThanOrEqual(1);
      expect(header.saveClip).not.toBe('none');expect(['owner','guarded']).toContain(header.mode);
    }
    await page.setViewportSize({width:390,height:844});
    await testInfo.attach('mobile-immersive-closed',{body:await page.screenshot(),contentType:'image/png'});
    const canvas=page.getByTestId('workshop-canvas');
    await expect(canvas).toHaveAttribute('data-position',/\d/);await canvas.focus();
    await page.keyboard.press('KeyI');
    await expect(page.getByRole('dialog',{name:'Панель диагностики'})).toBeVisible();
    await expect(page.locator('.world')).toHaveAttribute('inert','');
    const stationary=await page.getByTestId('workshop-canvas').getAttribute('data-position');
    await page.keyboard.down('w');await page.waitForTimeout(350);await page.keyboard.up('w');
    await expect(page.getByTestId('workshop-canvas')).toHaveAttribute('data-position',stationary);
    await page.getByRole('button', {name:'КПК',exact:true}).tap();
    await page.getByTestId('terminal-reference-open').tap();
    const query=page.getByTestId('terminal-query');
    await query.fill('31');await expect(page.getByTestId('terminal-31')).toContainText('Масса');
    // The physical I key remains normal editing input; Escape is a drawer action.
    await query.press('End');await query.press('i');await expect(query).toHaveValue('31i');
    await expect(page.getByTestId('diagnostic-panel')).toBeVisible();
    await query.fill('31');await expect(query).toBeFocused();
    await query.press('Escape');
    await expect(page.getByTestId('diagnostic-panel')).toBeHidden();
    await expect(canvas).toBeFocused();await expect(canvas).toHaveAttribute('data-position',stationary);
    await expect(page.locator('.status')).toContainText('0 XP');
    await page.getByTestId('panel-toggle').tap();
    await expect(query).toHaveValue('31');await expect(page.getByTestId('terminal-31')).toContainText('Масса');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBeTruthy();
    const mobile=await scrollGeometry(page);
    expect(mobile.panel.overflowY).toBe('auto');
    expect(mobile.root.scrollHeight).toBeLessThanOrEqual(mobile.root.clientHeight+1);
    await page.locator('.console').evaluate(e=>{e.scrollTop=e.scrollHeight;});
    const mobileBottom=await scrollGeometry(page);
    expect(mobileBottom.root.scrollTop).toBe(0);
    expect(mobileBottom.footer.bottom).toBeLessThanOrEqual(mobileBottom.panel.bottom+1);
    await testInfo.attach('mobile-scroll-geometry',{body:JSON.stringify({before:mobile,after:mobileBottom},null,2),contentType:'application/json'});
    await testInfo.attach('mobile-drawer-scroll',{body:await page.screenshot(),contentType:'image/png'});
    // Short landscape previously measured a 346px rail inside a 320px drawer.
    // Keep the navigation within view and preserve 44px touch targets.
    await page.setViewportSize({width:740,height:320});
    await expect(page.getByRole('dialog',{name:'Панель диагностики'})).toBeVisible();
    const landscape=await scrollGeometry(page),rail=await page.locator('.panel-tabs').evaluate(e=>{
      const bounds=e.getBoundingClientRect();
      return {clientHeight:e.clientHeight,scrollHeight:e.scrollHeight,scrollTop:e.scrollTop,overflowY:getComputedStyle(e).overflowY,
        controls:[...e.querySelectorAll('button')].map(b=>{const r=b.getBoundingClientRect();return {label:b.getAttribute('aria-label')||b.innerText,width:r.width,height:r.height,inside:r.top>=bounds.top-1&&r.bottom<=bounds.bottom+1&&r.left>=bounds.left-1&&r.right<=bounds.right+1};})};
    });
    expect(landscape.viewport.height).toBe(320);
    expect(landscape.root.scrollHeight).toBeLessThanOrEqual(landscape.root.clientHeight+1);
    expect(landscape.panel.overflowY).toBe('auto');
    expect(landscape.panel.scrollHeight).toBeGreaterThan(landscape.panel.clientHeight);
    expect(rail.controls).toHaveLength(6);
    expect(rail.controls.every(b=>b.inside&&b.width>=44&&b.height>=44)).toBeTruthy();
    expect(rail.scrollHeight).toBeLessThanOrEqual(rail.clientHeight+1);
    await testInfo.attach('mobile-landscape-scroll-geometry',{body:JSON.stringify({landscape,rail},null,2),contentType:'application/json'});
    console.log('Mobile landscape scroll: '+JSON.stringify({viewport:landscape.viewport,root:landscape.root,panel:landscape.panel,rail}));
    await page.setViewportSize({width:390,height:844});
    // Report current accessibility debt from the specialist engine, rather than
    // inventing more bespoke DOM assertions or claiming legacy views are WCAG compliant.
    const result = await new AxeBuilder({page})
      .withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa'])
      .analyze();
    await testInfo.attach('axe-reference-mobile', {body:JSON.stringify(result,null,2), contentType:'application/json'});
    console.log('axe-core baseline: '+result.violations.map(v => v.id+' ('+v.nodes.length+')').join(', '));
    await page.getByRole('button',{name:'Назад в КПК', exact:true}).tap();
    await page.getByRole('button',{name:'Заказ', exact:true}).tap();
    await expect(page.getByTestId('phase')).toHaveAttribute('data-phase','intro');
    await acceptFirstOrder(page,{touch:true,onWorkshop:()=>captureWorkshopSpawn(page,testInfo,'mobile-vaz-2101-workshop-spawn',{touch:true})});
    await expect(page.getByTestId('workshop-canvas')).toHaveAttribute('data-car-model','vehicle.model.vaz-2101');
    await expect(page.getByTestId('client-card')).toContainText('ВАЗ-2101');
    await expect(page.getByTestId('ground-world-info')).toBeVisible();
    const originalWidth=(await page.locator('.console').boundingBox()).width;
    await page.getByTestId('order-scheme-open').tap();
    const sheet=page.getByRole('dialog',{name:'Схема текущего заказа'});
    await expect(sheet).toBeVisible();await expect(page.locator('.world')).toHaveAttribute('inert','');
    await expect(sheet.getByTestId('phase')).toBeHidden();await expect(sheet.getByTestId('export-action-log')).toBeHidden();
    expect((await sheet.locator('.wiring-diagram').boundingBox()).width).toBeGreaterThan(originalWidth);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
    await expect(page.getByTestId('schematic-point-lampPlus')).not.toHaveAttribute('role','button');await expect(page.getByTestId('schematic-meter')).toHaveCount(0);
    await testInfo.attach('separate-schematic-mobile',{body:await page.screenshot(),contentType:'image/png'});
    await sheet.getByTestId('schematic-zoom-in').tap();
    await expect(sheet.getByTestId('schematic-zoom')).toHaveText('125%');
    const pan=await sheet.getByTestId('schematic-viewport').evaluate(el=>({width:el.clientWidth,content:el.scrollWidth}));
    expect(pan.content).toBeGreaterThan(pan.width);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
    await sheet.getByTestId('schematic-zoom-fit').tap();
    await expect(sheet.getByTestId('schematic-zoom')).toHaveText('100%');
    await expect(page.getByTestId('schematic-meter')).toHaveCount(0);
    await page.getByRole('button',{name:'Вернуться к заказу',exact:true}).tap();
    await expect(sheet).toHaveCount(0);await expect(page.getByTestId('ground-world-info')).toBeVisible();
    await expect(page.getByTestId('phase')).toHaveAttribute('data-phase','diagnose');await expect(page.getByTestId('export-action-log')).toBeVisible();
    await page.getByTestId('panel-close').tap();
    await expect(page.getByTestId('diagnostic-panel')).toBeHidden();
    await expect(page.locator('.world')).not.toHaveAttribute('inert','');
    await groundRepairTarget(page,{touch:true});await expect(page.getByTestId('ground-detach')).toBeVisible();await closeGroundInspection(page,{touch:true});
    await page.getByTestId('panel-toggle').tap();await expect(page.getByRole('button',{name:'Журнал 0',exact:true})).toBeVisible();
    await page.getByTestId('panel-close').tap();await expect(page.getByTestId('panel-toggle')).toBeFocused();
    expect(errors).toEqual([]);
  });
});
