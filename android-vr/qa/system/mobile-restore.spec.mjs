import {test,expect} from '@playwright/test';
import {openPanel,playerSlots,watchErrors} from '../family/support.mjs';
import {loadHistoricalCampaigns} from './historicalCampaign.mjs';

// Reuse the original actual 390×844 normal-campaign snapshots. The family
// signal test already proves the independent CDP cable drag; here the unique
// obligation is that genuine persisted normal state survives import/reload.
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
test('genuine wire checkpoint: actual touch cut, preparation and both narrow views',async({page},testInfo)=>{
 const errors=watchErrors(page),source=await restore(page,testInfo,'mobile-wire','harness-repair');
 const route=page.locator('.harness-route').first();await route.scrollIntoViewIfNeeded();const rb=await route.boundingBox();expect(rb&&rb.x>=0&&rb.x+rb.width<=391).toBeTruthy();
 await screenshot(page,testInfo,'wire-route');
 await tap(page,'harness-tool-cutters');await tap(page,'harness-segment-s2');await expect(page.getByTestId('harness-stage')).toContainText('Подбери вставку');
 await tap(page,'harness-wire-A');await tap(page,'harness-tool-stripper');await tap(page,'harness-joint-left');
 await expect(page.getByTestId('harness-joint-left')).toContainText('✓');
 const splice=page.locator('.harness-splice');await splice.scrollIntoViewIfNeeded();const sb=await splice.boundingBox();expect(sb&&sb.x>=0&&sb.x+sb.width<=391).toBeTruthy();
 await screenshot(page,testInfo,'wire-splice');await unchangedCareer(page,source);expect(errors).toEqual([]);
});
test('genuine X2 extracted terminal: touch wire preparation and crimp',async({page},testInfo)=>{
 const errors=watchErrors(page),source=await restore(page,testInfo,'mobile-x2','connector-repair');
 await expect(page.getByTestId('connector-part-A')).toHaveAttribute('aria-pressed','true');
 await tap(page,'connector-tool-stripper');await tap(page,'connector-wire');await expect(page.getByTestId('connector-stage')).toContainText('матрицей X2');
 await tap(page,'connector-tool-crimper');await tap(page,'connector-wire');await expect(page.getByTestId('connector-stage')).toContainText('Осмотри обжим');
 await page.getByTestId('connector-stage').scrollIntoViewIfNeeded();expect(await page.getByTestId('connector-repair').evaluate(el=>el.scrollWidth<=el.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await screenshot(page,testInfo,'connector-crimp');await unchangedCareer(page,source);expect(errors).toEqual([]);
});
test('genuine NTC checkpoint: two touch probes and reference 31 without altering diagnostic state',async({page},testInfo)=>{
 const errors=watchErrors(page),source=await restore(page,testInfo,'mobile-ntc','ntc-order');
 await tap(page,'ntc-node-ntcPin1');await tap(page,'ntc-node-ntcPin2');await expect(page.getByTestId('meter-reading')).toContainText('660.00');await tap(page,'measure');
 await fit(page);await page.getByTestId('ntc-order').locator('svg.ntc-schematic').scrollIntoViewIfNeeded();await screenshot(page,testInfo,'ntc-touch');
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
