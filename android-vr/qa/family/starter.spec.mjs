import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,playerSlots,watchErrors,openPanel,closePanel,captureWorkshopSpawn,bagTool} from './support.mjs';
import {scenarioRef} from './projectRegistry.mjs';
import {readFileSync} from 'node:fs';
import {aimAndUseFast,aimAndUseTouch} from './spatial.mjs';

const anchors=JSON.parse(readFileSync(new URL('../../game/src/data/vehicleProfiles.json',import.meta.url),'utf8')).serviceAnchors;
const batteryScenario=scenarioRef('starter','L1-010');
test.describe(batteryScenario.caseId,()=>{
 test.use({isMobile:true,hasTouch:true,viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1});
 test('physical battery and protected charger, loaded пуск',async({page},testInfo)=>{
 const errors=watchErrors(page),{phase}=controls(page),order=await openDebug(page,testInfo,batteryScenario),normal=await playerSlots(page);
 const id=name=>page.getByTestId(name),use=name=>id(name).tap({timeout:15000}),tap=el=>el.tap({timeout:15000}),b=name=>use('starter-battery-'+name),message=id('message');
 const frame=async name=>{const path=testInfo.outputPath(name+'.png');await page.screenshot({path});await testInfo.attach(name,{path,contentType:'image/png'});};
 test.setTimeout(240000);
 const orderView=()=>use('contact-back-order'),issue=()=>use('order-issue'),reopen=async()=>{await closePanel(page);await aimAndUseTouch(page,...anchors.starterBattery.position,anchors.starterBattery.label);};
 const canvas=id('workshop-canvas');expect(normal).toEqual([null,null]);
 await expect(canvas).toHaveAttribute('data-car-model','vehicle.model.vaz-21073');await expect(id('client-card')).toContainText('ВАЗ-21073');
 const passport=id('vehicle-passport');await expect(passport).toHaveAttribute('data-model-uid','vehicle.model.vaz-21073');await passport.locator('summary').tap();
 await expect(passport).toContainText('Центральный впрыск (моновпрыск)');await expect(passport).toContainText('две катушки (парная искра), без распределителя');await expect(passport).toContainText('59 кВт');await expect(passport).toContainText('128 Н·м');await expect(passport).toContainText('универсальный OBD-II/PID не подтверждены');await passport.locator('summary').tap();
 await expect(id('starter-battery-world-info')).toBeVisible();await expect(id('order-checklist')).toHaveCount(0);
 await closePanel(page);await aimAndUseTouch(page,...anchors.starterBattery.position,anchors.starterBattery.label);
 const popup=page.getByRole('dialog',{name:anchors.starterBattery.dialog});await expect(popup).toBeVisible();
 const meter=id('starter-battery-service').getByTestId('instrument-panel');
 const voltage=async(red,black,value)=>{await bagTool(page,'meter',{touch:true});await tap(meter.getByTestId('meter-mode-V'));await tap(meter.getByTestId('point-'+red));await tap(meter.getByTestId('point-'+black));await expect(meter.getByTestId('meter-reading')).toContainText(value);await tap(meter.getByRole('button',{name:'Снять щупы',exact:true}));await bagTool(page,'meter',{touch:true,held:false});};
 const status=async(value,label)=>{await expect(id('starter-battery-output')).toHaveAttribute('data-state',value);await expect(page.locator('[aria-label="Состояние пуска"]')).toContainText(label);};
 await voltage('batteryPlus','batteryMinus','12.00');await b('load');await status('weak','ВЯЛЫЙ');await voltage('starterPlus','starterMinus','7.74');
 await b('detach');await expect(message).toContainText('Останови пуск');await b('load');await b('power');await b('detach');await phase('Ремонт');
 await use('battery-reconnect');await phase('Контроль результата');await b('power');await b('load');await status('weak','ВЯЛЫЙ');
 await orderView();await issue();await expect(message).toContainText('не восстановлена');await frame('battery-without-charge');
 await reopen();await b('load');await b('power');await b('detach');
 await use('battery-lead-red');await use('battery-terminal-minus');await use('battery-terminal-plus');
 await use('battery-cycle');await expect(message).toContainText('полярность');await expect(id('battery-charger-status')).toContainText('ожидании');
 await use('battery-remove-red');await use('battery-remove-black');await use('battery-lead-red');await use('battery-terminal-plus');await use('battery-terminal-minus');
 await use('battery-cycle');await expect(id('battery-charger-status')).toContainText('Цикл завершён');await frame('battery-charger-connected');
 await use('battery-reconnect');await expect(message).toContainText('Сними оба зажима');await use('battery-remove-red');await use('battery-remove-black');await use('battery-reconnect');await phase('Контроль результата');
 await orderView();await issue();await expect(message).toContainText('не восстановлена');await reopen();await b('power');await voltage('batteryPlus','batteryMinus','12.60');await b('load');await status('normal','НОРМА');await voltage('starterPlus','starterMinus','10.96');await frame('battery-restored-pusk');
 await orderView();await issue();await phase('Заказ выдан');await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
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
 const orderView=()=>page.getByTestId('contact-back-order').tap({timeout:15000}),issue=()=>page.getByTestId('order-issue').tap({timeout:15000}),reopen=async()=>{await closePanel(page);await aimAndUseTouch(page,...physicalScenario.anchor.position,physicalScenario.anchor.label);};
 const result=async(state,label)=>{await expect(id('output')).toHaveAttribute('data-state',state);await expect(page.locator('[aria-label="Состояние пуска"]')).toContainText(label);};
 const frame=async name=>{const path=testInfo.outputPath(name+'.png');await page.screenshot({path});await testInfo.attach(name,{path,contentType:'image/png'});};
 const meter=id('service').getByTestId('instrument-panel'),tap=async el=>el.tap({timeout:15000});
 const voltages=async(entries)=>{await bagTool(page,'meter',{touch:true});await tap(meter.getByTestId('meter-mode-V'));for(const [red,black,expected] of entries){await tap(meter.getByTestId('point-'+red));await tap(meter.getByTestId('point-'+black));await expect(meter.getByTestId('meter-reading')).toContainText(expected);await tap(meter.getByRole('button',{name:'Снять щупы',exact:true}));}await bagTool(page,'meter',{touch:true,held:false});};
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
 await closePanel(page);if(physicalScenario.uid==='order.0006')await frame('passat-b3-spawn');if(physicalScenario.uid==='order.0007')await frame('mercedes-w201-spawn');const hud=page.getByTestId('hud-starter');await expect(hud).toHaveAttribute('aria-pressed','false');await hud.tap();await expect(hud).toHaveAttribute('aria-pressed','true');await expect(page.locator('[aria-label="Состояние пуска"]')).toContainText('ВЯЛЫЙ');
 await aimAndUseTouch(page,...physicalScenario.anchor.position,physicalScenario.anchor.label);const popup=page.getByRole('dialog',{name:physicalScenario.anchor.dialog});await expect(popup).toBeVisible();await expect(hud).toHaveCount(0);await expect(id('load')).toHaveAttribute('aria-pressed','true');
 await result('weak','ВЯЛЫЙ');await voltages([['starterPlus','starterMinus','7.88'],[...physicalScenario.branch,'3.54']]);await use('detach');await expect(message).toContainText('Останови пуск');await use('load');await use('power');await expect(id('load')).toBeDisabled();await use('detach');await phase('Ремонт');await contact('method-reseat');await contact('assemble');await phase('Контроль результата');await use('power');await use('load');await result('weak','ВЯЛЫЙ');await orderView();await issue();await expect(message).toContainText('не восстановлена');await frame('wrong-reseat');
 await reopen();await use('load');await use('power');await use('detach');await contact('area-'+physicalScenario.inspect);await expect(page.getByTestId('contact-inspection')).toContainText(physicalScenario.observation);await contact('method-replace');await contact('part-B');await contact('area-face');await expect(message).toContainText('совместимую деталь');await contact('part-A');await contact('area-face');await contact('area-seat');await contact('assemble');await phase('Контроль результата');await orderView();await issue();await expect(message).toContainText('не восстановлена');await reopen();await use('power');await use('load');await result('normal','НОРМА');await voltages([['starterPlus','starterMinus','10.96'],[...physicalScenario.branch,'0.00']]);await frame('restored-pusk');await orderView();await issue();await phase('Заказ выдан');
 await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
 });
});
