import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';

const base=process.env.BASE_URL||'http://localhost:8082/';
const artifacts=process.env.ARTIFACTS||'../artifacts';
await mkdir(artifacts,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const context=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1});
await context.tracing.start({screenshots:true,snapshots:true,sources:true});
const page=await context.newPage();const errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const button=label=>page.getByRole('button',{name:label,exact:true});
const click=label=>button(label).click();
const phase=async expected=>{await page.waitForFunction(x=>document.querySelector('[data-testid="phase"]')?.textContent?.includes(x),expected);};
const snap=async name=>{await page.screenshot({path:path.join(artifacts,name+'.png')});};
const measure=async(red,black,expected)=>{
 await click('Снять щупы');await page.getByTestId('point-'+red).click();await page.getByTestId('point-'+black).click();
 const value=await page.getByTestId('meter-reading').textContent();assert.ok(value.includes(expected),`expected ${expected}, got ${value}`);
 await page.getByTestId('measure').click();
};
const result={tests:[],errors};
try{
 await page.goto(base,{waitUntil:'networkidle'});
 await page.locator('canvas[data-ready="true"]').waitFor({timeout:30000});
 assert.equal(await page.locator('canvas').count(),1);await snap('01-workshop');
 const canvas=page.getByTestId('workshop-canvas');await canvas.focus();
 await page.waitForFunction(()=>document.querySelector('canvas')?.dataset.position);
 const before=await canvas.getAttribute('data-position');
 await page.keyboard.down('w');await page.waitForTimeout(650);await page.keyboard.up('w');
 await page.waitForFunction(x=>document.querySelector('canvas')?.dataset.position!==x,before);
 result.tests.push('WebGL workshop rendered, FPS movement responds to keyboard');
 await click('Принять первый заказ');await phase('Диагностика');
 await click('Включить фары');await click('Взять мультиметр');
 await click('Плохая масса');await phase('Диагностика');
 assert.ok((await page.getByTestId('message').textContent()).includes('Нет достаточного доказательства'));
 await measure('lampPlus','lampMinus','9.20');
 await measure('lampMinus','batteryMinus','3.20');
 await click('Плохая масса');await phase('Согласованный ремонт');
 await click('Восстановить согласованный контакт');await phase('Согласованный ремонт');
 assert.ok((await page.getByTestId('message').textContent()).includes('Выключи фары'));
 await click('Выключить фары');await click('Снять щупы');await click('Восстановить согласованный контакт');await phase('Контроль результата');
 await click('Выдать автомобиль');await phase('Контроль результата');
 await click('Включить фары');await measure('lampPlus','lampMinus','12.40');await snap('02-retest');
 await click('Выдать автомобиль');await phase('Заказ выдан');await snap('03-completed');
 await page.reload({waitUntil:'networkidle'});await phase('Заказ выдан');assert.ok((await page.locator('.status').textContent()).includes('100 XP'));
 result.tests.push('Ground variant: proof, safety, repair, retest, persistence');
 await click('Следующий заказ');await phase('Знакомство');await click('Принять первый заказ');await click('Включить фары');await click('Взять мультиметр');
 await measure('lampPlus','lampMinus','9.20');await measure('batteryPlus','lampPlus','3.20');
 await click('Питающий контакт');await phase('Согласованный ремонт');
 await click('Выключить фары');await click('Снять щупы');await click('Восстановить согласованный контакт');
 await click('Включить фары');await measure('lampPlus','lampMinus','12.40');await click('Выдать автомобиль');await phase('Заказ выдан');
 assert.ok((await page.locator('.status').textContent()).includes('200 XP'));
 result.tests.push('Supply variant: same symptom, distinct proof, cumulative reward');
 await snap('04-second-order');
 assert.deepEqual(errors,[]);result.passed=true;
 console.log(JSON.stringify(result,null,2));
}catch(e){
 result.passed=false;result.failure=String(e);await snap('failure').catch(()=>{});console.error(e);process.exitCode=1;
}finally{
 await writeFile(path.join(artifacts,'e2e-result.json'),JSON.stringify(result,null,2));
 await context.tracing.stop({path:path.join(artifacts,'trace.zip')});await browser.close();
}
