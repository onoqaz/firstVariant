// Opt-in instrumentation of the actual production canvas in the Docker browser.
// No application patch or dependency; metrics are observations, not timing gates.
export const idleProfileEnabled=process.env.CONTACT_IDLE_PROFILE==='1';
export async function installIdleProfile(page){
 if(!idleProfileEnabled)return;
 await page.addInitScript(()=>{
  if(window.__contactIdleProfile)return;
  const nativeRAF=window.requestAnimationFrame.bind(window);
  let stats,start,armed=false,pending=null,lastLatency=null,clearHooks=0;
  const reset=()=>{start=performance.now();stats={requests:0,callbacks:0,callbackWallMs:0,callbackMaxMs:0,canvasClears:0,visibility:document.visibilityState};};
  reset();
  window.requestAnimationFrame=callback=>{
   stats.requests++;
   return nativeRAF(timestamp=>{
    stats.callbacks++;
    const t=performance.now();
    try{return callback(timestamp);}
    finally{const ms=performance.now()-t;stats.callbackWallMs+=ms;stats.callbackMaxMs=Math.max(stats.callbackMaxMs,ms);}
   });
  };
  for(const ctor of [window.WebGLRenderingContext,window.WebGL2RenderingContext]){
   if(!ctor)continue;
   const proto=ctor.prototype,original=Object.getOwnPropertyDescriptor(proto,'clear')?.value;
   if(typeof original!=='function')continue;
   try{Object.defineProperty(proto,'clear',{...Object.getOwnPropertyDescriptor(proto,'clear'),value:function(...args){
    if(this.canvas?.dataset?.testid==='workshop-canvas'){
     stats.canvasClears++;
     if(pending!==null){lastLatency=performance.now()-pending;pending=null;}
    }
    return original.apply(this,args);
   }});clearHooks++;}catch{/* report unsupported hook rather than infer no renders */}
  }
  window.addEventListener('mousemove',e=>{
   if(armed&&e.buttons===1&&e.target?.dataset?.testid==='workshop-canvas'){armed=false;pending=performance.now();}
  },true);
  window.__contactIdleProfile={
   reset,
   snapshot:()=>{const c=document.querySelector('[data-testid="workshop-canvas"]');return {...stats,clearHooks,elapsedMs:performance.now()-start,visibilityEnd:document.visibilityState,canvas:c?{width:c.width,height:c.height}:null};},
   armDrag:()=>{armed=true;pending=null;lastLatency=null;},
   latency:()=>lastLatency
  };
 });
}
const round=(n)=>Math.round(n*100)/100;
async function sample(page,fn){
 await page.evaluate(()=>window.__contactIdleProfile.reset());
 await fn();
 const r=await page.evaluate(()=>window.__contactIdleProfile.snapshot());
 return {...r,elapsedMs:round(r.elapsedMs),rafCallbacksPerSec:round(r.callbacks*1000/r.elapsedMs),clearCallsPerSec:round(r.canvasClears*1000/r.elapsedMs),callbackWallMs:round(r.callbackWallMs),callbackMaxMs:round(r.callbackMaxMs)};
}
export async function profileIdle(page,testInfo,label,{drag=false}={}){
 if(!idleProfileEnabled)return;
 // Sampling a stationary scene requires an actual observation interval.
 const report={label,...await sample(page,()=>page.waitForTimeout(1500))};
 if(drag){
  const b=await page.getByTestId('workshop-canvas').boundingBox();
  if(b){
   const x=b.x+b.width*.5,y=b.y+b.height*.45;
   await page.mouse.move(x,y);await page.evaluate(()=>window.__contactIdleProfile.armDrag());
   await page.mouse.down();
   try{await page.mouse.move(x+12,y,{steps:1});}finally{await page.mouse.up();}
   // No timing assertion. Capture null if no frame arrives in the observation window.
   await page.waitForFunction(()=>window.__contactIdleProfile.latency()!==null,null,{timeout:1000}).catch(()=>{});
   const ms=await page.evaluate(()=>window.__contactIdleProfile.latency());
   report.dragToNextCanvasClearMs=ms===null?null:round(ms);
  }
 }
 await testInfo.attach('idle-profile-'+label,{body:JSON.stringify(report,null,2),contentType:'application/json'});
}
export async function profileMovement(page,testInfo,label,fn){
 if(!idleProfileEnabled)return fn();
 const report={label,...await sample(page,fn)};
 await testInfo.attach('idle-profile-'+label,{body:JSON.stringify(report,null,2),contentType:'application/json'});
}
