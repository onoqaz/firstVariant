import {test,expect} from '@playwright/test';
import {openNtcInspection,closeNtcInspection,openHarnessInspection,closeHarnessInspection,openBodyInspection,closeBodyInspection} from '../family/spatial.mjs';
import {controls,openPanel,playerSlots,watchErrors,bagTool} from '../family/support.mjs';
import {loadHistoricalCampaigns} from './historicalCampaign.mjs';

// Reuse the original actual 390×844 normal-campaign snapshots. The family
// signal test already proves the independent CDP cable drag; here the unique
// obligation is that genuine persisted normal state survives import/reload,
// including newly produced intermediate repair saves in two cases.
test.describe.configure({timeout:90000});
test.use({viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
const handles=['mobile-scope','mobile-wire','mobile-x2','mobile-ntc','mobile-trim','mobile-timing'];
let fixtures;
test.beforeAll(async()=>{fixtures=await loadHistoricalCampaigns(handles);});
const normalize=s=>{const {saveRevision,...rest}=s;return rest;};
const readState=async page=>{const [primary,backup]=await playerSlots(page);return primary&&primary===backup?JSON.parse(primary):null;};
const phaseText={diagnose:'Диагностика',repair:'Согласованный ремонт'};
const ready=async page=>{
 await openPanel(page);
 await expect(page.locator('canvas[data-ready="true"]')).toHaveCount(1);
 await expect.poll(async()=>['owner','guarded'].includes(await page.getByTestId('save-writer').getAttribute('data-mode'))).toBe(true);
};
async function restore(page,testInfo,handle,panel){
 const source=fixtures.get(handle);if(!source)throw Error('Missing verified mobile fixture '+handle);
 testInfo.annotations.push({type:'historical-fixture',description:source.row.handle+'@'+source.source.sha},
  {type:'historical-source-run',description:source.source.runId+'/'+source.source.attempt},
  {type:'historical-artifact',description:String(source.artifactId)+' sha256:'+source.zipSha256},
  {type:'historical-file-sha256',description:source.row.sha256});
 await page.goto('/');await ready(page);
 expect(await page.evaluate(()=>typeof window.contactDebug)).toBe('undefined');
 expect(await playerSlots(page)).toEqual([null,null]);
 // No localStorage injection: the actual verified campaign enters through
 // the same file input and explicit replacement confirmation as a player.
 page.once('dialog',dialog=>dialog.accept());
 await page.getByLabel('Загрузить сохранение',{exact:true}).setInputFiles({name:handle+'.json',mimeType:'application/json',buffer:source.bytes});
 await expect(page.getByTestId('save-status')).toContainText('Сохранено');
 const check=()=>expect.poll(async()=>{const state=await readState(page);return state?normalize(state):null;}).toEqual(normalize(source.state));
 await check();await page.reload();await ready(page);await check();
 await expect(page.getByTestId('client-card')).toHaveAttribute('data-order-uid',source.row.orderUid);
 await expect(page.getByTestId('phase')).toContainText(phaseText[source.row.phase]);
 await expect(page.getByTestId(panel)).toBeVisible();
 return source;
}
const fit=page=>expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
const tap=(page,id)=>page.getByTestId(id).tap();
const screenshot=async(page,testInfo,label)=>{await testInfo.attach(label,{body:await page.screenshot(),contentType:'image/png'});};
async function unchangedCareer(page,source){
 await expect(page.getByTestId('phase')).toContainText(phaseText[source.row.phase]);
 await expect.poll(async()=>{const s=await readState(page);return s?{xp:s.xp,cash:s.cash,completed:s.completed,history:s.history,purchases:s.purchaseCareer}:null;})
  .toEqual({xp:source.state.xp,cash:source.state.cash,completed:source.state.completed,history:source.state.history,purchases:source.state.purchaseCareer});
}
// These two repairs exercise a *new* save made by actual player actions,
// not just restoration of a historical source. Close the old tab and acquire
// the actual normal writer in a fresh tab in the same browser profile.
async function reopenCurrent(page,source,workKey,panel){
 await expect.poll(async()=>{
  const state=await readState(page);return !!state&&state.phase==='repair'&&JSON.stringify(state[workKey])!==JSON.stringify(source.state[workKey]);
 }).toBe(true);
 const before=await readState(page);
 await unchangedCareer(page,source);
 const context=page.context();await page.close();
 const resumed=await context.newPage(),errors=watchErrors(resumed);
 await resumed.goto('/');await ready(resumed);
 await expect.poll(async()=>{const state=await readState(resumed);return state?normalize(state):null;}).toEqual(normalize(before));
 await expect(resumed.getByTestId('client-card')).toHaveAttribute('data-order-uid',source.row.orderUid);
 await expect(resumed.getByTestId('phase')).toContainText('Согласованный ремонт');
 await expect(resumed.getByTestId(panel)).toBeVisible();
 expect(await resumed.evaluate(()=>typeof window.contactDebug)).toBe('undefined');
 return {resumed,errors};
}
async function completedOnce(page,source,workKey){
 await expect(page.getByTestId('phase')).toContainText('Заказ выдан');
 await expect.poll(async()=>{
  const state=await readState(page);return state?{xp:state.xp,cash:state.cash,completed:state.completed,prior:state.history.slice(0,-1),uid:state.history.at(-1)?.orderUid,work:!!state.history.at(-1)?.[workKey]}:null;
 }).toEqual({xp:source.state.xp+100,cash:source.state.cash+1500,completed:[...source.state.completed,source.state.seed],prior:source.state.history,uid:source.row.orderUid,work:true});
}
test('genuine scope checkpoint: touch connection and saved scope record after real import/reload',async({page},testInfo)=>{
 const errors=watchErrors(page),source=await restore(page,testInfo,'mobile-scope','scope-instrument');
 await page.locator('.scope-wiring-graphic').scrollIntoViewIfNeeded();
 // Tap selection is the accessible alternative. Actual drag is separately
 // verified on 390×844 in family/signal; no repeat of its CDP sequence here.
 for(const [lead,node] of [['B','scopeSource'],['A','scopeReceived'],['ref','scopeGround']]){
  await tap(page,'scope-lead-'+lead);await tap(page,'scope-node-'+node);
  await expect(page.getByTestId('scope-node-'+node)).toHaveAttribute('data-attached',lead);
 }
 await expect(page.getByTestId('scope-capture-status')).toContainText('можно записывать');
 await expect(page.getByTestId('scope-trace-A')).toHaveCount(1);await expect(page.getByTestId('scope-trace-B')).toHaveCount(1);
 await fit(page);await page.getByRole('button',{name:'Записать два канала осциллографа',exact:true}).tap();
 await expect(page.getByTestId('signal-checklist')).toContainText('1/3');await screenshot(page,testInfo,'scope-restored-touch');await unchangedCareer(page,source);expect(errors).toEqual([]);
});
test('genuine wire checkpoint: new touch cut/strip save, fresh-tab resume and real completion',async({page},testInfo)=>{
 test.setTimeout(150000);
 const errors=watchErrors(page),source=await restore(page,testInfo,'mobile-wire','harness-summary');await expect(page.getByTestId('harness-repair')).toHaveCount(0);await openHarnessInspection(page,{touch:true});
 const route=page.locator('.harness-route').first();await route.scrollIntoViewIfNeeded();const rb=await route.boundingBox();expect(rb&&rb.x>=0&&rb.x+rb.width<=391).toBeTruthy();
 await screenshot(page,testInfo,'wire-route');
 await bagTool(page,'harness-cutters',{touch:true});await tap(page,'harness-segment-s2');await expect(page.getByTestId('harness-stage')).toContainText('Подбери вставку');
 await tap(page,'harness-wire-A');await bagTool(page,'harness-stripper',{touch:true});await tap(page,'harness-joint-left');
 await expect(page.getByTestId('harness-joint-left')).toContainText('✓');
 const splice=page.locator('.harness-splice');await splice.scrollIntoViewIfNeeded();const sb=await splice.boundingBox();expect(sb&&sb.x>=0&&sb.x+sb.width<=391).toBeTruthy();
 await screenshot(page,testInfo,'wire-splice');
 const {resumed:p,errors:after}=await reopenCurrent(page,source,'harness','harness-summary');await openHarnessInspection(p,{touch:true});
 const h=id=>id.startsWith('tool-')?bagTool(p,'harness-'+id.slice(5),{touch:true}):tap(p,'harness-'+id),{click,phase,chooseMode,measure}=controls(p);
 await expect(p.getByTestId('harness-joint-left')).toContainText('✓');
 await h('joint-right');await expect(p.getByTestId('harness-stage')).toContainText('термоусадку');
 await h('tool-sleeve');await h('joint-left');await h('joint-right');
 await h('tool-crimper');await h('joint-left');await h('joint-right');
 await h('tool-heater');await h('joint-left');await h('joint-right');
 await h('tool-inspect');await h('joint-left');await h('joint-right');
 await closeHarnessInspection(p,{touch:true});await openPanel(p);await click('Подключить питание цепи');await expect(p.getByTestId('message')).toContainText('Жгут разъединён');await openHarnessInspection(p,{touch:true});
 await h('end-F1');await h('end-L1');await closeHarnessInspection(p,{touch:true});await openPanel(p);await click('Восстановить провод');await phase('Контроль результата');
 await click('Выдать автомобиль');await phase('Контроль результата');
 await click('Подключить питание цепи');await click('Включить фары');await chooseMode('V');
 await measure('lampPlus','lampMinus','12.40',{clear:false});await click('Выдать автомобиль');
 await completedOnce(p,source,'harness');await screenshot(p,testInfo,'wire-fresh-tab-done');
 expect([...errors,...after]).toEqual([]);
 await p.close();
});
test('genuine X2 checkpoint: new touch crimp save, fresh-tab resume and real completion',async({page},testInfo)=>{
 test.setTimeout(150000);
 const errors=watchErrors(page),source=await restore(page,testInfo,'mobile-x2','body-summary');await openBodyInspection(page,{touch:true});
 await expect(page.getByTestId('connector-part-A')).toHaveAttribute('aria-pressed','true');
 await bagTool(page,'connector-stripper',{touch:true});await tap(page,'connector-wire');await expect(page.getByTestId('connector-stage')).toContainText('матрицей X2');
 await bagTool(page,'connector-crimper',{touch:true});await tap(page,'connector-wire');await expect(page.getByTestId('connector-stage')).toContainText('Осмотри обжим');
 await page.getByTestId('connector-stage').scrollIntoViewIfNeeded();expect(await page.getByTestId('connector-repair').evaluate(el=>el.scrollWidth<=el.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await screenshot(page,testInfo,'connector-crimp');
 const {resumed:p,errors:after}=await reopenCurrent(page,source,'doorWork','body-summary');await openBodyInspection(p,{touch:true});
 const c=id=>id.startsWith('tool-')?bagTool(p,'connector-'+id.slice(5),{touch:true}):tap(p,'connector-'+id),{click,phase,chooseMode,measure}=controls(p);
 const clear=()=>p.getByTestId('instrument-panel').getByRole('button',{name:'Снять щупы',exact:true}).tap();
 // Part options exist only in extracted stage. The crimped stage retains
 // the selected part in the real save and exposes the wire/inspection cue.
 await expect.poll(async()=>{const c=(await readState(p))?.doorWork?.connector;return c?{stage:c.stage,part:c.part,chosen:c.chosen,tool:c.tool}:null;}).toEqual({stage:'crimped',part:'A',chosen:'1',tool:'crimper'});
 await expect(p.getByTestId('connector-part-A')).toHaveCount(0);
 await expect(p.getByTestId('connector-wire')).toBeVisible();
 await expect(p.getByTestId('connector-selected-tool')).toContainText('Клещи X2');
 await expect(p.getByTestId('connector-stage')).toContainText('Осмотри обжим');
 await c('tool-inspect');await c('wire');await c('1-front');await c('pull');
 await c('lock');await expect(p.getByTestId('message')).toContainText('четыре');
 await c('tool-tester');
 for(const pos of ['A','B']){
  const slider=p.getByTestId('connector-bend');await slider.press(pos==='A'?'Home':'End');await expect(slider).toHaveValue(pos==='A'?'0':'1');
  for(const pin of ['1','2']){await c(pin+'-front');await c(pin+'-rear');}
 }
 await expect(p.getByTestId('connector-read-1-1-B')).toHaveText('Замкнута');
 await click('Подключить питание цепи');await expect(p.getByTestId('message')).toContainText('X2 разъединён');
 await c('lock');await c('unplug');await click('Подтвердить ремонт X2');await phase('Контроль результата');
 await click('Подключить питание цепи');await click('Подать команду приводу');
 for(const pos of ['A','B']){
  await click('Положение двери '+pos);await chooseMode('V');await measure('doorMotorPlus','doorMotorMinus','12.40',{clear:false});await clear();
  await chooseMode('clamp');await p.getByTestId('wire-motorWire').click();await expect(p.getByTestId('meter-reading')).toContainText('4.00');await p.getByTestId('measure').click();await clear();
  await click('Записать движение');
 }
 // Existing normal/family contract also requires repeatability A→B→A.
 await click('Положение двери A');await chooseMode('V');await measure('doorMotorPlus','doorMotorMinus','12.40',{clear:false});await clear();
 await expect(p.getByTestId('door-trace')).toContainText('3/3');
 await expect(p.getByRole('button',{name:'Выдать автомобиль',exact:true})).toBeDisabled();await expect(p.getByTestId('body-issue-readiness')).toContainText('направляющей');
 await click('Остановить привод');await click('Отключить питание цепи');await click('Независимый контроль направляющей');
 await expect(p.getByTestId('body-checklist')).toContainText('7/7');await click('Выдать автомобиль');
 await closeBodyInspection(p,{touch:true});await openPanel(p);await completedOnce(p,source,'doorWork');await screenshot(p,testInfo,'connector-fresh-tab-done');
 expect([...errors,...after]).toEqual([]);
 await p.close();
});
test('genuine NTC checkpoint: two touch probes and reference 31 without altering diagnostic state',async({page},testInfo)=>{
 const errors=watchErrors(page),source=await restore(page,testInfo,'mobile-ntc','ntc-order');await openNtcInspection(page,{touch:true});
 await tap(page,'ntc-node-ntcPin1');await tap(page,'ntc-node-ntcPin2');await expect(page.getByTestId('meter-reading')).toContainText('660.00');await tap(page,'measure');
 await fit(page);await page.getByTestId('ntc-work').locator('svg.ntc-schematic').scrollIntoViewIfNeeded();await screenshot(page,testInfo,'ntc-touch');await closeNtcInspection(page,{touch:true});await openPanel(page);
 const beforeReference=await playerSlots(page);
 await page.getByRole('button',{name:'КПК',exact:true}).tap();await tap(page,'terminal-reference-open');await tap(page,'terminal-query');await page.getByTestId('terminal-query').fill('31');
 await expect(page.getByTestId('terminal-31')).toContainText('Масса');await fit(page);await page.getByTestId('terminal-31').scrollIntoViewIfNeeded();await screenshot(page,testInfo,'terminal31');
 await page.getByRole('button',{name:'Назад в КПК',exact:true}).tap();await page.getByRole('button',{name:'Заказ',exact:true}).tap();await expect(page.getByTestId('ntc-order')).toBeVisible();
 expect(await playerSlots(page)).toEqual(beforeReference);await unchangedCareer(page,source);expect(errors).toEqual([]);
});
test('genuine M44 checkpoint: real touch bank refusal and B1 PID record',async({page},testInfo)=>{
 const errors=watchErrors(page),source=await restore(page,testInfo,'mobile-trim','trim-order');
 await tap(page,'trim-bank-B2');await expect(page.getByTestId('trim-loop')).toContainText('не поддерживается');
 await tap(page,'trim-bank-B1');await tap(page,'trim-pid-stft');await tap(page,'trim-capture');await expect(page.getByTestId('message')).toContainText('Записано');
 await fit(page);await screenshot(page,testInfo,'trim-touch');await unchangedCareer(page,source);expect(errors).toEqual([]);
});
test('genuine M43 checkpoint: touch two scope cursors and record angle',async({page},testInfo)=>{
 const errors=watchErrors(page),source=await restore(page,testInfo,'mobile-timing','timing-order');
 for(const [kind,ms] of [['spark',9],['tdc',10]]){
  await tap(page,'timing-cursor-'+kind);const graph=page.getByTestId('scope-display');await graph.scrollIntoViewIfNeeded();
  const point=await graph.evaluate((el,t)=>{const p=el.createSVGPoint();p.x=32+t/20*280;p.y=58;const q=p.matrixTransform(el.getScreenCTM());return {x:q.x,y:q.y};},ms);
  await page.touchscreen.tap(point.x,point.y);
 }
 await expect(page.getByTestId('scope-capture-status')).toContainText('можно записывать');
 await page.getByRole('button',{name:'Записать измеренный угол',exact:true}).tap();await expect(page.getByTestId('message')).toContainText('Записано');
 await fit(page);await screenshot(page,testInfo,'timing-touch');await unchangedCareer(page,source);expect(errors).toEqual([]);
});
