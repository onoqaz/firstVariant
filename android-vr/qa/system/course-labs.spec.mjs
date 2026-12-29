import {test,expect} from '@playwright/test';
import {controls,watchErrors} from '../family/support.mjs';

test('CourseLabs: earned badge survives reload and delayed real lazy chunk',async({page},testInfo)=>{
 const errors=watchErrors(page),{button,click}=controls(page);
 await page.goto('/');
 await expect(page.getByTestId('workshop-canvas')).toHaveAttribute('data-ready','true');
 await expect.poll(async()=>['owner','guarded'].includes(await page.getByTestId('save-writer').getAttribute('data-mode'))).toBe(true);
 await click('Принять первый заказ');
 await click('Стенд');await click('Лабораторные курса');
 await expect(button('Делитель NTC')).toBeVisible();
 const probe=async(red,black,result)=>{
  await page.getByTestId('lab-mode-V').click();
  await page.getByTestId('lab-point-'+red).click();
  await expect(page.getByTestId('lab-record')).toBeDisabled();
  await page.getByTestId('lab-point-'+black).click();
  await expect(page.getByTestId('lab-meter-reading')).toContainText(result);
  await page.getByTestId('lab-record').click();
 };
 for(const [r,v] of [[0,'0.00'],[1000,'6.00'],[5000,'10.00'],[10000,'10.91']]){
  await click(r+' Ом');await probe('mid','gnd',v);
 }
 await click('Завершить лабораторную');
 await expect(page.getByTestId('course-lab-message')).toContainText('✓');
 await expect(button('✓ Делитель NTC')).toBeVisible();
 await expect(page.locator('.status')).toContainText('0 XP');

 // Deliberately hold only the real lazy module on a fresh navigation,
 // so the assertion observes the fallback and then the actual persisted badge.
 let release;const gate=new Promise(resolve=>{release=resolve;});
 let requests=0;
 await page.route('**/CourseLabs-*.js',async route=>{requests++;await gate;await route.continue();});
 try{
  await page.reload({waitUntil:'networkidle'});
  await click('Стенд');await click('Лабораторные курса');
  await expect(page.getByTestId('panel-loading')).toBeVisible();
  await expect.poll(()=>requests).toBe(1);
  release();
  await expect(button('✓ Делитель NTC')).toBeVisible();
  await expect(page.getByTestId('panel-loading')).toHaveCount(0);
  await expect(page.locator('.status')).toContainText('0 XP');
  await testInfo.attach('persisted-course-lab-badge',{body:await page.screenshot(),contentType:'image/png'});
 }finally{release();}
 expect(errors).toEqual([]);
});
