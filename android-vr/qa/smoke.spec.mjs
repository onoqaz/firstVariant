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
