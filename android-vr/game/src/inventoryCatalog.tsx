import type {Action,GameState} from './model';
import {controlLampAvailable} from './model';
import {noMeter} from './instrument';
import {jumperAllowsHandheld,jumperAvailable,jumperAttached} from './diagnosticJumper';
import {HARNESS_TOOLS,HARNESS_TOOL_LABELS} from './harnessModel';
import {harnessWorldActive,harnessWorldState} from './harnessWorld';
import {CONNECTOR_TOOLS} from './DoorWork';
import type {ConnectorTool} from './doorWork';
import {KE_SERVICE} from './keWork';
import {sandboxMappedCooling,sandboxUsesMono,sandboxUsesMpi,sandboxUsesKe} from './data/sandboxCaseIdentity';
import type {SandboxView} from './SandboxVehicle';
import {text} from './data/texts';
import type {PresentationPort} from './data/presentationPort';

// Tool entity components: identity, icon, readable state, availability and
// the action capability. The UI and equip system consume the same descriptor.
export type ToolDescriptor={
 id:string;icon:string;label:string;held:(state:GameState)=>boolean;
 action:(held:boolean)=>Action;disabled?:boolean;accessible?:readonly [string,string];
 note?:string;noteId?:string;iconClass?:string;legacySelect?:boolean;
};
type ToolGroup={id:string;title?:string;items:ToolDescriptor[]};
const toolUid=(id:string)=>'tool.'+(({meter:'multimeter',lamp:'control-lamp','ckp-scope':'oscilloscope','mapped-scanner':'scanner'} as Record<string,string>)[id]??id);
type Context={sandbox:boolean;sandboxView:SandboxView;physicalMapped:boolean;physicalIgnition:boolean;physicalIgnitionUpgrade:boolean;physicalCkp:boolean;physicalKe:boolean;physicalInjector:boolean;physicalDoorHarness:boolean;presentation?:PresentationPort};
const active=(s:GameState)=>['diagnose','repair','retest'].includes(s.phase);
const meterName=(p?:PresentationPort)=>text('text.tool.multimeter.name',p);
export function toolGroups(s:GameState,c:Context):ToolGroup[]{
 if(c.sandbox&&s.sandbox){
  const core:ToolDescriptor[]=[
   {id:'meter',icon:'V⎓',label:meterName(c.presentation),held:q=>!!q.sandbox?.meterHeld,accessible:['Взять мультиметр','Убрать мультиметр'],action:h=>({type:'sandboxWork',action:{type:h?'returnMeter':'takeMeter'}})},
   {id:'feeler',icon:'▤',label:text('text.sandbox.valve.gaugeTitle'),held:q=>!!q.sandbox?.feelerHeld,action:h=>({type:'sandboxWork',action:{type:h?'returnFeeler':'takeFeeler'}})},
   {id:'tracer',icon:'≋',label:text('text.sandbox.intake.tracerName'),held:q=>!!q.sandbox?.tracerHeld,action:h=>({type:'sandboxWork',action:{type:h?'returnTracer':'takeTracer'}})},
   {id:'strobe',icon:'↯',label:text('text.sandbox.timing.tool'),held:q=>!!q.sandbox?.timing?.held,action:h=>({type:'sandboxWork',action:{type:'timing',action:{type:h?'return':'take'}}})},
  ];
  const rpmScope:ToolDescriptor={id:'ckp-scope',icon:'∿',label:'Осциллограф',held:q=>!!q.sandbox?.rpmPath?.held,accessible:['Взять осциллограф','Убрать осциллограф'],action:h=>({type:'sandboxWork',action:{type:'rpmPath',action:{type:h?'return':'take'}}})};
  if(sandboxUsesKe(s.sandbox)){
   const tools=core.filter(item=>item.id==='meter'||item.id==='tracer');
   tools.push(rpmScope);
   tools.push({id:'ke',icon:'◴',label:KE_SERVICE.tool,held:q=>!!q.sandbox?.ke?.held,accessible:['Взять манометр','Убрать манометр'],disabled:!!s.sandbox.ke?.connected,action:h=>({type:'sandboxWork',action:{type:'ke',action:{type:h?'return':'take'}}})});
   return [{id:'core',items:tools}];
  }
  if(sandboxUsesMono(s.sandbox)||sandboxUsesMpi(s.sandbox)){
   const monoTools=core.filter(item=>item.id==='meter'||item.id==='tracer');
   monoTools.push(rpmScope);
   monoTools.push({id:'injector',icon:'⊙',label:'Тестер форсунок',held:q=>!!q.sandbox?.injector?.held,accessible:['Взять тестер','Убрать тестер'],disabled:!!s.sandbox.injector?.connected,action:h=>({type:'sandboxWork',action:{type:'injector',action:{type:h?'return':'take'}}})});
   if(sandboxMappedCooling(s.sandbox))monoTools.push({id:'mapped-scanner',icon:'▣',label:'Сканер Simos',held:q=>!!q.sandbox?.mapped?.scannerHeld,disabled:!!s.sandbox.mapped?.scannerConnected,accessible:['Взять сканер','Убрать сканер'],action:h=>({type:'sandboxWork',action:{type:'mapped',action:{type:h?'return':'take',tool:'scanner'}}})});
   return [{id:'core',items:monoTools}];
  }
  const harness:ToolDescriptor[]=c.sandboxView==='harness'&&s.sandbox.harness?HARNESS_TOOLS.filter(t=>s.sandbox!.harness!.work.phase==='locate'?['receiver','tester','cutters'].includes(t):!['receiver','tester'].includes(t)).map<ToolDescriptor>(t=>({
   id:'harness-'+t,icon:'⌁',label:HARNESS_TOOL_LABELS[t],held:q=>!!q.sandbox?.harness?.held&&q.sandbox.harness.work.tool===t,
   action:h=>({type:'sandboxWork',action:h?{type:'returnHarnessTool'}:{type:'harness',action:{type:'tool',tool:t}}})
  })):[];
  return [{id:'core',items:core},{id:'harness',title:'Инструменты жгута',items:harness}].filter(group=>group.items.length);
 }
 const core:ToolDescriptor[]=[
  {id:'meter',icon:'V⎓',label:meterName(c.presentation),held:q=>c.physicalMapped?!!q.mappedWork?.meterHeld:q.tool,
   accessible:['Взять мультиметр','Убрать мультиметр'],disabled:c.physicalMapped?!!s.mappedWork?.meterPoint||s.phase==='done':!s.tool&&(noMeter(s.variant)||!jumperAllowsHandheld(s)||!!(s.lampMode&&(s.red||s.black))||!!s.injectorWork||c.physicalIgnition||c.physicalIgnitionUpgrade||!active(s)),
   action:h=>c.physicalMapped?{type:'mappedWork',action:{type:h?'return':'take',tool:'meter'}}:h?{type:'returnTool'}:{type:'takeTool'}},
  {id:'lamp',icon:'◉',iconClass:'lamp-icon',label:'Контрольная лампа 12 В',held:q=>!!q.lampMode,accessible:['Взять контрольную лампу','Убрать контрольку'],note:s.ownedLamp?'Куплена':'Не куплена',noteId:'lamp-owned',
   disabled:!s.lampMode&&(!controlLampAvailable(s)||!jumperAllowsHandheld(s)||!!(s.tool&&(s.red||s.black||s.clampWire))),action:h=>({type:h?'returnLamp':'takeLamp'})},
  {id:'jumper',icon:'⌁',label:'Защищённая перемычка',held:q=>!!q.jumper,accessible:['Взять перемычку','Убрать перемычку'],note:s.jumper?.first?(s.jumper.second?'Подключена к цепи':'1 зажим подключён'):undefined,
   disabled:s.jumper?jumperAttached(s)&&!s.isolated:!jumperAvailable(s)||s.tool||!!s.lampMode,action:h=>({type:h?'returnJumper':'takeJumper'})}
 ];
 const specialist:ToolDescriptor[]=[];
 if(c.physicalCkp&&s.ckpWork)specialist.push({id:'ckp-scope',icon:'∿',label:'Осциллограф',held:q=>!!q.ckpWork?.held,accessible:['Взять осциллограф','Убрать осциллограф'],disabled:s.phase==='done',action:h=>({type:'ckpWork',action:{type:h?'return':'take'}})});
 if(c.physicalMapped&&s.mappedWork)specialist.push({id:'mapped-scanner',icon:'▣',label:'Сканер Simos',held:q=>!!q.mappedWork?.scannerHeld,accessible:['Взять сканер','Убрать сканер'],disabled:s.mappedWork.scannerConnected||s.phase==='done',action:h=>({type:'mappedWork',action:{type:h?'return':'take',tool:'scanner'}})});
 if(c.physicalKe&&s.keWork)specialist.push({id:'ke',icon:'◴',label:KE_SERVICE.tool,held:q=>!!q.keWork?.held,accessible:['Взять манометр','Убрать манометр'],disabled:s.keWork.connected||s.phase==='done',action:h=>({type:'keWork',action:{type:h?'return':'take'}})});
 if(c.physicalInjector&&s.injectorWork)specialist.push({id:'injector',icon:'⊙',label:'Тестер форсунок',held:q=>!!q.injectorWork?.held,accessible:['Взять тестер','Убрать тестер'],note:s.injectorWork.connected?'Подключён':undefined,disabled:s.injectorWork.connected||s.phase==='done',action:h=>({type:'injectorWork',action:{type:h?'return':'take'}})});
 const harness:ToolDescriptor[]=harnessWorldActive(s)?HARNESS_TOOLS.filter(t=>t!=='inspect').map<ToolDescriptor>(t=>({
  id:'harness-'+t,icon:'⌁',label:HARNESS_TOOL_LABELS[t],held:q=>{const h=harnessWorldState(q);return h.held!==false&&h.tool===t;},action:h=>({type:'harness',action:h?{type:'returnTool'}:{type:'tool',tool:t}})
 })):[];
 const connector:ToolDescriptor[]=s.variant==='doorHarness'&&s.doorWork&&(c.physicalDoorHarness?active(s):s.phase==='repair'&&s.guess==='doorHarness')?(Object.entries(CONNECTOR_TOOLS) as [ConnectorTool,string][]).filter(([t])=>!c.physicalDoorHarness||t!=='inspect').map<ToolDescriptor>(([tool,label])=>({
  id:'connector-'+tool,icon:'⌁',label,held:q=>q.doorWork?.connector.held!==false&&q.doorWork?.connector.tool===tool,legacySelect:!c.physicalDoorHarness,
  action:h=>({type:'connector',action:c.physicalDoorHarness&&h?{type:'returnTool'}:{type:'tool',tool}})
 })):[];
 return [{id:'core',items:core},{id:'specialist',title:'Специальные приборы',items:specialist},{id:'harness',title:'Инструменты жгута',items:harness},{id:'connector',title:'Инструменты X2',items:connector}].filter(group=>group.items.length);
}
export function InventoryToolRows({groups,state,onEquip}:{groups:ToolGroup[];state:GameState;onEquip:(tool:ToolDescriptor)=>void}){
 return <>{groups.map(group=><section key={group.id} className={group.title?'inventory-group card':'inventory-group'}>{group.title&&<b>{group.title}</b>}{group.items.map(item=>{const held=item.held(state);return <div key={item.id} className="inventory-row" data-tool-uid={toolUid(item.id)}><span className={'item-icon '+(item.iconClass??'')}>{item.icon}</span><div><b>{item.label}</b>{item.note&&<small data-testid={item.noteId}>{item.note}</small>}<button data-testid={'bag-'+item.id} aria-label={item.accessible?.[held?1:0]} aria-pressed={held} disabled={item.disabled} onClick={()=>onEquip(item)}>{held?'Убрать':'Взять'}</button></div></div>;})}</section>)}</>;
}
