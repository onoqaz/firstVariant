import assert from 'node:assert/strict';

// Real browser gestures shared by independent light check and periodic campaign.
// The fixture starts at a proven F1 interruption; no state/proof is injected.
export async function shortFlow(page,{checkpoint}={}){
 const id=x=>page.getByTestId('short-'+x);
 const press=async x=>id(x).click();
 const message=async pattern=>assert.match(await page.getByTestId('message').innerText(),pattern);
 const phase=()=>page.getByTestId('phase').getAttribute('data-phase');
 const read=async(pin,value)=>{
  await press('probe-'+pin);await press('probe-ground');
  assert.ok((await id('reading').innerText()).includes(value));
  await press('record');await press('clear');
 };
 const branch=async b=>press('link-'+b);
 const returnJunction=()=>press('link-junction');
 const count=()=>id('records').locator('li').count();
 await id('work').waitFor();
 assert.match(await id('sheet-title').innerText(),/Лист 1/);
 await press('remove-fuse');
 await press('fuse-specified');await message(/Устрани причину/);
 await page.getByRole('button',{name:'Подключить питание цепи',exact:true}).click();
 await message(/разъединены/i);
 await returnJunction();
 // Each branch must be isolated from S2 and its own load; before evidence
 // is physically measured, no branch is identified as the fault.
 for(const [b,v] of [['front','OL'],['side','0.30'],['rear','OL']]){
  await branch(b);
  if(b==='front'){
   await press('probe-up');await message(/отдели ветвь/);
   assert.match(await id('reading').innerText(),/—/);
  }
  await press('connector-source');await press('connector-load');
  await read('up',v);
  await returnJunction();
 }
 assert.equal(await count(),3);
 if(checkpoint)await checkpoint();
 // Narrow the suspicious branch into upstream/downstream sections.
 await branch('side');await press('connector-split');
 await read('up','OL');await read('down','0.30');assert.equal(await count(),5);
 await read('down','0.30');assert.equal(await count(),5); // not a click counter
 await press('select-up');await message(/не подтверждают/);
 await press('select-down');
 await id('repair-actions').waitFor();
 await press('remove-section');await press('part-bare');await message(/не соответствует/);
 await press('part-shielded');await press('mount');
 await read('up','OL');await read('down','OL');
 await press('connector-split');await read('up','OL');
 await press('connector-source');await press('connector-load');await returnJunction();
 for(const b of ['front','rear']){
  await branch(b);await read('up','OL');
  await press('connector-source');await press('connector-load');await returnJunction();
 }
 assert.equal(await count(),10);
 await press('link-power');
 await press('fuse-larger');await message(/Нельзя повышать/);
 await press('fuse-specified');
 assert.match(await id('progress').innerText(),/завершены/);
 assert.equal(await phase(),'repair');
}
