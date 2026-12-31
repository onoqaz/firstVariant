import {test,expect} from '@playwright/test';
import {selectNextOrder} from '../family/spatial.mjs';
import {readFile} from 'node:fs/promises';
import {controls,openPanel,playerSlots,watchErrors} from '../family/support.mjs';
import {loadHistoricalCampaign} from './historicalCampaign.mjs';

const PRIMARY='contact-save-v1';
const normalize=s=>{const {saveRevision,...rest}=s;return rest;};
const state=async page=>{const [a,b]=await playerSlots(page);return a&&a===b?JSON.parse(a):null;};
async function ready(page){
 await openPanel(page);await expect(page.locator('canvas[data-ready="true"]')).toHaveCount(1);
 await expect(page.getByTestId('save-writer')).toHaveAttribute('data-mode',/owner|guarded/);
 expect(await page.evaluate(()=>typeof window.contactDebug)).toBe('undefined');
}
const exact=async(page,expected)=>expect.poll(async()=>{const s=await state(page);return s?normalize(s):null;}).toEqual(normalize(expected));
const archive=async(page,count)=>{
 await controls(page).click('КПК');await expect(page.locator('.archive-order')).toHaveCount(count);
 await controls(page).click('Заказ');
};
test('Genuine four-order backup recovery: close/reopen, isolated corrupt primary, next normal order repairs both copies',async({page,context},testInfo)=>{
 test.setTimeout(90000);
 const fixture=await loadHistoricalCampaign('career-04'),start=fixture.state;
 testInfo.annotations.push({type:'historical-fixture',description:fixture.row.handle+'@'+fixture.source.sha},
  {type:'historical-source-run',description:fixture.source.runId+'/'+fixture.source.attempt},
  {type:'historical-artifact',description:String(fixture.artifactId)+' sha256:'+fixture.zipSha256},
  {type:'historical-file-sha256',description:fixture.row.sha256});
 expect(start.xp).toBe(400);expect(start.completed).toHaveLength(4);expect(start.history).toHaveLength(4);
 const firstErrors=watchErrors(page);
 await page.goto('/');await ready(page);expect(await playerSlots(page)).toEqual([null,null]);
 page.once('dialog',dialog=>dialog.accept());
 await page.getByLabel('Загрузить сохранение',{exact:true}).setInputFiles({name:'career-04.json',mimeType:'application/json',buffer:fixture.bytes});
 await expect(page.getByTestId('save-status')).toContainText('Сохранено');await exact(page,start);
 const genuine=await playerSlots(page);expect(genuine[0]).toBeTruthy();expect(genuine[1]).toEqual(genuine[0]);
 await page.close();const reopened=await context.newPage(),errors=watchErrors(reopened),{click,phase}=controls(reopened);
 try{
  await reopened.goto('/');await ready(reopened);await phase('Заказ выдан');await exact(reopened,start);
  await expect(reopened.locator('.status')).toContainText('400 XP');await expect(reopened.getByTestId('campaign-progress')).toContainText('4/25');await archive(reopened,4);
  // Intentional fault injection into one known slot of this fresh isolated QA
  // browser only; no user storage, no artificial XP or archive records.
  await reopened.evaluate(key=>localStorage.setItem(key,'{broken'),PRIMARY);
  expect(await playerSlots(reopened)).toEqual(['{broken',genuine[1]]);
  await reopened.reload();await ready(reopened);await phase('Заказ выдан');
  await expect(reopened.getByTestId('save-status')).toContainText('резервной');
  await expect(reopened.locator('.status')).toContainText('400 XP');await expect(reopened.getByTestId('campaign-progress')).toContainText('4/25');
  await archive(reopened,4);expect(await playerSlots(reopened)).toEqual(['{broken',genuine[1]]);
  // An ordinary user action after recovery must write valid paired copies,
  // without changing the four recovered achievements or adding XP/records.
  await selectNextOrder(reopened,undefined,{accept:false});
  await phase('Знакомство');await expect(reopened.getByTestId('client-card')).toHaveAttribute('data-order-uid','order.0005');
  await expect(reopened.getByTestId('save-status')).toContainText('основная и резервная');
  const healed=await state(reopened);expect(healed).toBeTruthy();
  expect(healed).toMatchObject({xp:start.xp,cash:start.cash,completed:start.completed,history:start.history,orderUid:'order.0005',phase:'intro'});
  await reopened.reload();await ready(reopened);await phase('Знакомство');await exact(reopened,healed);
  expect(firstErrors.concat(errors)).toEqual([]);
 }finally{await reopened.close();}
});
test('Explicit lost-progress recovery: one-time real 400 XP, no archive fabrication, actual portable download and import',async({page,context},testInfo)=>{
 test.setTimeout(90000);
 const errors=watchErrors(page);
 await page.goto('/');await ready(page);expect(await playerSlots(page)).toEqual([null,null]);
 await expect(page.getByTestId('recover-intro')).toBeVisible();
 page.once('dialog',dialog=>dialog.accept());await page.getByTestId('recover-intro').click();
 await expect(page.locator('.status')).toContainText('400 XP');
 await expect(page.getByTestId('client-card')).toContainText('Марина');
 await expect(page.getByTestId('client-card')).toHaveAttribute('data-order-uid','order.0005');
 await expect(page.getByTestId('workshop-canvas')).toHaveAttribute('data-car-color','#a58b6e');
 await expect(page.getByTestId('save-status')).toContainText('основная и резервная');
 await expect(page.getByTestId('recover-intro')).toHaveCount(0);
 const recovered=await state(page);expect(recovered).toBeTruthy();
 expect(recovered).toMatchObject({xp:400,cash:6000,completed:[0,1,2,3],history:[],recoveredIntro:true,orderUid:'order.0005'});
 await controls(page).click('КПК');await expect(page.locator('.progress-book')).toContainText('4/25');
 await expect(page.locator('.archive-order')).toHaveCount(0);
 // This is the actual file produced by the normal export button, not a
 // copy of localStorage re-labelled as download.
 const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Скачать сохранение',exact:true}).click()]);
 expect(download.suggestedFilename()).toBe('contact-progress.json');
 const file=testInfo.outputPath('recovered-intro-v1.json');await download.saveAs(file);
 const exported=JSON.parse(await readFile(file,'utf8'));expect(exported).toEqual(recovered);
 await page.close();const reopened=await context.newPage(),reopenedErrors=watchErrors(reopened);
 try{
  await reopened.goto('/');await ready(reopened);await exact(reopened,recovered);
  await expect(reopened.locator('.status')).toContainText('400 XP');await expect(reopened.getByTestId('recover-intro')).toHaveCount(0);
  const revision=(await state(reopened)).saveRevision??0;
  reopened.once('dialog',dialog=>dialog.accept());await reopened.getByLabel('Загрузить сохранение',{exact:true}).setInputFiles(file);
  await expect(reopened.getByTestId('save-status')).toContainText('Сохранено');await exact(reopened,recovered);
  await expect.poll(async()=>((await state(reopened))?.saveRevision??0)>revision).toBe(true);
  await expect(reopened.locator('.status')).toContainText('400 XP');await expect(reopened.getByTestId('recover-intro')).toHaveCount(0);
  await controls(reopened).click('КПК');await expect(reopened.locator('.progress-book')).toContainText('4/25');await expect(reopened.locator('.archive-order')).toHaveCount(0);
  expect(errors.concat(reopenedErrors)).toEqual([]);
 }finally{await reopened.close();}
});
