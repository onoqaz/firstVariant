import {test,expect} from '@playwright/test';
import {createServer,request} from 'node:http';
import {request as httpsRequest} from 'node:https';
import {openPanel,playerSlots,watchErrors} from '../family/support.mjs';
import {loadHistoricalCampaign} from './historicalCampaign.mjs';

// The original monolith checks import in a real secure localhost origin.
// Proxy only the same Compose web service, never an external destination.
async function localhostFor(base){
 const target=new URL(base);
 const proxy=createServer((req,res)=>{
  const dest=new URL(req.url||'/',target);
  if(dest.origin!==target.origin){res.writeHead(400);res.end();return;}
  const forward=(dest.protocol==='https:'?httpsRequest:request)(dest,{method:req.method,headers:{...req.headers,host:dest.host}},up=>{res.writeHead(up.statusCode||502,up.headers);up.pipe(res);});
  forward.on('error',()=>{res.writeHead(502);res.end();});req.pipe(forward);
 });
 await new Promise((resolve,reject)=>{proxy.once('error',reject);proxy.listen(0,'127.0.0.1',resolve);});
 return {url:'http://127.0.0.1:'+proxy.address().port+'/',close:async()=>{proxy.closeAllConnections();await new Promise(resolve=>proxy.close(resolve));}};
}
test('Historical normal save: actual portable 25+3, v1 without optional UIDs, invalid alias rejected and reload',async({page},testInfo)=>{
 test.setTimeout(120000);
 const source=await loadHistoricalCampaign('portable-25-purchase-3');
 testInfo.annotations.push({type:'historical-fixture',description:source.row.handle+'@'+source.source.sha},
  {type:'historical-source-run',description:source.source.runId+'/'+source.source.attempt},
  {type:'historical-artifact',description:String(source.artifactId)+' sha256:'+source.zipSha256},
  {type:'historical-file-sha256',description:source.row.sha256});
 const localhost=await localhostFor(process.env.BASE_URL||'http://web/');
 const errors=watchErrors(page);
 try{
  await page.goto(localhost.url);await openPanel(page);
  expect(await page.evaluate(()=>window.isSecureContext&&!!navigator.locks&&typeof window.contactDebug==='undefined')).toBe(true);
  await expect(page.getByTestId('save-writer')).toHaveAttribute('data-mode','owner');
  expect(await playerSlots(page)).toEqual([null,null]);
  const upload=page.getByLabel('Загрузить сохранение',{exact:true});
  const saveStatus=page.getByTestId('save-status');
  const normalize=s=>{const {saveRevision,...rest}=s;return rest;};
  const readSlots=async()=>{const [a,b]=await playerSlots(page);return a&&b===a?JSON.parse(a):null;};
  const checkState=async(expected)=>{
   await expect(page.locator('.status')).toContainText('4520 XP');
   await expect(page.getByTestId('phase')).toContainText('Заказ выдан');
   // Normal import increments only revision; all evidence, economy and IDs
   // must stay the exact genuine history, not generated fixture progress.
   await expect.poll(async()=>{const current=await readSlots();return current?normalize(current):null;}).toEqual(normalize(expected));
  };
  const importFile=async(name,buffer,expected)=>{
   await openPanel(page);
   page.once('dialog',dialog=>dialog.accept());
   await upload.setInputFiles({name,mimeType:'application/json',buffer});
   await expect(saveStatus).toContainText('Сохранено');
   await checkState(expected);
  };
  const archive=async()=>{
   await page.getByRole('button',{name:'КПК',exact:true}).click();
   await expect(page.locator('.archive-order')).toHaveCount(25);
   await page.getByRole('button',{name:'Площадка осмотра · М37/42',exact:true}).click();
   await expect(page.getByTestId('purchase-career-complete')).toBeVisible();
   await expect(page.locator('.purchase-report')).toHaveCount(3);
   await page.getByRole('button',{name:'Заказ',exact:true}).click();
  };
  const modern=source.state;
  expect(modern.orderUid).toBe('order.0025');
  expect(modern.history.every(row=>typeof row.orderUid==='string')).toBe(true);
  await importFile('actual-portable.json',source.bytes,modern);await archive();
  await page.reload();await openPanel(page);await expect(page.getByTestId('save-writer')).toHaveAttribute('data-mode','owner');await checkState(modern);

  // Compatibility test-only derivation of the same real file: omit exactly
  // the v1 optional UID fields, never alter progress or measurements.
  const legacy=JSON.parse(source.raw);delete legacy.orderUid;for(const row of legacy.history)delete row.orderUid;
  await importFile('legacy-without-uids.json',Buffer.from(JSON.stringify(legacy)),legacy);
  const before=await playerSlots(page);
  const wrong=JSON.parse(source.raw);wrong.history[0].caseId='L3-UOZ-B';
  await upload.setInputFiles({name:'mismatched.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(wrong))});
  await expect(saveStatus).toContainText('Файл не является');
  expect(await playerSlots(page)).toEqual(before);await checkState(legacy);

  await page.reload();await openPanel(page);await expect(page.getByTestId('save-writer')).toHaveAttribute('data-mode','owner');
  await checkState(legacy);await archive();
  expect(errors).toEqual([]);
 }finally{await page.close();await localhost.close();}
});
