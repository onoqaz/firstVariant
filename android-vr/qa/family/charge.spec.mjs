import {readFileSync} from 'node:fs';
import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,openPanel,playerSlots,watchErrors,closePanel,bagTool} from './support.mjs';
import {scenarioRef} from './projectRegistry.mjs';
import {aimAndUseTouch,openChargeInspection,closeChargeInspection} from './spatial.mjs';

const fixture=JSON.parse(readFileSync(new URL('../../game/src/data/chargeFixture.json',import.meta.url),'utf8'));
const scenarios=[{...scenarioRef('charge','L1-014A'),fault:'chargeControl'},{...scenarioRef('charge','L1-014B'),fault:'chargeRipple'}];
const positions={batteryPlus:[.68,1.33,.40,'АКБ + (30)'],batteryMinus:[.48,1.33,.18,'АКБ − (31)'],generatorPlus:[-.26,1.35,.67,'Генератор B+'],generatorCase:[-.81,1.35,.67,'Корпус генератора (31)']};
for(const scenario of scenarios)test.describe(scenario.caseId,()=>{
 test.use({viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 test('physical alternator: actual world DC/AC, HUD load and local replacement',async({page},testInfo)=>{
 test.setTimeout(240000);
 const errors=watchErrors(page),{phase}=controls(page),order=await openDebug(page,testInfo,scenario),normal=await playerSlots(page),id=name=>page.getByTestId(name),msg=id('message');
 const faulty=fixture.faults[scenario.fault],healthy=fixture.healthy.load,wrong=Object.values(fixture.faults).find(row=>row.repairPart!==faulty.repairPart).repairPart;
 const value=n=>n.toFixed(2),tap=el=>el.tap({timeout:15000}),use=name=>tap(id(name)),click=name=>tap(page.getByRole('button',{name,exact:true}));
 const status=async value=>await expect(id('charge-world-status')).toHaveAttribute('data-state',value);
 const clear=()=>use('touch-clear'),point=p=>aimAndUseTouch(page,...positions[p]);
 const mode=async value=>{const toggle=id('hud-settings-meter');if(await toggle.getAttribute('aria-expanded')!=='true')await tap(toggle);await id('hud-meter-mode').selectOption(value);await tap(toggle);};
 const sample=async(red,black,expected)=>{await clear();await point(red);await point(black);await expect(id('hud-meter')).toContainText(value(expected));await clear();};
 expect(normal).toEqual([null,null]);await expect(id('workshop-canvas')).toHaveAttribute('data-car-model',scenario.fault==='chargeControl'?'vehicle.model.vw-passat-b3-rp':'vehicle.model.mb-w201-190e');await expect(id('vehicle-passport')).toBeVisible();await expect(id('charge-summary')).toContainText('Записи по желанию');await expect(id('charge-work')).toHaveCount(0);
 await use('order-scheme-open');await expect(id('vehicle-system-reference')).toBeVisible();await expect(id('charge-schematic')).toBeVisible();await expect(id('point-generatorPlus')).toHaveCount(0);
 await use('scheme-inspect');await expect(id('charge-caption')).toBeFocused();await expect(id('charge-work')).toBeVisible();await expect(id('instrument-panel')).toHaveCount(0);await expect(id('charge-schematic')).toHaveCount(0);await click('Вернуться к схеме');await expect(id('scheme-inspect')).toBeFocused();await click('Вернуться к заказу');await closePanel(page);
 await bagTool(page,'meter',{touch:true,restore:false});await mode('V');await sample('batteryPlus','batteryMinus',fixture.off.battery);
 await use('hud-charge-idle');await sample('batteryPlus','batteryMinus',faulty.idle.battery);await use('hud-charge-load');await status('weak');await sample('generatorPlus','generatorCase',faulty.load.generator);await sample('batteryPlus','batteryMinus',faulty.load.battery);await mode('AC');await sample('generatorPlus','generatorCase',faulty.load.ripple);
 const geometry=await page.evaluate(()=>{const canvas=document.querySelector('[data-testid="workshop-canvas"]').getBoundingClientRect(),buttons=Array.from(document.querySelectorAll('.hud-vehicle-command'));return {center:document.elementFromPoint(canvas.left+canvas.width/2,canvas.top+canvas.height/2)?.getAttribute('data-testid'),buttons:buttons.map(el=>{const r=el.getBoundingClientRect();return {width:r.width,height:r.height,right:r.right};}),mid:canvas.left+canvas.width/2};});
 expect(geometry.center).toBe('workshop-canvas');expect(geometry.buttons).toHaveLength(3);for(const r of geometry.buttons){expect(r.width).toBeGreaterThanOrEqual(44);expect(r.height).toBeGreaterThanOrEqual(44);expect(r.right).toBeLessThan(geometry.mid);}
 await openChargeInspection(page,{touch:true});await use('charge-open');await expect(msg).toContainText('Останови двигатель');
 const repair=async part=>{await use('charge-service-mode');await expect(id('charge-service-state')).toContainText('Питание отключено');await use('charge-open');await phase('Ремонт');await use('charge-part-'+part);await use('charge-replace');await use('charge-close');await phase('Контроль результата');await use('charge-service-mode');await closeChargeInspection(page,{touch:true});await use('hud-charge-load');};
 await repair(wrong);await status('weak');await sample('generatorPlus','generatorCase',faulty.load.ripple);await openPanel(page);await use('order-issue');await expect(msg).toContainText('не восстановлена');await expect(id('order-retry')).toBeVisible();await closePanel(page);
 try{await openChargeInspection(page,{touch:true});}catch(error){console.log('Reopen action tail:',await page.evaluate(()=>JSON.parse(localStorage.getItem('contact-action-log-v1')||'{"events":[]}').events.slice(-12).map(e=>({name:e.name,detail:e.detail}))));throw error;}await repair(faulty.repairPart);await status('normal');await sample('generatorPlus','generatorCase',healthy.ripple);await mode('V');await sample('batteryPlus','batteryMinus',healthy.battery);await sample('generatorPlus','generatorCase',healthy.generator);
 const path=testInfo.outputPath('alternator-world-restored.png');await page.screenshot({path});await testInfo.attach('alternator-world-restored',{path,contentType:'image/png'});
 await openPanel(page);await use('order-issue');await phase('Заказ выдан');await openPanel(page);await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
 const log=await page.evaluate(()=>JSON.parse(localStorage.getItem('contact-action-log-v1')||'{"events":[]}').events);expect(log.some(e=>e.name==='probe'&&e.detail?.origin==='world'&&e.detail?.target==='generatorPlus')).toBeTruthy();expect(log.filter(e=>e.name==='probe'&&e.detail?.origin==='popup')).toHaveLength(0);
 });
});
