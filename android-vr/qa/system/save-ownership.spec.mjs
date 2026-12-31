import {test,expect} from '@playwright/test';
import {openPanel,playerSlots,watchErrors} from '../family/support.mjs';
import {loadHistoricalCampaign} from './historicalCampaign.mjs';
import {localhostFor} from './qaLocalOrigin.mjs';

// Same secure localhost and panel-only browser as original marker 92.
// Multiple real tabs are necessary for Web Locks; rendering three worlds
// is not part of this save isolation contract.
test.use({launchOptions:{args:['--disable-webgl','--disable-dev-shm-usage']}});
const norm=s=>{const {saveRevision,...rest}=s;return rest;};
const current=async page=>{const [a,b]=await playerSlots(page);return a&&a===b?JSON.parse(a):null;};
test('Secure normal writer ownership: actual reset/reimport cannot be undone by stale tab; lock release transfers ownership',async({browser},testInfo)=>{
 test.setTimeout(120000);
 const source=await loadHistoricalCampaign('portable-25-purchase-3'),modern=source.state;
 testInfo.annotations.push({type:'historical-fixture',description:source.row.handle+'@'+source.source.sha},
  {type:'historical-source-run',description:source.source.runId+'/'+source.source.attempt},
  {type:'historical-artifact',description:String(source.artifactId)+' sha256:'+source.zipSha256},
  {type:'historical-file-sha256',description:source.row.sha256});
 const localhost=await localhostFor(process.env.BASE_URL||'http://web/');
 const context=await browser.newContext({viewport:{width:1024,height:768},acceptDownloads:true});
 const errors=[];
 const create=async()=>{
  const page=await context.newPage();errors.push(watchErrors(page));
  await page.goto(localhost.url);await openPanel(page);await expect(page.locator('.status')).toBeVisible();
  expect(await page.evaluate(()=>window.isSecureContext&&!!navigator.locks&&typeof window.contactDebug==='undefined')).toBe(true);
  return page;
 };
 const checkModern=async page=>{
  await expect(page.locator('.status')).toContainText('4520 XP');
  await expect.poll(async()=>{const state=await current(page);return state?norm(state):null;}).toEqual(norm(modern));
 };
 const archive=async page=>{
  await openPanel(page);await page.getByRole('button',{name:'КПК',exact:true}).click();
  await expect(page.locator('.archive-order')).toHaveCount(25);
  await page.getByRole('button',{name:'Площадка осмотра · М37/42',exact:true}).click();
  await expect(page.getByTestId('purchase-career-complete')).toBeVisible();
  await expect(page.locator('.purchase-report')).toHaveCount(3);
  await page.getByRole('button',{name:'Заказ',exact:true}).click();
 };
 const importActual=async page=>{
  await page.bringToFront();await openPanel(page);
  page.once('dialog',dialog=>dialog.accept());
  await page.getByLabel('Загрузить сохранение',{exact:true}).setInputFiles({name:'actual-portable.json',mimeType:'application/json',buffer:source.bytes});
  await expect(page.getByTestId('save-status')).toContainText('Сохранено');
  await checkModern(page);
 };
 const rejectedStaleAction=async(stale,owner)=>{
  const before=await playerSlots(owner);expect(before[0]).toBeTruthy();expect(before[1]).toEqual(before[0]);
  await stale.bringToFront();await openPanel(stale);
  await expect(stale.getByTestId('save-writer')).toHaveAttribute('data-mode','waiting');
  // Same real guarded write, without requiring a rendered world in this
  // three-tab WebGL-disabled ownership test. Reading itself is not a write.
  await stale.getByRole('button',{name:'КПК',exact:true}).click();await stale.getByTestId('course-map-open').click();
  await stale.locator('.archive-order[data-module-id="01"]').getByRole('button').click();await stale.getByTestId('course-read-open-01').click();
  await expect(stale.getByTestId('course-source-text')).toBeVisible();const mark=stale.getByTestId('course-mark-read');await expect(mark).toBeEnabled();await mark.click();
  await expect(mark).toBeEnabled();
  await expect(stale.getByTestId('save-status')).toContainText(/только чтение|Действие не выполнено/);
  expect(await playerSlots(owner)).toEqual(before);
  return before;
 };
 try{
  const a=await create();
  await expect(a.getByTestId('save-writer')).toHaveAttribute('data-mode','owner');expect(await playerSlots(a)).toEqual([null,null]);
  const b=await create();await expect(b.getByTestId('save-writer')).toHaveAttribute('data-mode','waiting');await expect(b.getByTestId('writer-notice')).toBeVisible();
  await importActual(a);await rejectedStaleAction(b,a);
  const c=await create();await expect(c.getByTestId('save-writer')).toHaveAttribute('data-mode','waiting');await checkModern(c);await archive(c);

  // The actual reset button replaces the current save in the owner tab.
  await a.bringToFront();await openPanel(a);a.once('dialog',dialog=>dialog.accept());
  await a.getByRole('button',{name:'Новая игра',exact:true}).click();
  await expect(a.locator('.status strong')).toHaveText('0 XP');
  await expect.poll(async()=>{const state=await current(a);return state?{xp:state.xp,history:state.history,completed:state.completed||[]}:null;}).toEqual({xp:0,history:[],completed:[]});
  const resetBytes=await rejectedStaleAction(b,a);
  await c.bringToFront();await c.reload();await openPanel(c);
  await expect(c.locator('.status strong')).toHaveText('0 XP');expect(await playerSlots(c)).toEqual(resetBytes);

  // Re-import the exact immutable historic file, then the same stale B
  // performs another attempted write. The genuine evidence still persists.
  await importActual(a);const restoredBytes=await rejectedStaleAction(b,a);
  await c.bringToFront();await c.reload();await openPanel(c);await checkModern(c);
  expect(await playerSlots(c)).toEqual(restoredBytes);

  // A real browser lock disappears when its owning document closes.
  // Do not stub navigator.locks or assume the release is instantaneous.
  await a.close();await b.bringToFront();
  await expect.poll(()=>b.evaluate(async()=>!(await navigator.locks.query()).held.some(lock=>lock.name==='contact-campaign-writer-v1'))).toBe(true);
  await openPanel(b);await b.getByRole('button',{name:'Активировать вкладку',exact:true}).click();
  await expect(b.getByTestId('save-writer')).toHaveAttribute('data-mode','owner');
  expect(await b.evaluate(async()=> (await navigator.locks.query()).held.some(lock=>lock.name==='contact-campaign-writer-v1'))).toBe(true);
  await checkModern(b);expect(await playerSlots(b)).toEqual(restoredBytes);await archive(b);
  await testInfo.attach('owned-restored-campaign',{body:await b.screenshot(),contentType:'image/png'});
  expect(errors.flat()).toEqual([]);
 }finally{await context.close();await localhost.close();}
});
