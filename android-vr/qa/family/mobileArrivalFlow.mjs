import assert from 'node:assert/strict';
import {aimAndUseTouch} from './spatial.mjs';
import {readFileSync} from 'node:fs';
const data=rel=>JSON.parse(readFileSync(new URL('../../game/src/data/'+rel,import.meta.url),'utf8'));
const mentor=data('entities/npcs.json')['npc.master'],mentorText=data('text/ru.world.json')[mentor.sceneTextUid];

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

 // W75 changed the workshop view: derive the real mentor ray from the
 // current pose and fixed world marker rather than old calibrated pixels.
 await page.getByTestId('move-w').waitFor({state:'visible',timeout:15000});
 const {x,markerY,z}=mentor.fixedAnchor;
 await aimAndUseTouch(page,x,markerY,z,mentorText);
 await page.waitForFunction(()=>document.querySelector('[data-testid="mentor-hint-state"]')?.dataset.hintLevel==='1',undefined,{timeout:15000});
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
