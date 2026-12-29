import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {readCourseRegistry} from '../../shared/course-registry.mjs';

function watchErrors(page) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()); });
  return errors;
}

test('desktop: built workshop, evidence gate, first measurement and reload', async ({page}) => {
  const errors = watchErrors(page);
  await page.goto('/');
  const canvas = page.locator('canvas[data-ready="true"]');
  await expect(canvas).toHaveCount(1);
  await canvas.focus();
  await expect(canvas).toHaveAttribute('data-position', /\d/);
  const before = await canvas.getAttribute('data-position');
  expect(before).toBeTruthy();
  await page.keyboard.down('w');
  try { await expect(canvas).not.toHaveAttribute('data-position', before); }
  finally { await page.keyboard.up('w'); }
  await page.getByRole('button', {name: 'Принять первый заказ', exact: true}).click();
  await expect(page.getByTestId('phase')).toContainText('Диагностика');
  await page.getByRole('button', {name: 'Включить фары', exact: true}).click();
  await page.getByRole('button', {name: 'Взять мультиметр', exact: true}).click();
  await page.getByRole('button', {name: 'Плохая масса', exact: true}).click();
  await expect(page.getByTestId('message')).toContainText('Нет достаточного доказательства');
  await expect(page.getByTestId('phase')).toContainText('Диагностика');
  await page.getByTestId('point-lampPlus').click();
  await page.getByTestId('point-lampMinus').click();
  await expect(page.getByTestId('meter-reading')).toContainText('9.20');
  await page.getByTestId('measure').click();
  await page.reload();
  await expect(canvas).toHaveCount(1);
  await expect(page.getByTestId('phase')).toContainText('Диагностика');
  await page.getByRole('button',{name:'КПК',exact:true}).click();
  await page.getByTestId('course-map-open').click();
  const expected=readCourseRegistry().map(m=>m.id);
  await expect(page.locator('.course-panel [data-module-id]')).toHaveCount(expected.length);
  expect(await page.locator('.course-panel [data-module-id]').evaluateAll(xs=>xs.map(x=>x.dataset.moduleId))).toEqual(expected);
  expect(errors).toEqual([]);
});

test.describe('mobile', () => {
  test.use({isMobile:true, hasTouch:true, viewport:{width:390,height:844}, screen:{width:390,height:844}, deviceScaleFactor:1});
  test('real touch: PDA reference and specialist accessibility baseline', async ({page}, testInfo) => {
    const errors = watchErrors(page);
    await page.goto('/');
    await expect(page.locator('canvas[data-ready="true"]')).toHaveCount(1);
    await page.getByRole('button', {name:'КПК',exact:true}).tap();
    await page.getByTestId('terminal-reference-open').tap();
    await page.getByTestId('terminal-query').fill('31');
    await expect(page.getByTestId('terminal-31')).toContainText('Масса');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBeTruthy();
    // Report current accessibility debt from the specialist engine, rather than
    // inventing more bespoke DOM assertions or claiming legacy views are WCAG compliant.
    const result = await new AxeBuilder({page})
      .withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa'])
      .analyze();
    await testInfo.attach('axe-reference-mobile', {body:JSON.stringify(result,null,2), contentType:'application/json'});
    console.log('axe-core baseline: '+result.violations.map(v => v.id+' ('+v.nodes.length+')').join(', '));
    await page.getByRole('button',{name:'Назад в КПК', exact:true}).tap();
    await page.getByRole('button',{name:'Заказ', exact:true}).tap();
    await expect(page.getByTestId('phase')).toContainText('Знакомство');
    expect(errors).toEqual([]);
  });
});

