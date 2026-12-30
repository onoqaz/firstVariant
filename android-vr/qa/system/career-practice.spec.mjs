import {test,expect} from '@playwright/test';
import {controls,openPanel,playerSlots,watchErrors} from '../family/support.mjs';
import {groundRepairTarget,closeGroundInspection} from '../family/spatial.mjs';
import {loadHistoricalCampaign} from './historicalCampaign.mjs';

const normalize=s=>{const {saveRevision,...rest}=s;return rest;};
const current=async page=>{const [a,b]=await playerSlots(page);return a&&a===b?JSON.parse(a):null;};
async function ready(page){
 await openPanel(page);await expect(page.locator('canvas[data-ready="true"]')).toHaveCount(1);
 await expect(page.getByTestId('save-writer')).toHaveAttribute('data-mode',/owner|guarded/);
 expect(await page.evaluate(()=>typeof window.contactDebug)).toBe('undefined');
}
test('Completed normal order practice: real diagnosis, repair and retest do not change either campaign save',async({page},testInfo)=>{
 test.setTimeout(90000);
 const source=await loadHistoricalCampaign('career-04'),start=source.state,errors=watchErrors(page),{click,phase,measure}=controls(page);
 testInfo.annotations.push({type:'historical-fixture',description:source.row.handle+'@'+source.source.sha},
  {type:'historical-source-run',description:source.source.runId+'/'+source.source.attempt},
  {type:'historical-artifact',description:String(source.artifactId)+' sha256:'+source.zipSha256},
  {type:'historical-file-sha256',description:source.row.sha256});
 expect(start.xp).toBe(400);expect(start.completed).toHaveLength(4);expect(start.history).toHaveLength(4);
 expect(start.history.some(r=>r.orderUid==='order.0001')).toBe(true);
 await page.goto('/');await ready(page);expect(await playerSlots(page)).toEqual([null,null]);
 page.once('dialog',dialog=>dialog.accept());await page.getByLabel('Загрузить сохранение',{exact:true}).setInputFiles({name:'career-04.json',mimeType:'application/json',buffer:source.bytes});
 await expect(page.getByTestId('save-status')).toContainText('Сохранено');
 const imported=()=>expect.poll(async()=>{const s=await current(page);return s?normalize(s):null;}).toEqual(normalize(start));
 await imported();await page.reload();await ready(page);await imported();await phase('Заказ выдан');
 await expect(page.getByTestId('client-card')).toHaveAttribute('data-order-uid',source.row.orderUid);
 const snapshot=await playerSlots(page);expect(snapshot[0]).toBeTruthy();expect(snapshot[1]).toEqual(snapshot[0]);
 const cash=await page.locator('.cash').textContent();expect(cash).toBeTruthy();
 const unchanged=async()=>{
  await expect(page.locator('.status')).toContainText('400 XP');
  await expect(page.locator('.cash')).toHaveText(cash);
  expect(await playerSlots(page)).toEqual(snapshot);
 };
 await click('КПК');await expect(page.locator('.archive-order')).toHaveCount(4);
 // Real player's completed-order practice button, not DEBUG or a fixture
 // that starts a fake completed order. Its working state starts at intro.
 await click('Заказ 1 · Правая фара светит тускло');await phase('Знакомство');
 await expect(page.getByTestId('client-card')).toHaveAttribute('data-order-uid','order.0001');
 await expect(page.locator('.status')).toContainText('ТРЕНИРОВКА');
 await expect(page.locator('.card.order')).toContainText('Тренировка без начисления XP');
 await unchanged();
 await click('Принять заказ');await phase('Диагностика');
 await click('Включить фары');await click('Взять мультиметр');
 await measure('lampMinus','batteryMinus','3.20');await click('Плохая масса');await phase('Согласованный ремонт');
 await unchanged();
 await click('Выключить фары');await click('Снять щупы');await click('Отключить питание цепи');
 await groundRepairTarget(page);
 for(const area of ['face','seat'])await page.getByTestId('contact-area-'+area).click();
 await page.getByTestId('contact-method-clean').click();
 for(let i=0;i<2;i++)for(const area of ['face','seat'])await page.getByTestId('contact-area-'+area).click();
 await closeGroundInspection(page);await groundRepairTarget(page);await phase('Контроль результата');
 await click('Выдать автомобиль');await phase('Контроль результата');await unchanged();
 await click('Подключить питание цепи');await click('Включить фары');await measure('lampPlus','lampMinus','12.40');
 await click('Выдать автомобиль');await phase('Заказ выдан');
 await expect(page.getByTestId('message')).toContainText('Основной прогресс не изменился');await unchanged();
 await testInfo.attach('practice-completed-no-reward',{body:await page.screenshot(),contentType:'image/png'});
 await click('Вернуться к основной смене');await phase('Заказ выдан');
 await expect(page.getByTestId('client-card')).toHaveAttribute('data-order-uid',source.row.orderUid);
 await expect(page.locator('.status')).not.toContainText('ТРЕНИРОВКА');await unchanged();
 await click('КПК');await expect(page.locator('.archive-order')).toHaveCount(4);await click('Заказ');await unchanged();
 await page.reload();await ready(page);await phase('Заказ выдан');
 await expect(page.getByTestId('client-card')).toHaveAttribute('data-order-uid',source.row.orderUid);await unchanged();
 // Preserve the original distinction in one actual normal card and an
 // explicitly independent training bench. This is not a claim that every
 // family's customer copy has been checked by this scenario.
 await expect(page.locator('.card.order')).not.toContainText(/учебн/iu);
 await click('Стенд');await click('Потери');await expect(page.locator('.console')).toContainText(/УЧЕБНЫЙ СТЕНД/u);
 await unchanged();expect(errors).toEqual([]);
});
