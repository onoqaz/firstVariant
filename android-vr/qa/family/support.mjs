import { expect } from '@playwright/test';

export function watchErrors(page) {
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400)errors.push(response.status()+' '+response.url());});
  return errors;
}
export function controls(page) {
  const button=name=>page.getByRole('button',{name,exact:true});
  const click=async name=>button(name).click();
  const phase=async name=>expect(page.getByTestId('phase')).toContainText(name);
  const chooseMode=async mode=> {
    const take=button('Взять мультиметр');
    if(await take.count())await take.click();
    await page.getByTestId('meter-mode-'+mode).click();
  };
  const measure=async(red,black,expected,{prefix='point-',clear=true}={})=>{
    if(clear)await click('Снять щупы');
    await page.getByTestId(prefix+red).click();
    await page.getByTestId(prefix+black).click();
    await expect(page.getByTestId('meter-reading')).toContainText(expected);
    await page.getByTestId('measure').click();
  };
  return {button,click,phase,chooseMode,measure};
}
export const playerSlots=page=>page.evaluate(()=>['contact-save-v1','contact-save-backup-v1'].map(key=>localStorage.getItem(key)));
/** This port initializes a legitimate empty diagnostic fixture. It never writes measurements,
 * diagnosis, repair, money, badges, progress or a player save. All evidence uses UI controls. */
export async function openDebug(page,testInfo,{uid,caseId}) {
  testInfo.annotations.push({type:'order-uid',description:uid});
  await page.goto('/?debug=1');
  await expect(page.getByTestId('debug-session')).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>typeof window.contactDebug)).toBe('object');
  const order=await page.evaluate(({uid,caseId})=>{
    const api=window.contactDebug,orders=api.listOrders();
    const entry=orders.find(x=>x.uid===uid&&x.caseId===caseId);
    if(!entry||new Set(orders.map(x=>x.uid)).size!==orders.length)throw Error('Missing/ambiguous canonical scenario UID: '+uid);
    api.loadOrder(uid,'diagnose');
    return entry;
  },{uid,caseId});
  await expect(page.getByTestId('client-card')).toHaveAttribute('data-order-uid',uid);
  await expect(page.getByTestId('phase')).toContainText('Диагностика');
  expect(await page.evaluate(()=>window.contactDebug.status())).toEqual({uid,phase:'diagnose',xp:0,cash:0,ephemeral:true});
  return order;
}
export async function debugDone(page,uid,normalSlots) {
  await expect(page.getByTestId('phase')).toContainText('Заказ выдан');
  await expect(page.getByTestId('debug-complete')).toBeVisible();
  expect(await page.evaluate(()=>window.contactDebug.status())).toEqual({uid,phase:'done',xp:0,cash:0,ephemeral:true});
  await expect(page.getByRole('button',{name:'Скачать сохранение'})).toHaveCount(0);
  await expect(page.getByLabel('Загрузить сохранение')).toHaveCount(0);
  expect(await playerSlots(page)).toEqual(normalSlots);
}
