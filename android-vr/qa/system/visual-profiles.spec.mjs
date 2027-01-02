import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {watchErrors,closePanel,playerSlots} from '../family/support.mjs';

const source=rel=>JSON.parse(readFileSync(new URL('../../game/src/data/'+rel,import.meta.url),'utf8'));
const presets=source('debugVisualPresets.json'),profiles=source('vehicleProfiles.json');
const models=source('entities/vehicleModels.json');
const fixtures=['order.0001','order.0023','order.0053','order.0052'];

// Four isolated canonical fixture episodes, each rendered at exactly three
// physical camera presets (12 counted views in the release budget). This is
// an artifact inspection route, not a diagnostic proof or a complete repair.
test('Visual profiles: four canonical cars at front, side and rear presets',async({page},testInfo)=>{
 test.setTimeout(150000);
 const errors=watchErrors(page);
 await page.goto('/?debug=1');
 const initialSlots=await playerSlots(page);
 const canvas=page.getByTestId('workshop-canvas');
 await expect(canvas).toHaveAttribute('data-ready','true');
 await expect.poll(()=>page.evaluate(()=>typeof window.contactDebug)).toBe('object');
 expect(await page.evaluate(()=>window.contactDebug.listVisualPresets())).toEqual(Object.keys(presets));
 expect(await page.evaluate(()=>{try{window.contactDebug.selectVisualPreset('unknown-view');return false;}catch{return true;}})).toBe(true);
 let captured=0,episodes=0,viewSize=null;
 const roofMin={},rearMin={};
 for(const uid of fixtures){
  const order=source('entities/orders/'+uid+'.json'),vehicle=source('entities/vehicles/'+order.vehicleUid+'.json');
  const model=models[vehicle.modelUid],profile=model.bodyProfile;
  const previousCanvas=await canvas.elementHandle();
  const status=await page.evaluate(uid=>window.contactDebug.loadOrder(uid,'intro'),uid);
  await page.waitForFunction(el=>!el.isConnected,previousCanvas);
  expect(status).toEqual({uid,phase:'intro',xp:0,cash:0,ephemeral:true});
  await expect(canvas).toHaveAttribute('data-ready','true');
  await expect(canvas).toHaveAttribute('data-order-uid',uid);
  await expect(canvas).toHaveAttribute('data-car-body-profile',profile);
  await expect(canvas).toHaveAttribute('data-car-visual-style',model.visualStyle);
  await closePanel(page);
  let lastFrame=0;
  for(const [id,preset] of Object.entries(presets)){
   await page.evaluate(id=>window.contactDebug.selectVisualPreset(id),id);
   await expect(canvas).toHaveAttribute('data-visual-preset',id);
   await expect.poll(()=>page.evaluate(()=>window.contactDebug.visualSnapshot()?.preset)).toBe(id);
   const frame=await page.evaluate(()=>window.contactDebug.visualSnapshot());
   expect(frame.bodyProfile).toBe(profile);
   expect(frame.frame).toBeGreaterThan(lastFrame);lastFrame=frame.frame;
   for(let i=0;i<3;i++)expect(frame.position[i]).toBeCloseTo(preset.position[i],3);
   expect(frame.yaw).toBeCloseTo(preset.yaw,3);expect(frame.pitch).toBeCloseTo(preset.pitch,3);
   expect(frame.viewport.width).toBeGreaterThan(300);expect(frame.viewport.height).toBeGreaterThan(200);
   // Different real model names can change the header by one CSS pixel.\n   // Compare actual viewport dimensions without conflating that with car geometry.\n   if(viewSize===null)viewSize=frame.viewport;else for(const axis of ['width','height','canvasWidth','canvasHeight'])expect(Math.abs(frame.viewport[axis]-viewSize[axis])).toBeLessThanOrEqual(1);
   // Actual Box3 geometry in world metres, with the original car at z=-.9.
   expect(frame.bounds.overall.min[0]).toBeGreaterThanOrEqual(-1.15);
   expect(frame.bounds.overall.max[0]).toBeLessThanOrEqual(1.15);
   expect(frame.bounds.overall.min[2]).toBeGreaterThanOrEqual(-3.1);
   expect(frame.bounds.overall.max[2]).toBeLessThanOrEqual(1.30);
   expect(frame.bounds.roof.min[2]).toBeCloseTo(-.9+profiles.profiles[profile].roofRearZ,2);
   expect(frame.bounds.roof.max[2]).toBeCloseTo(-.94,2);
   // Wagon and SUV may share rearward extent, but their height differs.\n   const spec=profiles.profiles[profile],rearZ=Math.min(spec.rearWindowLowerZ,spec.rearWindowUpperZ,...spec.rearPillars.flat(),...spec.rearSideWindows.flat());\n   expect(frame.bounds.rearCabin.min[2]).toBeCloseTo(-.9+rearZ,3);\n   if(id==='vehicle-side'){roofMin[profile]=frame.bounds.roof.min[2];rearMin[profile]=JSON.stringify(frame.bounds.rearCabin.size);}
   const label='visual-'+profile+'-'+id;
   // Preserve the named PNG in the existing system evidence artifact without
   // embedding its base64 body in the bounded release-gate JSON receipt.
   const png=testInfo.outputPath(label+'.png');
   await page.screenshot({path:png});
   await testInfo.attach(label,{path:png,contentType:'image/png'});
   await testInfo.attach(label+'-geometry',{body:JSON.stringify(frame,null,2),contentType:'application/json'});
   captured++;
  }
  expect(await page.evaluate(()=>window.contactDebug.status())).toEqual({uid,phase:'intro',xp:0,cash:0,ephemeral:true});
  episodes++;
 }
 expect(new Set(Object.values(roofMin)).size).toBe(4);
 expect(new Set(Object.values(rearMin)).size).toBe(4);
 expect(episodes).toBe(4);expect(captured).toBe(12);
 expect(await playerSlots(page)).toEqual(initialSlots);
 testInfo.annotations.push({type:'visual-profile-views',description:String(captured)},{type:'visual-profile-fixtures',description:String(episodes)});
 expect(errors).toEqual([]);
});
