import {SANDBOX,sandboxInitial} from './sandboxVehicle';
import {compatInitial} from './compatCareer';
import {initialState,reduce,type GameState} from './model';
import type {PresentationPort} from './data/presentationPort';
import {DEBUG_VISUAL_PRESETS,isDebugVisualPreset,type DebugVisualPresetId,type DebugVisualSnapshot} from './debugVisual';

export type DebugPhase='intro'|'diagnose';
export type DebugOrder=Readonly<{uid:string;seed:number;caseId:string;customerUid:string;vehicleUid:string}>;
export type DebugText=Readonly<{uid:string;value:string}>;
export type DebugVehicle=Readonly<{uid:string;color:string}>;
export type DebugCompatibility=Readonly<{uid:string;index:number;name:string}>;
export type DebugNpc=Readonly<{uid:string;labelTextUids:readonly string[]}>;
/** Read-only catalog capability: authoring and normal saves never pass through this interface. */
export interface DebugCatalogPort{
 orders():readonly DebugOrder[];
 texts():readonly DebugText[];
 vehicles():readonly DebugVehicle[];
 npcs():readonly DebugNpc[];
 compatibility():readonly DebugCompatibility[];
}
export interface DebugSummary{uid:string;phase:GameState['phase'];xp:number;cash:number;ephemeral:true;activity?:'compatibility'|'sandbox';job?:string;sandboxIndex?:number;sandboxDone?:boolean}
interface DebugRuntimePort{
 replaceFixture(state:GameState):void;
 presentationChanged():void;
 summary():DebugSummary;
 selectVisualPreset(id:DebugVisualPresetId):void;
 visualSnapshot():DebugVisualSnapshot|null;
}
export interface ContactDebugApi{
 listOrders():DebugOrder[];
 listTexts(filter?:string):DebugText[];
 listVehicles():DebugVehicle[];
 listNpcs():DebugNpc[];
 listCompatibilityJobs():DebugCompatibility[];
 loadCompatibility(uid:string):DebugSummary;
 loadSandbox(index:number):DebugSummary;
 loadOrder(uid:string,phase?:DebugPhase,ownedLamp?:boolean):DebugSummary;
 setEntityText(uid:string,value:string):void;
 setVehicleColor(uid:string,color:string):void;
 setNpcName(uid:string,name:string):void;
 resetOverrides():void;
 status():DebugSummary;
 listVisualPresets():DebugVisualPresetId[];
 selectVisualPreset(id:string):void;
 visualSnapshot():DebugVisualSnapshot|null;
}
declare global {interface Window{contactDebug?:Readonly<ContactDebugApi>}}
export function debugEnabled(search:string):boolean {
 const values=new URLSearchParams(search).getAll('debug');
 return values.length===1&&values[0]==='1';
}
function plainValue(value:unknown):string{
 if(typeof value!=='string'||!value.trim()||value.length>500||/[\u0000-\u0008\u000b-\u001f\u007f]/u.test(value))throw new TypeError('Требуется непустой обычный текст до 500 символов.');
 return value;
}
function createFixture(order:DebugOrder,phase:DebugPhase,ownedLamp=false):GameState{
 if(typeof ownedLamp!=='boolean')throw new TypeError('Комплектация отладочного набора: true или false.');
 if(phase!=='intro'&&phase!=='diagnose')throw new RangeError('Доступные стартовые этапы: intro, diagnose. Ремонт и контроль требуют доказательства.');
 let state=reduce(initialState(order.seed),{type:'practiceSetup',seed:order.seed,ownedLamp,shopKnown:ownedLamp});
 if(phase==='diagnose')state=reduce(state,{type:'start',seed:order.seed});
 if(!state.practice||state.phase!==phase||state.xp!==0||state.cash!==0)throw new Error('Не создана изолированная тренировочная карточка.');
 return state;
}
/** New instance per opt-in App. Map closures are private; exposed methods cannot dispatch actions,
 * set progress/proof, access localStorage, or read/write arbitrary globals. */
