import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {aimAtFast,walkToFast,aimAtTouch} from './family/spatial.mjs';
const out=process.env.EXPLORE_OUT||'/tmp/contact-explore-results';await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const url='https://onoqaz.github.io/firstVariant/';
async function session(name,mobile,play){
 const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile,acceptDownloads:true});
 const page=await ctx.newPage(),id=x=>page.getByTestId(x),canvas=id('workshop-canvas'),panel=id('diagnostic-panel'),notes=[],consoleLines=[],failed=[];
 page.on('console',m=>consoleLines.push({type:m.type(),text:m.text()}));page.on('pageerror',e=>consoleLines.push({type:'pageerror',text:String(e)}));page.on('requestfailed',r=>failed.push({url:r.url(),reason:r.failure()}));
 const pause=()=>page.waitForTimeout(350), act=async l=>{if(mobile)await l.tap({timeout:6000});else await l.click({timeout:6000});await pause();};
 const click=async x=>act(id(x)),button=async name=>act(page.getByRole('button',{name,exact:true}));
 const open=async()=>{if(!await panel.isVisible())await click('panel-toggle');};
 const close=async()=>{if(await panel.isVisible())await click('panel-close');};
 let i=0;
 const capture=async(label)=>{const entry={label,aim:await page.locator('.scene-help').textContent().catch(()=>null),pose:await canvas.evaluate(e=>({position:e.dataset.position,zone:e.dataset.zoneUid,yaw:e.dataset.yaw,pitch:e.dataset.pitch})).catch(()=>null),tab:await panel.getAttribute('data-tab').catch(()=>null),body:(await page.locator('body').innerText()).slice(0,3200),buttons:await page.locator('button:visible').evaluateAll(els=>els.map(e=>({text:e.innerText,id:e.dataset.testid,disabled:e.disabled}))).catch(()=>[])};notes.push(entry);console.log(name,label,JSON.stringify(entry).slice(0,3800));await page.screenshot({path:out+'/'+name+'-'+(++i)+'-'+label+'.png'});};
 const tryStep=async(label,fn)=>{try{await fn();await capture(label);}catch(e){notes.push({label,error:String(e)});console.log(name,label,String(e));}};
 const aimUse=async(x,y,z)=>{await close();await(mobile?aimAtTouch:aimAtFast)(page,x,y,z);if(mobile)await click('touch-use');else{await canvas.focus();await page.keyboard.press('e');await pause();}};
 const walk=async(x,z)=>walkToFast(page,x,z);
 await page.goto(url,{waitUntil:'domcontentloaded'});await canvas.waitFor({timeout:20000});await pause();
 await capture('arrival');try{await play({page,id,canvas,open,close,click,button,walk,aimUse,capture,tryStep});}catch(e){notes.push({error:String(e)});console.log(name,String(e));}
 try{await open();const p=page.waitForEvent('download',{timeout:8000});await page.getByRole('button',{name:'Скачать лог действий',exact:true}).click();await (await p).saveAs(out+'/'+name+'-actions.json');}catch(e){notes.push({downloadError:String(e)});}
 await writeFile(out+'/'+name+'-notes.json',JSON.stringify({notes,console:consoleLines,failed},null,2));await ctx.close();
}
await session('desktop',false,async({page,id,canvas,open,close,click,button,walk,aimUse,capture,tryStep})=>{
 await tryStep('map',async()=>{await click('world-map-toggle');});await close();
 // Walk through real town, no injected state. Stop at a buyer, then return to workshop.
 await tryStep('buyer',async()=>{for(const [x,z] of [[21.85,7.5],[13.7,7.5],[9.9,7.5],[-2.8,7.5],[-4.8,7.35],[-4.8,8.18]])await walk(x,z);await aimUse(-5,1.83,9.45);});
 await close();await tryStep('order-entry',async()=>{await open();await button('Заказ');if(await id('arrival-travel-workshop').isVisible())await click('arrival-travel-workshop');else await close();await aimUse(-2.95,1.98,1.9);await open();});
 await tryStep('scheme',async()=>{await button('Заказ');await click('order-scheme-open');});await close();
 await tryStep('bag-meter',async()=>{await open();await click('bag-open-panel');await click('bag-meter');});await close();
 await tryStep('meter-world',async()=>{await walk(-1.9,3.5);await walk(-2.8,4.4);await click('hud-load-switch');await aimUse(-.78,1.1,.9);await aimUse(.88,1.1,.9);await canvas.focus();await page.keyboard.press('r');});
 await tryStep('early-submit',async()=>{await open();await button('Заказ');await click('order-issue');});await close();
 await tryStep('repair-context',async()=>{await aimUse(.88,1.24,.9);});
 await tryStep('repair-attempt',async()=>{for(const key of ['ground-load','ground-clear','ground-power','ground-detach','contact-method-clean','contact-area-face','contact-area-seat','contact-assemble','ground-power','ground-load']){const b=id(key);if(await b.isVisible()&&await b.isEnabled())await click(key);}});
 await tryStep('final-submit',async()=>{if(await id('contact-back-order').isVisible())await click('contact-back-order');else await open();await button('Заказ');if(await id('order-issue').isVisible())await click('order-issue');});
 await tryStep('reload',async()=>{await page.reload();await canvas.waitFor();});
});
await session('mobile',true,async({page,id,canvas,open,close,click,button,aimUse,tryStep})=>{
 await tryStep('panel',async()=>{await open();await button('КПК');});
 await tryStep('course',async()=>{await page.getByRole('button',{name:/Карта исходного курса/}).tap();await page.getByRole('button',{name:'Уровень 1'}).tap();});
 await tryStep('bag',async()=>{await button('Сумка');});await tryStep('back-order',async()=>{await button('Вернуться к заказу');});
 await tryStep('travel',async()=>{await click('arrival-travel-workshop');});
 await tryStep('master-touch-e',async()=>{await aimUse(-2.95,1.98,1.9);});
 await tryStep('world-scheme',async()=>{await close();await click('scheme-open-world');});await close();
 await tryStep('empty-e',async()=>{await click('touch-use');});
});
await browser.close();
