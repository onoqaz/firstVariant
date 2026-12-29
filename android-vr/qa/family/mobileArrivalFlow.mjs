import assert from 'node:assert/strict';

/** Fresh mobile career uses the real arrival and accessible touch shortcut.
 * Then exercise an actual canvas hit and real held/dragged touch input; no injected save. */
export async function mobileArrivalFlow(page,{onArrival=async()=>{},onWorkshop=async()=>{}}={}){
 const canvas=page.getByTestId('workshop-canvas');
 await canvas.waitFor({state:'visible'});
 await page.waitForFunction(()=>document.querySelector('canvas')?.dataset.ready==='true');
 assert.equal(await canvas.getAttribute('data-spawn'),'arrival');
 await page.getByTestId('world-map-toggle').waitFor({state:'visible'});
 assert.equal(await page.getByTestId('diagnostic-panel').isVisible(),false);
 assert.equal(await page.getByTestId('client-card').count(),0);
 await page.waitForFunction(()=>['owner','guarded'].includes(document.querySelector('[data-testid="save-writer"]')?.dataset.mode));
 await onArrival();
 await page.getByTestId('panel-toggle').tap();
 await page.getByRole('button',{name:'Принять первый заказ',exact:true}).tap();
 await page.waitForFunction(()=>document.querySelector('canvas')?.dataset.spawn==='workshop'&&document.querySelector('[data-testid="phase"]')?.textContent?.includes('Диагностика'));
 await page.getByTestId('panel-close').tap();
 await page.getByTestId('diagnostic-panel').waitFor({state:'hidden'});
 await onWorkshop();

 // New arrival shortcut has moved the player to the original workshop spawn.
 // The existing calibrated master hit is now used in the correct scene.
 await canvas.scrollIntoViewIfNeeded();
 await page.getByTestId('move-w').waitFor({state:'visible'});
 const b=await canvas.boundingBox(),f=b.height/(2*Math.tan(35*Math.PI/180));
 await page.touchscreen.tap(b.x+b.width/2-.313*f,b.y+b.height/2+.041*f);
 await page.waitForFunction(()=>document.querySelector('[data-testid="mentor-hint-state"]')?.dataset.hintLevel==='1');
 assert.ok((await page.getByTestId('phase').textContent()).includes('Диагностика'));

 await canvas.scrollIntoViewIfNeeded();
 const cdp=await page.context().newCDPSession(page),mb=await page.getByTestId('move-w').boundingBox();
 const old=await canvas.getAttribute('data-position');
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:mb.x+mb.width/2,y:mb.y+mb.height/2}]});
 try{await page.waitForFunction(v=>document.querySelector('canvas')?.dataset.position!==v,old,{timeout:15000});}
 finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
 const oldYaw=await canvas.getAttribute('data-yaw'),bb=await canvas.boundingBox();
 const tx=bb.x+bb.width*.52,ty=bb.y+bb.height*.35;
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:tx,y:ty}]});
 try{await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:tx+70,y:ty}]});}
 finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
 await page.waitForFunction(v=>document.querySelector('canvas')?.dataset.yaw!==v,oldYaw,{timeout:15000});
}
