import {test,expect} from '@playwright/test';
import {acceptFirstOrder} from '../family/spatial.mjs';
import {fitRaw,fitAssembly} from '../family/fitmentFlow.mjs';
import {controls,openPanel,playerSlots,watchErrors} from '../family/support.mjs';

test('expert compatibility: physical connector/fitment and functional output, documented reversible adapter, safety refusal',async({page},testInfo)=>{
 test.setTimeout(240000);
 const errors=watchErrors(page),{click,phase}=controls(page),id=x=>page.getByTestId('compat-'+x);
 await page.goto('/');
 await expect(page.locator('canvas[data-ready="true"]')).toHaveCount(1);
 expect(await page.evaluate(()=>typeof window.contactDebug)).toBe('undefined');
 await acceptFirstOrder(page);await phase('Диагностика');
 const normal=await playerSlots(page);expect(normal[0]).toBeTruthy();
 await page.goto('/?debug=1');
 await expect.poll(()=>page.evaluate(()=>typeof window.contactDebug)).toBe('object');
 await page.evaluate(()=>{
  const api=window.contactDebug;
  if(!api.listCompatibilityJobs().some(j=>j.uid==='K-02'))throw Error('Missing K-02 canonical fixture');
  let rejected=false;try{api.loadCompatibility('missing');}catch{rejected=true;}
  if(!rejected)throw Error('Unknown debug specialist UID accepted');
  api.loadCompatibility('K-02');
 });
 await openPanel(page);await expect(id('debug-note')).toBeVisible();
 await click('Согласовать требования клиента');
 await id('part-V-91').click();await click('Заполнить паспорт совместимости');
 await click('Испытать: Номинальный режим');await expect(id('message')).toContainText('не разрешено');
 const specialistLog=await page.evaluate(()=>JSON.parse(localStorage.getItem('contact-action-log-v1')).events.filter(e=>e.mode==='debug'&&e.kind==='action'&&e.name==='compatCareer').at(-1));
 expect(specialistLog.detail.action.action.type).toBe('test');
 expect(specialistLog.feedback).toBe(await id('message').innerText());
 expect(specialistLog.detail.observed).toBeUndefined();
 await id('part-L-31').click();await click('Обратимая адаптация');
 await click('Заполнить паспорт совместимости');await expect(id('message')).toContainText('несоответствие');
 // A mixed pair is not a valid measurement.
 await id('jaw-connector-left').click();await id('jaw-mount-right').click();
 await expect(id('fit-reading')).toContainText('—');await id('fit-record').click();
 await expect(id('message')).toContainText('две разные губки');
 await id('fit-clear').click();
 await fitRaw(page,{reference:{connector:22,mount:42},candidate:{connector:28,mount:52}});
 await id('fit-assemble').click();await expect(id('message')).toContainText('не подтверждено');
 await click('Согласованный переходник и крепление');
 await expect(id('fit-progress')).toContainText('4/6');
 await click('Заполнить паспорт совместимости');await expect(id('message')).toContainText('физическое сопряжение');
 await click('Испытать: Номинальный режим');await expect(id('message')).toContainText('не разрешено');
 await fitAssembly(page,{connector:22,mount:42});
 await click('Заполнить паспорт совместимости');await expect(id('passport')).toContainText('Сохранение защиты');
 await expect(id('total')).toContainText('2100 ₽');
 await click('Испытать: Номинальный режим');await click('Сдать обоснованную замену');
 await expect(id('message')).toContainText('четыре успешных');
 for(const label of ['Переходный режим','Тепловой и циклический контроль','Выключение и ток покоя'])await click('Испытать: '+label);
 await click('Сдать обоснованную замену');await expect(id('debug-complete')).toBeVisible();
 await expect(page.locator('.compat .archive-order')).toHaveCount(1);
 await page.locator('.compat .archive-order summary').click();
 await expect(page.locator('.compat .archive-order')).toContainText('Собранный вариант · Ширина колодки: 22.0 мм');
 await expect(page.locator('.compat .archive-order')).toContainText('B · Команда подана · выход активен');
 expect(await page.evaluate(()=>window.contactDebug.status())).toMatchObject({activity:'compatibility',job:'K-02',xp:0,cash:0,ephemeral:true});
 expect(await playerSlots(page)).toEqual(normal);
 // Independent safety refusal starts from a fresh brief, with no fabricated
 // reports or unlocked normal career; the restriction is actually tested.
 await page.evaluate(()=>window.contactDebug.loadCompatibility('K-05'));
 await click('Согласовать требования клиента');
 await expect(id('fitment')).toHaveCount(0);
 await click('Обосновать отказ и направить в сервис');await expect(id('message')).toContainText('обосновать');
 await click('Проверить допустимость работ');await click('Обосновать отказ и направить в сервис');
 await expect(id('debug-complete')).toBeVisible();await expect(page.locator('.compat .archive-order')).toContainText('Обоснованный отказ');
 expect(await page.evaluate(()=>window.contactDebug.status())).toMatchObject({activity:'compatibility',job:'K-05',xp:0,cash:0,ephemeral:true});
 await expect(page.getByLabel('Загрузить сохранение')).toHaveCount(0);
 expect(await playerSlots(page)).toEqual(normal);
 await page.goto('/');await openPanel(page);await phase('Диагностика');
 await expect(page.getByTestId('save-writer')).toHaveAttribute('data-mode',/owner|guarded/);
 expect(await page.evaluate(()=>typeof window.contactDebug)).toBe('undefined');
 // Explicit migration/security regression: even an otherwise legitimate
 // normal save cannot import the ephemeral specialization capability.
 const invalid={...JSON.parse(normal[0]),debugActivity:'compatibility',practice:false};
 await page.getByLabel('Загрузить сохранение').setInputFiles({name:'debug-invalid.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(invalid))});
 await expect(page.getByTestId('save-status')).toContainText('не является читаемым сохранением');
 expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});
