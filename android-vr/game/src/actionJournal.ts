import {gdiResult} from './gdiWork';
import {readyResult} from './readyWork';
import {driveResult} from './driveWork';
import {fanResult} from './fanWork';
import {idleResult} from './idleWork';
import {vvtResult} from './vvtWork';
import {ckpStatus,ckpSignalPresent,ckpMonitor,ckpHasMonitor} from './ckpWork';
import {generatorUpgradeCost,generatorUpgradeResult} from './generatorUpgrade';
import {ignitionUpgradeCost,ignitionUpgradeResult} from './ignitionUpgrade';
import {relayUpgradeCost,relayUpgradeVoltage} from './relayUpgrade';
import {mappedCurrent,mappedReading,mappedRequest,mappedTarget,mappedStatus} from './mappedCooling';
import {kePressure} from './keWork';
import {injectorResult,injectorPulse} from './injectorWork';
import {ignitionResult} from './ignitionWork';
import {controlLampVisual,type Action,type GameState} from './model';
import {freePhysicalWorkflow} from './orderWorkflow';
import {orderBySeed} from './data/orderCatalog';
import {smokeLogTarget} from './smokeWorld';
import {careerEvidence} from './orderEvidence';
import {bodyChecks} from './bodyModel';
import {chargeChecks} from './chargeModel';
import {isBody,isCharge} from './instrument';
import actionLogNames from './data/actionLogNames.json';
import sandboxData from './data/diagnosticSandbox.json';
import {sandboxModelUid} from './data/sandboxCaseIdentity';
import {sandboxComplaintCode,sandboxSnapshot,sandboxKeView,type SandboxState} from './sandboxVehicle';
import {labRead,labOpenCircuit,labValueText} from './labMeter';

