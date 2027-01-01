import assert from 'node:assert/strict';
import {aimAndUseTouch,acceptFirstOrder} from './spatial.mjs';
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
 await acceptFirstOrder(page,{touch:true,openAfter:false,onWorkshop});
 await page.getByTestId('diagnostic-panel').waitFor({state:'hidden',timeout:15000});
 const firstTap=await page.evaluate(()=>JSON.parse(localStorage.getItem('contact-action-log-v1')||'{"events":[]}').events);
 assert.equal(firstTap.filter(e=>e.name==='start').length,1,'One first master tap starts exactly one order');
 assert.equal(firstTap.filter(e=>e.name==='hint').length,0,'The first tap must not also request a mentor hint');

 // W75 changed the workshop view: derive the real mentor ray from the
 // current pose and fixed world marker rather than old calibrated pixels.
 await page.getByTestId('move-w').waitFor({state:'visible',timeout:15000});
 const {x,markerY,z}=mentor.fixedAnchor;
 await aimAndUseTouch(page,x,markerY,z,mentorText);
 await page.getByTestId('mentor-course-focus').waitFor({state:'visible',timeout:20000});
 await page.getByTestId('course-source-text').waitFor({state:'visible',timeout:20000});
 assert.equal(await page.getByTestId('course-material').getAttribute('data-module-id'),'01');
 const lesson=await page.getByTestId('course-source-text').textContent();
 await page.getByTestId('course-source-text').getByRole('heading',{name:'Модуль 1. Основы электричества',exact:true}).waitFor({state:'visible',timeout:15000});
 assert.ok(lesson.includes('Закон Ома'));
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('contact-save-v1')||'null'));
 assert.equal((await saved()).hints,0);assert.equal((await saved()).mentorHint,undefined);
 await page.getByTestId('course-mark-read').tap({timeout:15000});
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('contact-save-v1')||'null')?.readCourseModules?.includes('01'),undefined,{timeout:15000});
 // Acknowledging actual material is not a hint. Returning to the same NPC is a real touch.
 assert.equal((await saved()).hints,0);
 await page.getByTestId('mentor-course-return-bottom').tap({timeout:15000});
 await page.getByTestId('diagnostic-panel').waitFor({state:'hidden',timeout:15000});
 await aimAndUseTouch(page,x,markerY,z,mentorText);
 await page.waitForFunction(()=>document.querySelector('[data-testid="mentor-hint-state"]')?.dataset.hintLevel==='1',undefined,{timeout:15000});
 assert.ok((await page.locator('.world-dialog').textContent()).includes('где энергия теряется'));
 assert.equal(await page.getByTestId('phase').getAttribute('data-phase'),'diagnose');

 // Real reload retains the explicit reading and allows the second physical
 // consultation without asking the player to read the same module again.
 await page.reload({timeout:30000});await canvas.waitFor({state:'visible',timeout:15000});await page.waitForFunction(()=>document.querySelector('canvas')?.dataset.ready==='true',undefined,{timeout:15000});
 await page.waitForFunction(()=>['owner','guarded'].includes(document.querySelector('[data-testid="save-writer"]')?.dataset.mode),undefined,{timeout:15000});
 assert.deepEqual((await saved()).readCourseModules,['01']);
 await aimAndUseTouch(page,x,markerY,z,mentorText);
 await page.waitForFunction(()=>document.querySelector('[data-testid="mentor-hint-state"]')?.dataset.hintLevel==='2',undefined,{timeout:15000});
 assert.equal(await page.getByTestId('diagnostic-panel').isVisible(),false);
 assert.ok((await page.locator('.world-dialog').textContent()).includes('При включённых фарах'));

 await canvas.scrollIntoViewIfNeeded();
 // Mobile controls can be reset to the pointer-preference default after a
 // reload. If hidden, restore them by touching the actual visible control.
 const move=page.getByTestId('move-w');
 if(!await move.isVisible()){
  const toggle=page.getByRole('button',{name:'Мобильное управление',exact:true});
  await toggle.waitFor({state:'visible',timeout:15000});
  assert.equal((await toggle.textContent({timeout:15000})).trim(),'Сенсор');
  await toggle.tap({timeout:15000});
 }
 await move.waitFor({state:'visible',timeout:15000});
 const mb=await move.boundingBox({timeout:15000});assert.ok(mb,'Mobile movement button has no visible bounds');
 const cdp=await page.context().newCDPSession(page);
 const old=await canvas.getAttribute('data-position');
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:mb.x+mb.width/2,y:mb.y+mb.height/2}]});
 try{await page.waitForFunction(v=>document.querySelector('canvas')?.dataset.position!==v,old,{timeout:15000});}
 finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
 const oldYaw=await canvas.getAttribute('data-yaw'),bb=await canvas.boundingBox({timeout:15000});assert.ok(bb,'World canvas has no visible bounds');
 const tx=bb.x+bb.width*.52,ty=bb.y+bb.height*.35;
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:tx,y:ty}]});
 try{await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:tx+70,y:ty}]});}
 finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
 await page.waitForFunction(v=>document.querySelector('canvas')?.dataset.yaw!==v,oldYaw,{timeout:15000});
}
