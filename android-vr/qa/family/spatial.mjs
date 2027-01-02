import {expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
const mixtureService=JSON.parse(readFileSync(new URL('../../game/src/data/smokeScene.json',import.meta.url),'utf8')).service;
const vehicleDiagnosticLayout=JSON.parse(readFileSync(new URL('../../game/src/data/sleepScene.json',import.meta.url),'utf8')),sleepService=vehicleDiagnosticLayout.service,signalService={...vehicleDiagnosticLayout.signalService,position:vehicleDiagnosticLayout.signalService.position},mechanicalService=vehicleDiagnosticLayout.mechanicalService,timingService={...vehicleDiagnosticLayout.timingService,position:vehicleDiagnosticLayout.timingService.position},timingReferenceService={...vehicleDiagnosticLayout.timingReferenceService,position:mechanicalService.position};
const sensorService=JSON.parse(readFileSync(new URL('../../game/src/data/sensorScene.json',import.meta.url),'utf8')).service;
const serviceAnchors=JSON.parse(readFileSync(new URL('../../game/src/data/vehicleProfiles.json',import.meta.url),'utf8')).serviceAnchors,chargeService=serviceAnchors.charge,groundService=serviceAnchors.ground;

// Read the actual renderer's visible camera pose, then operate it with ordinary
// drag/click input. No direct mutation of camera, engine or fixture state.
export async function aimAt(page,x,y,z){
 const canvas=page.getByTestId('workshop-canvas');
 await expect(canvas).toHaveAttribute('data-ready','true');
 await expect(canvas).toHaveAttribute('data-yaw',/^-?\d/);
 await expect(canvas).toHaveAttribute('data-position',/\d/);
 const [px,py,pz]=(await canvas.getAttribute('data-position')).split(',').map(Number);
 const yaw=Number(await canvas.getAttribute('data-yaw')),pitch=Number(await canvas.getAttribute('data-pitch'));
 const desired=Math.atan2(-(x-px),-(z-pz)),delta=Math.atan2(Math.sin(desired-yaw),Math.cos(desired-yaw));
 const pitchDelta=Math.atan2(y-py,Math.hypot(x-px,z-pz))-pitch;
 const b=await canvas.boundingBox(),cx=b.x+b.width/2,cy=b.y+b.height/2;
 const pixels=(Math.abs(delta)+Math.abs(pitchDelta))/.0032;
 if(pixels>=3){
  const parts=Math.min(3,Math.max(1,Math.floor(pixels/8)));
  for(let n=0;n<parts;n++){
   await page.mouse.move(cx,cy);await page.mouse.down();
   await page.mouse.move(cx-delta/(.0032*parts),cy-pitchDelta/(.0032*parts),{steps:10});
   await page.mouse.up();
  }
 }
 return canvas;
}
export async function aimAndUse(page,x,y,z,label){
 const canvas=await aimAt(page,x,y,z);
 await expect(page.locator('.scene-help')).toContainText(label);
 await canvas.click();
}

export async function walkTo(page,x,z){
 const canvas=page.getByTestId('workshop-canvas'),deadline=Date.now()+60000;
 while(Date.now()<deadline){
  await expect(canvas).toHaveAttribute('data-position',/\d/);
  const [px,,pz]=(await canvas.getAttribute('data-position')).split(',').map(Number);
  if(Math.hypot(x-px,z-pz)<.45)return;
  await aimAt(page,x,1.65,z);await page.waitForTimeout(350);
  await canvas.focus();await page.keyboard.down('w');
  try{await page.waitForFunction(([tx,tz])=>{const [x,,z]=document.querySelector('canvas')?.dataset.position?.split(',').map(Number)||[];return Math.hypot(tx-x,tz-z)<.45;},[x,z],{timeout:7000});return;}
  catch(error){if(error.name!=='TimeoutError')throw error;}
  finally{await page.keyboard.up('w');}
 }
 throw Error('Cannot reach physical waypoint '+[x,z]+' from '+await canvas.getAttribute('data-position'));
}

// Fast QA path established by the W54 cable-tracer scenario. We retain the
// native pointer/keyboard events and observed canvas pose, not engine writes.
// Only world.spec uses it initially: avoid changing unrelated proof scenarios
// during this retry; unify the wire helper after real cross-scenario parity.
export async function aimAtFast(page,x,y,z){
 const canvas=page.getByTestId('workshop-canvas');
 await expect(canvas).toHaveAttribute('data-ready','true');
 await expect(canvas).toHaveAttribute('data-yaw',/^-?\d/);
 await expect(canvas).toHaveAttribute('data-position',/\d/);
 const pose=await canvas.evaluate(el=>({position:el.dataset.position.split(',').map(Number),yaw:Number(el.dataset.yaw),pitch:Number(el.dataset.pitch)}));
 const [px,py,pz]=pose.position,desired=Math.atan2(-(x-px),-(z-pz));
 const delta=Math.atan2(Math.sin(desired-pose.yaw),Math.cos(desired-pose.yaw));
 const targetPitch=Math.max(-1.35,Math.min(1.35,Math.atan2(y-py,Math.hypot(x-px,z-pz))));
 const pitchDelta=targetPitch-pose.pitch,bounds=await canvas.boundingBox();
 if(!bounds)throw Error('World canvas is not visible');
 const cx=bounds.x+bounds.width/2,cy=bounds.y+bounds.height/2,moveX=-delta/.0032,moveY=-pitchDelta/.0032;
 if(Math.abs(moveX)+Math.abs(moveY)>=3){
  const parts=Math.max(1,Math.ceil(Math.max(Math.abs(moveX)/Math.max(1,bounds.width/2-18),Math.abs(moveY)/Math.max(1,bounds.height/2-18))));
  for(let n=0;n<parts;n++){
   await page.mouse.move(cx,cy);await page.mouse.down();
   await page.mouse.move(cx+moveX/parts,cy+moveY/parts);await page.mouse.up();
  }
  await page.waitForFunction(({yaw,pitch})=>{
   const el=document.querySelector('[data-testid="workshop-canvas"]');
   const actualYaw=Number(el?.dataset.yaw),actualPitch=Number(el?.dataset.pitch);
   const angle=Math.atan2(Math.sin(actualYaw-yaw),Math.cos(actualYaw-yaw));
   return Number.isFinite(angle)&&Number.isFinite(actualPitch)&&Math.abs(angle)<.016&&Math.abs(actualPitch-pitch)<.016;
  },{yaw:pose.yaw+delta,pitch:targetPitch},{timeout:12000});
 }
 return canvas;
}
export async function aimAndUseFast(page,x,y,z,label){
 const canvas=await aimAtFast(page,x,y,z);
 await expect(page.locator('.scene-help')).toContainText(label);
 await canvas.click();
}
export async function walkToFast(page,x,z){
 const canvas=page.getByTestId('workshop-canvas'),deadline=Date.now()+60000;
 while(Date.now()<deadline){
  await expect(canvas).toHaveAttribute('data-position',/\d/);
  const [px,,pz]=(await canvas.getAttribute('data-position')).split(',').map(Number);
  if(Math.hypot(x-px,z-pz)<.45)return;
  await aimAtFast(page,x,1.65,z);
  await canvas.focus();await page.keyboard.down('w');
  try{await page.waitForFunction(([tx,tz])=>{const [x,,z]=document.querySelector('canvas')?.dataset.position?.split(',').map(Number)||[];return Math.hypot(tx-x,tz-z)<.45;},[x,z],{timeout:7000});return;}
  catch(error){if(error.name!=='TimeoutError')throw error;}
  finally{await page.keyboard.up('w');}
 }
 throw Error('Cannot reach physical waypoint '+[x,z]+' from '+await canvas.getAttribute('data-position'));
}

/** Ground contact: the actual world marker is the only entry to the close-up. */
export async function groundRepairTarget(page,{touch=false}={}){
 const panel=page.getByTestId('diagnostic-panel');
 if(await panel.isVisible()){const close=page.getByTestId('panel-close');if(touch)await close.tap({timeout:15000});else await close.click({timeout:15000});await expect(panel).toBeHidden();}
 await (touch?aimAndUseTouch:aimAndUseFast)(page,...groundService.position,groundService.label);
 await expect(page.getByRole('dialog',{name:groundService.dialog})).toBeVisible();
}
export async function closeGroundInspection(page,{touch=false}={}){
 const popup=page.getByRole('dialog',{name:groundService.dialog}),button=popup.getByRole('button',{name:'Вернуться к машине',exact:true});
 await expect(popup).toBeVisible();if(touch)await button.tap({timeout:15000});else await button.click({timeout:15000});await expect(popup).toHaveCount(0);
}
export async function cleanGroundContact(page,{touch=false,inspect=false}={}){
 const use=async id=>{const button=page.getByTestId(id);if(touch)await button.tap({timeout:15000});else await button.click({timeout:15000});};
 if(inspect)for(const area of ['face','seat'])await use('contact-area-'+area);
 await use('contact-method-clean');
 for(const area of ['face','seat'])await use('contact-area-'+area);
 await use('contact-assemble');
}
// Normal positive journey: actual contextual buttons, not state injection.
export async function finishGroundContact(page,{touch=false}={}){
 const use=async id=>{const button=page.getByTestId(id);if(touch)await button.tap({timeout:15000});else await button.click({timeout:15000});};
 await groundRepairTarget(page,{touch});
 if(await page.getByTestId('ground-load').innerText()==='Выключить фары')await use('ground-load');
 if(await page.getByTestId('ground-clear').count())await use('ground-clear');
 if(await page.getByTestId('ground-power').innerText()==='Отключить питание цепи')await use('ground-power');
 await use('ground-detach');await cleanGroundContact(page,{touch});
 await use('ground-power');await use('ground-load');await expect(page.getByTestId('right-headlamp-status')).toHaveAttribute('class','on');
 await use('contact-back-order');await use('order-issue');await page.getByTestId('panel-close').click({timeout:15000});
}
/** Ordinary touch camera drag and actual centered raycast, based on observed
 * renderer pose rather than spawn-specific screen pixels. */
export async function aimAtTouch(page,x,y,z){
 const canvas=page.getByTestId('workshop-canvas');
 await expect(canvas).toHaveAttribute('data-ready','true',{timeout:15000});
  await canvas.scrollIntoViewIfNeeded();await expect(canvas).toHaveAttribute('data-position',/^-?\d/,{timeout:15000});await expect(canvas).toHaveAttribute('data-yaw',/^-?\d/,{timeout:15000});const pose=await canvas.evaluate(el=>({position:el.dataset.position.split(',').map(Number),yaw:Number(el.dataset.yaw),pitch:Number(el.dataset.pitch)}));
  const [px,py,pz]=pose.position;
  const desired=Math.atan2(-(x-px),-(z-pz)),delta=Math.atan2(Math.sin(desired-pose.yaw),Math.cos(desired-pose.yaw)),targetPitch=Math.atan2(y-py,Math.hypot(x-px,z-pz)),pitchDelta=targetPitch-pose.pitch;
  const b=await canvas.boundingBox();if(!b)throw Error('World canvas missing');
  const cx=b.x+b.width/2,cy=b.y+b.height/2,dx=-delta/.004,dy=-pitchDelta/.004;
  const parts=Math.max(1,Math.ceil(Math.max(Math.abs(dx)/Math.max(1,b.width/2-18),Math.abs(dy)/Math.max(1,b.height/2-18))));
  if(Math.abs(dx)+Math.abs(dy)>=3){
   const cdp=await page.context().newCDPSession(page);
   try{for(let n=0;n<parts;n++){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx+dx/parts,y:cy+dy/parts}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}}
   finally{await cdp.detach();}
   await page.waitForFunction(({yaw,pitch})=>{const el=document.querySelector('[data-testid="workshop-canvas"]'),a=Number(el?.dataset.yaw),p=Number(el?.dataset.pitch);return Math.abs(Math.atan2(Math.sin(a-yaw),Math.cos(a-yaw)))<.016&&Math.abs(p-pitch)<.016;},{yaw:pose.yaw+delta,pitch:targetPitch},{timeout:12000});
  }
  return canvas;
}
export async function aimAndUseTouch(page,x,y,z,label){
 const canvas=await aimAtTouch(page,x,y,z),bounds=await canvas.boundingBox();
 if(!bounds)throw Error('World canvas is not visible');
 await expect(page.locator('.scene-help')).toContainText(label,{timeout:15000});await page.touchscreen.tap(bounds.x+bounds.width/2,bounds.y+bounds.height/2);
}

