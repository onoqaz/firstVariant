import {expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {aimAndUseFast,walkToFast,aimAndUseTouch,walkToTouch,aimAtTouch,aimAtFast} from '../family/spatial.mjs';
const data=JSON.parse(readFileSync(new URL('../../game/src/data/entities/worldObjects.json',import.meta.url),'utf8'))['world.object.sandboxVehicle'].fixedAnchor;
const sandbox=JSON.parse(readFileSync(new URL('../../game/src/data/diagnosticSandbox.json',import.meta.url),'utf8')),profiles=sandbox.modelProfiles;
const texts={...JSON.parse(readFileSync(new URL('../../game/src/data/text/ru.world.json',import.meta.url),'utf8')),...JSON.parse(readFileSync(new URL('../../game/src/data/text/ru.vehicles.json',import.meta.url),'utf8'))};
export async function approachCar(page,touch=false,modelUid='vehicle.model.vaz-2101'){
 const title=texts[profiles[modelUid].labelTextUid];await expect(page.getByTestId('workshop-canvas')).toHaveAttribute('data-sandbox-model',modelUid);
 const id=n=>page.getByTestId(n);
 if(await id('diagnostic-panel').isVisible())await (touch?id('panel-close').tap():id('panel-close').click());
 const walk=touch?walkToTouch:walkToFast;
 for(const [x,z] of [[2.0,3.5],[2.0,6.25],[0,7.4]])await walk(page,x,z);
 return {title,anchor:data};
}
export async function openCar(page,touch=false,complaint='Не заводится',capture,modelUid='vehicle.model.vaz-2101'){
 const {title,anchor:data}=await approachCar(page,touch,modelUid),id=n=>page.getByTestId(n),aim=touch?aimAndUseTouch:aimAndUseFast;
 if(capture){await (touch?aimAtTouch:aimAtFast)(page,data.x,data.y,data.z);await expect(page.locator('.scene-help')).toContainText(title);await capture();}
 await aim(page,data.x,data.y,data.z,title);
 await expect(id('sandboxDrive-caption')).toBeFocused();
 await expect(id('sandbox-complaint')).toHaveText(complaint);
 await expect(id('sandbox-vehicle')).toHaveAttribute('data-model',modelUid);
 const zones=['starting','ignition','fuel','mechanical','charging','lighting','air','oil','cooling'];
 for(const k of zones){const target=id('sandbox-zone-'+k);if(sandbox.architectures[profiles[modelUid].architecture].systems.includes(k))await expect(target).toBeVisible();else await expect(target).toHaveCount(0);}
}

export async function sandboxReady(page,debug=false){
 await page.goto(debug?'/?debug=1':'/');await expect(page.getByTestId('workshop-canvas')).toHaveAttribute('data-ready','true');
}
export async function debugSandboxCase(page,index,complaint='Мотор троит',modelUid='vehicle.model.vaz-2101',capture){
 await sandboxReady(page,true);await expect(page.getByTestId('debug-session')).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>typeof window.contactDebug)).toBe('object');
 await page.evaluate(index=>window.contactDebug.loadSandbox(index),index);
 await expect.poll(()=>page.evaluate(()=>window.contactDebug.status())).toMatchObject({activity:'sandbox',sandboxIndex:index,sandboxDone:false,xp:0,cash:0,ephemeral:true});
 await openCar(page,true,complaint,capture,modelUid);
}
export async function sandboxTap(page,n,touch=true){
 const target=page.getByTestId(n),perform=el=>touch?el.tap({timeout:15000}):el.click({timeout:15000});
 if((n.startsWith('lab-mode-')||n==='lab-record'||n==='lab-clear')&&!(await target.isVisible()))await perform(page.getByTestId('lab-meter-toggle'));
 await perform(target);
}
export const sandboxControls=page=>{
 const id=n=>page.getByTestId(n),tap=n=>sandboxTap(page,n),state=x=>expect(id('sandbox-engine')).toHaveAttribute('data-state',x),message=x=>expect(id('sandbox-message')).toContainText(x);
 return {id,tap,state,message};
};

// Observe real Web Audio source scheduling without replacing the graph or output.
export async function observeEngineAudio(page){
 await page.addInitScript(()=>{
  const started=[],stopped=[];window.engineAudioObservation={started,stopped};
  const proto=AudioBufferSourceNode.prototype,start=proto.start,stop=proto.stop;
  proto.start=function(...args){
   const result=start.apply(this,args);
   const data=this.buffer?.getChannelData(0);
   started.push({loop:this.loop,length:data?.length??0,duration:this.buffer?.duration??0,energy:data?Math.sqrt(data.reduce((a,x)=>a+x*x,0)/data.length):0,context:this.context.state});
   return result;
  };
  proto.stop=function(...args){const result=stop.apply(this,args);stopped.push(true);return result;};
 });
}
export async function audioObservation(page){
 return page.evaluate(()=>window.engineAudioObservation);
}
