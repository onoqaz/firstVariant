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
// Actual Bag UI, preserving physical close-up or returning to the normal world.
export async function bagTool(page,key,{touch=false,held=true,restore=true}={}){
 const act=async l=>{if(touch)await l.tap({timeout:15000});else await l.click({timeout:15000});};
 const wasOpen=await page.getByTestId('diagnostic-panel').isVisible(),inBag=await page.locator('.inventory').isVisible();
 const wasContext=wasOpen&&await page.locator('.panel-shell').getAttribute('role')==='dialog'&&await page.locator('.scheme-caption').isVisible();
 if(!inBag){if(!wasOpen)await act(page.getByTestId('panel-toggle'));await act(page.getByTestId('bag-open-panel'));}
 const choice=page.getByTestId('bag-'+key);await expect(choice).toBeVisible();
 if(key.startsWith('harness-')||key.startsWith('connector-')||await choice.getAttribute('aria-pressed')!==String(held)){await expect(choice).toBeEnabled();await act(choice);}else await act(page.getByTestId('panel-close'));
 await expect(page.locator('.inventory')).toHaveCount(0);
 if(restore&&wasOpen&&!inBag&&!wasContext)await openPanel(page);
}
export function controls(page) {
  const button=name=>page.getByRole('button',{name,exact:true});
  const click=async name=>{await openPanel(page);await button(name).click();};
  const phase=async name=>{const value={"Диагностика":"diagnose","Согласованный ремонт":"repair","Ремонт":"repair","Контроль результата":"retest","Заказ выдан":"done","Знакомство":"intro"}[name];return value?expect(page.getByTestId('phase')).toHaveAttribute('data-phase',value):expect(page.getByTestId('phase')).toContainText(name);};
  const chooseMode=async mode=> {
    await openPanel(page);
    await bagTool(page,'meter');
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
export async function openDebug(page,testInfo,{uid,caseId,ownedLamp=false}) {
  testInfo.annotations.push({type:'order-uid',description:uid});
  await page.goto('/?debug=1');
  await expect(page.getByTestId('debug-session')).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>typeof window.contactDebug)).toBe('object');
  const order=await page.evaluate(({uid,caseId,ownedLamp})=>{
    const api=window.contactDebug,orders=api.listOrders();
    const entry=orders.find(x=>x.uid===uid&&x.caseId===caseId);
    if(!entry||new Set(orders.map(x=>x.uid)).size!==orders.length)throw Error('Missing/ambiguous canonical scenario UID: '+uid);
    api.loadOrder(uid,'diagnose',ownedLamp);
    return entry;
  },{uid,caseId,ownedLamp});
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
 await expect(page.getByTestId('workshop-canvas')).toHaveAttribute('data-car-body-profile',(vehicle.modelUid?read('entities/vehicleModels.json')[vehicle.modelUid].bodyProfile:vehicle.bodyProfile)??read('vehicleProfiles.json').default);
  await expect(page.getByTestId('phase')).toHaveAttribute('data-phase','diagnose');
  expect(await page.evaluate(()=>window.contactDebug.status())).toEqual({uid,phase:'diagnose',xp:0,cash:0,ephemeral:true});
  return order;
}
export async function debugDone(page,uid,normalSlots) {
  await expect(page.getByTestId('phase')).toHaveAttribute('data-phase','done');
  await expect(page.getByTestId('debug-complete')).toBeVisible();
  expect(await page.evaluate(()=>window.contactDebug.status())).toEqual({uid,phase:'done',xp:0,cash:0,ephemeral:true});
  await expect(page.getByRole('button',{name:'Скачать сохранение'})).toHaveCount(0);
  await expect(page.getByLabel('Загрузить сохранение')).toHaveCount(0);
  expect(await playerSlots(page)).toEqual(normalSlots);
}

// A comparable visual frame from the real, unmoved workshop spawn. Not a new
// scenario: call inside the actual affected order/browser route; the real
// probe/retest remains the proof. No injected camera or player-state writes.
export async function captureWorkshopSpawn(page,testInfo,label,{touch=false}={}){
 const canvas=page.getByTestId('workshop-canvas'),toggle=page.getByTestId('panel-toggle');
 await expect(canvas).toHaveAttribute('data-ready','true');
 await expect(canvas).toHaveAttribute('data-spawn','workshop');
 await expect(canvas).toHaveAttribute('data-position','-2.80,1.65,4.40');
 await expect(canvas).toHaveAttribute('data-yaw','-0.5400');
 await expect(canvas).toHaveAttribute('data-pitch','-0.1400');
 const wasOpen=await toggle.getAttribute('aria-expanded')==='true';
 if(wasOpen){const close=page.getByTestId('panel-close');if(touch)await close.tap();else await close.click();}
 await expect(page.getByTestId('diagnostic-panel')).toBeHidden();
 const pose=await canvas.evaluate(c=>({position:c.dataset.position,yaw:c.dataset.yaw,pitch:c.dataset.pitch,bodyProfile:c.dataset.carBodyProfile,viewport:{width:innerWidth,height:innerHeight},canvas:{width:c.width,height:c.height}}));
 const png=testInfo.outputPath(label+'.png');
 await page.screenshot({path:png});
 await testInfo.attach(label,{path:png,contentType:'image/png'});
 await testInfo.attach(label+'-pose',{body:JSON.stringify(pose),contentType:'application/json'});
 if(wasOpen){if(touch)await toggle.tap();else await toggle.click();await expect(page.getByTestId('diagnostic-panel')).toBeVisible();}
}