/** Real held touch movement, using the same visible camera pose and forward
 * control as the desktop spatial helper. No camera/state writes. */
export async function walkToTouch(page,x,z){
 const canvas=page.getByTestId('workshop-canvas'),move=page.getByTestId('move-w'),deadline=Date.now()+60000;
 if(!await move.isVisible())await page.getByRole('button',{name:'Мобильное управление',exact:true}).tap();
 await expect(move).toBeVisible();
 const cdp=await page.context().newCDPSession(page);
 try{while(Date.now()<deadline){
  await expect(canvas).toHaveAttribute('data-position',/\d/);
  const [px,,pz]=(await canvas.getAttribute('data-position')).split(',').map(Number);
  if(Math.hypot(x-px,z-pz)<.45)return;
  await aimAtTouch(page,x,1.65,z);
  const b=await move.boundingBox();if(!b)throw Error('Touch forward control missing');
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});
  try{await page.waitForFunction(([tx,tz])=>{const [x,,z]=document.querySelector('canvas')?.dataset.position?.split(',').map(Number)||[];return Math.hypot(tx-x,tz-z)<.45;},[x,z],{timeout:7000});return;}
  catch(error){if(error.name!=='TimeoutError')throw error;}
  finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
 }}finally{await cdp.detach();}
 throw Error('Cannot reach physical touch waypoint '+[x,z]+' from '+await canvas.getAttribute('data-position'));
}

