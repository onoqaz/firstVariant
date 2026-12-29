import {test,expect} from '@playwright/test';
import {controls,openDebug,playerSlots,watchErrors} from '../family/support.mjs';

test('Directed discovery: same broad hints for sibling faults, optional method and accessible details without answer',async({page},testInfo)=>{
 const errors=watchErrors(page),{click,phase}=controls(page);
 const message=page.getByTestId('message'),level=page.getByTestId('mentor-hint-state'),detail=page.getByTestId('evidence-detail');
 const hints=async({uid,caseId,answer,broad,method,detailed})=>{
  await openDebug(page,testInfo,{uid,caseId});const normal=await playerSlots(page);expect(normal).toEqual([null,null]);
  await expect(level).toHaveAttribute('data-hint-level','0');
  await expect(detail).not.toHaveAttribute('open','');
  await click('Спросить у мастера');await expect(level).toHaveAttribute('data-hint-level','1');await expect(message).toContainText(broad);
  const one=await message.textContent();await expect(message).not.toContainText(answer);
  await click('Спросить у мастера');await expect(level).toHaveAttribute('data-hint-level','2');await expect(message).toContainText(method);
  const two=await message.textContent();await expect(message).not.toContainText(answer);
  await click('Спросить у мастера');await expect(level).toHaveAttribute('data-hint-level','3');await expect(message).toContainText(detailed);
  await detail.locator('summary').click();await expect(detail).toHaveAttribute('open','');
  await expect(detail.locator('[data-recorded="false"]').first()).toBeVisible();
  // Even with all hint levels requested and the plan opened, no proof is fabricated.
  await click(answer);await phase('Диагностика');await expect(page.getByTestId('order-feedback')).toContainText('записано');
  expect(await playerSlots(page)).toEqual(normal);
  return [one,two];
 };
 const light={broad:'где энергия теряется',method:'При включённых фарах сравни напряжение',detailed:'Возможные ещё не записанные проверки'};
 const g=await hints({...light,uid:'order.0001',caseId:'L1-001',answer:'Плохая масса'});
 const s=await hints({...light,uid:'order.0002',caseId:'L1-002',answer:'Питающий контакт'});expect(g).toEqual(s);
 const temp={broad:'Сканер сообщает то, что видит вход блока',method:'Сравни две температурные точки',detailed:'Не записано до ремонта'};
 const a=await hints({...temp,uid:'order.0022',caseId:'L2-NTC-A',answer:'Смещена характеристика NTC'});
 const b=await hints({...temp,uid:'order.0023',caseId:'L2-NTC-B',answer:'Потери в обратной цепи ECT'});expect(a).toEqual(b);
 expect(errors).toEqual([]);
});
