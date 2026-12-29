import {test,expect} from '@playwright/test';
import {controls,openPanel,playerSlots,watchErrors} from '../family/support.mjs';
import {aimAt,walkTo} from '../family/spatial.mjs';
import {loadHistoricalCampaign} from './historicalCampaign.mjs';

// Test oracles for the three actual normal purchase contracts in the current
// rules. Rewards are relative to the genuine saved baseline, not the earlier
// monolith's state after unrelated tuning/café/compatibility contracts.
const cases=[
 {id:'P-01',amount:668000,budget:690000,unknown:false,answers:[['history',1],['readiness',0],['cost',2],['limit',1]],decision:'continue',wrong:'postpone',reward:180,cash:1800},
 {id:'P-02',amount:610000,budget:650000,unknown:true,answers:[['history',1],['readiness',0],['condition',2],['cost',0]],decision:'postpone',wrong:'continue',reward:220,cash:2200},
 {id:'P-03',amount:440000,budget:650000,unknown:true,answers:[['history',0],['safety',1],['cost',2],['pressure',0]],decision:'refuse',wrong:'continue',reward:260,cash:2600}
];
const norm=s=>{const {saveRevision,...rest}=s;return rest;};
const current=async page=>{const [a,b]=await playerSlots(page);return a&&a===b?JSON.parse(a):null;};
const ready=async page=>{
 await openPanel(page);
 await expect(page.locator('canvas[data-ready="true"]')).toHaveCount(1);
 await expect(page.getByTestId('save-writer')).toHaveAttribute('data-mode',/owner|guarded/);
};
test('Normal purchase career: genuine four-order threshold, three real independent reports and one reward each',async({page},testInfo)=>{
 test.setTimeout(180000);
 const source=await loadHistoricalCampaign('career-04'),errors=watchErrors(page),{click,phase}=controls(page);
 testInfo.annotations.push({type:'historical-fixture',description:source.row.handle+'@'+source.source.sha},
  {type:'historical-source-run',description:source.source.runId+'/'+source.source.attempt},
  {type:'historical-artifact',description:String(source.artifactId)+' sha256:'+source.zipSha256},
  {type:'historical-file-sha256',description:source.row.sha256});
 const start=source.state;
 expect(start.xp).toBe(400);expect(start.completed).toHaveLength(4);expect(start.history).toHaveLength(4);expect(start.purchaseCareer?.reports.length??0).toBe(0);
 await page.goto('/');await ready(page);expect(await page.evaluate(()=>typeof window.contactDebug)).toBe('undefined');
 expect(await playerSlots(page)).toEqual([null,null]);
 await click('КПК');await click('Площадка осмотра · М37/42');
 await expect(page.getByTestId('purchase-locked')).toBeVisible();
 await expect(page.getByRole('button',{name:'Согласовать независимый осмотр',exact:true})).toHaveCount(0);
 expect(await playerSlots(page)).toEqual([null,null]);
 // The threshold is reached by actual previously completed normal jobs at
 // the trusted source, not by writing completed/XP locally or using DEBUG.
 page.once('dialog',dialog=>dialog.accept());
 await page.getByLabel('Загрузить сохранение',{exact:true}).setInputFiles({name:'career-04.json',mimeType:'application/json',buffer:source.bytes});
 await expect(page.getByTestId('save-status')).toContainText('Сохранено');
 const checkImport=()=>expect.poll(async()=>{const state=await current(page);return state?norm(state):null;}).toEqual(norm(start));
 await checkImport();await page.reload();await ready(page);await checkImport();
 await expect(page.getByTestId('phase')).toContainText('Заказ выдан');
 await expect(page.getByTestId('client-card')).toHaveAttribute('data-order-uid',source.row.orderUid);
 await click('КПК');await click('Площадка осмотра · М37/42');
 await expect(page.getByTestId('purchase-locked')).toHaveCount(0);await expect(page.getByRole('button',{name:'Согласовать независимый осмотр',exact:true})).toBeVisible();
 await click('Вернуться к основному заказу');
 // Preserve the unique actual world buyer interaction in old marker 74.
 await walkTo(page,-2.8,7.35);await walkTo(page,-4.8,7.35);await walkTo(page,-4.8,8.18);
 const canvas=page.getByTestId('workshop-canvas');await aimAt(page,-5.0,1.51,9.45);await canvas.click();
 await openPanel(page);await expect(page.locator('.purchase-panel')).toBeVisible();await expect(page.locator('.world-dialog')).toContainText('Валерий');
 await click('Согласовать независимый осмотр');await phase('Сбор и выводы');
 await aimAt(page,-7.2,1.36,8.05);await canvas.click();
 await expect(page.getByTestId('purchase-source-condition')).toContainText('✓');
 await page.getByTestId('purchase-decision-continue').click();await expect(page.getByTestId('purchase-message')).toContainText('Не хватает источников');
 let xp=start.xp,cash=start.cash;
 const economics=async count=>expect.poll(async()=>{const s=await current(page);return s?{xp:s.xp,cash:s.cash,completed:s.completed,history:s.history,reports:s.purchaseCareer?.reports.length??0}:null;}).toEqual({xp,cash,completed:start.completed,history:start.history,reports:count});
 const message=page.getByTestId('purchase-message');
 const openPurchase=async()=>{await click('КПК');await click('Площадка осмотра · М37/42');await expect(page.locator('.purchase-panel')).toBeVisible();};
 await economics(0);
 for(let i=0;i<cases.length;i++){
  const job=cases[i];
  if(i){
   await click('Следующий клиент осмотра');await click('Согласовать независимый осмотр');await phase('Сбор и выводы');
   await page.getByTestId('purchase-decision-'+job.decision).click();await expect(message).toContainText('Не хватает источников');await economics(i);
  }
  await page.getByTestId('purchase-map-history').click();await expect(page.getByTestId('purchase-source-history')).toContainText('✓');
  for(const name of ['offer','scan','condition','cost'])await page.getByTestId('purchase-source-'+name).click();
  await expect(page.locator('.purchase-panel')).toContainText('Источники · 5/5');
  if(i===1){await page.reload();await ready(page);await openPurchase();await expect(page.locator('.purchase-panel')).toContainText('Источники · 5/5');await economics(i);}
  await page.getByTestId('purchase-amount').fill('1');await page.getByTestId('purchase-calc').click();await expect(message).toContainText('не сходится');
  await page.getByTestId('purchase-amount').fill(String(job.amount));await page.getByTestId('purchase-calc').click();await expect(message).toContainText('сумма рассчитана');
  for(const [id,right] of job.answers){
   await page.getByTestId('purchase-answer-'+id+'-'+((right+1)%3)).click();await expect(message).toContainText('Пока неверно');
   await page.getByTestId('purchase-answer-'+id+'-'+right).click();await expect(message).toContainText('Обоснование записано');
  }
  await page.getByTestId('purchase-decision-'+job.wrong).click();await phase('Сбор и выводы');await expect(message).toContainText('не соответствует');await economics(i);
  await page.getByTestId('purchase-decision-'+job.decision).click();await phase('Отчёт выдан');
  xp+=job.reward;cash+=job.cash;await economics(i+1);
  await expect(page.locator('.purchase-report')).toHaveCount(i+1);
  const report=(await current(page)).purchaseCareer.reports[i];
  expect(report).toMatchObject({job:job.id,answers:Object.fromEntries(job.answers),decision:job.decision,knownCost:job.amount,unknown:job.unknown,budget:job.budget});
  expect([...report.observed].sort()).toEqual(['condition','cost','history','offer','scan']);
  // The UI deliberately removes decision controls once awarded. Reopen the
  // archived decision and revisit the completed work; neither can re-award.
  await expect(page.getByTestId('purchase-decision-'+job.decision)).toHaveCount(0);
  const archived=page.locator('.purchase-report').filter({hasText:job.id});await archived.locator('summary').first().click();
  await expect(page.getByTestId('purchase-memo-'+job.id+'-archive')).toBeVisible();await economics(i+1);
  await click('Вернуться к основному заказу');await openPurchase();
  await expect(page.getByTestId('purchase-decision-'+job.decision)).toHaveCount(0);await economics(i+1);
 }
 await expect(page.getByTestId('purchase-career-complete')).toBeVisible();
 expect(xp-start.xp).toBe(660);expect(cash-start.cash).toBe(6600);
 await page.reload();await ready(page);await openPurchase();await expect(page.getByTestId('purchase-career-complete')).toBeVisible();await economics(3);
 await expect(page.locator('.purchase-report')).toHaveCount(3);
 await expect(page.getByTestId('purchase-memo-P-03-current')).toContainText('Михаил:');
 const prior=page.locator('.purchase-report').filter({hasText:'P-01'});await prior.locator('summary').first().click();
 const memo=page.getByTestId('purchase-memo-P-01-archive');await memo.getByText('На чём основан вывод',{exact:false}).click();await expect(memo).toContainText('1,609344');
 await testInfo.attach('buyer-debrief',{body:await page.screenshot(),contentType:'image/png'});
 await click('КПК');await page.getByTestId('course-map-open').click();
 for(const id of ['М37 ·','М42 ·'])await expect(page.locator('.course-panel .archive-order').filter({hasText:id})).toContainText('Доказательств: 3');
 await economics(3);expect(errors).toEqual([]);
});