/** ECT adapter: a physical raycast is the only entry to the local work view. */
async function openPhysicalInspection(page,{touch=false}={},position,label,dialogName){
 const popup=page.getByRole('dialog',{name:dialogName});
 if(await popup.isVisible())return;
 const panel=page.getByTestId('diagnostic-panel'),canvas=page.getByTestId('workshop-canvas');
 if(await panel.isVisible()){if(touch)await page.getByTestId('panel-close').tap();else await page.getByTestId('panel-close').click();await expect(panel).toBeHidden();}
 await expect(canvas).toHaveAttribute('data-ready','true');
 if(touch)await aimAndUseTouch(page,...position,label);
 else await aimAndUseFast(page,...position,label);
 await expect(popup).toBeVisible();
}
export async function openMixtureInspection(page,options={}){await openPhysicalInspection(page,options,mixtureService.position,mixtureService.label,mixtureService.dialog);}
export async function closeMixtureInspection(page,{touch=false}={}){const popup=page.getByRole('dialog',{name:mixtureService.dialog}),button=popup.getByRole('button',{name:'Вернуться к машине',exact:true});await expect(popup).toBeVisible();if(touch)await button.tap();else await button.click();await expect(popup).toHaveCount(0);}
async function settlePhysicalPose(canvas){
 // Movement released at the preceding published sample; the renderer can
 // still publish its final physical position a frame later. Wait for two
 // unchanged position publications, not a guessed sleep or hidden camera.
 await canvas.evaluate(el=>new Promise((resolve,reject)=>{
   let previous=el.getAttribute('data-position'),stable=0;
   const observer=new MutationObserver(()=>{
    const current=el.getAttribute('data-position');
    stable=current===previous?stable+1:0;previous=current;
    if(stable>=2){clearTimeout(timeout);observer.disconnect();resolve();}
   });
   const timeout=setTimeout(()=>{observer.disconnect();reject(Error('Physical camera position did not settle after approaching the work area'));},10000);
   observer.observe(el,{attributes:true,attributeFilter:['data-position']});
  }));
}
async function openVehicleConnectorInspection(page,options,service){
 const popup=page.getByRole('dialog',{name:service.dialog});if(await popup.isVisible())return;
 const panel=page.getByTestId('diagnostic-panel');if(await panel.isVisible()){if(options.touch)await page.getByTestId('panel-close').tap();else await page.getByTestId('panel-close').click();await expect(panel).toBeHidden();}
 const canvas=page.getByTestId('workshop-canvas');await expect(canvas).toHaveAttribute('data-ready','true');
 await expect(canvas).toHaveAttribute('data-position',/^-?\d/);
 const [x,,z]=(await canvas.getAttribute('data-position')).split(',').map(Number);
 // Some vehicle approaches are beyond the real 6m interaction range.
 // Walk along the free aisle in front of the car before aiming.
 if(Math.hypot(x-service.position[0],z-service.position[2])>5.5){
  if(options.touch)await walkToTouch(page,1.9,2.8);else await walkTo(page,1.9,2.8);
  await settlePhysicalPose(canvas);
 }
 await openPhysicalInspection(page,options,service.position,service.label,service.dialog);
}
export async function openSleepInspection(page,options={}){await openVehicleConnectorInspection(page,options,sleepService);}
export async function openTimingInspection(page,options={}){await openVehicleConnectorInspection(page,options,timingService);}
async function openProfessionalInspection(page,options,service){
 const panel=page.getByTestId('diagnostic-panel');if(await panel.isVisible()){if(options.touch)await page.getByTestId('panel-close').tap();else await page.getByTestId('panel-close').click();await expect(panel).toBeHidden();}
 const canvas=page.getByTestId('workshop-canvas');await expect(canvas).toHaveAttribute('data-ready','true');await expect(canvas).toHaveAttribute('data-position',/^-?\d/);
 const [x,,z]=(await canvas.getAttribute('data-position')).split(',').map(Number);
 // The right side of the car can finish outside the post's 6m range.
 // Approach via the free aisle ahead of the vehicle, then aim at the actual post.
 if(Math.hypot(x-service.position[0],z-service.position[2])>5){
  if(options.touch)await walkToTouch(page,1,2.8);else await walkTo(page,1,2.8);
  await settlePhysicalPose(canvas);
 }
 await openPhysicalInspection(page,options,service.position,service.label,service.dialog);
}
export async function openTimingReferenceInspection(page,options={}){await openProfessionalInspection(page,options,timingReferenceService);}
export async function closeTimingInspection(page,options={}){await closeSignalPopup(page,options,timingService);}
export async function closeTimingReferenceInspection(page,options={}){await closeSignalPopup(page,options,timingReferenceService);}
export async function openSignalInspection(page,options={}){await openVehicleConnectorInspection(page,options,signalService);}
export async function openMechanicalInspection(page,options={}){await openProfessionalInspection(page,options,mechanicalService);}
async function closeSignalPopup(page,options,service){const popup=page.getByRole('dialog',{name:service.dialog}),button=popup.getByRole('button',{name:'Вернуться к машине',exact:true});await expect(popup).toBeVisible();if(options.touch)await button.tap();else await button.click();await expect(popup).toHaveCount(0);}
export async function closeSignalInspection(page,options={}){await closeSignalPopup(page,options,signalService);}
export async function closeMechanicalInspection(page,options={}){await closeSignalPopup(page,options,mechanicalService);}
export async function closeSleepInspection(page,{touch=false}={}){const popup=page.getByRole('dialog',{name:sleepService.dialog}),button=popup.getByRole('button',{name:'Вернуться к машине',exact:true});await expect(popup).toBeVisible();if(touch)await button.tap();else await button.click();await expect(popup).toHaveCount(0);}
export async function openSensorInspection(page,options={}){await openPhysicalInspection(page,options,sensorService.position,sensorService.label,sensorService.dialog);}
export async function closeSensorInspection(page,{touch=false}={}){const popup=page.getByRole('dialog',{name:sensorService.dialog}),button=popup.getByRole('button',{name:'Вернуться к машине',exact:true});await expect(popup).toBeVisible();if(touch)await button.tap();else await button.click();await expect(popup).toHaveCount(0);}
export async function openNtcInspection(page,options={}){await openPhysicalInspection(page,options,[.48,1.62,.83],'Контрольный адаптер ECT','Контроль ECT под капотом');}
export async function openHarnessInspection(page,options={}){await openPhysicalInspection(page,options,[1.42,1.48,1.89],'Инструменты и крупный план жгута','Жгут под капотом');}
export async function closeHarnessInspection(page,{touch=false}={}){
 const popup=page.getByRole('dialog',{name:'Жгут под капотом'}),button=popup.getByRole('button',{name:'Вернуться к машине',exact:true});
 await expect(popup).toBeVisible();if(touch)await button.tap();else await button.click();await expect(popup).toHaveCount(0);
}
export async function closeNtcInspection(page,{touch=false}={}){
 const popup=page.getByRole('dialog',{name:'Контроль ECT под капотом'}),button=popup.getByRole('button',{name:'Вернуться к машине',exact:true});
 await expect(popup).toBeVisible();if(touch)await button.tap();else await button.click();await expect(popup).toHaveCount(0);
}

