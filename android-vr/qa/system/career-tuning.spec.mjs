import {test,expect} from '@playwright/test';
import {controls,openPanel,playerSlots,watchErrors} from '../family/support.mjs';
import {loadHistoricalCampaign} from './historicalCampaign.mjs';

const modes=['Низкая нагрузка','Средняя нагрузка','Высокая нагрузка'];
const norm=s=>{const {saveRevision,...rest}=s;return rest;};
const current=async page=>{const [a,b]=await playerSlots(page);return a&&a===b?JSON.parse(a):null;};
const ready=async page=>{
 await openPanel(page);
 await expect(page.locator('canvas[data-ready="true"]')).toHaveCount(1);
 await expect(page.getByTestId('save-writer')).toHaveAttribute('data-mode',/owner|guarded/);
};
test('Normal tuning career: genuine completed campaign, earned lab admission, two real contracts and honest referral',async({page},testInfo)=>{
 test.setTimeout(150000);
 const source=await loadHistoricalCampaign('career-25'),start=source.state,errors=watchErrors(page),{click,button}=controls(page);
 testInfo.annotations.push({type:'historical-fixture',description:source.row.handle+'@'+source.source.sha},
  {type:'historical-source-run',description:source.source.runId+'/'+source.source.attempt},
  {type:'historical-artifact',description:String(source.artifactId)+' sha256:'+source.zipSha256},
  {type:'historical-file-sha256',description:source.row.sha256});
 expect(start.xp).toBe(2500);expect(start.completed).toHaveLength(25);expect(start.history).toHaveLength(25);
 expect(start.advancedBadges??[]).not.toContain('tuning');expect(start.tuningCareer?.reports.length??0).toBe(0);
 await page.goto('/');await ready(page);expect(await page.evaluate(()=>typeof window.contactDebug)).toBe('undefined');
 expect(await playerSlots(page)).toEqual([null,null]);
 page.once('dialog',dialog=>dialog.accept());
 await page.getByLabel('Загрузить сохранение',{exact:true}).setInputFiles({name:'career-25.json',mimeType:'application/json',buffer:source.bytes});
 await expect(page.getByTestId('save-status')).toContainText('Сохранено');
 const imported=()=>expect.poll(async()=>{const state=await current(page);return state?norm(state):null;}).toEqual(norm(start));
 await imported();await page.reload();await ready(page);await imported();
 await expect(page.getByTestId('client-card')).toHaveAttribute('data-order-uid',source.row.orderUid);
 const openCareer=async()=>{await click('Стенд');await click('Калибровка');await expect(page.locator('.tuning-career')).toBeVisible();};
 await openCareer();await expect(page.locator('.tuning-career')).toContainText('Пока ученик');
 await expect(button('Согласовать цель заказа')).toHaveCount(0);
 // XP alone is insufficient. Actually earn the independent model-lab badge,
 // without using a DEBUG session or writing to a save.
 await click('Лаборатория');await click('Чип-тюнинг');
 const labMsg=page.getByTestId('tuning-message');
 await click('Сохранить учебную калибровку');await expect(labMsg).toContainText('запрещено');
 await click('Записать штатный эталон');
 const high=page.getByRole('slider',{name:'Высокая нагрузка',exact:true});await high.focus();await high.press('End');
 for(const mode of modes)await click('Тест: '+mode);
 await click('Сохранить учебную калибровку');await expect(labMsg).toContainText('запрещено');
 await click('Вернуть штатную карту');
 const low=page.getByRole('slider',{name:'Низкая нагрузка',exact:true});await low.focus();for(let i=0;i<4;i++)await low.press('ArrowRight');
 for(const mode of modes)await click('Тест: '+mode);
 await click('Сохранить учебную калибровку');await expect(labMsg).toContainText('✓');
 await expect.poll(async()=>((await current(page))?.advancedBadges??[]).includes('tuning')).toBe(true);
 let xp=start.xp,cash=start.cash;
 const economics=count=>expect.poll(async()=>{const s=await current(page);return s?{xp:s.xp,cash:s.cash,completed:s.completed,history:s.history,reports:s.tuningCareer?.reports.length??0}:null;}).toEqual({xp,cash,completed:start.completed,history:start.history,reports:count});
 await economics(0);
 await page.reload();await ready(page);await openCareer();
 await expect(page.locator('.tuning-career')).not.toContainText('Пока ученик');await expect(button('Согласовать цель заказа')).toBeVisible();
 await click('Согласовать цель заказа');await click('Проверить исходное состояние');
 for(const mode of modes)await click('Эталон: '+mode);
 const careerMsg=page.getByTestId('career-message'),submit='Сдать согласованный заказ';
 await click(submit);await expect(careerMsg).toContainText('Выдача запрещена');await economics(0);
 for(const mode of modes)await click('Испытать кандидат: '+mode);
 await click(submit);await expect(careerMsg).toContainText('не соответствует');await economics(0);
 const middle=page.getByRole('slider',{name:'Кандидат: Средняя нагрузка',exact:true});await middle.focus();for(let i=0;i<4;i++)await middle.press('ArrowRight');
 await expect(middle).toHaveValue('104');
 await click(submit);await expect(careerMsg).toContainText('Выдача запрещена');await economics(0);
 for(const mode of modes)await click('Испытать кандидат: '+mode);
 await click(submit);await expect(careerMsg).toContainText('✓');xp+=200;cash+=2500;await economics(1);
 const first=(await current(page)).tuningCareer.reports[0];
 expect(first).toMatchObject({job:'response',result:'accepted',map:[100,104,100]});
 expect(Object.keys(first.baseline).sort()).toEqual(['0','1','2']);expect(Object.keys(first.candidate).sort()).toEqual(['0','1','2']);
 expect(Object.values(first.baseline).map(x=>x.response)).toEqual([100,100,100]);
 expect(Object.values(first.candidate).map(x=>x.response)).toEqual([100,104,100]);expect(Object.values(first.candidate).every(x=>x.safe)).toBe(true);
 await expect(button(submit)).toHaveCount(0);await click('Заказ');await openCareer();await economics(1);
 await click('Следующий заказ калибровки');await click('Согласовать цель заказа');
 await expect(button('Отказать в тюнинге, направить на диагностику')).toHaveCount(0);
 await click('Проверить исходное состояние');await expect(careerMsg).toContainText('Первичный дефект');
 await expect(page.getByRole('slider',{name:'Кандидат: Средняя нагрузка',exact:true})).toHaveCount(0);
 await economics(1);await click('Отказать в тюнинге, направить на диагностику');
 xp+=120;cash+=1200;await expect(page.getByTestId('tuning-career-complete')).toBeVisible();await economics(2);
 const second=(await current(page)).tuningCareer.reports[1];
 expect(second).toEqual({job:'fault',result:'referred',map:[100,100,100],baseline:{},candidate:{}});
 expect((await current(page)).tuningCareer.reports[0]).toEqual(first);
 await expect(button('Отказать в тюнинге, направить на диагностику')).toHaveCount(0);
 await page.reload();await ready(page);await openCareer();await expect(page.getByTestId('tuning-career-complete')).toBeVisible();await economics(2);
 expect((await current(page)).tuningCareer.reports).toEqual([first,second]);
 await expect(page.locator('.tuning-career')).toContainText('Отчёты · 2/2');
 await expect(page.locator('.tuning-career')).toContainText('Карта осталась штатной');
 await expect(button(submit)).toHaveCount(0);await expect(button('Отказать в тюнинге, направить на диагностику')).toHaveCount(0);
 await testInfo.attach('tuning-career-reports',{body:await page.screenshot(),contentType:'image/png'});
 expect(errors).toEqual([]);
});
