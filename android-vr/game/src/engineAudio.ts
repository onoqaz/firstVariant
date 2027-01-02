import {useEffect,useRef,useState} from 'react';
import type {sandboxSnapshot} from './sandboxVehicle';

// Original, non-musical sound effects. These are relative observations, not
// recordings of a particular engine, and contain no fault or repair IDs.
type Sound='silent'|'click'|'crank'|'idle'|'rough'|'raised'|'raisedRough';
const profiles={
 click:{seconds:.16,pulses:0,rough:false},
 crank:{seconds:2,pulses:12,rough:false},
 idle:{seconds:2,pulses:56,rough:false},
 rough:{seconds:2,pulses:56,rough:true},
 raised:{seconds:2,pulses:112,rough:false},
 raisedRough:{seconds:2,pulses:112,rough:true}
} as const;
type Audible=Exclude<Sound,'silent'>;
function soundFor(model:ReturnType<typeof sandboxSnapshot>|null):Sound{
 if(!model)return 'silent';
 if(model.engine==='cranking')return 'crank';
 if(model.engine==='noCrank')return model.fixture.points.starterControl>0?'click':'silent';
 if(model.engine==='running'||model.engine==='rough'){
  if(model.regime==='raised')return model.engine==='rough'?'raisedRough':'raised';
  return model.engine==='rough'?'rough':'idle';
 }
 return 'silent';
}
function makeBuffer(ctx:AudioContext,sound:Audible){
 const p=profiles[sound],rate=ctx.sampleRate,length=Math.round(rate*p.seconds),buffer=ctx.createBuffer(1,length,rate),samples=buffer.getChannelData(0);
 let seed=17813,low=0;
 for(let i=0;i<length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const noise=seed/4294967296*2-1,t=i/rate;
  low+=(noise-low)*.07;
  if(sound==='click'){samples[i]=noise*Math.exp(-36*t)*.6;continue;}
  const phase=i/length*p.pulses,position=phase%1,weak=p.rough&&Math.floor(phase)%4===2?.12:1;
  const pulse=Math.exp(-position*9)*weak;
  // Mechanical broadband pulse plus a low body resonance; no music.
  const body=Math.sin(position*Math.PI*2)*Math.exp(-position*4);
  const whine=sound==='crank'?Math.sin(2*Math.PI*145*t)*.09:0;
  samples[i]=(low*.7*pulse+body*.25*weak+noise*.04+whine)*.8;
 }
 return buffer;
}
export function useEngineAudio(model:ReturnType<typeof sandboxSnapshot>|null){
 const [enabled,setEnabled]=useState(false),[visible,setVisible]=useState(!document.hidden);
 const audio=useRef<AudioContext|null>(null),source=useRef<AudioBufferSourceNode|null>(null),gain=useRef<GainNode|null>(null),cache=useRef(new Map<Audible,AudioBuffer>());
 const mode=enabled&&visible?soundFor(model):'silent';
 const stop=()=>{const node=source.current;source.current=null;if(node){try{node.stop();}catch{/* already ended */}node.disconnect();}gain.current?.disconnect();gain.current=null;};
 useEffect(()=>{const visibility=()=>setVisible(!document.hidden);document.addEventListener('visibilitychange',visibility);return()=>{document.removeEventListener('visibilitychange',visibility);stop();void audio.current?.close().catch(()=>{});audio.current=null;};},[]);
 useEffect(()=>{
  stop();const ctx=audio.current;if(!ctx||mode==='silent')return;
  try{
   let buffer=cache.current.get(mode);if(!buffer){buffer=makeBuffer(ctx,mode);cache.current.set(mode,buffer);}
   const node=ctx.createBufferSource(),volume=ctx.createGain();node.buffer=buffer;node.loop=mode!=='click';volume.gain.value=mode==='click'?.12:.075;
   node.connect(volume);volume.connect(ctx.destination);source.current=node;gain.current=volume;node.start();
  }catch{/* audio is optional; visual and tool observations are unchanged */}
  return stop;
 },[mode]);
 function toggle(){
  if(enabled){setEnabled(false);return;}
  try{
   const ctx=audio.current??new AudioContext();audio.current=ctx;
   void ctx.resume().catch(()=>{});setEnabled(true);
  }catch{/* browsers without Web Audio keep all visual feedback */}
 }
 return {enabled,toggle};
}
