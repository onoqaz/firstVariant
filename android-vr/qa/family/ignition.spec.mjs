import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {scenarioRef} from './projectRegistry.mjs';
import {controls,openDebug,debugDone,watchErrors,playerSlots,closePanel,openPanel} from './support.mjs';
import {aimAndUseFast,aimAndUseTouch} from './spatial.mjs';
const service=JSON.parse(readFileSync(new URL('../../game/src/data/ignitionService.json',import.meta.url),'utf8'));
const scenarios=[{...scenarioRef('ignition','L2-IGN-A'),target:'breaker',touch:false},{...scenarioRef('ignition','L2-IGN-B'),target:'condenser',touch:true},{...scenarioRef('ignition','L2-IGN-E'),target:'coil',touch:false},{...scenarioRef('ignition','L2-IGN-F'),target:'rotor',touch:true}];
for(const sc of scenarios)test.describe(sc.caseId,()=>{
 if(sc.touch)test.use({isMobile:true,hasTouch:true,viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1});
 test('physical contact ignition, isolated component probes and functional start',async({page},testInfo)=>{
 const errors=watchErrors(page),{phase}=controls(page),order=await openDebug(page,testInfo,sc),normal=await playerSlots(page);
 expect(normal).toEqual([null,null]);const canvas=page.getByTestId('workshop-canvas'),id=name=>page.getByTestId('ignition-'+name),message=page.getByTestId('message');
 const use=async name=>{const el=id(name);if(sc.touch)await el.tap({timeout:15000});else await el.click({timeout:15000});};
 const result=async state=>{await expect(id('output')).toHaveAttribute('data-state',state);await expect(id('world-status')).toHaveAttribute('data-state',state);await expect(canvas).toHaveAttribute('data-ignition-engine',state);};
 const frame=async name=>{const path=testInfo.outputPath(name+'.png');await page.screenshot({path});await testInfo.attach(name,{path,contentType:'image/png'});};
 await expect(page.getByTestId('client-card')).toContainText('ВАЗ-2101');await expect(canvas).toHaveAttribute('data-car-model','vehicle.model.vaz-2101');
 await expect(page.getByTestId('ignition-world-info')).toBeVisible();await expect(page.getByTestId('order-checklist')).toHaveCount(0);
 await closePanel(page);const hud=page.getByTestId('hud-ignition');await expect(hud).toHaveAttribute('aria-pressed','false');await (sc.touch?hud.tap():hud.click());await expect(hud).toHaveAttribute('aria-pressed','true');await expect(canvas).toHaveAttribute('data-ignition-engine','cranking');
 await (sc.touch?aimAndUseTouch:aimAndUseFast)(page,...service.position,service.label);
 const popup=page.getByRole('dialog',{name:service.dialog});await expect(popup).toBeVisible();await expect(hud).toHaveCount(0);await expect(id('crank')).toHaveAttribute('aria-pressed','true');
 await result('cranking');await use(sc.target==='coil'?'remove-coil':'cap');await expect(message).toContainText('отключи питание');
 await use('crank');await use('power');await expect(id('crank')).toBeDisabled();await use('cap');await phase('Ремонт');
 if(!sc.touch){
  await use('remove-condenser');await use('fit-new');await use('install');await use('cap');await phase('Контроль результата');
  await use('power');await use('crank');await result('cranking');await use('finish');await expect(message).toContainText('не работает');await frame('wrong-part-no-start');
  await use('retry');await phase('Диагностика');await use('power');if(sc.target!=='coil')await use('cap');
 }
 await use('remove-'+sc.target);if(sc.target==='coil'){await phase('Ремонт');await expect(id('crank')).toBeDisabled();await expect(id('power')).toBeDisabled();}await use('inspect');if(sc.target==='rotor')await expect(message).toContainText('виден разрыв');
 await use('probe-a');await use('probe-b');await expect(id('reading')).toHaveAttribute('data-state',sc.target==='condenser'?'conducting':'open');await frame('isolated-component');
 if(sc.target==='breaker'){await use('cam-open');await expect(id('reading')).toHaveAttribute('data-state','open');await use('cam-closed');}
 await use('clear');await use('fit-wrong');await expect(message).toContainText('не подходит');await use('fit-new');await use('install');if(sc.target!=='coil')await use('cap');await phase('Контроль результата');
 await use('finish');await expect(message).toContainText('не работает');
 await use('power');await use('crank');await result('running');await frame('engine-started');await use('finish');await phase('Заказ выдан');
 const close=popup.getByRole('button',{name:'Вернуться к машине',exact:true});if(sc.touch)await close.tap({timeout:15000});else await close.click({timeout:15000});
 await openPanel(page);await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
 });
});

