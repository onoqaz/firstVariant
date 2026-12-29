import assert from 'node:assert/strict';

// Actual SVG caliper and functional-output gestures; no evidence injection.
export async function fitRaw(page,expected={}){
 const id=x=>page.getByTestId('compat-'+x);
 const gauge=async(feature,value)=>{
  await id('jaw-'+feature+'-left').click();await id('jaw-'+feature+'-right').click();
  const text=await id('fit-reading').innerText();assert.match(text,/\d+\.\d+ мм/);
  if(value!==undefined)assert.ok(text.includes(value.toFixed(1)+' мм'),text);
  await id('fit-record').click();
 };
 for(const surface of ['reference','candidate']){
  await id('fit-'+surface).click();
  await gauge('connector',expected[surface]?.connector);
  await gauge('mount',expected[surface]?.mount);
 }
 assert.match(await id('fit-progress').innerText(),/4\/6/);
}
export async function fitAssembly(page,expected={}){
 const id=x=>page.getByTestId('compat-'+x);
 await id('fit-assemble').click();
 for(const feature of ['connector','mount']){
  await id('jaw-'+feature+'-left').click();await id('jaw-'+feature+'-right').click();
  const text=await id('fit-reading').innerText();assert.match(text,/\d+\.\d+ мм/);
  if(expected[feature]!==undefined)assert.ok(text.includes(expected[feature].toFixed(1)+' мм'),text);
  await id('fit-record').click();
 }
 for(const command of ['rest','active']){
  await id('fit-command-'+command).click();
  await id('fit-output').click();
  assert.equal((await id('fit-output-reading').innerText()).trim(),command==='active'?'Активен':'Неактивен');
  await id('fit-output-record').click();
 }
 assert.match(await id('fit-progress').innerText(),/подтверждены/);
}
export async function compatFitmentFlow(page,expected={}){
 await fitRaw(page,expected);
 await fitAssembly(page,expected.assembly||{});
}