export const ACTION_LOG_KEY='contact-action-log-v1';
const VERSION=1,MAX_EVENTS=1200,MAX_BYTES=512*1024;
type Mode='normal'|'practice'|'debug';
type Kind=keyof typeof actionLogNames.events;
export type ActionInput='key'|'touch'|'mouse'|'unknown';
export type ActionOrigin={origin:'world'|'panel'|'popup'|'unknown';input:ActionInput;control?:string;target?:string;tab?:string};
export type WorldObservation={pose:{x:number;y:number;z:number;yaw:number;pitch:number};zoneUid:string;targetDistance?:number};
type Primitive=string|number|boolean|null;
interface Data {[key:string]:Primitive|Data}
export function actionSource(source?:ActionOrigin|null):Data{
 const result:Data={origin:source?.origin??'unknown',input:source?.input??'unknown'};
 if(source?.control)result.control=source.control;if(source?.target)result.target=source.target;if(source?.tab)result.tab=source.tab;
 return result;
}
type Context={orderUid:string|null;phase:string;tool:boolean;meterMode:string;red:string|null;black:string|null;wire:string|null;load:boolean;isolated:boolean;scope?:'sandbox';attempt?:number;complaint?:string;vehicleModel?:string};
type Event={session:string;seq:number;at:string;mode:Mode;kind:Kind;name:string;buildAsset:string|null;context:Context;detail?:Data;feedback?:string};
const TOKEN=/^[A-Za-z0-9._-]{1,100}$/;
const fields=new Set(['type','target','mode','kind','point','wire','lead','node','seed','bank','block','profile','pid','regime','beam','zone','temp','position','branch','timeDiv','voltDiv','channels','trigger','lab','npc','choice','id','source','option','decision','test','value','area','method','part','tool','pin','connect','segment','joint','sheet','side','section','spark','tdc','terminal','cylinder','path','replacement','direction','candidate']);
const unitFields=new Set(['unit','value']);
const units=new Set(['В','мВ','А','мА','Ω','Ом','В AC','V','mV','A','mA']);
const token=(v:unknown)=>typeof v==='string'&&TOKEN.test(v)?v:null;
const numeric=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=1e8?v:undefined;
const publicText=(v:unknown)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').replace(/https?:\/\/\S+/gi,'[link]').replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g,'[email]').slice(0,500):undefined;
function primitive(v:unknown):Primitive|undefined{
 if(v===null||typeof v==='boolean')return v;
 if(typeof v==='number')return numeric(v);
 return token(v)??undefined;
}
/** Only selected game action fields are retained. Never serialize an Action or GameState wholesale. */
function selected(v:unknown,depth=0):Data{
 const out:Data={};if(!v||typeof v!=='object'||Array.isArray(v)||depth>2)return out;
 for(const [k,value] of Object.entries(v)){
  if(k==='fault'){const hypothesis=token(value);if(hypothesis)out.selectedHypothesis=hypothesis;continue;}
  if(k==='action'||k==='cursors'||k==='settings'||k==='target'&&typeof value==='object'){
   if(typeof value==='object'&&value!==null)out[k]=selected(value,depth+1);
   else {const safe=primitive(value);if(safe!==undefined)out[k]=safe;}continue;
  }
  if(!fields.has(k))continue;const safe=k==='zone'?(smokeLogTarget(value)??primitive(value)):primitive(value);if(safe!==undefined)out[k]=safe;
 }
 return out;
}
function publicChecklist(s:GameState):Data|undefined{
 if(freePhysicalWorkflow(s))return undefined;
 if(s.phase!=='diagnose'&&s.phase!=='retest')return undefined;
 if(isCharge(s.variant)){const rows=chargeChecks(s.charge||[],s.phase==='retest');return {recorded:rows.filter(row=>row.record).length,total:rows.length,alternative:false};}
 if(isBody(s.variant)){const rows=bodyChecks(s.body||[],s.phase==='retest');return {recorded:rows.filter(row=>row.record).length,total:rows.length,alternative:false};}
 const plan=careerEvidence(s,s.phase==='retest');
 return {recorded:plan.rows.filter(row=>row.recorded).length,total:plan.rows.length,alternative:plan.alternative};
}
/** Player-visible controls and record counts only; never expected readings/fault. */
function publicStage(s:GameState):Data|undefined{
 const lamp=s.lampMode?controlLampVisual(s):undefined;
 const lampStage=lamp&&s.lampMode?{mode:s.lampMode,stage:lamp.status,relative:lamp.relative,polarity:lamp.polarity}:undefined;
 if(s.jumper)return {stage:s.jumper.second?'connected':s.jumper.first?'first':'empty',firstProbe:s.jumper.first,point:s.jumper.second,...(lampStage?{lamp:lampStage}:{})};
 if(lampStage)return lampStage;
 if(s.relayWork)return {stage:s.relayWork.stage,target:s.relayWork.target};
 if(s.shortWork)return {stage:s.shortWork.stage,status:s.shortWork.fuse,sheet:s.shortWork.sheet,recordCount:s.shortWork.records.length,target:s.shortWork.target?.branch??null,selectedSection:s.shortWork.target?.segment??null};
 if(s.harness){const h=s.harness;return {stage:h.phase,tool:h.tool,firstProbe:h.probe,selectedSection:h.selected,sectionCount:Object.keys(h.sections).length,recordCount:Object.keys(h.tones).length,workedCount:h.worked.length,transmitter:h.transmitter,endsCount:h.ends.length};}
 if(s.ntc!==undefined){const stage:Data={temp:s.ntcTemp??20,disconnected:s.ntcUnplugged===true,recordCount:s.ntc.length};if(s.ntcWork){stage.stage=s.ntcWork.removed?'removed':'assembled';stage.target=s.ntcWork.removed;stage.workedCount=s.ntcWork.serviced.length;}const checklist=publicChecklist(s);if(checklist)stage.checklist=checklist;return stage;}
 if(isCharge(s.variant)){const stage:Data={mode:s.chargeMode??'off',recordCount:s.charge?.length??0};if(s.chargeWork){stage.stage=s.chargeWork.open?'open':'assembled';stage.target=s.chargeWork.removed;stage.workedCount=s.chargeWork.serviced.length;}const checklist=publicChecklist(s);if(checklist)stage.checklist=checklist;return stage;}
 if(s.timingWork)return {stage:s.timingWork.removed?'removed':'assembled',temperatureServiced:s.timingWork.temperatureServiced,report:s.timingWork.phaseReport,mode:s.timingMode??'idle',recordCount:s.timingRecords?.length??0};
 if(s.signalWork)return {stage:s.signalWork.removed?'removed':'assembled',target:s.signalWork.removed,workedCount:s.signalWork.serviced.length,report:s.signalWork.mechanicalReport,recordCount:s.signal?.length??0};
 if(s.mixtureWork)return {stage:s.mixtureWork.removed?'removed':'assembled',target:s.mixtureWork.removed,workedCount:s.mixtureWork.serviced.length,mode:s.trim?.mode??'idle',recordCount:s.trim?.records.length??0};
 if(s.sleepWork)return {stage:s.sleepWork.disconnected?'disconnected':'assembled',target:s.sleepWork.disconnected,workedCount:s.sleepWork.serviced.length,fusesOut:s.sleepWork.fusesOut.length,minutes:s.sleepMinutes??0,recordCount:s.sleep?.length??0};
 if(s.sensorWork)return {stage:s.sensorWork.disconnected?'disconnected':'assembled',target:s.sensorWork.disconnected,workedCount:s.sensorWork.serviced.length,recordCount:s.sensor?.length??0,position:s.sensorMode??'A'};
 if(isBody(s.variant)){const stage:Data={position:s.doorPosition??'A',recordCount:s.body?.length??0};const checklist=publicChecklist(s);if(checklist)stage.checklist=checklist;if(s.doorWork){stage.traceCount=s.doorWork[s.repaired?'after':'before'].length;stage.stage=s.doorWork.guide?s.doorWork.guide.open?'guide-open':'guide-closed':s.doorWork.connector.stage;}return stage;}
 if(s.generatorUpgradeWork){const r=generatorUpgradeResult(s);return {open:s.generatorUpgradeWork.open,installed:s.generatorUpgradeWork.installed.length,connected:s.generatorUpgradeWork.connected.length,cost:generatorUpgradeCost(s.generatorUpgradeWork),mode:s.chargeMode||'off',output:r.output,net:r.net,lamp:r.lamp};}
 if(s.ignitionUpgradeWork)return {open:s.ignitionUpgradeWork.open,removed:s.ignitionUpgradeWork.removed.length,installed:s.ignitionUpgradeWork.installed.length,connected:s.ignitionUpgradeWork.connected.length,cost:ignitionUpgradeCost(s.ignitionUpgradeWork),status:ignitionUpgradeResult(s)};
 if(s.relayUpgradeWork)return {open:s.relayUpgradeWork.open,groundOpen:s.relayUpgradeWork.groundOpen,installed:s.relayUpgradeWork.installed,partCount:Object.keys(s.relayUpgradeWork.parts).length,connections:s.relayUpgradeWork.links.length,cost:relayUpgradeCost(s.relayUpgradeWork),lampVoltage:relayUpgradeVoltage(s).lamp};
 if(s.gdiWork){const w=s.gdiWork,r=gdiResult(w,!!s.isolated);return {stage:w.removed?'removed':'assembled',target:w.removed,mode:w.mode,connected:!w.unplugged,status:r.active?'running':'stopped',value:r.traction,...(w.gaugeVisible?(w.profile==='dpf'?{actualDifferential:r.low,reportedDifferential:r.high}:{low:r.low,high:r.high}):{})};}
 if(s.readyWork){const w=s.readyWork,r=readyResult(w,!!s.isolated);return {stage:w.removed?'removed':'assembled',target:w.removed,mode:w.mode,connected:!w.unplugged,status:r.ready?'ready':'not-ready',command:r.requested};}
 if(s.driveWork){const w=s.driveWork,r=driveResult(w,!!s.isolated,s.variant);return {stage:w.removed?'removed':'assembled',target:w.removed,mode:w.mode,connected:!w.unplugged,status:r.phase,command:r.requested};}
 if(s.fanWork){const w=s.fanWork,r=fanResult(w,!!s.isolated);return {stage:w.removed?'removed':'assembled',target:w.removed,mode:w.mode,connected:!w.unplugged,status:r.phase,command:r.active};}
 if(s.idleWork){const w=s.idleWork,r=idleResult(w,!!s.isolated,s.variant);return {stage:w.removed?'removed':'assembled',target:w.removed,mode:w.mode,connected:!w.unplugged,status:r.phase,command:r.requested};}
 if(s.vvtWork){const w=s.vvtWork,r=vvtResult(w,!!s.isolated,s.variant);return {stage:w.removed?'removed':'assembled',target:w.removed,mode:w.mode,connected:!w.unplugged,status:r.active?'running':'stopped',command:r.requested,...(r.channels.length===1?{phase:r.phase}:r.active?{channels:Object.fromEntries(r.channels.map(c=>[c.id,{target:c.target,actual:c.actual}]))}:{}),value:r.torque};}
 if(s.ckpWork){const w=s.ckpWork;return {stage:w.removed?'removed':'assembled',target:w.removed,status:ckpStatus(s),...(ckpHasMonitor(s.variant)?{monitor:ckpMonitor(s)}:{}),mode:w.lead,point:w[w.lead],meterHeld:w.held,...(w.held&&s.lights&&!s.isolated?{...(w.A?{channelA:ckpSignalPresent(w,w.A,true,s.variant)?'signal':'flat'}:{}),...(w.B?{channelB:ckpSignalPresent(w,w.B,true,s.variant)?'signal':'flat'}:{})}:{})};}
 if(s.mappedWork){const w=s.mappedWork;return {stage:w.removed?'removed':'assembled',target:w.removed,status:mappedStatus(w),mode:w.mode,meterHeld:w.meterHeld,...(w.scannerConnected?{temp:w.heat,value:mappedTarget(w),point:'engine',command:mappedRequest(w)}:{}),...(w.meterPoint?{observed:mappedReading(w),...(w.meterPoint==='circuit'?{relative:mappedCurrent(w)}:{})}:{})};}
 if(s.keWork)return {target:s.keWork.removed,stage:s.keWork.removed?'removed':'assembled',status:s.keWork.engine,temp:s.keWork.temperature,connected:s.keWork.connected,meterHeld:s.keWork.held,...(s.keWork.connected?{value:kePressure(s.keWork)}:{})};
 if(s.injectorWork)return {target:s.injectorWork.target,connected:s.injectorWork.connected,testerHeld:s.injectorWork.held,response:injectorPulse(s.injectorWork,s.variant),status:injectorResult(s),replacedCount:s.injectorWork.serviced.length};
 if(s.ignitionWork)return {stage:s.ignitionWork.stage,target:s.ignitionWork.target,workedCount:s.ignitionWork.serviced.length,disconnected:s.ignitionWork.capOpen,status:ignitionResult(s)};
 if(s.batteryWork)return {stage:s.batteryWork.detached?(s.batteryWork.charged?'charged':'detached'):'connected',disconnected:s.batteryWork.detached,firstProbe:s.batteryWork.red,point:s.batteryWork.black,lead:s.batteryWork.selected};
 if(s.contactWork)return {stage:s.contactWork.stage,method:s.contactWork.method,workedCount:s.contactWork.worked.length};
 return undefined;
}
function viewport():Data{
 // Coarse UI geometry only, never exact screen or device identity.
 return {widthBucket:Math.round(window.innerWidth/100)*100,heightBucket:Math.round(window.innerHeight/100)*100,visibility:document.hidden?'background':'foreground'};
}
const complaintCodes=new Set(Object.keys(sandboxData.complaints));
const sandboxViews=new Set(actionLogNames.sandboxViews);
function sandboxContext(s:SandboxState,attempt:number):Context{
 return {scope:'sandbox',attempt,complaint:sandboxComplaintCode(s),vehicleModel:sandboxModelUid(s),orderUid:null,phase:s.done?'done':'diagnose',tool:s.meterHeld,meterMode:s.meter.mode,red:s.meter.red,black:s.meter.black,wire:s.meter.wire,load:s.lights===true||s.chargeLoad===true,isolated:s.isolated};
}
function sandboxStage(s:SandboxState):Data{
 // The bag and vehicle controls, not inferred health or acceptance.
 return {regime:s.regime??'idle',...(s.beam?{beam:s.beam}:{}),command:s.command,chargeLoad:!!s.chargeLoad,meterHeld:s.meterHeld,feelerHeld:!!s.feelerHeld,tracerHeld:!!s.tracerHeld,strobeHeld:!!s.timing?.held,scopeHeld:!!s.rpmPath?.held,scopeA:s.rpmPath?.A??s.mpiCommands?.work.A??s.dfPath?.A??null,scopeB:s.rpmPath?.B??s.mpiCommands?.work.B??s.dfPath?.B??null,...(s.dfPath?.A||s.dfPath?.B?{scopeTarget:'df'}:s.mpiCommands?{scopeCylinder:s.mpiCommands.selected,scopeTarget:s.mpiCommands.work.A||s.mpiCommands.work.B?'injector':s.rpmPath?.A||s.rpmPath?.B?'rpm':null}:{}),injectorHeld:!!s.injector?.held,injectorConnected:!!s.injector?.connected,keHeld:!!s.ke?.held,keConnected:!!s.ke?.connected,recordCount:s.records.length,...(s.mapped?{mappedScannerHeld:s.mapped.scannerHeld,mappedScannerConnected:s.mapped.scannerConnected}: {})};
}
function stateContext(s:GameState):Context{
 return {orderUid:token(s.orderUid)||token(orderBySeed(s.seed)?.uid),phase:token(s.phase)||'unknown',tool:s.tool===true,meterMode:token(s.mode)||'off',red:token(s.red),black:token(s.black),wire:token(s.clampWire),load:s.lights===true,isolated:s.isolated===true};
}
const safeDetailKeys=new Set([...fields,'action','cursors','settings','captured','sourcePulses','missingPulses','mechanical','cylinder1','cylinder2','cylinder3','cylinder4','cursor1','cursor2','cursor3','cursor4','selectedHypothesis','phaseBefore','orderBefore','outcome','recorded','observed','tab','shown','status','spawn','zoneUid','target','loadStatus','origin','input','control','stage','firstProbe','selectedSection','sectionCount','recordCount','workedCount','transmitter','endsCount','disconnected','publicBefore','publicAfter','viewport','widthBucket','heightBucket','visibility','reason','popup','anchor','checklist','total','alternative','traceCount','relative','polarity','lamp','command','chargeLoad','meterHeld','feelerHeld','tracerHeld','strobeHeld','scopeHeld','scopeA','scopeB','scopeCylinder','scopeTarget','mappedScannerHeld','mappedScannerConnected','injectorHeld','injectorConnected','keHeld','keConnected','kePressureIndex','pressureDisplay','index','referenceBar','indicatedBar','warning','buzzer','meterDisplay','recorded','view','pose','x','y','z','yaw','pitch','targetDistance','panelOpen','delayMs','durationMs','previousTab','resourceStatus','asset']);
function safeDetail(value:unknown,depth=0):Data|undefined{
 if(!value||typeof value!=='object'||Array.isArray(value)||depth>3)return undefined;
 const result:Data={};for(const [key,v]of Object.entries(value)){
  if(!safeDetailKeys.has(key)&&!unitFields.has(key))continue;
  if(v&&typeof v==='object'){const nested=safeDetail(v,depth+1);if(nested)result[key]=nested;continue;}
  const safe=key==='unit'&&typeof v==='string'&&units.has(v)?v:primitive(v);if(safe!==undefined)result[key]=safe;
 }
 return result;
}
function readContext(value:unknown):Context|null{
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const x=value as Partial<Context>,phase=token(x.phase),mode=token(x.meterMode);
 if(!phase||!mode)return null;
 const validScope=x.scope==='sandbox'&&typeof x.complaint==='string'&&complaintCodes.has(x.complaint)&&Number.isSafeInteger(x.attempt)&&x.attempt!>0&&x.attempt!<=MAX_EVENTS;
 return {orderUid:validScope?null:token(x.orderUid),phase,tool:x.tool===true,meterMode:mode,red:token(x.red),black:token(x.black),wire:token(x.wire),load:x.load===true,isolated:x.isolated===true,...(validScope?{scope:'sandbox' as const,attempt:x.attempt,complaint:x.complaint,...(typeof x.vehicleModel==='string'&&Object.hasOwn(sandboxData.modelProfiles,x.vehicleModel)?{vehicleModel:x.vehicleModel}:{})}:{})};
}
const KINDS=Object.keys(actionLogNames.events) as Kind[];
const MODES:readonly Mode[]=['normal','practice','debug'];
function parseEvents(raw:string|null):Event[]{
 if(!raw||raw.length>MAX_BYTES)return [];
 try{
  const x=JSON.parse(raw);if(x.version!==VERSION||!Array.isArray(x.events))return [];
  const result:Event[]=[];
  for(const v of x.events.slice(-MAX_EVENTS)){
   if(!v||typeof v!=='object'||!KINDS.includes(v.kind)||!MODES.includes(v.mode)||!Number.isSafeInteger(v.seq)||v.seq<1||typeof v.at!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(v.at)||!token(v.session)||!token(v.name))continue;
   const ctx=readContext(v.context);if(!ctx)continue;
   result.push({session:v.session,seq:v.seq,at:v.at,mode:v.mode,kind:v.kind,name:v.name,buildAsset:token(v.buildAsset),context:ctx,detail:safeDetail(v.detail),feedback:publicText(v.feedback)});
  }
  return result;
 }catch{return [];}
}
function merge(a:Event[],b:Event[]):Event[]{
 const m=new Map<string,Event>();for(const e of [...a,...b])m.set(e.session+':'+e.seq,e);
 // Group each session by its monotonic sequence, then merge their timestamped
 // heads. Even if a device clock moves backwards, a session cannot reorder.
 const sessions=new Map<string,Event[]>();for(const e of m.values()){const group=sessions.get(e.session)||[];group.push(e);sessions.set(e.session,group);}
 const groups=[...sessions.values()].map(rows=>rows.sort((a,b)=>a.seq-b.seq));
 const indexes=groups.map(()=>0),ordered:Event[]=[];
 while(ordered.length<m.size){
  let best=-1;for(let i=0;i<groups.length;i++){const candidate=groups[i][indexes[i]];if(candidate&&(best<0||candidate.at<groups[best][indexes[best]].at))best=i;}
  if(best<0)break;ordered.push(groups[best][indexes[best]++]);
 }
 return ordered.slice(-MAX_EVENTS);
}
function bounded(events:Event[]):{events:Event[];raw:string}{
 let rows=events.slice(-MAX_EVENTS),raw=JSON.stringify({version:VERSION,events:rows});
 // Enforce a UTF-8 byte budget as well as a count. Drop oldest batches, not newest records.
 const encoder=new TextEncoder();
 while(rows.length&&encoder.encode(raw).byteLength>MAX_BYTES){rows=rows.slice(Math.max(1,Math.ceil(rows.length/12)));raw=JSON.stringify({version:VERSION,events:rows});}
 return {events:rows,raw};
}
function entryAsset():string|null{
 try{const script=document.querySelector<HTMLScriptElement>('script[type="module"][src]');return token(script?new URL(script.src,document.baseURI).pathname.split('/').at(-1):null);}catch{return null;}
}
export function createActionJournal(){
 const session=(()=>{try{return crypto.randomUUID();}catch{return 'session-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12);}})();
 let sequence=0,started=false,events:Event[]=[],storageError=false,lastViewport='',lastMissAt=-10000;
 let lastRaw:string|null|undefined,lastShared:Event[]=[];
 // Attempt numbers are local to the journal session. Internal identity is
 // used only to detect a change, never serialized or sent to the analyzer.
 let attemptCount=0;const attempts=new Map<Mode,{uid:string;attempt:number}>();
 const attemptFor=(mode:Mode,s:SandboxState)=>{let current=attempts.get(mode);if(!current||current.uid!==s.caseUid){current={uid:s.caseUid,attempt:++attemptCount};attempts.set(mode,current);}return current.attempt;};
 const asset=entryAsset();
 // The browser must still be read before every immediate durable append.
 // If the raw value is unchanged, reuse our already validated event array;
 // another tab's new value is parsed and merged on the next action.
 const shared=()=>{try{const raw=window.localStorage.getItem(ACTION_LOG_KEY);if(raw!==lastRaw){lastRaw=raw;lastShared=parseEvents(raw);}return lastShared;}catch{storageError=true;return [];}};
 const write=(ring:{events:Event[];raw:string})=>{try{window.localStorage.setItem(ACTION_LOG_KEY,ring.raw);lastRaw=ring.raw;lastShared=ring.events;}catch{storageError=true;}};
 const append=<K extends Kind>(mode:Mode,kind:K,name:Extract<keyof typeof actionLogNames.events[K],string>,s:GameState,detail?:Data,feedback?:string)=>{
  // Logging must never throw into a gameplay or save path.
  try{
   const n=token(name);if(!n)return;
   if((kind==='import'&&n==='applied')||(kind==='session'&&n==='fixture-loaded')||(kind==='action'&&n==='reset'&&detail?.outcome==='applied'))attempts.delete(mode);
   const inSandbox=!!s.sandbox&&((kind==='action'&&n==='sandboxWork')||(kind==='ui'&&(n==='sandbox-zone'||detail?.popup==='sandboxDrive'||detail?.tab==='sandboxDrive'))||(kind==='world'&&detail?.target==='sandboxVehicle'));
   const context=inSandbox?sandboxContext(s.sandbox!,attemptFor(mode,s.sandbox!)):stateContext(s);
   const event:Event={session,seq:++sequence,at:new Date().toISOString(),mode,kind,name:n,buildAsset:asset,context,detail:safeDetail(detail),feedback:publicText(feedback)};
   const existing=shared(),ring=bounded(existing===events?[...events,event]:merge(events,[...existing,event]));
   events=ring.events;write(ring);
  }catch{storageError=true;}
 };
 const start=(mode:Mode,s:GameState,loadStatus:string,spawn:string)=>{
  if(started)return;started=true;const view=viewport();lastViewport=JSON.stringify(view);append(mode,'session','page-load',s,{loadStatus,spawn,viewport:view});
 };
 const environment=(mode:Mode,s:GameState)=>{
  try{const view=viewport(),key=JSON.stringify(view);if(key!==lastViewport){lastViewport=key;append(mode,'ui','environment',s,{viewport:view});}}catch{/* no game impact */}
 };
 const miss=(mode:Mode,s:GameState,source:ActionOrigin,observation?:WorldObservation)=>{
  const now=performance.now();if(now-lastMissAt<750)return;lastMissAt=now;
  append(mode,'world','interaction-miss',s,{...actionSource(source),...observation,outcome:'not-applied',reason:'no-target'});
 };
 const action=(mode:Mode,a:Action,before:GameState,after:GameState,outcome:'applied'|'feedback-only'|'unchanged'|'not-applied',feedback?:string,observed?:{value:number;unit:string}|null,source?:ActionOrigin)=>{
  try{
   if(a.type==='sandboxWork'){
    const prev=before.sandbox,next=after.sandbox;
    if(next&&prev&&outcome!=='not-applied'){
     const changed=Object.keys(next).some(key=>key!=='message'&&next[key as keyof SandboxState]!==prev[key as keyof SandboxState]);
     outcome=changed?'applied':next.message!==prev.message?'feedback-only':'unchanged';
     if(a.action.type==='retry'&&changed)attempts.delete(mode);
    }
    const detail:Data={action:selected(a),outcome,...actionSource(source)};
    if(prev)detail.publicBefore=sandboxStage(prev);
    if(next){const stage=sandboxStage(next);if(JSON.stringify(stage)!==JSON.stringify(detail.publicBefore))detail.publicAfter=stage;}
    // Mirror the actual displayed meter value only on an explicit
    // probe/clamp/record action. No continuous hidden simulation snapshot.
    if(next?.meterHeld&&outcome==='applied'&&(a.action.type==='record'&&next.records!==prev?.records||a.action.type==='meter'&&['probe','clamp'].includes(a.action.action.type))){
     const fixture=sandboxSnapshot(next).fixture,reading=labRead(next.meter,fixture);
     if(reading){detail.observed={value:Number.parseFloat(labValueText(reading)),unit:reading.unit};}
     else if(labOpenCircuit(next.meter,fixture))detail.meterDisplay='OL';
     if(a.action.type==='record')detail.recorded=true;
    }
    if(next?.ke?.connected&&outcome==='applied'&&(a.action.type==='ke'&&['attach','warm','cool','soak'].includes(a.action.action.type))){detail.kePressureIndex=kePressure(sandboxKeView(next,sandboxSnapshot(next).engine));}
    if(next&&a.action.type==='oil'&&a.action.action.type==='pressureObserve'&&next.oil?.pressure?.observed){
     const sample=sandboxSnapshot(next).oilPressure;if(sample)detail.pressureDisplay=sample.kind==='gauge'?{referenceBar:Number(sample.referenceBar.toFixed(1)),indicatedBar:Number(sample.indicatedBar.toFixed(1))}:{index:sample.pressure,warning:sample.warning,buzzer:sample.buzzer};
    }
    append(mode,'action','sandboxWork',after,detail,feedback);return;
   }
   const detail:Data={action:selected(a),phaseBefore:before.phase,orderBefore:token(before.orderUid)||token(orderBySeed(before.seed)?.uid),outcome,...actionSource(source)};
   const prior=publicStage(before),next=publicStage(after);
   if(prior||next){
    // Preserve the pre-action context even for a refused or repeated operation.
    if(prior)detail.publicBefore=prior;
    if(next&&JSON.stringify(next)!==JSON.stringify(prior))detail.publicAfter=next;
   }
   if((a.type==='diagnose'||a.type==='finish')&&outcome!=='applied'){const checklist=publicChecklist(before);if(checklist)detail.checklist=checklist;}
   if(observed&&Number.isFinite(observed.value))detail.observed={value:observed.value,unit:observed.unit};
   // Scope settings are the player's selected controls. Accepted counts are
   // copied only from the newly persisted, public frozen frame, never from
   // the hidden fault or raw sample arrays. Refusals have no captured data.
   if(a.type==='recordSignal'&&a.kind==='scope'&&outcome==='applied'&&after.signal!==before.signal){
    const previous=new Set(before.signal||[]),record=(after.signal||[]).find(r=>r.kind==='scope'&&r.capture&&!previous.has(r));
    if(record?.capture)detail.captured={sourcePulses:record.capture.sourcePulses,missingPulses:record.capture.missingPulses};
   }
   if(a.type==='recordSignal'&&a.kind==='mechanical'&&a.mechanical){
    const selected:Data={profile:a.mechanical.profile};
    a.mechanical.cursors.forEach((cursor,i)=>{if(i<4)selected['cursor'+(i+1)]=cursor;});
    detail.mechanical=selected;
    if(outcome==='applied'&&after.signal!==before.signal){
     const previous=new Set(before.signal||[]),record=(after.signal||[]).find(row=>row.kind==='mechanical'&&row.mechanical&&!previous.has(row));
     if(record?.mechanical){const captured:Data={};record.mechanical.rows.forEach(row=>{captured['cylinder'+row.cylinder]=row.value;});detail.captured=captured;}
    }
   }
   // A new reducer action cannot silently vanish into the offline report's other bucket.
   const semanticName:keyof typeof actionLogNames.events.action=a.type;
   append(mode,'action',semanticName,after,detail,feedback);
  }catch{storageError=true;}
 };
 async function exportJson(){
  let sha:string|null=null,provenance='entry-asset-only';
  // GitHub Pages already publishes this same-origin metadata. No request is
  // sent from local/Docker builds and no journal contents are ever transmitted.
  if(location.hostname==='onoqaz.github.io'){
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),2000);
   try{const url=new URL('contact-build.json',document.baseURI);if(url.origin===location.origin){const response=await fetch(url,{cache:'no-store',signal:controller.signal});if(response.ok){const meta=await response.json();if(typeof meta.sha==='string'&&/^[a-f0-9]{40}$/.test(meta.sha)){sha=meta.sha;provenance='pages-manifest-at-export';}}}}catch{/* asset identity remains */}finally{clearTimeout(timer);}
  }
  const existing=shared(),ring=bounded(existing===events?events:merge(events,existing));events=ring.events;
  return JSON.stringify({schema:'contact.action-log',version:VERSION,exportedAt:new Date().toISOString(),build:{sha,asset,provenance},retention:{maxEvents:MAX_EVENTS,maxBytes:MAX_BYTES,storageError},events:ring.events});
 }
 const sandboxZone=(mode:Mode,s:GameState,view:string)=>{
  if(s.sandbox&&sandboxViews.has(view))append(mode,'ui','sandbox-zone',s,{origin:'popup',input:'unknown',view});
 };
 return {append,start,action,environment,miss,exportJson,sandboxZone};
}
