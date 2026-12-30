import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {scenarioRef} from './projectRegistry.mjs';
import {controls,openDebug,debugDone,watchErrors,playerSlots,closePanel,openPanel} from './support.mjs';
import {aimAndUseFast,aimAndUseTouch} from './spatial.mjs';
const service=JSON.parse(readFileSync(new URL('../../game/src/data/ignitionService.json',import.meta.url),'utf8'));
const scenarios=[{...scenarioRef('ignition','L2-IGN-A'),target:'breaker',touch:false},{...scenarioRef('ignition','L2-IGN-B'),target:'condenser',touch:true}];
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
 await closePanel(page);await (sc.touch?aimAndUseTouch:aimAndUseFast)(page,...service.position,service.label);
 const popup=page.getByRole('dialog',{name:service.dialog});await expect(popup).toBeVisible();
 await use('crank');await result('cranking');await use('cap');await expect(message).toContainText('обесточь модель');
 await use('crank');await use('power');await use('cap');await phase('Ремонт');
 if(!sc.touch){
  await use('remove-condenser');await use('fit-new');await use('install');await use('cap');await phase('Контроль результата');
  await use('power');await use('crank');await result('cranking');await use('finish');await expect(message).toContainText('не работает');await frame('wrong-part-no-start');
  await use('retry');await phase('Диагностика');await use('power');await use('cap');
 }
 await use('remove-'+sc.target);await use('inspect');
 await use('probe-a');await use('probe-b');await expect(id('reading')).toHaveAttribute('data-state',sc.target==='breaker'?'open':'conducting');await frame('isolated-component');
 if(sc.target==='breaker'){await use('cam-open');await expect(id('reading')).toHaveAttribute('data-state','open');await use('cam-closed');}
 await use('clear');await use('fit-wrong');await expect(message).toContainText('не подходит');await use('fit-new');await use('install');await use('cap');await phase('Контроль результата');
 await use('finish');await expect(message).toContainText('не работает');
 await use('power');await use('crank');await result('running');await frame('engine-started');await use('finish');await phase('Заказ выдан');
 const close=popup.getByRole('button',{name:'Вернуться к машине',exact:true});if(sc.touch)await close.tap({timeout:15000});else await close.click({timeout:15000});
 await openPanel(page);await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
 });
});
