import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,playerSlots,watchErrors} from './support.mjs';
import {scenarioRef} from './projectRegistry.mjs';

const SCENARIOS=[
 {...scenarioRef('ntc','L2-NTC-A'),answer:'Смещена характеристика NTC',wrong:'Потери в обратной цепи ECT',repair:'Заменить NTC на деталь по паспорту',before:[[20,'3.33','0.00'],[80,'1.05','0.00']],ohms:[[20,'4980.00'],[80,'660.00']],presentation:true},
 {...scenarioRef('ntc','L2-NTC-B'),answer:'Потери в обратной цепи ECT',wrong:'Смещена характеристика NTC',repair:'Восстановить обратную цепь ECT',before:[[20,'2.92','0.84'],[80,'1.74','1.31']],ohms:[[20,'2490.00'],[80,'330.00']],presentation:false}
];
for(const scenario of SCENARIOS)test(scenario.caseId+': '+scenario.answer+' — independent temperature, voltages and safe resistance/retest',async({page},testInfo)=>{
 const errors=watchErrors(page),{click,phase,chooseMode,measure}=controls(page);
 const canvas=page.locator('canvas[data-ready="true"]');
 // One representative sandbox is deliberately run beside an actual real save.
 // It verifies the console itself, text/vehicle/NPC projection and isolation.
 if(scenario.presentation){
  await page.goto('/');
  await expect(canvas).toHaveCount(1);
  expect(await page.evaluate(()=>typeof window.contactDebug)).toBe('undefined');
  await click('Принять первый заказ');await phase('Диагностика');
 }
 const normal=scenario.presentation?await playerSlots(page):[null,null];
 if(scenario.presentation)expect(normal[0]).toBeTruthy();
 const order=await openDebug(page,testInfo,scenario);
 if(scenario.presentation){
  await page.evaluate(order=>{
   const api=window.contactDebug;
   for(const [uid,p] of [['unknown-order','intro'],[order.uid,'repair']]){
    let rejected=false;try{api.loadOrder(uid,p);}catch{rejected=true;}
    if(!rejected)throw Error('Invalid start accepted');
   }
   const name=api.listTexts(order.customerUid).find(x=>x.uid.endsWith('.name'));
   if(!name)throw Error('Customer dictionary key missing');
   api.setEntityText(name.uid,'Тестовый клиент');api.setVehicleColor(order.vehicleUid,'#123456');api.setNpcName('npc.master','Тестовый мастер');
  },order);
  await expect(page.getByTestId('client-card')).toContainText('Тестовый клиент');
  await expect(canvas).toHaveAttribute('data-car-color','#123456');
  await click('КПК');
  await expect(page.locator('.known-list').filter({hasText:'Тестовый мастер'})).toHaveCount(1);
  await click('Заказ');
 }
 const thermal=async temp=>{const t=page.getByTestId('ntc-thermal');await t.scrollIntoViewIfNeeded();const box=await t.boundingBox();await page.mouse.move(box.x+box.width*(temp===20?.85:.15),box.y+box.height*.54);await page.mouse.down();await page.mouse.move(box.x+box.width*(temp===20?.15:.85),box.y+box.height*.54,{steps:4});await page.mouse.up();};
 const powered=async values=>{await chooseMode('V');for(const [temp,signal,ret] of values){await thermal(temp);await page.getByTestId('ntc-thermometer').click();await page.getByTestId('ntc-scan').click();for(const [p,value] of [['ntcSupply','5.00'],['ntcInput',signal],['ntcReturn',ret]])await measure(p,'ntcGround',value,{prefix:'ntc-node-',clear:false});await click('Снять щупы');}};
 const resistance=async values=>{await chooseMode('ohm');for(const [temp,value] of values){await thermal(temp);await measure('ntcPin1','ntcPin2',value,{prefix:'ntc-node-',clear:false});}await click('Снять щупы');};
 await click(scenario.answer);await phase('Диагностика');
 await click('Включить цепь ECT');await powered(scenario.before);
 await expect(page.getByTestId('ntc-checklist')).toContainText('10/12');
 await click(scenario.answer);await phase('Диагностика');
 await click('Выключить цепь ECT');await click('Отключить питание цепи');await page.getByTestId('ntc-unplug').click();
 await resistance(scenario.ohms);
 await expect(page.getByTestId('ntc-checklist')).toContainText('12/12');
 await click(scenario.wrong);await phase('Диагностика');
 await click(scenario.answer);await phase('Согласованный ремонт');
 await click(scenario.repair);await phase('Контроль результата');
 await resistance([[20,'2490.00'],[80,'330.00']]);
 await click('Выдать автомобиль');await phase('Контроль результата');
 await page.getByTestId('ntc-unplug').click();await click('Подключить питание цепи');await click('Включить цепь ECT');
 await powered([[20,'2.50','0.00'],[80,'0.59','0.00']]);await click('Выдать автомобиль');
 await debugDone(page,order.uid,normal);
 if(scenario.presentation){
  await page.reload();await phase('Знакомство');
  await expect(page.getByTestId('client-card')).not.toContainText('Тестовый клиент');
  expect(await playerSlots(page)).toEqual(normal);
  await page.goto('/');await expect(canvas).toHaveCount(1);await phase('Диагностика');
  expect(await page.evaluate(()=>typeof window.contactDebug)).toBe('undefined');
  expect(await playerSlots(page)).toEqual(normal);
 }
 expect(errors).toEqual([]);
});
