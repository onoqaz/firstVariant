import {test,expect} from '@playwright/test';
import {localhostFor} from './qaLocalOrigin.mjs';
import {openPanel,playerSlots,watchErrors} from '../family/support.mjs';

// Exact existing Compose build via strict project prefix. No alternate
// build, debug fixture, fabricated save, or network access to public Pages.
test('Built Pages project prefix: real JS/CSS/WebGL, normal order and reload, root paths refused',async({page,baseURL},testInfo)=>{
 test.setTimeout(90000);
 const prefix='/firstVariant/',origin=await localhostFor(baseURL,prefix);
 const errors=watchErrors(page),badResponses=[];
 page.on('response',r=>{if(r.status()>=400)badResponses.push(r.status()+' '+r.url());});
 try{
  await page.setViewportSize({width:1024,height:768});
  // Explicit negative control validates the proxy itself, separate from
  // actual page resource requests (which must contain no errors).
  const root=await page.request.get(new URL('/assets/__qa-root-path-rejected__.js',origin.url).href);
  expect(root.status()).toBe(404);
  expect(await root.text()).toBe('Project path required');
  await page.goto(origin.url,{waitUntil:'networkidle'});await openPanel(page);
  const canvas=page.getByTestId('workshop-canvas');
  await expect(canvas).toHaveAttribute('data-ready','true',{timeout:30000});
  await expect(page.getByTestId('save-writer')).toHaveAttribute('data-mode',/owner|guarded/);
  expect(await playerSlots(page)).toEqual([null,null]);
  const first=page.getByRole('button',{name:'Принять первый заказ',exact:true});
  await (await first.count()?first:page.getByRole('button',{name:'Принять заказ',exact:true})).click({timeout:15000});
  await expect(page.getByTestId('phase')).toContainText('Диагностика');
  const saved=await playerSlots(page);expect(saved[0]).not.toBeNull();expect(saved[0]).toBe(saved[1]);
  await page.reload({waitUntil:'networkidle'});await openPanel(page);
  await expect(canvas).toHaveAttribute('data-ready','true',{timeout:30000});
  await expect(page.getByTestId('phase')).toContainText('Диагностика');
  expect(await playerSlots(page)).toEqual(saved);
  const assets=await page.evaluate(()=>performance.getEntriesByType('resource').map(x=>new URL(x.name).pathname).filter(p=>p.includes('/assets/')&&(p.endsWith('.js')||p.endsWith('.css'))));
  expect(assets.some(p=>p.endsWith('.js'))).toBe(true);
  expect(assets.some(p=>p.endsWith('.css'))).toBe(true);
  expect(assets.every(p=>p.startsWith(prefix+'assets/'))).toBe(true);
  expect(errors).toEqual([]);expect(badResponses).toEqual([]);
  await testInfo.attach('pages-project-subpath',{body:await page.screenshot(),contentType:'image/png'});
  await testInfo.attach('pages-assets',{body:JSON.stringify(assets,null,2),contentType:'application/json'});
 }finally{await origin.close();}
});