const electronic=service.electronic;
const electronicScenarios=[{...scenarioRef('ignition','L2-IGN-C'),target:'module',touch:false,missing:'14',reading:'pair-missing'},{...scenarioRef('ignition','L2-IGN-D'),target:'lead',touch:true,missing:'23',reading:'open'}];
for(const sc of electronicScenarios)test.describe(sc.caseId,()=>{
 if(sc.touch)test.use({isMobile:true,hasTouch:true,viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1});
 test('physical electronic ignition, independent component and pair response',async({page},testInfo)=>{
 const errors=watchErrors(page),{phase}=controls(page),order=await openDebug(page,testInfo,sc),normal=await playerSlots(page),canvas=page.getByTestId('workshop-canvas'),id=name=>page.getByTestId('ignition-'+name),message=page.getByTestId('message');
 const use=async name=>{const el=id(name);if(sc.touch)await el.tap({timeout:15000});else await el.click({timeout:15000});};
 const result=async state=>{await expect(id('output')).toHaveAttribute('data-state',state);await expect(id('world-status')).toHaveAttribute('data-state',state);await expect(canvas).toHaveAttribute('data-ignition-engine',state);for(const pair of ['14','23']){const expected=state==='stopped'?'stopped':state==='rough'&&pair===sc.missing?'missing':'spark';await expect(id('pair-'+pair)).toHaveAttribute('data-state',expected);await expect(canvas).toHaveAttribute('data-ignition-pair-'+pair,expected);}};
 const frame=async name=>{const path=testInfo.outputPath(name+'.png');await page.screenshot({path});await testInfo.attach(name,{path,contentType:'image/png'});};
 expect(normal).toEqual([null,null]);await expect(page.getByTestId('client-card')).toContainText('ВАЗ-21073');await expect(canvas).toHaveAttribute('data-car-model','vehicle.model.vaz-21073');await expect(canvas).toHaveAttribute('data-ignition-architecture','wasted-spark');
 await expect(page.getByTestId('order-checklist')).toHaveCount(0);await closePanel(page);await (sc.touch?aimAndUseTouch:aimAndUseFast)(page,...electronic.position,electronic.label);
 const popup=page.getByRole('dialog',{name:electronic.dialog});await expect(popup).toBeVisible();await expect(id('remove-breaker')).toHaveCount(0);await use('crank');await result('rough');await use('cap');await expect(message).toContainText('отключи питание');await use('crank');await use('power');await use('cap');await phase('Ремонт');
 if(!sc.touch){await use('remove-lead');await use('fit-new');await use('install');await use('cap');await use('power');await use('crank');await result('rough');await use('finish');await expect(message).toContainText('не работает ровно');await frame('wrong-replacement');await use('retry');await phase('Диагностика');await use('power');await use('cap');}
 await use('remove-'+sc.target);await use('inspect');await use('probe-a');await use('probe-b');await expect(id('reading')).toHaveAttribute('data-state',sc.reading);await frame('isolated-component');await use('clear');await use('fit-new');await use('install');await use('cap');await phase('Контроль результата');await use('power');await use('crank');await result('running');await frame('both-pairs-restored');await use('finish');await phase('Заказ выдан');
 const close=popup.getByRole('button',{name:'Вернуться к машине',exact:true});if(sc.touch)await close.tap({timeout:15000});else await close.click({timeout:15000});await openPanel(page);await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
 });
});