/** The actual driver's door is the only entry to its working close-up. */
export async function openBodyInspection(page,options={}){await openPhysicalInspection(page,options,[-1.02,1.48,-.68],'Дверь · привод и X2','Работа у двери');}
export async function closeBodyInspection(page,{touch=false}={}){
 const popup=page.getByRole('dialog',{name:'Работа у двери'}),button=popup.getByRole('button',{name:'Вернуться к машине',exact:true});
 await expect(popup).toBeVisible();if(touch)await button.tap();else await button.click();await expect(popup).toHaveCount(0);
}

/** Physical alternator opens the charging work area; global scheme remains read-only. */
export async function openChargeInspection(page,options={}){await openPhysicalInspection(page,options,chargeService.position,chargeService.label,chargeService.dialog);}
export async function closeChargeInspection(page,{touch=false}={}){
 const popup=page.getByRole('dialog',{name:chargeService.dialog}),button=popup.getByRole('button',{name:'Вернуться к машине',exact:true});
 await expect(popup).toBeVisible();if(touch)await button.tap();else await button.click();await expect(popup).toHaveCount(0);
}

// The arrival shortcut is transport, never order acceptance. The first
// actual start is a normal master interaction; the camera is never injected.
export async function acceptFirstOrder(page,{touch=false,openAfter=true,onWorkshop=async()=>{}}={}){
 const canvas=page.getByTestId('workshop-canvas'),panel=page.getByTestId('diagnostic-panel'),toggle=page.getByTestId('panel-toggle'),phase=page.getByTestId('phase');
 const act=el=>touch?el.tap({timeout:15000}):el.click({timeout:15000});
 await expect(canvas).toHaveAttribute('data-ready','true',{timeout:15000});
 await expect(page.getByTestId('save-writer')).toHaveAttribute('data-mode',/owner|guarded/);
 if(!await panel.isVisible())await act(toggle);
 await act(page.getByRole('button',{name:'Заказ',exact:true}));
 await expect(phase).toHaveAttribute('data-phase','intro');await expect(page.getByRole('button',{name:'Принять первый заказ',exact:true})).toHaveCount(0);await expect(page.getByRole('button',{name:'Принять заказ',exact:true})).toHaveCount(0);
 const slots=()=>page.evaluate(()=>['contact-save-v1','contact-save-backup-v1'].map(k=>localStorage.getItem(k))),before=await slots();
 const travel=page.getByTestId('arrival-travel-workshop');
 if(await travel.isVisible()){await act(travel);await expect(canvas).toHaveAttribute('data-spawn','workshop');await expect(canvas).toHaveAttribute('data-ready','true');}
 else await act(page.getByTestId('panel-close'));
 await expect(panel).toBeHidden();await expect(phase).toHaveAttribute('data-phase','intro');expect(await slots()).toEqual(before);
 await onWorkshop();
 if(await panel.isVisible())await act(page.getByTestId('panel-close'));
 await interactMaster(page,{touch});
 await expect(phase).toHaveAttribute('data-phase','diagnose');
 if(openAfter&&!await panel.isVisible())await act(toggle);
 if(openAfter)await expect(panel).toBeVisible();
}

