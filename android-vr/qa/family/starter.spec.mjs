import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,playerSlots,watchErrors,openPanel,closePanel,captureWorkshopSpawn,bagTool} from './support.mjs';
import {scenarioRef} from './projectRegistry.mjs';
import {readFileSync} from 'node:fs';
import {aimAndUseTouch} from './spatial.mjs';
import {worldMeter} from './world-meter.mjs';

const anchors=JSON.parse(readFileSync(new URL('../../game/src/data/vehicleProfiles.json',import.meta.url),'utf8')).serviceAnchors;
const points={batteryPlus:[.68,1.33,.40,'АКБ + (30)'],batteryMinus:[.48,1.33,.18,'АКБ − (31)'],starterPlus:[-.46,1.34,.22,'Стартер + (30)'],starterMinus:[-.80,1.34,.22,'Масса двигателя (31)']};
function starterWorld(page,anchor,prefix){
 const meter=worldMeter(page,points),{id,act}=meter;
 return {...meter,open:async()=>{await aimAndUseTouch(page,...anchor.position,anchor.label);await expect(page.getByRole('dialog',{name:anchor.dialog})).toBeVisible();await expect(id('instrument-panel')).toHaveCount(0);},
 close:async()=>{await act(page.getByRole('button',{name:'Вернуться к машине',exact:true}));},
 service:()=>act(id(prefix+'-service-mode')),load:()=>act(id('hud-starter')),status:async(label)=>await expect(page.locator('[aria-label="Состояние пуска"]')).toContainText(label),
 issue:async()=>{await openPanel(page);await act(id('order-issue'));}};
}
const batteryScenario=scenarioRef('starter','L1-010');
test.describe(batteryScenario.caseId,()=>{
 test.use({isMobile:true,hasTouch:true,viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1});
 test('physical battery and protected charger, loaded пуск',async({page},testInfo)=>{
 const errors=watchErrors(page),{phase}=controls(page),order=await openDebug(page,testInfo,batteryScenario),normal=await playerSlots(page);
 const id=name=>page.getByTestId(name),use=name=>id(name).tap({timeout:15000}),tap=el=>el.tap({timeout:15000}),b=name=>use('starter-battery-'+name),message=id('message');
 const frame=async name=>{const path=testInfo.outputPath(name+'.png');await page.screenshot({path});await testInfo.attach(name,{path,contentType:'image/png'});};
 test.setTimeout(240000);
 const w=starterWorld(page,anchors.starterBattery,'starter-battery');
 const canvas=id('workshop-canvas');expect(normal).toEqual([null,null]);
 await expect(canvas).toHaveAttribute('data-car-model','vehicle.model.vaz-21073');await expect(id('client-card')).toContainText('ВАЗ-21073');
 const passport=id('vehicle-passport');await expect(passport).toHaveAttribute('data-model-uid','vehicle.model.vaz-21073');await passport.locator('summary').tap();
 await expect(passport).toContainText('Центральный впрыск (моновпрыск)');await expect(passport).toContainText('две катушки (парная искра), без распределителя');await expect(passport).toContainText('59 кВт');await expect(passport).toContainText('128 Н·м');await expect(passport).toContainText('универсальный OBD-II/PID не подтверждены');await passport.locator('summary').tap();
 await expect(id('starter-battery-world-info')).toBeVisible();await expect(id('order-checklist')).toHaveCount(0);
 await closePanel(page);await bagTool(page,'meter',{touch:true,restore:false});await w.mode('V');await w.sample('batteryPlus','batteryMinus','12.00');await w.load();await w.status('ВЯЛЫЙ');await w.sample('starterPlus','starterMinus','7.74');
 await w.open();await b('detach');await expect(message).toContainText('Останови пуск');await w.service();await b('detach');await phase('Ремонт');
 await use('battery-reconnect');await phase('Контроль результата');await w.service();await w.close();await w.load();await w.status('ВЯЛЫЙ');await w.issue();await expect(message).toContainText('не восстановлена');await frame('battery-without-charge');await closePanel(page);
 await w.open();await w.service();await b('detach');
 await use('battery-lead-red');await use('battery-terminal-minus');await use('battery-terminal-plus');
 await use('battery-cycle');await expect(message).toContainText('полярность');await expect(id('battery-charger-status')).toContainText('ожидании');
 await use('battery-remove-red');await use('battery-remove-black');await use('battery-lead-red');await use('battery-terminal-plus');await use('battery-terminal-minus');
 await use('battery-cycle');await expect(id('battery-charger-status')).toContainText('Цикл завершён');await frame('battery-charger-connected');
 await use('battery-reconnect');await expect(message).toContainText('Сними оба зажима');await use('battery-remove-red');await use('battery-remove-black');await use('battery-reconnect');await phase('Контроль результата');
 await w.close();await w.issue();await expect(message).toContainText('не восстановлена');await closePanel(page);
 await w.open();await w.service();await w.close();await w.sample('batteryPlus','batteryMinus','12.60');await w.load();await w.status('НОРМА');await w.sample('starterPlus','starterMinus','10.96');await frame('battery-restored-pusk');
 await w.issue();await phase('Заказ выдан');await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
 });
});
const physicalScenarios=[
 {...scenarioRef('starter','L1-012'),prefix:'starter-feed',anchor:anchors.starterFeed,branch:['batteryPlus','starterPlus'],inspect:'seat',observation:'Повреждён конец кабеля'},
 {...scenarioRef('starter','L1-013'),prefix:'starter-ground',anchor:anchors.starterGround,branch:['starterMinus','batteryMinus'],inspect:'face',observation:'Питтинг'}
];
for(const physicalScenario of physicalScenarios)test.describe(physicalScenario.caseId,()=>{
 test.use({isMobile:true,hasTouch:true,viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1});
 test('physical starter connection replacement and loaded пуск',async({page},testInfo)=>{
 const errors=watchErrors(page),{phase}=controls(page),order=await openDebug(page,testInfo,physicalScenario),normal=await playerSlots(page),id=name=>page.getByTestId(physicalScenario.prefix+'-'+name),message=page.getByTestId('message');
 const use=async name=>id(name).tap({timeout:15000}),contact=async name=>page.getByTestId('contact-'+name).tap({timeout:15000});
 test.setTimeout(240000);
 const w=starterWorld(page,physicalScenario.anchor,physicalScenario.prefix),tap=el=>el.tap({timeout:15000});
 const frame=async name=>{const path=testInfo.outputPath(name+'.png');await page.screenshot({path});await testInfo.attach(name,{path,contentType:'image/png'});};
 expect(normal).toEqual([null,null]);if(physicalScenario.uid==='order.0006'){
  const canvas=page.getByTestId('workshop-canvas'),passport=page.getByTestId('vehicle-passport');
  await expect(canvas).toHaveAttribute('data-car-model','vehicle.model.vw-passat-b3-rp');await expect(canvas).toHaveAttribute('data-car-visual-style','passat-b3');
  await expect(passport).toHaveAttribute('data-model-uid','vehicle.model.vw-passat-b3-rp');await tap(passport.locator('summary'));
  await expect(passport).toContainText('RP · Bosch Mono-Jetronic');await expect(passport).toContainText('66 кВт');await expect(passport).toContainText('142 Н·м');await expect(passport).toContainText('Центральный впрыск (моновпрыск)');await expect(passport).toContainText('TSZ-H');await expect(passport).toContainText('не универсальный OBD-II');
  await expect(passport.getByRole('link',{name:'Источник характеристик двигателя'})).toHaveAttribute('href','https://www.volkswagen-newsroom.com/en/engine-versions-passat-b3-profile-19542');
  await tap(passport.locator('summary'));
 }else if(physicalScenario.uid==='order.0007'){
  const canvas=page.getByTestId('workshop-canvas'),passport=page.getByTestId('vehicle-passport');
  await expect(canvas).toHaveAttribute('data-car-model','vehicle.model.mb-w201-190e');await expect(canvas).toHaveAttribute('data-car-visual-style','mercedes-w201');
  await expect(passport).toHaveAttribute('data-model-uid','vehicle.model.mb-w201-190e');await tap(passport.locator('summary'));
  for(const label of ['M102.962','90 кВт','178 Н·м','непрерывный механический впрыск','4-ступенчатая МКПП','ЭГРД','универсальных OBD-II PID нет'])await expect(passport).toContainText(label);
  await expect(passport.getByRole('link',{name:'Источник характеристик двигателя'})).toHaveAttribute('href','https://autocatalogarchive.com/wp-content/uploads/2017/08/Mercedes-190-1987-NL.pdf#page=28');await tap(passport.locator('summary'));
 }await expect(id('world-info')).toBeVisible();await expect(page.getByTestId('order-checklist')).toHaveCount(0);
 await closePanel(page);if(physicalScenario.uid==='order.0006')await frame('passat-b3-spawn');if(physicalScenario.uid==='order.0007')await frame('mercedes-w201-spawn');
 await bagTool(page,'meter',{touch:true,restore:false});await w.mode('V');await w.load();await w.status('ВЯЛЫЙ');await w.sample('starterPlus','starterMinus','7.88');await w.sample(...physicalScenario.branch,'3.54');
 await w.open();await use('detach');await expect(message).toContainText('Останови пуск');await w.service();await use('detach');await phase('Ремонт');await contact('method-reseat');await contact('assemble');await phase('Контроль результата');await w.service();await w.close();await w.load();await w.status('ВЯЛЫЙ');await w.issue();await expect(message).toContainText('не восстановлена');await frame('wrong-reseat');await closePanel(page);
 await w.open();await w.service();await use('detach');await contact('area-'+physicalScenario.inspect);await expect(page.getByTestId('contact-inspection')).toContainText(physicalScenario.observation);await contact('method-replace');await contact('part-B');await contact('area-face');await expect(message).toContainText('совместимую деталь');await contact('part-A');await contact('area-face');await contact('area-seat');await contact('assemble');await phase('Контроль результата');
 await w.close();await w.issue();await expect(message).toContainText('не восстановлена');await closePanel(page);
 await w.open();await w.service();await w.close();await w.load();await w.status('НОРМА');await w.sample('starterPlus','starterMinus','10.96');await w.sample(...physicalScenario.branch,'0.00');await frame('restored-pusk');await w.issue();await phase('Заказ выдан');await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
 });
});
