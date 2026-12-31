import {readFileSync} from 'node:fs';
import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,openPanel,playerSlots,watchErrors,bagTool} from './support.mjs';
import {scenarioRef} from './projectRegistry.mjs';
import {aimAndUseTouch,openChargeInspection,closeChargeInspection} from './spatial.mjs';

const fixture=JSON.parse(readFileSync(new URL('../../game/src/data/chargeFixture.json',import.meta.url),'utf8'));
const scenarios=[{...scenarioRef('charge','L1-014A'),fault:'chargeControl'},{...scenarioRef('charge','L1-014B'),fault:'chargeRipple'}];
for(const scenario of scenarios)test.describe(scenario.caseId,()=>{
 test.use({viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 test('physical alternator component replacement, manual readings and functional charge',async({page},testInfo)=>{
 const errors=watchErrors(page),{phase}=controls(page),order=await openDebug(page,testInfo,scenario),normal=await playerSlots(page),id=name=>page.getByTestId(name),msg=id('message');
 const faulty=fixture.faults[scenario.fault],healthy=fixture.healthy.load,wrong=Object.values(fixture.faults).find(row=>row.repairPart!==faulty.repairPart).repairPart;
 const value=n=>n.toFixed(2);
 const tap=el=>el.tap({timeout:15000}),use=name=>tap(id(name)),click=name=>tap(page.getByRole('button',{name,exact:true}));
 const status=async value=>{await expect(id('charge-functional-output')).toHaveAttribute('data-state',value);await expect(id('charge-world-status')).toHaveAttribute('data-state',value);};
 const frame=async name=>{const path=testInfo.outputPath(name+'.png');await page.screenshot({path});await testInfo.attach(name,{path,contentType:'image/png'});};
 const meter=id('instrument-panel'),clear=()=>tap(meter.getByRole('button',{name:'Снять щупы',exact:true}));
 const sample=async(mode,red,black,expected)=>{await tap(meter.getByTestId('meter-mode-'+mode));await tap(meter.getByTestId('point-'+red));await tap(meter.getByTestId('point-'+black));await expect(meter.getByTestId('meter-reading')).toContainText(expected);await clear();};
 expect(normal).toEqual([null,null]);await expect(id('charge-summary')).toContainText('Записи по желанию');await expect(id('charge-checklist')).toHaveCount(0);await expect(id('charge-work')).toHaveCount(0);await expect(id('instrument-panel')).toHaveCount(0);
 await use('order-scheme-open');await expect(id('charge-schematic')).toBeVisible();await expect(id('point-generatorPlus')).toHaveCount(0);await click('Вернуться к заказу');
 await openChargeInspection(page,{touch:true});await expect(id('charge-caption')).toBeFocused();await expect(id('charge-checklist')).toHaveCount(0);await phase('Диагностика');
 await expect(page.getByRole('button',{name:'Отключить питание цепи',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Низкое DC при нормальных пульсациях',exact:true})).toHaveCount(0);await expect(page.getByRole('button',{name:'Избыточная переменная составляющая',exact:true})).toHaveCount(0);
 await bagTool(page,'meter',{touch:true});await expect(page.getByRole('button',{name:'Отключить питание цепи',exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Работа под нагрузкой',exact:true})).toBeEnabled();await sample('V','batteryPlus','batteryMinus',value(fixture.off.battery));await click('Холостой ход');await sample('V','batteryPlus','batteryMinus',value(faulty.idle.battery));await expect(id('hud-charge-load')).toHaveCount(0);
 // First electrode on the actual underhood world marker, second on the same local schematic.
 await closeChargeInspection(page,{touch:true});
 await expect(id('hud-charge-idle')).toHaveAttribute('aria-pressed','true');await expect(id('hud-charge-off')).toBeEnabled();
 await use('hud-charge-off');await expect(id('charge-world-status')).toHaveAttribute('data-state','off');await expect(id('hud-charge-off')).toHaveAttribute('aria-pressed','true');
 await use('hud-charge-idle');await expect(id('hud-charge-idle')).toHaveAttribute('aria-pressed','true');
 await use('hud-charge-load');await expect(id('hud-charge-load')).toHaveAttribute('aria-pressed','true');await expect(id('charge-world-status')).toHaveAttribute('data-state','weak');
 const geometry=await page.evaluate(()=>{const canvas=document.querySelector('[data-testid="workshop-canvas"]').getBoundingClientRect(),buttons=Array.from(document.querySelectorAll('.hud-vehicle-command'));return {center:document.elementFromPoint(canvas.left+canvas.width/2,canvas.top+canvas.height/2)?.getAttribute('data-testid'),buttons:buttons.map(el=>{const r=el.getBoundingClientRect();return {width:r.width,height:r.height,right:r.right};}),mid:canvas.left+canvas.width/2};});
 expect(geometry.center).toBe('workshop-canvas');expect(geometry.buttons).toHaveLength(3);for(const r of geometry.buttons){expect(r.width).toBeGreaterThanOrEqual(44);expect(r.height).toBeGreaterThanOrEqual(44);expect(r.right).toBeLessThan(geometry.mid);}
 await aimAndUseTouch(page,-.26,1.35,.67,'Генератор B+');await openChargeInspection(page,{touch:true});
 await expect(meter.locator('.meter-probes .red')).toContainText('Генератор B+');await tap(meter.getByTestId('point-generatorCase'));await expect(meter.getByTestId('meter-reading')).toContainText(value(faulty.load.generator));await clear();
 await sample('V','batteryPlus','batteryMinus',value(faulty.load.battery));await sample('AC','generatorPlus','generatorCase',value(faulty.load.ripple));
 await use('charge-open');await expect(msg).toContainText('Останови двигатель');await click('Двигатель остановлен');await click('Отключить питание цепи');await use('charge-open');await phase('Ремонт');
 await use('charge-part-'+wrong);await use('charge-replace');await use('charge-close');await phase('Контроль результата');await click('Подключить питание цепи');await click('Работа под нагрузкой');await status('weak');await sample('AC','generatorPlus','generatorCase',value(faulty.load.ripple));await sample('V','batteryPlus','batteryMinus',value(faulty.load.battery));
 await click('Выдать автомобиль');await expect(msg).toContainText('не восстановлена');await frame('wrong-alternator-part');
 await use('charge-retry');await phase('Диагностика');await click('Отключить питание цепи');await use('charge-open');await use('charge-part-'+faulty.repairPart);await use('charge-close');await expect(msg).toContainText('Установи снятую деталь');
 await use('charge-inspect');await use('charge-replace');await use('charge-close');await phase('Контроль результата');await click('Выдать автомобиль');await expect(msg).toContainText('не восстановлена');
 await click('Подключить питание цепи');await click('Работа под нагрузкой');await status('normal');
 await bagTool(page,'meter',{touch:true});await sample('V','batteryPlus','batteryMinus',value(healthy.battery));await sample('V','generatorPlus','generatorCase',value(healthy.generator));await sample('AC','generatorPlus','generatorCase',value(healthy.ripple));
 await expect(id('charge-checklist')).toHaveCount(0);await expect(id('charge-work').locator('details.journal summary')).toContainText('0 уникальных');await frame('alternator-load-restored');
 await click('Выдать автомобиль');await phase('Заказ выдан');await closeChargeInspection(page,{touch:true});await openPanel(page);await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
 });
});
