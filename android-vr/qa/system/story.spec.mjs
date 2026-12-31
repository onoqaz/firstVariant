import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {openPanel,closePanel,controls,playerSlots,watchErrors} from '../family/support.mjs';
import {finishGroundContact,aimAndUseFast,acceptFirstOrder,selectNextOrder,acceptNormalOrderAtMaster} from '../family/spatial.mjs';

const relayService=JSON.parse(readFileSync(new URL('../../game/src/data/relayService.json',import.meta.url),'utf8')).targets;
const starterAnchors=JSON.parse(readFileSync(new URL('../../game/src/data/vehicleProfiles.json',import.meta.url),'utf8')).serviceAnchors;
const aliases=JSON.parse(readFileSync(new URL('../../game/src/data/entities/legacy/orderAliasesV1.json',import.meta.url),'utf8'));
test('Normal career: six real orders, four systems, trusted final report, both endings and v1 reload',async({page},testInfo)=>{
 test.setTimeout(720000);
 const errors=watchErrors(page),{click,phase,chooseMode,measure}=controls(page);
 const primary=async()=>{const [raw]=await playerSlots(page);return raw?JSON.parse(raw):null;};
 const saveReady=async()=>expect.poll(async()=>['owner','guarded'].includes(await page.getByTestId('save-writer').getAttribute('data-mode'))).toBe(true);
 const next=async uid=>{
  await selectNextOrder(page,aliases[uid].seed,{accept:false});await phase('Знакомство');await expect(page.getByTestId('client-card')).toHaveAttribute('data-order-uid',uid);
  await expect(page.getByTestId('order-acceptance-guidance')).toBeVisible();
  await expect(page.locator('.card.order h2')).not.toHaveText('Добро пожаловать');
  await acceptNormalOrderAtMaster(page);await phase('Диагностика');
 };
 const note=async value=>{if(!await page.getByTestId('story-notebook').evaluate(el=>el.open))await page.getByTestId('story-notebook').locator('summary').click();await expect(page.getByTestId('story-notebook-line')).toContainText(value);};
 const story=async(ending=false)=>{await openPanel(page);const opener=page.getByTestId('story-open');await expect(opener).toBeVisible({timeout:15000});await opener.click({timeout:15000});await expect(page.getByTestId(ending?'story-complete':'story-panel')).toBeVisible();};
 const done=async xp=>{await click('Выдать автомобиль');await phase('Заказ выдан');await expect.poll(async()=>(await primary())?.xp).toBe(xp);};
 const ground=async()=>{await finishGroundContact(page);await openPanel(page);await phase('Заказ выдан');await expect.poll(async()=>(await primary())?.xp).toBe(100);};
 const starter=async(uid,battery,xp)=>{
  await next(uid);await closePanel(page);
  const anchor=battery?starterAnchors.starterBattery:starterAnchors.starterFeed,prefix=battery?'starter-battery':'starter-feed';
  await aimAndUseFast(page,...anchor.position,anchor.label);const popup=page.getByRole('dialog',{name:anchor.dialog});await expect(popup).toBeVisible();
  const use=id=>popup.getByTestId(id).click();
  for(const id of ['power','detach'])await use(prefix+'-'+id);await phase('Ремонт');
  for(const id of battery?['battery-lead-red','battery-terminal-plus','battery-terminal-minus','battery-cycle','battery-remove-red','battery-remove-black','battery-reconnect']:['contact-method-replace','contact-part-A','contact-area-face','contact-area-seat','contact-assemble'])await use(id);
  await phase('Контроль результата');await use(prefix+'-power');await use(prefix+'-load');await expect(popup.getByTestId(prefix+'-output')).toHaveAttribute('data-state','normal');await use(prefix+'-finish');await phase('Заказ выдан');
  await expect.poll(async()=>(await primary())?.xp).toBe(xp);
  await popup.getByRole('button',{name:'Вернуться к машине',exact:true}).click();await openPanel(page);
 };
 const relay=async(uid,target,xp)=>{
  await next(uid);await closePanel(page);
  await aimAndUseFast(page,...relayService[target].position,relayService[target].label);
  const popup=page.getByRole('dialog',{name:relayService[target].dialog});
  await expect(popup).toBeVisible();
  for(const id of ['power','detach','inspect','fit-compatible','connect'])await popup.getByTestId('relay-'+id).click();
  await phase('Контроль результата');
  for(const id of ['power','load'])await popup.getByTestId('relay-'+id).click();
  await expect(page.getByTestId('right-headlamp-status')).toHaveClass('on');
  await popup.getByTestId('relay-finish').click();await phase('Заказ выдан');
  await expect.poll(async()=>(await primary())?.xp).toBe(xp);
  await popup.getByRole('button',{name:'Вернуться к машине',exact:true}).click();
  await openPanel(page);
 };
 const clamp=async value=>{await chooseMode('clamp');await page.getByTestId('wire-batteryCable').click();await expect(page.getByTestId('meter-reading')).toContainText(value);await page.getByTestId('measure').click();await click('Снять щупы');};
 const sleepRecords=async(total,drops)=>{
  await click('Подождать 20 минут');await clamp(total);await click('Сканер · записать статус сна');
  for(const [i,branch]of ['Body','Audio','Comfort'].entries()){await chooseMode('mV');await measure('sleep'+branch+'In','sleep'+branch+'Out',drops[i],{clear:false});await click('Снять щупы');}
 };
 await page.goto('/');await expect(page.locator('canvas[data-ready="true"]')).toHaveCount(1);await saveReady();
 expect(await page.evaluate(()=>typeof window.contactDebug)).toBe('undefined');
 await story();await expect(page.getByTestId('story-panel')).toHaveAttribute('data-stage','arrival');await expect(page.getByTestId('story-ending-offer')).toHaveCount(0);await note('Пока нет ни одного собственного диагноза');
 await click('Заказ');await acceptFirstOrder(page);await phase('Диагностика');
 await expect(page.getByTestId('client-card')).toContainText('Лампу уже меняла.');
 await expect(page.locator('.card.order')).not.toContainText('Клиент: «');
 await ground();
 await story();await expect(page.getByTestId('story-goal-first')).toHaveClass(/unlocked/);await expect(page.getByTestId('story-panel')).toHaveAttribute('data-stage','first');await note('Первая запись о машине');
 await starter('order.0005',true,200);
 await starter('order.0006',false,300);
 await relay('order.0008','K1',400);
 await story();await expect(page.getByTestId('story-goal-trust')).toHaveClass(/unlocked/);await expect(page.getByTestId('story-final-challenge')).toBeVisible();await expect(page.getByTestId('story-ending-offer')).toHaveCount(0);
 await relay('order.0009','S1',500);
 // Final complicated order selected through the actual narrative invitation.
 await story();await expect(page.getByTestId('story-final-order-order.0014')).toBeVisible();await selectNextOrder(page,aliases['order.0014'].seed,{accept:false});await phase('Знакомство');
 await expect(page.getByTestId('client-card')).toHaveAttribute('data-order-uid','order.0014');await acceptNormalOrderAtMaster(page);await phase('Диагностика');
 await clamp('420');await sleepRecords('150',['0.100','0.075','1.080']);await click('Паразитная нагрузка при спящей сети');await phase('Согласованный ремонт');
 await click('Отключить питание цепи');await click('Устранить паразитную нагрузку');await phase('Контроль результата');
 await click('Подключить питание цепи');await sleepRecords('25',['0.100','0.075','0.080']);await done(600);
 await story();await expect(page.getByTestId('story-panel')).toHaveAttribute('data-stage','offer');await expect(page.getByTestId('story-final-report')).toContainText('L1-015A');await expect(page.getByTestId('story-goal-ready')).toHaveClass(/unlocked/);await note('Заключительный отчёт в архиве');
 const before=await primary();expect(before.version).toBe(1);expect(before.completed).toHaveLength(6);expect(before.history).toHaveLength(6);expect(before.storyEnding).toBeUndefined();
 testInfo.annotations.push({type:'normal-order-journeys',description:String(before.history.length)});
 const report=before.history.find(h=>h.orderUid==='order.0014');expect(report.sleep.some(r=>r.afterRepair===false)).toBe(true);expect(report.sleep.some(r=>r.afterRepair===true)).toBe(true);
 // Actual portable export; the second choice starts from this genuine evidence,
 // not injected localStorage or debug-completed jobs.
 const file=testInfo.outputPath('actual-before-ending-v1.json');
 const [download]=await Promise.all([page.waitForEvent('download'),click('Скачать сохранение')]);await download.saveAs(file);
 const exported=JSON.parse(readFileSync(file,'utf8'));expect(exported.history).toEqual(before.history);expect(exported.storyEnding).toBeUndefined();
 if(process.env.CONTACT_SAVE_BENCH==='1'){const {measureSaveDedup}=await import('./save-perf.mjs');await measureSaveDedup(file,testInfo.outputPath('save-dedup-benchmark.json'));}
 const verify=async(choice,title)=>{
  await page.getByTestId('story-end-'+choice).click();
  await expect(page.getByTestId('story-complete')).toContainText(title);
  // Notebook derives a distinct ending without another progression mutation.
  if(!await page.getByTestId('story-notebook').evaluate(el=>el.open))await page.getByTestId('story-notebook').locator('summary').click();
  await expect(page.getByTestId('story-notebook-line')).toContainText(choice.endsWith('hybrid')?'рядом схема':'На столе договор');
  await expect(page.locator('.world-dialog')).toContainText('Добро пожаловать');
  await expect.poll(async()=>(await primary())?.storyEnding).toEqual({choiceUid:choice,caseUid:'order.0014'});
  const after=await primary();expect(after.xp).toBe(before.xp);expect(after.cash).toBe(before.cash);expect(after.history).toEqual(before.history);
  await page.reload();await saveReady();await story(true);await expect(page.getByTestId('story-complete')).toContainText(title);
  expect((await primary()).storyEnding).toEqual({choiceUid:choice,caseUid:'order.0014'});
 };
 await verify('story.ending.workshop','Своё место · диагност');
 page.once('dialog',d=>d.accept());await page.getByLabel('Загрузить сохранение',{exact:true}).setInputFiles(file);
 await expect.poll(async()=>(await primary())?.storyEnding??null).toBeNull();
 await story();await expect(page.getByTestId('story-panel')).toHaveAttribute('data-stage','offer');
 await verify('story.ending.hybrid','Своё место · инженер диагностики');
 expect(errors).toEqual([]);
});
