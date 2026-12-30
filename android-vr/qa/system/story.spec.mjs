import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {openPanel,closePanel,controls,playerSlots,watchErrors} from '../family/support.mjs';
import {groundRepairTarget,closeGroundInspection,aimAndUseFast} from '../family/spatial.mjs';

const relayService=JSON.parse(readFileSync(new URL('../../game/src/data/relayService.json',import.meta.url),'utf8')).targets;
const aliases=JSON.parse(readFileSync(new URL('../../game/src/data/entities/legacy/orderAliasesV1.json',import.meta.url),'utf8'));
test('Normal career: six real orders, four systems, trusted final report, both endings and v1 reload',async({page},testInfo)=>{
 test.setTimeout(720000);
 const errors=watchErrors(page),{click,phase,chooseMode,measure}=controls(page);
 const primary=async()=>{const [raw]=await playerSlots(page);return raw?JSON.parse(raw):null;};
 const saveReady=async()=>expect.poll(async()=>['owner','guarded'].includes(await page.getByTestId('save-writer').getAttribute('data-mode'))).toBe(true);
 const next=async uid=>{
  await click('Заказ');await page.getByLabel('Выбор следующего заказа').selectOption(String(aliases[uid].seed));
  await click('Следующий заказ');await phase('Знакомство');await expect(page.getByTestId('client-card')).toHaveAttribute('data-order-uid',uid);
  await expect(page.getByTestId('message')).toContainText('Выбран следующий заказ.');
  await expect(page.locator('.card.order h2')).not.toHaveText('Добро пожаловать');
  await click('Принять заказ');await phase('Диагностика');
 };
 const note=async value=>{if(!await page.getByTestId('story-notebook').evaluate(el=>el.open))await page.getByTestId('story-notebook').locator('summary').click();await expect(page.getByTestId('story-notebook-line')).toContainText(value);};
 const story=async(ending=false)=>{await openPanel(page);const opener=page.getByTestId('story-open');await expect(opener).toBeVisible({timeout:15000});await opener.click({timeout:15000});await expect(page.getByTestId(ending?'story-complete':'story-panel')).toBeVisible();};
 const done=async xp=>{await click('Выдать автомобиль');await phase('Заказ выдан');await expect.poll(async()=>(await primary())?.xp).toBe(xp);};
 const ground=async()=>{
  await click('Включить фары');await click('Взять мультиметр');await measure('lampMinus','batteryMinus','3.20');
  await click('Плохая масса');await phase('Согласованный ремонт');await click('Выключить фары');await click('Снять щупы');await click('Отключить питание цепи');
  // When the oxidation mechanic is present, perform its actual physical sequence;
  // the ordinary repair gate still has to accept it (no state setup or bypass).
  await groundRepairTarget(page);for(const id of ['contact-area-face','contact-area-seat','contact-method-clean','contact-area-face','contact-area-seat','contact-area-face','contact-area-seat'])await page.getByTestId(id).click();
  await closeGroundInspection(page);await groundRepairTarget(page);await phase('Контроль результата');
  await click('Подключить питание цепи');await click('Включить фары');await measure('lampPlus','lampMinus','12.40');await done(100);
 };
 const starter=async(uid,answer,repair,rest,load,branch,xp)=>{
  await next(uid);await click('Взять мультиметр');await measure('batteryPlus','batteryMinus',rest);
  await click('Включить пусковую нагрузку');await measure('batteryPlus','batteryMinus',load);
  if(branch)await measure(...branch,'3.54');
  await click(answer);await phase('Согласованный ремонт');await click('Остановить пуск');await click('Снять щупы');await click('Отключить питание цепи');await click(repair);await phase('Контроль результата');
  await click('Подключить питание цепи');await click('Включить пусковую нагрузку');await measure('starterPlus','starterMinus','10.96');await done(xp);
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
 await click('Заказ');await click('Принять первый заказ');await phase('Диагностика');
 await expect(page.getByTestId('client-card')).toContainText('Лампу уже меняла.');
 await expect(page.locator('.card.order')).not.toContainText('Клиент: «');
 await ground();
 await story();await expect(page.getByTestId('story-goal-first')).toHaveClass(/unlocked/);await expect(page.getByTestId('story-panel')).toHaveAttribute('data-stage','first');await note('Первая запись о машине');
 await starter('order.0005','Недозаряд АКБ','Восстановить заряд АКБ','12.00','7.74',null,200);
 await starter('order.0006','Потери по плюсу стартера','Восстановить силовой плюс','12.60','11.42',['batteryPlus','starterPlus'],300);
 await relay('order.0008','K1',400);
 await story();await expect(page.getByTestId('story-goal-trust')).toHaveClass(/unlocked/);await expect(page.getByTestId('story-final-challenge')).toBeVisible();await expect(page.getByTestId('story-ending-offer')).toHaveCount(0);
 await relay('order.0009','S1',500);
 // Final complicated order selected through the actual narrative invitation.
 await story();await page.getByTestId('story-final-order-order.0014').click();await phase('Знакомство');
 await expect(page.getByTestId('client-card')).toHaveAttribute('data-order-uid','order.0014');await click('Принять заказ');await phase('Диагностика');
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
