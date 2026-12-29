import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {readCourseRegistry} from '../../shared/course-registry.mjs';

import {controls,playerSlots,watchErrors} from './family/support.mjs';

test('desktop: real normal campaign, proof/retest, ownership and reload', async ({page,context}) => {
  test.setTimeout(120000);
  const errors = watchErrors(page),{click,phase,measure}=controls(page);
  await page.goto('/');
  expect(await page.evaluate(()=>typeof window.contactDebug)).toBe('undefined');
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
  await phase('Диагностика');
  // A stale parallel tab opens before the real normal player completes the job.
  const stale=await context.newPage();
  try {
    await stale.goto('/');
    await expect(stale.getByTestId('phase')).toContainText('Диагностика');
    await page.bringToFront();
    await measure('lampMinus','batteryMinus','3.20');
    await click('Плохая масса');await phase('Согласованный ремонт');
    await click('Выключить фары');await click('Снять щупы');await click('Отключить питание цепи');
    for(const area of ['face','seat'])await page.getByTestId('contact-area-'+area).click();
    await page.getByTestId('contact-method-clean').click();
    for(let i=0;i<2;i++)for(const area of ['face','seat'])await page.getByTestId('contact-area-'+area).click();
    await click('Восстановить согласованный контакт');await phase('Контроль результата');
    await click('Выдать автомобиль');await phase('Контроль результата');
    await click('Подключить питание цепи');await click('Включить фары');
    await measure('lampPlus','lampMinus','12.40');await click('Выдать автомобиль');await phase('Заказ выдан');
    await expect(page.locator('.status')).toContainText('100 XP');
    const genuine=await playerSlots(page);
    expect(genuine[0]).toBeTruthy();
    await stale.getByRole('button',{name:'Спросить у мастера',exact:true}).click();
    await expect(stale.getByTestId('save-status')).toContainText(/Старое действие не выполнено|Действие не выполнено/);
    expect(await playerSlots(page)).toEqual(genuine);
    const fresh=await context.newPage();
    try {
      await fresh.goto('/');
      await expect(fresh.locator('.status')).toContainText('100 XP');
      await fresh.getByRole('button',{name:'КПК',exact:true}).click();
      await expect(fresh.locator('.archive-order')).toHaveCount(1);
    } finally {await fresh.close();}
  } finally {await stale.close();await page.bringToFront();}
  await page.reload();await phase('Заказ выдан');
  await expect(page.locator('.status')).toContainText('100 XP');
  await expect(page.getByLabel('Выбор следующего заказа')).toHaveValue('4');
  await page.getByRole('button',{name:'КПК',exact:true}).click();
  await expect(page.locator('.archive-order')).toHaveCount(1);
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

test('normalized calibration graph: real drag, recorded comparison and reversible restore',async({page},testInfo)=>{
 const errors=watchErrors(page),{click}=controls(page);
 await page.goto('/');await expect(page.locator('canvas[data-ready="true"]')).toHaveCount(1);
 await click('Стенд');await click('Лаборатория');await click('Чип-тюнинг');
 await click('Записать штатный эталон');
 const point=page.getByTestId('tune-graph-point-0');await point.scrollIntoViewIfNeeded();
 const circle=await point.locator('circle').last().boundingBox(),plot=await page.locator('.tune-curve').boundingBox();
 if(!circle||!plot)throw Error('Calibration graph not visible');
 const px=circle.x+circle.width/2,py=circle.y+circle.height/2;
 await page.mouse.move(px,py);await page.mouse.down();await page.mouse.move(px,py-12*plot.height/151,{steps:4});await page.mouse.up();
 await expect(point).toHaveAttribute('aria-valuenow','104');
 await expect(page.getByTestId('tune-plot-result-0')).toContainText('Не испытано');
 await click('Тест: Низкая нагрузка');await expect(page.getByTestId('tune-plot-result-0')).toContainText('Отклик 100 → 104');
 await testInfo.attach('calibration-graph',{body:await page.getByTestId('tuning-plot').screenshot(),contentType:'image/png'});
 await page.getByTestId('tune-plot-restore').click();await expect(point).toHaveAttribute('aria-valuenow','100');await expect(page.getByTestId('tune-plot-result-0')).toContainText('Не испытано');
 expect(errors).toEqual([]);
});
