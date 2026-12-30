import {shortFlow} from './shortFlow.mjs';
import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,playerSlots,watchErrors} from './support.mjs';
import {scenarioRef} from './projectRegistry.mjs';

const SCENARIO={...scenarioRef('light','L1-004')};
test('L1-004: fuse: actual multi-sheet branch isolation, short localization, protection and loaded retest',async({page},testInfo)=>{
 const errors=watchErrors(page),{click,phase,measure}=controls(page);
 const order=await openDebug(page,testInfo,SCENARIO),normal=await playerSlots(page);
 expect(normal).toEqual([null,null]);
 await click('Схема текущего заказа');
 await expect(page.getByTestId('short-map')).toBeVisible();
 await page.getByTestId('short-link-junction').click();
 await page.getByTestId('short-link-front').click();
 await expect(page.getByTestId('short-sheet-title')).toContainText('Лист 3');
 await page.getByTestId('short-link-junction').click();await page.getByTestId('short-link-power').click();
 await click('Вернуться к заказу');
 await click('Включить фары');
 await click('Взять мультиметр');
 await expect(page.locator('.order h2')).toContainText('не горит');
 await measure('lampPlus','lampMinus','0.00');
 await measure('batteryPlus','lampPlus','12.40');
 await click('Питающий контакт');await phase('Диагностика');
 await measure('fuseIn','fuseOut','12.40');
 await click('Обрыв после F1');await phase('Диагностика');
 await click('Разрыв в F1');await phase('Согласованный ремонт');
 // Verify repair isn't possible while the load is powered.
 await click('Восстановить цепь F1');await phase('Согласованный ремонт');
 await click('Выключить фары');await click('Снять щупы');await click('Отключить питание цепи');
 await click('Восстановить цепь F1');await phase('Согласованный ремонт');
 await shortFlow(page);
 await click('Восстановить цепь F1');await phase('Контроль результата');
 await click('Выдать автомобиль');await phase('Контроль результата');
 await click('Подключить питание цепи');await click('Включить фары');
 await measure('lampPlus','lampMinus','12.40');await click('Выдать автомобиль');
 await debugDone(page,order.uid,normal);
 expect(errors).toEqual([]);
});
