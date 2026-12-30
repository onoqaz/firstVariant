import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {controls,openPanel,closePanel,playerSlots,watchErrors} from '../family/support.mjs';
import {aimAtFast,walkToFast,groundRepairTarget,closeGroundInspection} from '../family/spatial.mjs';

const aliases=JSON.parse(readFileSync(new URL('../../game/src/data/entities/legacy/orderAliasesV1.json',import.meta.url),'utf8'));
const current=async page=>{const [a,b]=await playerSlots(page);return a&&a===b?JSON.parse(a):null;};
const ready=async page=>{
 await expect(page.locator('canvas[data-ready="true"]')).toHaveCount(1);
 await expect(page.getByTestId('save-writer')).toHaveAttribute('data-mode',/owner|guarded/);
 expect(await page.evaluate(()=>typeof window.contactDebug)).toBe('undefined');
};
const route=async(page,points)=>{
 await closePanel(page);
 for(const [x,z] of points){await expect(page.getByTestId('diagnostic-panel')).toBeHidden();await walkToFast(page,x,z);}
 await expect(page.getByTestId('diagnostic-panel')).toBeHidden();
};
const interact=async(page,x,y,z)=>{
 const canvas=await aimAtFast(page,x,y,z);await canvas.click();
};
test('Normal world economy: physical workshop, mechanic/customer, shop lamp purchase, Lena and real side-task reward',async({page},testInfo)=>{
 test.setTimeout(360000);
 const errors=watchErrors(page),{click,phase,measure,button}=controls(page);
 await page.goto('/');await ready(page);expect(await playerSlots(page)).toEqual([null,null]);
 const canvas=page.getByTestId('workshop-canvas');
 await expect(canvas).toHaveAttribute('data-spawn','arrival');
 // Start with real normal travel, not the shortcut or DEBUG positioning.
 await route(page,[[21.85,7.5],[9.9,7.5],[-2.8,7.5],[-1.9,3.5]]);
 await expect(page.getByTestId('world-zone')).toContainText('Бокс');
 await interact(page,-2.95,1.98,1.9);await openPanel(page);await phase('Диагностика');
 await expect(page.getByTestId('client-card')).toHaveAttribute('data-order-uid','order.0001');
 await expect(canvas).toHaveAttribute('data-spawn','arrival');

 // Unique old marker 80: the actual mechanic/customer are in the yard and
 // the currently accepted order's physical and panel identities agree.
 await route(page,[[-2.8,7.5]]);
 await expect(page.getByTestId('world-zone')).toContainText('Двор СТО');
 await interact(page,-3.7,1.51,8.55);await expect(page.locator('.world-dialog')).toContainText('Дима');
 await route(page,[[3.7,7.8]]);
 await interact(page,4.95,1.51,8.55);await expect(page.locator('.world-dialog')).toContainText('Валентина');
 await openPanel(page);await expect(page.getByTestId('client-card')).toContainText('Валентина');
 await expect(page.getByTestId('client-card')).toHaveAttribute('data-order-uid','order.0001');
 await expect(canvas).toHaveAttribute('data-order-uid','order.0001');
 await testInfo.attach('physical-yard-customer',{body:await page.screenshot(),contentType:'image/png'});

 // Earn the purchasing budget honestly in the current normal campaign,
 // using the short positive first-job flow. Existing family/normal tests
 // retain detailed negative evidence and all electrical variants.
 await route(page,[[-2.8,7.5],[-1.9,3.5]]);await openPanel(page);
 await click('Включить фары');await click('Взять мультиметр');await measure('lampMinus','batteryMinus','3.20');await click('Плохая масса');await phase('Согласованный ремонт');
 await click('Выключить фары');await click('Снять щупы');await click('Отключить питание цепи');
 await groundRepairTarget(page);
 for(const area of ['face','seat'])await page.getByTestId('contact-area-'+area).click();await page.getByTestId('contact-method-clean').click();
 for(let i=0;i<2;i++)for(const area of ['face','seat'])await page.getByTestId('contact-area-'+area).click();
 await closeGroundInspection(page);await groundRepairTarget(page);await phase('Контроль результата');
 await click('Подключить питание цепи');await click('Включить фары');await measure('lampPlus','lampMinus','12.40');await click('Выдать автомобиль');await phase('Заказ выдан');
 await expect.poll(async()=>{const s=await current(page);return s?{xp:s.xp,cash:s.cash,count:s.history.length}:null;}).toEqual({xp:100,cash:1500,count:1});
 const earned=await current(page);expect(earned.completed).toEqual([aliases['order.0001'].seed]);expect(earned.history[0].orderUid).toBe('order.0001');
 const economy=async(xp,cash)=>expect.poll(async()=>{const s=await current(page);return s?{xp:s.xp,cash:s.cash,completed:s.completed,history:s.history}:null;})
  .toEqual({xp,cash,completed:earned.completed,history:earned.history});

 await click('Сумка');await expect(page.locator('.inventory')).toContainText('Каталог пока закрыт');await click('Вернуться к заказу');
 await route(page,[[-2.8,7.5],[9.9,7.5]]);await expect(page.getByTestId('world-zone')).toHaveText('Улица Мира');
 await route(page,[[17.85,7.5],[17.85,12.0]]);await expect(page.getByTestId('world-zone')).toContainText('Радиатор');
 await interact(page,19.27,1.51,13.88);await expect(page.locator('.world-dialog')).toContainText('Сергей');
 await expect(page.locator('.inventory')).toBeVisible();await click('Купить контрольную лампу · 450 ₽');
 await expect(page.getByTestId('lamp-owned')).toContainText('В твоём наборе');await expect(button('Уже куплена')).toBeDisabled();
 await economy(100,1050);expect((await current(page)).ownedLamp).toBe(true);expect((await current(page)).shopKnown).toBe(true);
 await testInfo.attach('physical-shop-lamp',{body:await page.screenshot(),contentType:'image/png'});

 // Actual continuous shop-to-café passage and NPC interaction (markers11/12).
 await route(page,[[17.85,7.5],[13.7,7.5],[13.7,11.65]]);
 await expect(page.getByTestId('world-zone')).toContainText('Кафе');
 await interact(page,12.52,1.51,12.55);await expect(page.locator('.world-dialog')).toContainText('Лена');
 await expect(page.locator('.cafe-quest')).toBeVisible();await expect(button('Помочь Лене')).toBeVisible();
 const [cafeX,,cafeZ]=(await canvas.getAttribute('data-position')).split(',').map(Number);
 expect(Math.hypot(cafeX-12.52,cafeZ-12.55)).toBeGreaterThanOrEqual(.64);
 await economy(100,1050);expect((await current(page)).cafeQuest.phase).toBe('offered');
 await testInfo.attach('physical-cafe-lena',{body:await page.screenshot(),contentType:'image/png'});
 await page.reload();await ready(page);await openPanel(page);await phase('Заказ выдан');
 await click('Сумка');await expect(page.getByTestId('lamp-owned')).toContainText('В твоём наборе');await expect(button('Уже куплена')).toBeDisabled();
 await economy(100,1050);expect((await current(page)).cafeQuest.phase).toBe('offered');await click('Вернуться к заказу');

 // Unique independent control-lamp experience on the next actual normal
 // supply case. Its observation does not fabricate a meter evidence row.
 await page.getByLabel('Выбор следующего заказа').selectOption(String(aliases['order.0002'].seed));await click('Следующий заказ');await phase('Знакомство');
 await expect(page.getByTestId('client-card')).toHaveAttribute('data-order-uid','order.0002');await click('Принять заказ');await phase('Диагностика');
 await click('Проверить контрольной лампой');await expect(page.getByTestId('lamp-result')).toContainText('Тускло');
 expect((await current(page)).lastLamp.mainLoad).toBe(false);
 await click('Включить фары');await click('Проверить контрольной лампой');await expect(page.getByTestId('lamp-result')).toBeVisible();
 expect((await current(page)).lastLamp.mainLoad).toBe(true);
 await click('Взять мультиметр');await click('Питающий контакт');await phase('Диагностика');
 await expect(page.getByTestId('order-feedback')).toContainText('Нет достаточного доказательства');
 expect((await current(page)).readings).toEqual([]);await economy(100,1050);

 // The already physically discovered optional task can be continued from
 // КПК. Actual separate 5 V lab observations, correct conclusion, repeated
 // after-control and one real reward (old marker61), no main-case progress.
 await click('КПК');await click('Задача Лены · пропадает питание');await click('Помочь Лене');
 const cafe=page.getByTestId('cafe-message');
 await click('Обосновать дефект кабеля');await expect(cafe).toContainText('Нужны');
 const probe=async(red,black,value)=>{
  await page.getByTestId('lab-mode-V').click();await page.getByTestId('lab-point-'+red).click();
  await expect(page.getByTestId('lab-record')).toBeDisabled();await page.getByTestId('lab-point-'+black).click();
  await expect(page.getByTestId('lab-meter-reading')).toContainText(value);await page.getByTestId('lab-record').click();
 };
 await click('Осмотреть кабель');await probe('source','load','0.00');await probe('load','gnd','5.00');
 await click('Обосновать дефект кабеля');await expect(cafe).toContainText('Нужны');await economy(100,1050);
 await probe('source','gnd','5.00');await click('Положение кабеля B');await probe('load','gnd','2.10');
 await click('Обосновать дефект кабеля');await click('Заменить кабель');
 await click('Положение кабеля A');await probe('load','gnd','5.00');await click('Закрыть задачу Лены');await expect(cafe).toContainText('Нужны');await economy(100,1050);
 await click('Положение кабеля B');await probe('load','gnd','5.00');await click('Закрыть задачу Лены');
 await expect(page.getByTestId('cafe-complete')).toBeVisible();await economy(180,1550);
 const records=(await current(page)).cafeQuest.records;
 for(const [kind,value,after] of [['source',5,false],['inspect',null,false],['rest',5,false],['move',2.1,false],['rest',5,true],['move',5,true]])
  expect(records).toContainEqual({kind,value,afterRepair:after});
 await expect(button('Закрыть задачу Лены')).toHaveCount(0);
 await click('КПК');await click('Задача Лены завершена');await expect(page.getByTestId('cafe-complete')).toBeVisible();
 await expect(button('Закрыть задачу Лены')).toHaveCount(0);await economy(180,1550);
 await testInfo.attach('lena-real-reward',{body:await page.screenshot(),contentType:'image/png'});
 await page.reload();await ready(page);await openPanel(page);await phase('Диагностика');
 await expect(page.getByTestId('client-card')).toHaveAttribute('data-order-uid','order.0002');
 await economy(180,1550);expect((await current(page)).ownedLamp).toBe(true);expect((await current(page)).cafeQuest.phase).toBe('done');
 await click('КПК');await expect(page.locator('.archive-order')).toHaveCount(1);
 expect(errors).toEqual([]);
});