test('debug opt-in: independent NTC order, temporary entities, actual proof and untouched player save', async ({page}) => {
  test.setTimeout(180000);
  const errors=watchErrors(page);
  const click=async name=>page.getByRole('button',{name,exact:true}).click();
  const phase=async name=>expect(page.getByTestId('phase')).toContainText(name);
  const saves=()=>page.evaluate(()=>['contact-save-v1','contact-save-backup-v1'].map(k=>localStorage.getItem(k)));
  const canvas=page.locator('canvas[data-ready="true"]');
  await page.goto('/');
  await expect(canvas).toHaveCount(1);
  expect(await page.evaluate(()=>typeof window.contactDebug)).toBe('undefined');
  await click('Принять первый заказ');
  await phase('Диагностика');
  const normal=await saves();
  expect(normal[0]).toBeTruthy();
  await page.goto('/?debug=1');
  await expect(page.getByTestId('debug-session')).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>typeof window.contactDebug)).toBe('object');
  const order=await page.evaluate(()=>{
    const api=window.contactDebug, orders=api.listOrders(), order=orders.find(x=>x.caseId==='L2-NTC-A');
    if(orders.length!==25||!order)throw new Error('Catalog missing stable NTC order');
    api.loadOrder(order.uid,'diagnose');
    for(const [uid,p] of [['unknown-order','intro'],[order.uid,'repair']]){
      let rejected=false;
      try{api.loadOrder(uid,p);}catch{rejected=true;}
      if(!rejected)throw new Error('Invalid start accepted');
    }
    const name=api.listTexts(order.customerUid).find(x=>x.uid.endsWith('.name'));
    if(!name)throw new Error('Customer dictionary key missing');
    api.setEntityText(name.uid,'Тестовый клиент');
    api.setVehicleColor(order.vehicleUid,'#123456');
    api.setNpcName('npc.master','Тестовый мастер');
    return order;
  });
  await phase('Диагностика');
  await expect(page.getByTestId('client-card')).toHaveAttribute('data-order-uid',order.uid);
  await expect(page.getByTestId('client-card')).toContainText('Тестовый клиент');
  await expect(canvas).toHaveAttribute('data-car-color','#123456');
  await click('КПК');
  await expect(page.locator('.known-list').filter({hasText:'Тестовый мастер'})).toHaveCount(1);
  await click('Заказ');
  await click('Смещена характеристика NTC');
  await phase('Диагностика');
  const chooseMode=async mode=>{const b=page.getByRole('button',{name:'Взять мультиметр',exact:true});if(await b.count())await b.click();await page.getByTestId('meter-mode-'+mode).click();};
  const thermal=async temp=>{const t=page.getByTestId('ntc-thermal');await t.scrollIntoViewIfNeeded();const box=await t.boundingBox();await page.mouse.move(box.x+box.width*(temp===20?.85:.15),box.y+box.height*.54);await page.mouse.down();await page.mouse.move(box.x+box.width*(temp===20?.15:.85),box.y+box.height*.54,{steps:4});await page.mouse.up();};
  const powered=async values=>{await chooseMode('V');for(const [temp,signal,ret] of values){await thermal(temp);await page.getByTestId('ntc-thermometer').click();await page.getByTestId('ntc-scan').click();for(const [p,value] of [['ntcSupply','5.00'],['ntcInput',signal],['ntcReturn',ret]]){await page.getByTestId('ntc-node-'+p).click();await page.getByTestId('ntc-node-ntcGround').click();await expect(page.getByTestId('meter-reading')).toContainText(value);await page.getByTestId('measure').click();}await click('Снять щупы');}};
  const resistance=async values=>{await chooseMode('ohm');for(const [temp,value] of values){await thermal(temp);await page.getByTestId('ntc-node-ntcPin1').click();await page.getByTestId('ntc-node-ntcPin2').click();await expect(page.getByTestId('meter-reading')).toContainText(value);await page.getByTestId('measure').click();}await click('Снять щупы');};
  await click('Включить цепь ECT');
  await powered([[20,'3.33','0.00'],[80,'1.05','0.00']]);
  await expect(page.getByTestId('ntc-checklist')).toContainText('10/12');
  await click('Выключить цепь ECT');
  await click('Отключить питание цепи');
  await page.getByTestId('ntc-unplug').click();
  await resistance([[20,'4980.00'],[80,'660.00']]);
  await expect(page.getByTestId('ntc-checklist')).toContainText('12/12');
  await click('Смещена характеристика NTC');
  await phase('Согласованный ремонт');
  await click('Заменить NTC на деталь по паспорту');
  await phase('Контроль результата');
  await resistance([[20,'2490.00'],[80,'330.00']]);
  await click('Выдать автомобиль');
  await phase('Контроль результата');
  await page.getByTestId('ntc-unplug').click();
  await click('Подключить питание цепи');
  await click('Включить цепь ECT');
  await powered([[20,'2.50','0.00'],[80,'0.59','0.00']]);
  await click('Выдать автомобиль');
  await phase('Заказ выдан');
  await expect(page.getByTestId('debug-complete')).toBeVisible();
  expect(await page.evaluate(()=>window.contactDebug.status())).toEqual({uid:order.uid,phase:'done',xp:0,cash:0,ephemeral:true});
  await expect(page.getByRole('button',{name:'Скачать сохранение'})).toHaveCount(0);
  await expect(page.getByLabel('Загрузить сохранение')).toHaveCount(0);
  expect(await saves()).toEqual(normal);
  await page.reload();
  await phase('Знакомство');
  await expect(page.getByTestId('client-card')).not.toContainText('Тестовый клиент');
  expect(await saves()).toEqual(normal);
  await page.goto('/');
  await expect(canvas).toHaveCount(1);
  await phase('Диагностика');
  expect(await page.evaluate(()=>typeof window.contactDebug)).toBe('undefined');
  expect(await saves()).toEqual(normal);
  expect(errors).toEqual([]);
});