export function createDebugSession(catalog:DebugCatalogPort){
 const textOverrides=new Map<string,string>(),colors=new Map<string,string>();
 let runtime:DebugRuntimePort|null=null;
 const port=()=>{if(!runtime)throw new Error('Отладочная сессия ещё не подключена.');return runtime;};
 const presentation:PresentationPort=Object.freeze({
  text:(uid:string,canonical:string)=>textOverrides.get(uid)??canonical,
  vehicleColor:(uid:string,canonical:string)=>colors.get(uid)??canonical
 });
 const setEntityText=(uid:string,value:string)=>{
  if(typeof uid!=='string'||!catalog.texts().some(t=>t.uid===uid))throw new RangeError('Неизвестный или пока недоступный в проекции текстовый UID. Используй listTexts().');
  const r=port(),v=plainValue(value);textOverrides.set(uid,v);r.presentationChanged();
 };
 const api:ContactDebugApi=Object.freeze({
  listOrders:()=>catalog.orders().map(x=>({...x})),
  listTexts:(filter='')=>{
   if(typeof filter!=='string'||filter.length>200)throw new TypeError('Фильтр — строка до 200 символов.');
   const q=filter.toLocaleLowerCase('ru-RU');
   return catalog.texts().filter(x=>x.uid.toLocaleLowerCase('ru-RU').includes(q)||x.value.toLocaleLowerCase('ru-RU').includes(q)).map(x=>({...x,value:textOverrides.get(x.uid)??x.value}));
  },
  listVehicles:()=>catalog.vehicles().map(x=>({...x,color:colors.get(x.uid)??x.color})),
  listNpcs:()=>catalog.npcs().map(x=>({uid:x.uid,labelTextUids:[...x.labelTextUids]})),
  listCompatibilityJobs:()=>catalog.compatibility().map(x=>({...x})),
  loadCompatibility:(uid:string)=>{
   const r=port(),job=typeof uid==='string'?catalog.compatibility().find(x=>x.uid===uid):undefined,order=catalog.orders().find(o=>o.seed===0);
   if(!job||!order)throw new RangeError('Неизвестная карточка совместимости. Используй listCompatibilityJobs().');
   // A legitimate starting specialist fixture, no earlier reports, XP or fabricated evidence.
   const state={...createFixture(order,'intro'),debugActivity:'compatibility' as const,compatCareer:compatInitial(job.index)};
   r.replaceFixture(state);return r.summary();
  },
  loadSandbox:(index:number)=>{
   const r=port(),order=catalog.orders().find(o=>o.seed===0);
   if(!order||!Number.isInteger(index)||index<0||index>=SANDBOX.cases.length)throw new RangeError('Номер случая полигона вне диапазона (с нуля).');
   r.replaceFixture({...createFixture(order,'diagnose'),debugActivity:'sandbox',sandbox:sandboxInitial(index)});return r.summary();
  },
  loadOrder:(uid:string,phase:DebugPhase='intro',ownedLamp=false)=>{
   const r=port(),order=typeof uid==='string'?catalog.orders().find(x=>x.uid===uid):undefined;
   if(!order)throw new RangeError('Неизвестный UID заказа. Используй listOrders().');
   const state=createFixture(order,phase,ownedLamp);
   r.replaceFixture(state);
   return r.summary();
  },
  setEntityText,
  setVehicleColor:(uid:string,color:string)=>{
   if(typeof uid!=='string'||!catalog.vehicles().some(v=>v.uid===uid))throw new RangeError('Неизвестный UID автомобиля. Используй listVehicles().');
   if(typeof color!=='string'||!/^#[0-9a-fA-F]{6}$/.test(color))throw new TypeError('Цвет только в формате #RRGGBB.');
   const r=port();colors.set(uid,color.toLowerCase());r.presentationChanged();
  },
  setNpcName:(uid:string,name:string)=>{
   const npc=typeof uid==='string'?catalog.npcs().find(x=>x.uid===uid):undefined;
   if(!npc)throw new RangeError('Неизвестный UID NPC. Используй listNpcs().');
   const r=port(),value=plainValue(name),allowed=new Set(catalog.texts().map(t=>t.uid));
   if(!npc.labelTextUids.length||npc.labelTextUids.some(key=>!allowed.has(key)))throw new Error('Подписи этого NPC пока недоступны для проекции.');
   for(const key of npc.labelTextUids)textOverrides.set(key,value);r.presentationChanged();
  },
  resetOverrides:()=>{const r=port();textOverrides.clear();colors.clear();r.presentationChanged();},
  status:()=>port().summary(),
  listVisualPresets:()=>Object.keys(DEBUG_VISUAL_PRESETS) as DebugVisualPresetId[],
  selectVisualPreset:(id:string)=>{if(!isDebugVisualPreset(id))throw new RangeError('Неизвестный визуальный ракурс. Используй listVisualPresets().');port().selectVisualPreset(id);},
  visualSnapshot:()=>port().visualSnapshot()
 });
 return Object.freeze({
  presentation,
  initialFixture(){const order=catalog.orders().find(o=>o.seed===0);if(!order)throw new Error('Нет вводного заказа.');return createFixture(order,'intro');},
  attach(target:Window,port:DebugRuntimePort){
   runtime=port;
   Object.defineProperty(target,'contactDebug',{value:api,configurable:true,enumerable:false,writable:false});
   return ()=>{if(target.contactDebug===api)delete target.contactDebug;if(runtime===port)runtime=null;};
  }
 });
}
