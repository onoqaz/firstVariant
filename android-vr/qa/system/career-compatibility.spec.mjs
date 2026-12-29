import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {controls,openPanel,playerSlots,watchErrors} from '../family/support.mjs';
import {aimAt,walkTo} from '../family/spatial.mjs';
import {compatFitmentFlow} from '../family/fitmentFlow.mjs';
import {loadHistoricalCampaign} from './historicalCampaign.mjs';

const alias=JSON.parse(readFileSync(new URL('../../game/src/data/entities/legacy/orderAliasesV1.json',import.meta.url),'utf8'));
const specs=[
 {job:'K-01',candidate:'S-17',method:'direct',setup:'none',cost:1200,budget:1800,reward:180,cash:1500},
 {job:'K-02',candidate:'L-31',method:'adapter',label:'Обратимая адаптация',setup:'catalog',setupLabel:'Согласованный переходник и крепление',cost:2100,budget:2600,reward:200,cash:1500},
 {job:'K-03',candidate:'V-44',method:'functional',label:'Функциональная замена',setup:'catalog',setupLabel:'Согласованный переходник и крепление',cost:1600,budget:2000,reward:200,cash:1500},
 {job:'K-04',candidate:'KIT-6',method:'design',label:'Инженерная самоделка',setup:'kit',setupLabel:'Документированный компонентный набор',cost:2100,budget:2400,reward:220,cash:1500},
 {job:'K-05',candidate:null,method:'refusal',setup:'none',cost:0,budget:1000,reward:160,cash:1000}
];
const nodes=['sensorRefSource','sensorRefA','sensorRefB','sensorGndA','sensorGndB','sensorASignal','sensorAInput','sensorBSignal','sensorBInput'];
const testLabels=['Номинальный режим','Переходный режим','Тепловой и циклический контроль','Выключение и ток покоя'];
const norm=s=>{const {saveRevision,...rest}=s;return rest;};
const current=async page=>{const [a,b]=await playerSlots(page);return a&&a===b?JSON.parse(a):null;};
async function ready(page){
 await openPanel(page);await expect(page.locator('canvas[data-ready="true"]')).toHaveCount(1);
 await expect(page.getByTestId('save-writer')).toHaveAttribute('data-mode',/owner|guarded/);
}
test('Normal donor career: actual 19→20 threshold, genuine K01–05 reports and single rewards',async({page},testInfo)=>{
 test.setTimeout(360000);
 const fixture=await loadHistoricalCampaign('career-19'),start=fixture.state,errors=watchErrors(page),{click,phase,chooseMode,button}=controls(page);
 testInfo.annotations.push({type:'historical-fixture',description:fixture.row.handle+'@'+fixture.source.sha},
  {type:'historical-source-run',description:fixture.source.runId+'/'+fixture.source.attempt},
  {type:'historical-artifact',description:String(fixture.artifactId)+' sha256:'+fixture.zipSha256},
  {type:'historical-file-sha256',description:fixture.row.sha256});
 expect(start.xp).toBe(1900);expect(start.completed).toHaveLength(19);expect(start.history).toHaveLength(19);expect(start.compatCareer?.reports.length??0).toBe(0);
 await page.goto('/');await ready(page);expect(await page.evaluate(()=>typeof window.contactDebug)).toBe('undefined');expect(await playerSlots(page)).toEqual([null,null]);
 page.once('dialog',dialog=>dialog.accept());await page.getByLabel('Загрузить сохранение',{exact:true}).setInputFiles({name:'career-19.json',mimeType:'application/json',buffer:fixture.bytes});
 await expect(page.getByTestId('save-status')).toContainText('Сохранено');
 const imported=()=>expect.poll(async()=>{const state=await current(page);return state?norm(state):null;}).toEqual(norm(start));
 await imported();await page.reload();await ready(page);await imported();
 const openCompat=async()=>{await click('Стенд');await click('Колхозим по уму');};
 await openCompat();await expect(page.getByTestId('compat-locked')).toBeVisible();await expect(button('Согласовать требования клиента')).toHaveCount(0);
 await click('Заказ');await phase('Заказ выдан');

 // A real new, previously uncompleted main job is necessary; do not import
 // career-20, edit XP, or use DEBUG to simulate crossing the threshold.
 const next=alias['order.0020'];expect(next?.caseId).toBe('L2-004');
 expect(start.completed).not.toContain(next.seed);
 await page.getByLabel('Выбор следующего заказа').selectOption(String(next.seed));await click('Следующий заказ');
 await phase('Знакомство');await expect(page.getByTestId('client-card')).toHaveAttribute('data-order-uid','order.0020');
 await click('Принять заказ');await phase('Диагностика');
 const observe=async pos=>{
  await click('Положение датчиков '+pos);await click('Записать Сканер: входы A/B');await chooseMode('V');
  for(const point of nodes){await page.getByTestId('point-'+point).click();await page.getByTestId('point-batteryMinus').click();await page.getByTestId('measure').click();}
  await click('Снять щупы');
 };
 await click('Включить датчики');await observe('A');await observe('B');
 await click('Локальная потеря сигнала A в соединении');await phase('Согласованный ремонт');
 await click('Восстановить сигнальный контакт');await phase('Согласованный ремонт'); // powered repair refused
 await click('Остановить датчики');await click('Отключить питание цепи');await click('Восстановить сигнальный контакт');await phase('Контроль результата');
 await click('Подключить питание цепи');await click('Включить датчики');await observe('A');
 await click('Выдать автомобиль');await phase('Контроль результата');await expect(page.getByTestId('order-feedback')).toContainText('Положение B');
 expect((await current(page)).xp).toBe(start.xp);
 await observe('B');await click('Выдать автомобиль');await phase('Заказ выдан');
 await expect.poll(async()=>{const state=await current(page);return state?{xp:state.xp,cash:state.cash}:null;}).toEqual({xp:2000,cash:start.cash+1500});
 const threshold=await current(page);
 expect(threshold.completed).toHaveLength(20);expect(threshold.completed).toContain(next.seed);
 expect(threshold.history).toHaveLength(20);expect(threshold.history.slice(0,19)).toEqual(start.history);
 const proof=threshold.history[19];expect(proof.orderUid).toBe('order.0020');expect(proof.caseId).toBe(next.caseId);
 for(const after of [false,true])for(const mode of ['A','B'])expect(proof.sensor.filter(r=>r.afterRepair===after&&r.mode===mode)).toHaveLength(5);
 await page.reload();await ready(page);await expect.poll(async()=>{const state=await current(page);return state?norm(state):null;}).toEqual(norm(threshold));
 await openCompat();await expect(page.getByTestId('compat-locked')).toHaveCount(0);await expect(button('Согласовать требования клиента')).toBeVisible();
 await expect(page.locator('.compat')).toContainText('K-01');
 let xp=threshold.xp,cash=threshold.cash;
 const economics=async count=>expect.poll(async()=>{const s=await current(page);return s?{xp:s.xp,cash:s.cash,completed:s.completed,history:s.history,reports:s.compatCareer?.reports.length??0}:null;}).toEqual({xp,cash,completed:threshold.completed,history:threshold.history,reports:count});
 const msg=page.getByTestId('compat-message'),part=id=>page.getByTestId('compat-part-'+id).click();
 const fit=()=>compatFitmentFlow(page);
 const allTests=async()=>{for(const label of testLabels)await click('Испытать: '+label);};
 const reportDone=async(i)=>{
  const job=specs[i];xp+=job.reward;cash+=job.cash;await economics(i+1);await expect(page.locator('.compat .archive-order')).toHaveCount(i+1);
  const report=(await current(page)).compatCareer.reports[i];
  expect(report).toMatchObject({job:job.job,candidate:job.candidate,method:job.method,setup:job.setup,cost:job.cost,budget:job.budget,result:i===4?'referred':'accepted'});
  if(i<4){expect(report.passport).toHaveLength(6);expect(report.passport.every(c=>c.pass)).toBe(true);expect(report.tests.map(t=>t.test).sort()).toEqual(['cycles','nominal','peak','sleep']);expect(report.tests.every(t=>t.pass)).toBe(true);expect(report.fitment.gauges).toHaveLength(6);expect(report.fitment.logic).toHaveLength(2);}
  else{expect(report.tests).toEqual([]);expect(report.fitment).toBeUndefined();}
  await expect(button(i===4?'Обосновать отказ и направить в сервис':'Сдать обоснованную замену')).toHaveCount(0);
  // Reopen the actual report and return from КПК: issuance controls are
  // absent after completion, and revisiting cannot generate another reward.
  const archive=page.locator('.compat .archive-order').filter({hasText:job.job});await archive.locator('summary').first().click();
  await click('КПК');await click('Донорский каталог');await expect(page.locator('.compat')).toContainText(job.job);
  await expect(button(i===4?'Обосновать отказ и направить в сервис':'Сдать обоснованную замену')).toHaveCount(0);await economics(i+1);
 };

 // Preserve unique in-world donor provenance, rejected unrelated card
 // and actual transfer from salvage NPC to normal K01 order (marker 66).
 await click('Согласовать требования клиента');await part('L-24');await click('Заполнить паспорт совместимости');
 await click('Испытать: Номинальный режим');await expect(msg).toContainText('не разрешено');await economics(0);
 for(const [x,z] of [[-2.8,7.5],[9.9,7.5],[17.85,7.5],[23,7.8],[26.6,8.0]])await walkTo(page,x,z);
 await expect(page.getByTestId('world-zone')).toContainText('Вторая жизнь');
 const canvas=page.getByTestId('workshop-canvas');await aimAt(page,26.6,1.32,10.50);await canvas.click();await openPanel(page);
 await expect(page.getByTestId('donor-record')).toContainText('VZ-008');
 await walkTo(page,30.9,8.2);await aimAt(page,32.4,1.51,8.9);await canvas.click();await expect(page.locator('.world-dialog')).toContainText('Павел');
 await click('S-28 · VZ-021');await expect(button('Взять карточку в текущий заказ')).toBeDisabled();
 await click('S-17 · VZ-014');await expect(page.getByTestId('donor-record')).toContainText('Ревизия: B');
 await click('S-17U · VZ-008');await expect(page.getByTestId('donor-record')).toContainText('История нагрузки неизвестна');
 await testInfo.attach('donor-ledger',{body:await page.screenshot(),contentType:'image/png'});
 await click('Взять карточку в текущий заказ');await expect(page.getByTestId('compat-part-S-17U')).toHaveClass(/active-control/);
 await click('Прямая замена');await fit();await click('Заполнить паспорт совместимости');await allTests();await click('Сдать обоснованную замену');await expect(msg).toContainText('четыре успешных');await economics(0);
 await part('S-17');await click('Прямая замена');await fit();await click('Заполнить паспорт совместимости');await expect(page.getByTestId('compat-total')).toHaveText('1200 ₽');await allTests();await click('Сдать обоснованную замену');await expect(msg).toContainText('✓');
 await reportDone(0);
 for(let i=1;i<4;i++){
  const job=specs[i];
  await click('Следующий заказ совместимости');await click('Согласовать требования клиента');await part(job.candidate);await click(job.label);
  // K02's detailed rejected unproven adapter and mixed-jaw cases are
  // exercised by the existing compatibility DEBUG system. K03/K04 retain
  // their own pre-adaptation denial, all normal contracts still require fit.
  if(i!==1){await click('Заполнить паспорт совместимости');await click('Испытать: Номинальный режим');await expect(msg).toContainText('не разрешено');await economics(i);}
  await click(job.setupLabel);await fit();await click('Заполнить паспорт совместимости');await expect(page.getByTestId('compat-total')).toHaveText(job.cost+' ₽');
  await click('Испытать: Номинальный режим');await click('Сдать обоснованную замену');await expect(msg).toContainText('четыре успешных');await economics(i);
  for(const label of testLabels.slice(1))await click('Испытать: '+label);await click('Сдать обоснованную замену');await expect(msg).toContainText('✓');await reportDone(i);
 }
 await click('Следующий заказ совместимости');await click('Согласовать требования клиента');
 await expect(page.getByTestId('compat-fitment')).toHaveCount(0);
 await click('Обосновать отказ и направить в сервис');await expect(msg).toContainText('обосновать');await economics(4);
 await click('Проверить допустимость работ');await click('Обосновать отказ и направить в сервис');await expect(page.getByTestId('compat-career-complete')).toBeVisible();await reportDone(4);
 expect(xp-threshold.xp).toBe(960);expect(cash-threshold.cash).toBe(7000);
 await page.reload();await ready(page);await openCompat();await expect(page.getByTestId('compat-career-complete')).toBeVisible();await expect(page.locator('.compat .archive-order')).toHaveCount(5);await economics(5);
 await expect(page.locator('.compat .archive-order').filter({hasText:'K-05'})).toContainText('Обоснованный отказ');
 await testInfo.attach('normal-compatibility-archive',{body:await page.screenshot(),contentType:'image/png'});
 await click('КПК');await page.getByTestId('course-map-open').click();await expect(page.locator('.course-panel .archive-order').filter({hasText:'М41 ·'})).toContainText('Доказательств: 4');
 await economics(5);expect(errors).toEqual([]);
});