// Board and mentor share canonical authored physical anchors with the renderer.
const masterRow=JSON.parse(readFileSync(new URL('../../game/src/data/entities/npcs.json',import.meta.url),'utf8'))['npc.master'];
const boardRow=JSON.parse(readFileSync(new URL('../../game/src/data/entities/worldObjects.json',import.meta.url),'utf8'))['world.object.notice'];
const worldText=JSON.parse(readFileSync(new URL('../../game/src/data/text/ru.world.json',import.meta.url),'utf8'));
async function interactMaster(page,{touch=false}={}){
 const canvas=page.getByTestId('workshop-canvas'),{x,markerY,z}=masterRow.fixedAnchor;
 await expect(canvas).toHaveAttribute('data-position',/^-?\d/);
 const [cx,,cz]=(await canvas.getAttribute('data-position')).split(',').map(Number);
 if(Math.hypot(cx-x,cz-z)>5){await (touch?walkToTouch:walkToFast)(page,1,2.8);await settlePhysicalPose(canvas);}
 if(touch)await aimAndUseTouch(page,x,markerY,z,worldText[masterRow.sceneTextUid]);
 else{await aimAtFast(page,x,markerY,z);await expect(page.locator('.scene-help')).toContainText(worldText[masterRow.sceneTextUid]);await canvas.focus();await page.keyboard.press('e');}
}
export async function openOrderBoard(page,{touch=false}={}){
 const panel=page.getByTestId('diagnostic-panel'),canvas=page.getByTestId('workshop-canvas'),act=el=>touch?el.tap({timeout:15000}):el.click({timeout:15000});
 if(await panel.isVisible())await act(page.getByTestId('panel-close'));
 await expect(panel).toBeHidden();await expect(canvas).toHaveAttribute('data-ready','true');await expect(canvas).toHaveAttribute('data-position',/^-?\d/);
 const {x,y,z}=boardRow.fixedAnchor,[cx,,cz]=(await canvas.getAttribute('data-position')).split(',').map(Number);
 if(Math.hypot(cx-x,cz-z)>5.5){
  // Cross the open aisle in front of the car, not its collision footprint.
  if(cx<-1.3&&cz<1.8){await (touch?walkToTouch:walkToFast)(page,-1.9,3.5);await settlePhysicalPose(canvas);}
  await (touch?walkToTouch:walkToFast)(page,1.9,2.8);await settlePhysicalPose(canvas);
 }
 await (touch?aimAndUseTouch:aimAndUseFast)(page,x,y,z,worldText[boardRow.sceneTextUid]);
 const board=page.getByRole('dialog',{name:worldText[boardRow.sceneTextUid]});await expect(board).toBeVisible();await expect(board.getByTestId('orderBoard-caption')).toBeFocused();return board;
}
export async function acceptNormalOrderAtMaster(page,{touch=false,openAfter=true}={}){
 const panel=page.getByTestId('diagnostic-panel'),toggle=page.getByTestId('panel-toggle'),phase=page.getByTestId('phase'),act=el=>touch?el.tap({timeout:15000}):el.click({timeout:15000});
 if(!await panel.isVisible())await act(toggle);
 await act(page.getByRole('button',{name:'Заказ',exact:true}));await expect(phase).toHaveAttribute('data-phase','intro');await expect(page.getByRole('button',{name:'Принять заказ',exact:true})).toHaveCount(0);
 await act(page.getByTestId('panel-close'));await expect(panel).toBeHidden();await interactMaster(page,{touch});await expect(phase).toHaveAttribute('data-phase','diagnose');
 if(openAfter&&!await panel.isVisible())await act(toggle);if(openAfter)await expect(panel).toBeVisible();
}
export async function selectNextOrder(page,seed,{touch=false,accept=true,openAfter=true}={}){
 const panel=page.getByTestId('diagnostic-panel'),toggle=page.getByTestId('panel-toggle'),phase=page.getByTestId('phase'),act=el=>touch?el.tap({timeout:15000}):el.click({timeout:15000});
 if(!await panel.isVisible())await act(toggle);
 await act(page.getByRole('button',{name:'Заказ',exact:true}));await expect(phase).toHaveAttribute('data-phase','done');
 await expect(page.getByLabel('Выбор следующего заказа')).toHaveCount(0);await expect(page.getByTestId('next-order-guidance')).toBeVisible();
 const board=await openOrderBoard(page,{touch}),select=board.getByLabel('Выбор следующего заказа');
 if(seed!==undefined)await select.selectOption(String(seed));const chosen=Number(await select.inputValue());
 await act(board.getByTestId('order-board-select'));await expect(board).toHaveCount(0);await expect(phase).toHaveAttribute('data-phase','intro');
 const aliases=JSON.parse(readFileSync(new URL('../../game/src/data/entities/legacy/orderAliasesV1.json',import.meta.url),'utf8')),uid=Object.keys(aliases).find(key=>aliases[key].seed===chosen);
 await expect(page.getByTestId('client-card')).toHaveAttribute('data-order-uid',uid);
 if(accept)await acceptNormalOrderAtMaster(page,{touch,openAfter});else if(openAfter){await act(toggle);await expect(panel).toBeVisible();}
}
