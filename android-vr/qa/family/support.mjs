import { expect } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
const dataRoot=new URL('../../game/src/data/',import.meta.url);
const read=rel=>JSON.parse(readFileSync(new URL(rel,dataRoot),'utf8'));
const texts=Object.assign({},...readdirSync(new URL('text/',dataRoot)).filter(n=>/^ru\..+\.json$/.test(n)).sort().map(n=>read('text/'+n)));
const value=uid=>{if(typeof texts[uid]!=='string')throw Error('Missing canonical text '+uid);return texts[uid];};

export function watchErrors(page) {
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400)errors.push(response.status()+' '+response.url());});
  return errors;
}
export async function openPanel(page) {
  const toggle=page.getByTestId('panel-toggle');
  if(await toggle.getAttribute('aria-expanded')!=='true')await toggle.click();
  await expect(page.getByTestId('diagnostic-panel')).toBeVisible();
}
export async function closePanel(page) {
  if(await page.getByTestId('panel-toggle').getAttribute('aria-expanded')==='true')await page.getByTestId('panel-close').click();
  await expect(page.getByTestId('diagnostic-panel')).toBeHidden();
}
export function controls(page) {
  const button=name=>page.getByRole('button',{name,exact:true});
  const click=async name=>{await openPanel(page);await button(name).click();};
  const phase=async name=>expect(page.getByTestId('phase')).toContainText(name);
  const chooseMode=async mode=> {
    await openPanel(page);
    const take=button('Взять мультиметр');
    if(await take.count())await take.click();
    await page.getByTestId('meter-mode-'+mode).click();
    if(mode==='clamp'&&(await page.getByTestId('clamp-status').innerText()).includes('ZERO нужен'))await page.getByTestId('clamp-zero').click();
  };
  const measure=async(red,black,expected,{prefix='point-',clear=true}={})=>{
    await openPanel(page);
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
  await openPanel(page);
  const card=page.getByTestId('client-card');
  await expect(card).toHaveAttribute('data-order-uid',uid);
  // Independent source projection check: the actual scoped presentation leaves
  // are read from canonical files, never from the game's own runtime API.
  const row=read('entities/orders/'+uid+'.json');
  const customer=read('entities/customers/'+row.customerUid+'.json');
  const vehicle=read('entities/vehicles/'+row.vehicleUid+'.json');
  await expect(card).toHaveAttribute('data-customer-uid',row.customerUid);
  await expect(card).toHaveAttribute('data-vehicle-uid',row.vehicleUid);
  for(const uid of [customer.nameTextUid,vehicle.nameTextUid,row.quoteTextUid])await expect(card).toContainText(value(uid));
  await expect(page.locator('.card.order h2')).toContainText(value(row.complaintTextUid));
  await expect(page.getByTestId('workshop-canvas')).toHaveAttribute('data-car-color',vehicle.color);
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
