import SandboxVehicle,{type SandboxView} from './SandboxVehicle';
import {MIXTURE_SERVICE,useSmokeSession,isSmokeWorldId,smokeWorldAction,smokeLogTarget,smokePlume} from './smokeWorld';
import {tracerCanRecord} from './tracerPuzzle';
import {harnessWorldAction,harnessWorldState,isHarnessWorldId,playHarnessObservation,harnessWorldActive,harnessServiceAvailable} from './harnessWorld';
import {COMPAT_JOBS} from './compatCareer';
import {ShortWorkPanel} from './ShortWorkPanel';
import {shortReady,shortText} from './shortModel';
import {hintGoal} from './hintLadder';
import {recommendMentorModule} from './mentorStudy';
import {STORY,STORY_ENDINGS} from './storyModel';
import {storyScene,storyNotebook} from './storyScenes';
import {text,type TextUid} from './data/texts';
import {createDebugSession,debugEnabled} from './debugSession';
import type {DebugVisualRenderPort} from './debugVisual';
import {debugCatalog} from './data/debugCatalog';
import {requireOrder} from './data/orderCatalog';
import TimingOrder,{TimingService,TimingReferencePost} from './TimingOrder';
import {scannerLinked} from './scannerModel';
import {trimFixture} from './engineEvidenceModel';
import TrimOrder,{TrimSummary} from './TrimOrder';
import {isTiming,timingRecordText,trimRecordText} from './engineEvidenceModel';
import {connectorArchive,CONNECTOR_TOOLS} from './DoorWork';
import HarnessRepair,{HarnessSummary} from './HarnessRepair';
import ContactInspection from './ContactInspection';
import {RelayUpgradeService} from './RelayUpgradeService';
import {RELAY_UPGRADE} from './relayUpgrade';
import {CkpService} from './CkpService';
import {ckpProfile,isNissanCkp,isEgsSignalCase,ckpMonitor,ckpHasMonitor,ckpPublicMonitor,ckpStatus,ckpPublicStatus} from './ckpWork';
import {MappedCoolingService} from './MappedCoolingService';
import {MAPPED,mappedStatus,mappedStatusText,mappedReading} from './mappedCooling';
import {KeService} from './KeService';
import {KE_SERVICE,kePressure,keResultText} from './keWork';
import {InjectorService} from './InjectorService';
import {injectorProfile,isCentralInjector,injectorResult,injectorResultText} from './injectorWork';
import {GeneratorUpgradeService} from './GeneratorUpgradeService';
import {GENERATOR_UPGRADE,generatorUpgradeResult} from './generatorUpgrade';
import {IgnitionUpgradeService} from './IgnitionUpgradeService';
import {IGNITION_UPGRADE,ignitionUpgradeResult} from './ignitionUpgrade';
import {IgnitionService} from './IgnitionService';
import {IGNITION_SERVICE,ELECTRONIC_IGNITION,isElectronicIgnition,ignitionResult,ignitionResultText,ignitionPairs} from './ignitionWork';
import type {ConnectorTool} from './doorWork';
import {contactProfile,isContactFault} from './contactInspection';
import {GroundService} from './GroundService';
import {FuseService} from './FuseService';
import {SLEEP_SERVICE,SIGNAL_SERVICE,MECHANICAL_SERVICE,TIMING_SERVICE,TIMING_REFERENCE_SERVICE} from './sleepWorld';
import {SENSOR_SERVICE} from './sensorWorld';
import {sensorFixture} from './sensorModel';
import {ntcWorldActive} from './ntcWorld';
import GdiService from './GdiService';
import {GDI,DPF,isDpfCase,gdiResult} from './gdiWork';
import DriveService from './DriveService';
import {DRIVE,driveResult} from './driveWork';
import FanService from './FanService';
import {FAN,fanResult} from './fanWork';
import IdleService from './IdleService';
import {IDLE,idleResult} from './idleWork';
import VvtService from './VvtService';
import {VVT,vvtResult} from './vvtWork';
import {physicalHarnessWorkflow,physicalRelayWorkflow,physicalFuseWorkflow,physicalGroundWorkflow,physicalIgnitionWorkflow,physicalInjectorWorkflow,physicalKeWorkflow,physicalCkpWorkflow,physicalGdiWorkflow,physicalDriveWorkflow,physicalFanWorkflow,physicalIdleWorkflow,physicalVvtWorkflow,physicalMappedWorkflow,physicalRelayUpgradeWorkflow,physicalIgnitionUpgradeWorkflow,physicalGeneratorUpgradeWorkflow,physicalChargeWorkflow,physicalTimingWorkflow,physicalSignalWorkflow,physicalMixtureWorkflow,physicalSleepWorkflow,physicalSensorWorkflow,physicalNtcWorkflow,physicalBodyWorkflow,physicalDoorHarnessWorkflow,physicalStarterWorkflow,freePhysicalWorkflow,headlampLoadControl} from './orderWorkflow';
import {RELAY_SERVICE,relayServiceAvailable,type RelayTarget} from './relayWork';
import {RelayService,RelayOrderControls} from './RelayService';
import {HARNESS_TOOLS,HARNESS_TOOL_LABELS,isHarnessFault,harnessReady,sectionLabel,sectionResultLabel,toneLabel} from './harnessModel';
import {OrderEvidence,OrderFeedback,MentorGuidance} from './OrderEvidence';
import {careerMessage} from './careerCopy';
import MeterPanel from './MeterPanel';
import {WIRES,noMeter,type ClampWire} from './instrument';
import {purchaseInitial,type PurchaseSource} from './purchaseCareer';
import {purchaseUnlocked} from './model';
import {customerFor} from './orders';
import VehiclePassport from './VehiclePassport';
import {DONOR_IDS,donorEligible,donorRecord,type DonorId} from './donorYard';
import {compatUnlocked} from './model';
import NtcOrder,{NtcWork} from './NtcOrder';
import {isNtc,ntcRecordText,ntcConnectorProblem,ntcFixture,ntcScanProblem} from './ntcModel';
import SensorOrder,{sensorRecordText,SensorService} from './SensorOrder';
import {lazy,useEffect,useRef,useState} from 'react';
import DeferredPanel from './DeferredPanel';
import {createActionJournal,actionSource,type ActionInput,type ActionOrigin,type WorldObservation} from './actionJournal';
import {browserCampaign,browserGuardedWrite,sameSnapshot,supportsWriterLock,WRITER_LOCK,PRIMARY_SAVE,BACKUP_SAVE,type LoadResult} from './saveCampaign';
import {worldLine,type WorldInteract} from './world';
import OrientationPanel from './OrientationPanel';
import PortableLamp from './PortableLamp';
import {portableInitial,portableReduce,portableVoltage,type PortableAction} from './portableLampModel';
import Bench from './Bench';
import ProtectionBench from './ProtectionBench';
import CafeQuest from './CafeQuest';
import OrderDiagram from './OrderDiagram';
import MixtureOrder,{recordText} from './MixtureOrder';
import SignalOrder,{signalRecordText,SignalService,MechanicalPost} from './SignalOrder';
import SleepOrder,{sleepRecordText,SleepService} from './SleepOrder';
import {sleepFixture} from './sleepModel';
import {vehicleCommands} from './vehicleCommands';
import type actionLogNames from './data/actionLogNames.json';
import ChargeOrder,{ChargeSummary,chargeRecordText} from './ChargeOrder';
import {chargeStatus,CHARGE_STATUS_TEXT} from './chargeWork';
import {CHARGE_SERVICE,FUSE_SERVICE,GROUND_SERVICE,starterContactService} from './data/vehicleProfiles';
import BodyOrder,{BodySummary,bodyRecordText} from './BodyOrder';
import {bodyFixture} from './bodyModel';
import Progress from './Progress';
import TerminalReference from './TerminalReference';
import {careerOverview} from './progressModel';
import type {SceneSpawnId} from './sceneSpawn';
import Workshop,{type InteractId} from './Workshop';
import {jumperAvailable,jumperAttached,jumperAllowsHandheld} from './diagnosticJumper';
import {initialState,reduce,controlLampAvailable,loadSave,availableOrders,completedSeeds,storyProgress,type GameState,POINTS,voltage,lampVoltage,headlampPowered,complaint,isStarterCase,isRelayCase,isMixtureCase,isSignalCase,isSleepCase,isChargeCase,isBodyCase,isSensorCase,starterVoltage,FAULTS,LAMP_PRICE,NPC_IDS,type NpcId,type Point,type Action} from './model';
const PurchasePanel=lazy(()=>import('./PurchasePanel'));
const DonorYard=lazy(()=>import('./DonorYard'));
const CompatCareerPanel=lazy(()=>import('./CompatCareerPanel'));
const AdvancedLab=lazy(()=>import('./AdvancedLab'));
const TuningCareer=lazy(()=>import('./TuningCareer'));
const CoursePanel=lazy(()=>import('./CoursePanel'));
const VillageExchange=lazy(()=>import('./VillageExchange'));
const CourseLabs=lazy(()=>import('./CourseLabs'));
import {isWorldDetail,panelTitle,panelHeading,panelParent,panelGroups,type PanelTab,type WorldDetail} from './panelCatalog';
const actionJournal=createActionJournal();
// Do not copy an imported/stale message back into diagnostics. Only new
// public reducer feedback is exported; numerical observations are separate.
function actionFeedback(a:Action,before:GameState,next:GameState){
 // Only the specialist channel actually acted upon is relevant. Its public
 // panel feedback takes precedence, even when main feedback happens to match.
 const channel=a.type==='compatCareer'?'compatCareer':a.type==='purchaseCareer'?'purchaseCareer':a.type==='tuningCareer'?'tuningCareer':a.type==='cafeQuest'?'cafeQuest':null;
 const current=channel?next[channel]?.message:undefined,previous=channel?before[channel]?.message:undefined;
 if(current&&current!==previous)return careerMessage(current);
 // A fresh main message can be a gate/refusal before the specialist runs.
 // Never copy a stale specialist message recovered from an imported save.
 // These explicit reducer branches always create their own canonical reply;
 // other unchanged messages may originate in a loaded save and stay omitted.
 const feedbackOnly=(a.type==='harness'||a.type==='ntcUnplug'||a.type==='ntcRecord')&&next!==before&&!Object.keys(next).some(k=>k!=='message'&&next[k as keyof GameState]!==before[k as keyof GameState]);
 return (next.message!==before.message||feedbackOnly)&&next.message!==current?careerMessage(next.message):undefined;
}
function actionObservation(a:Action,before:GameState,next:GameState):{value:number;unit:string}|undefined{
 if(a.type==='testLamp'&&next.lastLamp!==before.lastLamp&&next.lastLamp)return {value:next.lastLamp.voltage,unit:'В'};
 if(a.type!=='measure')return undefined;
 // Reducer makes a fresh entry on every valid recording, including a
 // replacement of a same-value duplicate; rejection keeps both arrays intact.
 if(next.instrumentReadings!==before.instrumentReadings){
  const previous=new Set(before.instrumentReadings||[]),instrument=(next.instrumentReadings||[]).find(row=>!previous.has(row));
  if(instrument)return {value:instrument.value,unit:instrument.unit};
 }
 if(next.readings===before.readings)return undefined;
 const previous=new Set(before.readings),classic=next.readings.find(row=>!previous.has(row));
 return classic?{value:classic.value,unit:'В'}:undefined;
}
const phaseText={intro:'Знакомство',diagnose:'Заказ в работе',repair:'Заказ в работе',retest:'Заказ в работе',done:'Заказ выдан'};
export default function App(){
 const [debugSession]=useState(()=>debugEnabled(window.location.search)?createDebugSession(debugCatalog):null);
 const debugMode=!!debugSession,presentation=debugSession?.presentation;
 const [debugRevision,setDebugRevision]=useState(0);
 const debugVisualRef=useRef<DebugVisualRenderPort|null>(null);
 const debugStatus='DEBUG · временная сессия, боевой прогресс не читается и не сохраняется.';
 const [boot]=useState<LoadResult>(()=>debugSession?{state:debugSession.initialFixture(),status:'new',blocked:false}:browserCampaign());
 const [campaign,setCampaign]=useState(boot.state);
 const [spawn,setSpawnState]=useState<SceneSpawnId>(()=>!debugMode&&boot.status==='new'?'arrival':'workshop');
 const campaignRef=useRef(boot.state),snapshotRef=useRef(boot.snapshot),unsavedRef=useRef(false);
 const sourceRef=useRef<ActionOrigin|null>(null);
 const withSource=(source:ActionOrigin,operation:()=>void)=>{const previous=sourceRef.current;sourceRef.current=source;try{operation();}finally{sourceRef.current=previous;}};
 const spawnRef=useRef(spawn);
 const setSpawn=(next:SceneSpawnId)=>{if(spawnRef.current!==next){spawnRef.current=next;actionJournal.append(debugMode?'debug':'normal','scene','spawn',campaignRef.current,{spawn:next});}setSpawnState(next);};
 useEffect(()=>{actionJournal.start(debugMode?'debug':'normal',campaignRef.current,boot.status,spawnRef.current);},[]);
 const blocked=useRef(boot.blocked);
 const initialMode=debugMode?'guarded':supportsWriterLock()?'waiting':'guarded';
 const [writerMode,setWriterMode]=useState<'waiting'|'owner'|'guarded'>(initialMode);
 const writerRef=useRef<'waiting'|'owner'|'guarded'>(initialMode);
 const lockRelease=useRef<(()=>void)|null>(null),lockPending=useRef(false),lockGeneration=useRef(0);
 const [conflictCopy,setConflictCopy]=useState<GameState|null>(null);
 const loadedText=(r:LoadResult)=>r.status==='invalid'?'Старое сохранение не читается. Не перезаписываю.':r.status==='unavailable'?'Хранилище недоступно. Скачай резервный файл.':r.status==='recovered'?'Восстановлено из резервной копии.':r.status==='loaded'?'Сохранение загружено.':'Новая карьера: сохранение после первого действия.';
 const [saveStatus,setSaveStatusState]=useState(debugMode?debugStatus:loadedText(boot));
 const lastSaveStatus=useRef(saveStatus);
 const setSaveStatus=(status:string)=>{setSaveStatusState(status);if(lastSaveStatus.current!==status){lastSaveStatus.current=status;actionJournal.append(debugMode?'debug':'normal','save','status',campaignRef.current,undefined,status);}};
 const [nextChoice,setNextChoice]=useState<number|null>(null);
 const applyLocal=(state:GameState)=>{campaignRef.current=state;setCampaign(state);};
 const applyLoaded=(r:LoadResult)=>{
  snapshotRef.current=r.snapshot;blocked.current=r.blocked;unsavedRef.current=false;applyLocal(r.state);
 };
 const changeWriter=(value:'waiting'|'owner'|'guarded')=>{writerRef.current=value;setWriterMode(value);};
 const acquireWriter=()=>{
  if(debugMode||!supportsWriterLock()||lockPending.current||writerRef.current==='owner')return;
  lockPending.current=true;const generation=lockGeneration.current;
  void navigator.locks.request(WRITER_LOCK,{ifAvailable:true},lock=>{
   if(generation!==lockGeneration.current)return;
   lockPending.current=false;
   if(!lock){changeWriter('waiting');setSaveStatus('Другая вкладка активна. Здесь только чтение; закрой её и нажми «Активировать вкладку».');return;}
   const current=browserCampaign();
   if(!sameSnapshot(snapshotRef.current,current.snapshot)){
    if(unsavedRef.current)setConflictCopy(campaignRef.current);
    applyLoaded(current);setNextChoice(null);setTab('order');
   }
   changeWriter('owner');setSaveStatus(loadedText(current));
   return new Promise<void>(resolve=>{lockRelease.current=resolve;});
  }).catch(()=>{
   if(generation!==lockGeneration.current)return;
   lockPending.current=false;changeWriter('guarded');setSaveStatus('Блокировка вкладок недоступна. Проверяю обе копии перед записью; лучше играть в одной вкладке.');
  });
 };
 useEffect(()=>{
  if(debugMode)return;
  if(supportsWriterLock())acquireWriter();
  const onStorage=(event:StorageEvent)=>{
   if(event.key!==PRIMARY_SAVE&&event.key!==BACKUP_SAVE&&event.key!==null)return;
   if(writerRef.current==='waiting')setSaveStatus('Прогресс изменился в активной вкладке. Здесь только чтение; закрой её и активируй эту.');
   else setSaveStatus('Данные изменились в другой вкладке; следующее действие проверит актуальность.');
  };
  window.addEventListener('storage',onStorage);
  return ()=>{window.removeEventListener('storage',onStorage);lockGeneration.current++;lockPending.current=false;lockRelease.current?.();lockRelease.current=null;writerRef.current=supportsWriterLock()?'waiting':'guarded';};
 },[]);
 const persist=(next:GameState,replace=false)=>{
  if(debugMode){applyLocal({...next,practice:true,xp:0,cash:0});setSaveStatus(debugStatus);return true;}
  if(writerRef.current==='waiting'){setSaveStatus('Другая вкладка активна. Действие не выполнено; прогресс защищён. Закрой её и активируй эту.');return false;}
  const state={...next,saveRevision:Math.max(campaignRef.current.saveRevision??0,next.saveRevision??0)+1};
  if(blocked.current&&!replace){applyLocal(state);unsavedRef.current=true;setSaveStatus('Старое сохранение не читается. Не перезаписываю; скачай копию или восстанови прогресс.');return true;}
  const result=browserGuardedWrite(snapshotRef.current,state,replace,blocked.current);
  if(result.status==='conflict'){
   if(unsavedRef.current)setConflictCopy(campaignRef.current);
   if(result.current.status==='loaded'||result.current.status==='recovered'){
    applyLoaded(result.current);setSaveStatus('Прогресс обновлён из другой вкладки. Старое действие не выполнено; повтори его при необходимости.');
   }else {
    setConflictCopy(campaignRef.current);snapshotRef.current=result.current.snapshot;blocked.current=true;setSaveStatus('Копии изменились или удалены в другой вкладке. Не перезаписываю. Скачай текущие данные и явно восстанови сохранение.');
   }
   setNextChoice(null);setTab('order');return false;
  }
  if(result.status==='blocked'){
   blocked.current=true;snapshotRef.current=result.current.snapshot;setSaveStatus('Существующее сохранение не читается. Не перезаписываю.');return false;
  }
  applyLocal(state);
  if(replace&&(result.status==='saved'||result.status==='partial'))blocked.current=false;
  unsavedRef.current=result.status==='failed';
  if(result.current.snapshot)snapshotRef.current=result.current.snapshot;
  setSaveStatus(result.status==='saved'?'Сохранено · основная и резервная копии':result.status==='partial'?'Сохранено только в одной копии. Скачай резервный файл.':'Не сохранено! Скачай резервный файл до закрытия вкладки.');
  return true;
 };
 const campaignDispatch=(a:Action)=>{
  const before=campaignRef.current,mode=debugMode?'debug':'normal';
  if(debugMode&&(a.type==='reset'||a.type==='recoverIntro'||a.type==='nextOrder')){const info='DEBUG: выбирай стартовый заказ через contactDebug.loadOrder(uid).';setSaveStatus(info);actionJournal.action(mode,a,before,before,'not-applied',info,undefined,sourceRef.current??undefined);return;}
  if(writerRef.current==='waiting'){const info='Другая вкладка активна. Действие не выполнено; здесь только чтение.';setSaveStatus(info);actionJournal.action(mode,a,before,before,'not-applied',info,undefined,sourceRef.current??undefined);return;}
  const next=reduce(before,a);
  if(next===before){actionJournal.action(mode,a,before,before,'unchanged',undefined,undefined,sourceRef.current??undefined);return;}
  const applied=persist(next,a.type==='reset'||a.type==='recoverIntro');
  actionJournal.action(mode,a,before,campaignRef.current,applied?(Object.keys(next).some(k=>k!=='message'&&next[k as keyof GameState]!==before[k as keyof GameState])?'applied':'feedback-only'):'not-applied',applied?(actionFeedback(a,before,next)):lastSaveStatus.current,applied?actionObservation(a,before,next):undefined,sourceRef.current??undefined);
 };
 const download=(raw:string,name:string)=>{
  const href=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
  const link=document.createElement('a');link.href=href;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(href),1000);
 };
 const exportSave=()=>{if(debugMode)return;actionJournal.append('normal','export','campaign-export',campaignRef.current);const current=browserCampaign();const state=!unsavedRef.current&&(current.status==='loaded'||current.status==='recovered')?current.state:campaignRef.current;download(JSON.stringify(state,null,2),'contact-progress.json');};
 const exportOld=()=>{if(debugMode)return;try{download(JSON.stringify({primary:localStorage.getItem(PRIMARY_SAVE),backup:localStorage.getItem(BACKUP_SAVE)},null,2),'contact-unreadable-save.json');}catch{setSaveStatus('Старое хранилище недоступно.');}};
 const importSave=async(file:File)=>{
  const mode=debugMode?'debug':'normal',report=(name:keyof typeof actionLogNames.events.import)=>actionJournal.append(mode,'import',name,campaignRef.current);
  report('requested');
  if(debugMode){setSaveStatus(debugStatus);report('blocked');return;}
  if(writerRef.current==='waiting'){setSaveStatus('Импорт доступен только в активной вкладке.');report('blocked');return;}
  try{if(file.size>5_000_000)throw Error('size');const state=loadSave(await file.text());if(!state||state.practice)throw Error('invalid');
   if(!window.confirm('Заменить текущую смену этим сохранением?')){report('cancelled');return;}
   if(persist(state,true)){setPractice(false);setTab('order');setDialog('');report('applied');}else report('not-applied');
  }catch{setSaveStatus('Файл не является читаемым сохранением «Контакт». Текущая смена не изменена.');report('invalid');}
 };

 const [training,setTraining]=useState(()=>initialState());
 const trainingRef=useRef(training);
 const trainingDispatch=(a:Action)=>{const before=trainingRef.current,next=reduce(before,a);trainingRef.current=next;setTraining(next);actionJournal.action('practice',a,before,next,next===before?'unchanged':Object.keys(next).some(k=>k!=='message'&&next[k as keyof GameState]!==before[k as keyof GameState])?'applied':'feedback-only',actionFeedback(a,before,next),actionObservation(a,before,next),sourceRef.current??undefined);};
 const [practice,setPractice]=useState(false);
 const s=practice?training:campaign,dispatch=practice?trainingDispatch:campaignDispatch;
 const logMode=debugMode?'debug':practice?'practice':'normal';
 const logState=()=>practice?trainingRef.current:campaignRef.current;
 useEffect(()=>{
  let timer:ReturnType<typeof setTimeout>|undefined;
  const record=()=>actionJournal.environment(logMode,logState());
  const resize=()=>{if(timer!==undefined)clearTimeout(timer);timer=setTimeout(record,350);};
  window.addEventListener('resize',resize);document.addEventListener('visibilitychange',record);
  return()=>{if(timer!==undefined)clearTimeout(timer);window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',record);};
 },[logMode]);
 const exportActionLog=async()=>{actionJournal.append(logMode,'export','action-log',logState());try{download(await actionJournal.exportJson(),'contact-actions.json');}catch{/* local log failure must not affect game */}};
 const career=careerOverview(campaign),story=storyProgress(campaign),storyEnabled=!debugMode&&!practice;
 const arriving=spawn==='arrival'&&storyEnabled&&s.phase==='intro'&&story.stage==='arrival';
 const firstOrder=!debugMode&&!practice&&s.phase==='intro'&&s.seed===0&&!completedSeeds(campaign).length;
 const available=availableOrders(campaign),chosen=nextChoice!==null&&available.includes(nextChoice)?nextChoice:available[0];
 const [relayTarget,setRelayTarget]=useState<RelayTarget>('K1');
 const [relayResume,setRelayResume]=useState<{seed:number;target:RelayTarget}|null>(null);
 const [tab,setTabState]=useState<PanelTab>('order');
 const [sandboxView,setSandboxView]=useState<SandboxView>('overview');
 const [sandboxMeterDock,setSandboxMeterDock]=useState<HTMLDivElement|null>(null);
 const panelRequestedAt=useRef(performance.now());
 const tabRef=useRef(tab),setTab=(next:PanelTab)=>{if(tabRef.current!==next){panelRequestedAt.current=performance.now();const previousTab=tabRef.current;tabRef.current=next;actionJournal.append(logMode,'ui','tab',logState(),{tab:next,previousTab});}setTabState(next);};
 const reportPanel=(name:'panel-ready'|'panel-error'|'panel-wait',reason?:'chunk-load'|'render-error'|'timeout')=>actionJournal.append(logMode,'ui',name,logState(),{tab:tabRef.current,delayMs:Math.round(performance.now()-panelRequestedAt.current),...(reason?{reason}:{})});
 const reloadPanel=()=>{if(unsavedRef.current){exportSave();return;}window.location.reload();};
 const [panelOpen,setPanelOpen]=useState(false);
 const [portableFixture,setPortableFixture]=useState(portableInitial),portableRef=useRef(portableFixture);
 const [narrow,setNarrow]=useState(()=>window.matchMedia('(max-width:820px)').matches);
 const mobileDrawer=panelOpen&&narrow;
 const schemeDrawer=panelOpen&&tab==='scheme',contactDrawer=panelOpen&&tab==='contact',ntcDrawer=panelOpen&&tab==='ntc',sensorDrawer=panelOpen&&tab==='sensorService',sleepDrawer=panelOpen&&tab==='sleepService',mixtureDrawer=panelOpen&&tab==='mixtureService',signalDrawer=panelOpen&&tab==='signalService',mechanicalDrawer=panelOpen&&tab==='mechanicalService',timingDrawer=panelOpen&&tab==='timingService',timingReferenceDrawer=panelOpen&&tab==='timingReferenceService',harnessDrawer=panelOpen&&tab==='harness',relayDrawer=panelOpen&&tab==='relayService',fuseDrawer=panelOpen&&tab==='fuseService',ignitionDrawer=panelOpen&&tab==='ignitionService',injectorDrawer=panelOpen&&tab==='injectorService',keDrawer=panelOpen&&tab==='keService',mappedDrawer=panelOpen&&tab==='mappedService',relayUpgradeDrawer=panelOpen&&tab==='relayUpgradeService',gdiDrawer=panelOpen&&tab==='gdiService',driveDrawer=panelOpen&&tab==='driveService',fanDrawer=panelOpen&&tab==='fanService',idleDrawer=panelOpen&&tab==='idleService',vvtDrawer=panelOpen&&tab==='vvtService',bodyDrawer=panelOpen&&tab==='body',chargeDrawer=panelOpen&&tab==='charge',portableDrawer=panelOpen&&tab==='portableLamp',exchangeDrawer=panelOpen&&tab==='villageExchange',cafeDrawer=panelOpen&&tab==='cafeAdapter',donorDrawer=panelOpen&&tab==='donors',compatDrawer=panelOpen&&tab==='compatBench',contextDrawer=panelOpen&&isWorldDetail(tab),modalDrawer=mobileDrawer||schemeDrawer||contextDrawer;
 const headerRef=useRef<HTMLElement>(null),worldRef=useRef<HTMLDivElement>(null),drawerRef=useRef<HTMLElement>(null),returnFocus=useRef<HTMLElement|null>(null);
 const bagReturn=useRef<PanelTab|null>(null);
 const mapReturnTab=useRef<Exclude<PanelTab,'orientation'>>('order'),mapReturnOpen=useRef(false);
 const schemeScroll=useRef(0),schemeFromWorld=useRef(false);
 const contextReturn=useRef<{tab:PanelTab;open:boolean}>({tab:'order',open:false});
 const contextAnchor=useRef<string>('unknown');
 const contextOrigin=useRef<'world'|'panel'>('world');
 const loggedPopup=useRef<{popup:PanelTab;anchor:string;at:number}|null>(null);
 useEffect(()=>{
  let lastAt=-10000;
  const report=(reason:string,durationMs?:number,resourceStatus?:number,asset?:string)=>{
   const now=performance.now();if(now-lastAt<1000)return;lastAt=now;
   actionJournal.append(logMode,'ui','runtime-observation',logState(),{reason,tab:tabRef.current,panelOpen,...(durationMs===undefined?{}:{durationMs}),...(resourceStatus===undefined?{}:{resourceStatus}),...(asset?{asset}:{})});
  };
  // Journal safe categories only, not exception strings, stack traces or URLs.
  const error=(event:Event)=>report(event.target instanceof HTMLScriptElement||event.target instanceof HTMLLinkElement?'resource-error':'runtime-error');
  const rejection=()=>report('promise-rejection');
  const preload=()=>report('chunk-load');
  const contextLost=()=>report('webgl-context-lost');
  window.addEventListener('error',error,true);window.addEventListener('unhandledrejection',rejection);window.addEventListener('vite:preloadError',preload);document.addEventListener('webglcontextlost',contextLost,true);
  let observer:PerformanceObserver|undefined,resources:PerformanceObserver|undefined;
  try{if(PerformanceObserver.supportedEntryTypes.includes('longtask')){observer=new PerformanceObserver(list=>{const longest=Math.max(0,...list.getEntries().map(e=>e.duration));if(longest>=500)report('long-task',Math.round(longest));});observer.observe({entryTypes:['longtask']});}}catch{/* optional browser capability */}
  try{if(PerformanceObserver.supportedEntryTypes.includes('resource')){
   resources=new PerformanceObserver(list=>{for(const entry of list.getEntries()){
    const status=(entry as PerformanceResourceTiming & {responseStatus?:number}).responseStatus;
    if(!status||status<400)continue;
    try{const u=new URL(entry.name);if(u.origin!==location.origin)continue;const asset=u.pathname.split('/').pop();report('resource-http-error',undefined,status,asset&&/^[A-Za-z0-9_.-]{1,100}$/.test(asset)?asset:undefined);}catch{/* no raw URL */}
   }});resources.observe({entryTypes:['resource']});
  }}catch{/* optional browser capability */}
  return ()=>{window.removeEventListener('error',error,true);window.removeEventListener('unhandledrejection',rejection);window.removeEventListener('vite:preloadError',preload);document.removeEventListener('webglcontextlost',contextLost,true);observer?.disconnect();resources?.disconnect();};
 },[logMode,panelOpen]);
 useEffect(()=>{
  const popup=panelOpen&&(isWorldDetail(tab)||tab==='scheme'||tab==='orientation')?tab:null;
  const previous=loggedPopup.current;
  if(previous?.popup===popup||(!previous&&!popup))return;
  if(previous)actionJournal.append(logMode,'ui','popup-close',logState(),{origin:'popup',popup:previous.popup,anchor:previous.anchor,durationMs:Math.round(performance.now()-previous.at)});
  const next=popup?{popup,anchor:popup==='scheme'?(schemeFromWorld.current?'scheme-open-world':'order-scheme-open'):popup==='orientation'?'orientation-map':contextAnchor.current}:null;
  loggedPopup.current=next?{...next,at:performance.now()}:null;
  if(next)actionJournal.append(logMode,'ui','popup-open',logState(),{origin:popup==='scheme'?(schemeFromWorld.current?'world':'panel'):popup==='orientation'?(mapReturnOpen.current?'panel':'world'):contextOrigin.current,...next});
 },[tab,panelOpen,logMode]);
 const schemeInspectionScroll=useRef(0),schemeInspectionFocus=useRef('scheme-inspect');
 // A depth-picked touch can mount a drawer beneath the finger before the
 // browser's compatibility click. An actual new drawer gesture must start
 // on that drawer; keyboard and assistive activation remain available.
 const openingWorldTouch=useRef(0);
 const openWorldDetail=(detail:WorldDetail,origin:'world'|'panel'='world',anchor?:InteractId)=>{
  openingWorldTouch.current=origin==='world'&&sourceRef.current?.control==='canvas-tap'?performance.now():0;
  contextAnchor.current=origin==='panel'?(anchor||'scheme-inspect'):sourceRef.current?.target??'unknown';contextOrigin.current=origin;
  if(origin==='panel')schemeInspectionScroll.current=drawerRef.current?.querySelector('.console')?.scrollTop||0;
  contextReturn.current={tab:isWorldDetail(tab)?'order':tab,open:panelOpen};
  if(document.pointerLockElement)document.exitPointerLock?.();
  setDialog('');openPanel(detail);
  requestAnimationFrame(()=>{const pane=drawerRef.current?.querySelector('.console');if(pane)pane.scrollTop=0;drawerRef.current?.querySelector<HTMLElement>('[data-testid="'+detail+'-caption"]')?.focus({preventScroll:true});});
 };
 const closeWorldDetail=()=>{
  if(tab==='relayService')setRelayResume(null);
  if(tab==='sandboxDrive')setSandboxView('overview');
  const back=contextReturn.current;setTab(back.tab);if(!back.open)closePanel();
  requestAnimationFrame(()=>{if(back.tab==='scheme'&&back.open){const pane=drawerRef.current?.querySelector('.console');if(pane)pane.scrollTop=schemeInspectionScroll.current;drawerRef.current?.querySelector<HTMLElement>('[data-testid="'+schemeInspectionFocus.current+'"]')?.focus({preventScroll:true});}else document.querySelector<HTMLCanvasElement>('[data-testid="workshop-canvas"]')?.focus({preventScroll:true});});
 };
 const openContact=()=>openWorldDetail('contact'),closeContact=closeWorldDetail;
 const openScheme=()=>{
  schemeFromWorld.current=!panelOpen;
  schemeScroll.current=drawerRef.current?.querySelector('.console')?.scrollTop||0;
  if(document.pointerLockElement)document.exitPointerLock?.();
  openPanel('scheme');
  requestAnimationFrame(()=>{const pane=drawerRef.current?.querySelector('.console');if(pane)pane.scrollTop=0;drawerRef.current?.querySelector<HTMLElement>('[data-testid="scheme-caption"]')?.focus({preventScroll:true});});
 };
 const closeScheme=()=>{
  const fromWorld=schemeFromWorld.current;schemeFromWorld.current=false;
  setTab('order');if(fromWorld){closePanel();return;}
  requestAnimationFrame(()=>{const pane=drawerRef.current?.querySelector('.console');if(pane)pane.scrollTop=schemeScroll.current;drawerRef.current?.querySelector<HTMLElement>('[data-testid="order-scheme-open"]')?.focus({preventScroll:true});});
 };
 const openPanel=(next?:PanelTab)=>{
  if(next)setTab(next);
  if(!panelOpen){panelRequestedAt.current=performance.now();actionJournal.append(logMode,'ui','panel-open',logState(),{tab:next||tab});returnFocus.current=document.activeElement instanceof HTMLElement?document.activeElement:null;if(document.pointerLockElement)document.exitPointerLock?.();setPanelOpen(true);}
 };
 const closePanel=()=>{
  setRelayResume(null);
  if(panelOpen)actionJournal.append(logMode,'ui','panel-close',logState(),{tab});
  setPanelOpen(false);
  requestAnimationFrame(()=>{
   // Restore the opener only while focus was lost or remains inside the closed
   // drawer. An intervening deliberate world focus (e.g. the meter shortcut)
   // must not be stolen by this deferred callback.
   const focused=document.activeElement;
   if(focused instanceof HTMLElement&&focused.isConnected&&focused!==document.body&&focused!==document.documentElement&&!drawerRef.current?.contains(focused))return;
   const target=returnFocus.current;
   if(target?.isConnected&&target!==document.body&&!drawerRef.current?.contains(target))target.focus({preventScroll:true});
   else document.querySelector<HTMLCanvasElement>('[data-testid="workshop-canvas"]')?.focus({preventScroll:true});
  });
 };
 const openBag=()=>{if(tab!=='inventory'){bagReturn.current=panelOpen&&(contextDrawer||schemeDrawer||tab==='order'&&relayResume?.seed===s.seed)?tab:null;}setDialog('');openPanel('inventory');};
 const leaveBag=()=>{const back=bagReturn.current;bagReturn.current=null;if(back){setTab(back);requestAnimationFrame(()=>drawerRef.current?.querySelector<HTMLElement>('.scheme-caption')?.focus({preventScroll:true}));}else{setTab('order');closePanel();}};
 const openMap=()=>{if(tab!=='orientation'){mapReturnTab.current=tab;mapReturnOpen.current=panelOpen;}setDialog('');openPanel('orientation');};
 const closeMap=()=>{setTab(mapReturnTab.current);if(!mapReturnOpen.current)closePanel();else requestAnimationFrame(()=>drawerRef.current?.querySelector<HTMLElement>('[aria-current="page"]')?.focus({preventScroll:true}));};
 useEffect(()=>{
  const query=window.matchMedia('(max-width:820px)'),change=()=>setNarrow(query.matches);
  query.addEventListener('change',change);return()=>query.removeEventListener('change',change);
 },[]);
 useEffect(()=>{
  for(const el of [headerRef.current,worldRef.current])el?.toggleAttribute('inert',modalDrawer);
  return()=>{headerRef.current?.removeAttribute('inert');worldRef.current?.removeAttribute('inert');};
 },[modalDrawer]);
 useEffect(()=>{
  if(panelOpen&&tab!=='orientation'&&!isWorldDetail(tab)&&!drawerRef.current?.contains(document.activeElement))drawerRef.current?.querySelector<HTMLElement>('[aria-current="page"]')?.focus({preventScroll:true});
 },[panelOpen]);
 useEffect(()=>{
  const listener=(e:KeyboardEvent)=>{
   if(e.defaultPrevented||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
   // Escape closes an open panel even from a focused search/input, but
   // pointer lock keeps its native Escape behavior and local handlers win.
   if(e.key==='Escape'&&panelOpen&&!document.pointerLockElement){e.preventDefault();if(isWorldDetail(tab))closeWorldDetail();else if(tab==='scheme')closeScheme();else if(tab==='orientation')closeMap();else if(tab==='inventory')leaveBag();else closePanel();return;}
   const focused=e.target instanceof HTMLElement?e.target:null;
   if(focused?.matches('input,textarea,select,[contenteditable="true"]'))return;
   if(e.code==='KeyB'){e.preventDefault();if(panelOpen&&tab==='inventory')leaveBag();else openBag();return;}
   if(e.code==='KeyI'){e.preventDefault();if(panelOpen){if(isWorldDetail(tab))closeWorldDetail();else if(tab==='scheme')closeScheme();else if(tab==='orientation')closeMap();else if(tab==='inventory')leaveBag();else closePanel();}else openPanel();}
  };
  window.addEventListener('keydown',listener);return()=>window.removeEventListener('keydown',listener);
 },[panelOpen,tab]);
 const [purchaseSource,setPurchaseSource]=useState<PurchaseSource|undefined>();
 const [donor,setDonor]=useState<DonorId>('donorNew'),[donorPhysical,setDonorPhysical]=useState(false);
 const [dialog,setDialog]=useState('');
 const priorEnding=useRef(campaign.storyEnding?.choiceUid);
 useEffect(()=>{
  const ending=campaign.storyEnding?.choiceUid;
  if(storyEnabled&&ending&&ending!==priorEnding.current){openPanel('progress');setDialog(text(STORY_ENDINGS[ending].mentorReplyTextUid as TextUid));}
  priorEnding.current=ending;
 },[campaign.storyEnding?.choiceUid,storyEnabled]);
 const [courseFocus,setCourseFocus]=useState<string|null>(null);
 const returnFromCourse=()=>{setCourseFocus(null);setTab('order');setDialog('');closePanel();requestAnimationFrame(()=>document.querySelector<HTMLCanvasElement>('[data-testid="workshop-canvas"]')?.focus({preventScroll:true}));};
 const [benchMode,setBenchMode]=useState<'voltage'|'protection'|'courseLabs'>('voltage');
 const startPractice=(seed:number)=>{trainingDispatch({type:'practiceSetup',seed,ownedLamp:!!campaign.ownedLamp,shopKnown:!!campaign.shopKnown,readCourseModules:campaign.readCourseModules||[]});setPractice(true);setDialog('');setTab('order');};
 const exitPractice=()=>{actionJournal.append('practice','session','practice-exit',trainingRef.current);setPractice(false);setDialog('');setTab('order');};
 useEffect(()=>{
  if(!debugSession)return;
  return debugSession.attach(window,{
   replaceFixture:state=>{applyLocal(state);actionJournal.append('debug','session','fixture-loaded',state);setPractice(false);setTab(state.debugActivity==='compatibility'?'bench':'order');setDialog('');setNextChoice(null);setSaveStatus(debugStatus);setDebugRevision(r=>r+1);},
   presentationChanged:()=>{setDialog('');setDebugRevision(r=>r+1);},
   selectVisualPreset:id=>{const visual=debugVisualRef.current;if(!visual)throw new Error('Сцена ещё не готова.');visual.selectPreset(id);},
   visualSnapshot:()=>debugVisualRef.current?.snapshot()??null,
   summary:()=>{const state=campaignRef.current;return {uid:requireOrder(state.seed).uid,phase:state.phase,xp:state.xp,cash:state.cash,ephemeral:true,...(state.debugActivity==='compatibility'&&state.compatCareer?{activity:'compatibility' as const,job:COMPAT_JOBS[state.compatCareer.index].id}:state.debugActivity==='sandbox'&&state.sandbox?{activity:'sandbox' as const,sandboxIndex:state.sandbox.index,sandboxDone:state.sandbox.done}:{})};}
  });
 },[debugSession]);
 const run=(a:Action)=>{setDialog('');dispatch(a);};
 const panelSource=(control:string):ActionOrigin=>({origin:contextDrawer||schemeDrawer?'popup':'panel',input:'unknown',tab,control});
 const panelRun=(a:Action)=>{if(a.type==='relayContinue')setRelayResume(null);return withSource(panelSource(a.type),()=>run(a));};
 const bagEquip=(a:Action)=>{panelRun(a);const after=logState();const selected=a.type==='takeTool'?after.tool:a.type==='returnTool'?!after.tool:a.type==='takeLamp'?!!after.lampMode:a.type==='returnLamp'?!after.lampMode:a.type==='takeJumper'?!!after.jumper:a.type==='returnJumper'?!after.jumper:a.type==='ckpWork'?(a.action.type==='take'?after.ckpWork?.held:a.action.type==='return'&&!after.ckpWork?.held):a.type==='mappedWork'?(a.action.type==='take'?(a.action.tool==='scanner'?after.mappedWork?.scannerHeld:after.mappedWork?.meterHeld):a.action.type==='return'&&(a.action.tool==='scanner'?!after.mappedWork?.scannerHeld:!after.mappedWork?.meterHeld)):a.type==='keWork'?(a.action.type==='take'?after.keWork?.held:a.action.type==='return'&&!after.keWork?.held):a.type==='injectorWork'?(a.action.type==='take'?after.injectorWork?.held:a.action.type==='return'&&!after.injectorWork?.held):a.type==='harness'?(a.action.type==='tool'?after.harness?.tool===a.action.tool&&after.harness?.held!==false:a.action.type==='returnTool'&&after.harness?.held===false):a.type==='connector'?(a.action.type==='tool'?after.doorWork?.connector.tool===a.action.tool&&after.doorWork?.connector.held!==false:a.action.type==='returnTool'&&after.doorWork?.connector.held===false):false;if(selected)leaveBag();};
 const portableRun=(action:PortableAction)=>{const before=portableRef.current,next=portableReduce(before,action);portableRef.current=next;setPortableFixture(next);const volts=portableVoltage(next);actionJournal.append(logMode,'ui','village-lamp-action',logState(),{...actionSource(panelSource(action.type)),type:action.type,target:'world.object.villageLamp',...(action.type==='probe'?{point:action.point}:{}),...(action.type==='record'&&next.records!==before.records&&volts!==null?{observed:{value:volts,unit:'В'}}:{})});};
 const worldSource=(control:string):ActionOrigin=>({origin:'world',input:'unknown',control});
 const smoke=useSmokeSession(s,(practice?'practice':'campaign')+':'+debugRevision,zone=>run({type:'smokeMixture',zone}),(action,before,after,safe)=>{
  const observed=action.type==='target'&&after.observed===action.target&&tracerCanRecord(after,safe);
  const changed=before.hose!==after.hose||before.sealed!==after.sealed||before.running!==after.running||before.tool!==after.tool||before.observed!==after.observed;
  actionJournal.append(logMode,'ui','smoke-action',logState(),{type:action.type,tool:action.type==='tool'?action.tool:before.tool,
   ...actionSource(sourceRef.current),outcome:!safe?'not-applied':changed?'applied':'feedback-only',
   ...(action.type==='target'?{target:smokeLogTarget(action.target)}:{}),
   ...(observed?{shown:smokePlume(logState(),after)!==null}:{})},after.note);
 });
 const panelSmoke={...smoke,send:(action:Parameters<typeof smoke.send>[0])=>withSource(panelSource('smoke-send'),()=>smoke.send(action)),record:()=>withSource(panelSource('smoke-record'),smoke.record)};
 const worldSmoke={...smoke,send:(action:Parameters<typeof smoke.send>[0])=>withSource(worldSource('smoke-send'),()=>smoke.send(action)),record:()=>withSource(worldSource('smoke-record'),smoke.record)};
 // Canonical inspection routes: the same local component panel is opened
 // by its real-world marker or the read-only order schematic. No parallel repair model.
 type InspectionRoute={target:InteractId;detail:WorldDetail;label:string;available:boolean;relay?:RelayTarget};
 const inspectActive=['diagnose','repair','retest'].includes(s.phase),starterAnchor=starterContactService(s.variant);
 const inspectionRoutes:InspectionRoute[]=[
  {target:'chargeService',detail:'charge',label:physicalGeneratorUpgradeWorkflow(s)?GENERATOR_UPGRADE.dialog:'Осмотр генератора',available:inspectActive&&(isChargeCase(s.variant)||physicalGeneratorUpgradeWorkflow(s))},
  {target:'bodyService',detail:'body',label:'Осмотр привода и разъёма X2',available:inspectActive&&isBodyCase(s.variant)},
  {target:'relayUpgradeService',detail:'relayUpgradeService',label:RELAY_UPGRADE.dialog,available:inspectActive&&physicalRelayUpgradeWorkflow(s)},
  {target:'mappedService',detail:'mappedService',label:MAPPED.dialog,available:inspectActive&&physicalMappedWorkflow(s)},
  {target:'keService',detail:'keService',label:KE_SERVICE.dialog,available:inspectActive&&physicalKeWorkflow(s)},
  {target:'injectorService',detail:'injectorService',label:'Осмотр форсунок',available:inspectActive&&physicalInjectorWorkflow(s)&&!isCentralInjector(s.variant)},
  {target:'monoInjectorService',detail:'injectorService',label:'Осмотр центральной форсунки',available:inspectActive&&physicalInjectorWorkflow(s)&&isCentralInjector(s.variant)},
  {target:'ignitionService',detail:'ignitionService',label:'Осмотр зажигания',available:inspectActive&&(physicalIgnitionWorkflow(s)&&!isElectronicIgnition(s.variant)||physicalIgnitionUpgradeWorkflow(s))},
  {target:'ignitionElectronicService',detail:'ignitionService',label:'Осмотр модуля зажигания',available:inspectActive&&physicalIgnitionWorkflow(s)&&isElectronicIgnition(s.variant)},
  {target:'starterGroundService',detail:'contact',label:'Осмотр массы двигателя',available:inspectActive&&physicalStarterWorkflow(s)&&starterAnchor?.id==='starterGroundService'},
  {target:'starterFeedService',detail:'contact',label:'Осмотр силового провода стартера',available:inspectActive&&physicalStarterWorkflow(s)&&starterAnchor?.id==='starterFeedService'},
  {target:'starterBatteryService',detail:'contact',label:'Осмотр аккумулятора и ЗУ',available:inspectActive&&physicalStarterWorkflow(s)&&starterAnchor?.id==='starterBatteryService'},
  {target:'groundService',detail:'contact',label:'Осмотр контакта массы',available:inspectActive&&physicalGroundWorkflow(s)},
  {target:'fuseService',detail:'fuseService',label:'Осмотр блока предохранителей',available:inspectActive&&physicalFuseWorkflow(s)},
  {target:'relayServiceK1',detail:'relayService',label:'Осмотр реле K1',available:relayServiceAvailable(s),relay:'K1'},
  {target:'relayServiceS1',detail:'relayService',label:'Осмотр разъёма S1',available:relayServiceAvailable(s),relay:'S1'},
  {target:'harnessService',detail:'harness',label:'Осмотр жгута',available:harnessServiceAvailable(s)},
  {target:'timingService',detail:'timingService',label:'Осмотр угловых сигналов',available:inspectActive&&physicalTimingWorkflow(s)},
  {target:'timingReferenceService',detail:'timingReferenceService',label:'Опорный пост',available:inspectActive&&physicalTimingWorkflow(s)},
  {target:'signalService',detail:'signalService',label:'Осмотр сигнального соединения',available:inspectActive&&physicalSignalWorkflow(s)},
  {target:'gdiService',detail:'gdiService',label:'Осмотр цепи насоса подачи',available:inspectActive&&physicalGdiWorkflow(s)&&!isDpfCase(s.variant)},
  {target:'dpfService',detail:'gdiService',label:'Осмотр датчика G450',available:inspectActive&&physicalGdiWorkflow(s)&&isDpfCase(s.variant)},
  {target:'driveService',detail:'driveService',label:'Осмотр привода переднего моста',available:inspectActive&&physicalDriveWorkflow(s)},
  {target:'fanService',detail:'fanService',label:'Осмотр блока реле вентилятора',available:inspectActive&&physicalFanWorkflow(s)},
  {target:'idleService',detail:'idleService',label:'Осмотр дросселя и РХХ',available:inspectActive&&physicalIdleWorkflow(s)},
  {target:'vvtService',detail:'vvtService',label:'Осмотр клапана и муфты VVT',available:inspectActive&&physicalVvtWorkflow(s)},
  {target:'egsService',detail:'signalService',label:'Осмотр разъёма АКПП',available:inspectActive&&physicalCkpWorkflow(s)&&isEgsSignalCase(s.variant)},
  {target:'ckpService',detail:'signalService',label:'Осмотр узла синхронизации',available:inspectActive&&physicalCkpWorkflow(s)&&!isNissanCkp(s.variant)&&!isEgsSignalCase(s.variant)},
  {target:'nissanCkpService',detail:'signalService',label:'Осмотр узла синхронизации',available:inspectActive&&physicalCkpWorkflow(s)&&isNissanCkp(s.variant)},
  {target:'mechanicalService',detail:'mechanicalService',label:'Независимый механический пост',available:inspectActive&&physicalSignalWorkflow(s)},
  {target:'mixtureService',detail:'mixtureService',label:'Осмотр впуска и подачи',available:inspectActive&&physicalMixtureWorkflow(s)},
  {target:'scannerCabin',detail:'mixtureService',label:'Диагностический разъём и сканер',available:inspectActive&&physicalMixtureWorkflow(s)&&!!s.scanner},
  {target:'sleepService',detail:'sleepService',label:'Осмотр блока предохранителей и модулей',available:inspectActive&&physicalSleepWorkflow(s)},
  {target:'sensorService',detail:'sensorService',label:'Осмотр адаптера ЭБУ A/B',available:inspectActive&&physicalSensorWorkflow(s)},
  {target:'ntcService',detail:'ntc',label:'Осмотр датчика ECT',available:ntcWorldActive(s)}
 ];
 const openInspection=(route:InspectionRoute,origin:'world'|'panel',focus='scheme-inspect')=>{if(!route.available)return;if(route.relay){setRelayResume(null);setRelayTarget(route.relay);}if(origin==='panel')schemeInspectionFocus.current=focus;openWorldDetail(route.detail,origin,route.target);};
 const schemeInspectionActions=inspectionRoutes.filter(route=>route.available).map((route,i)=>({id:i===0?'scheme-inspect':'scheme-inspect-'+route.target,label:route.label,open:()=>openInspection(route,'panel',i===0?'scheme-inspect':'scheme-inspect-'+route.target)}));
 const interact=(id:InteractId,input:ActionInput='unknown',control='world-control',observation?:WorldObservation)=>withSource({origin:'world',input,control,target:id},()=>interactCore(id,observation));
 const interactCore=(id:InteractId,observation?:WorldObservation)=>{
  actionJournal.append(logMode,'world','interact',logState(),{...actionSource(sourceRef.current),target:id,tab:tabRef.current,panelOpen,...observation});
  if(id==='gdiGauge'||id==='dpfGauge'){run({type:'gdiWork',action:{type:'gauge'}});return;}
  if(id==='idleConnector'){run({type:'idleWork',action:{type:'connector'}});return;}
  if(id==='vvtConnector'){run({type:'vvtWork',action:{type:'connector'}});return;}
  if(id==='villageLamp'){openWorldDetail('portableLamp');return;}
  if(id==='villageExchange'){openWorldDetail('villageExchange');return;}
  const inspection=inspectionRoutes.find(route=>route.target===id);if(inspection){openInspection(inspection,'world');return;}
  if(id==='ntcConnector'){const issue=ntcConnectorProblem(s);run({type:'ntcUnplug'});if(issue)setDialog(issue);return;}
  if(id==='scannerCabin'){if(physicalMixtureWorkflow(s))openWorldDetail('mixtureService');else openPanel('order');setDialog('Разъём диагностики в салоне · крупный план.');requestAnimationFrame(()=>document.querySelector('[data-testid="scanner-cabin"]')?.scrollIntoView({block:'start'}));return;}
  if(isSmokeWorldId(id)){smoke.send(smokeWorldAction(id));return;}
  if(isHarnessWorldId(id)){const action=harnessWorldAction(s,id);if(action){if(action.type==='tool'){openBag();return;}if(action.type==='node')playHarnessObservation(s,harnessWorldState(s),action.node);run({type:'harness',action});if(action.type==='segment'&&harnessWorldState(s).phase==='locate')openWorldDetail('harness');}return;}
  if(NPC_IDS.includes(id as NpcId))dispatch({type:'meetNpc',npc:id as NpcId});
  if(id==='busStop'||id==='villageMap'){openMap();return;}
  if(id==='recordMeter'){run({type:s.lampMode?'testLamp':'measure'});return;}
  if(id==='clearMeter'){const h=s.harness;if(physicalHarnessWorkflow(s)&&h?.phase==='locate'&&h.tool==='tester'&&h.probe&&!s.red&&!s.black&&!s.clampWire){run({type:'harness',action:{type:'clearProbe'}});return;}run({type:'clearProbes'});return;}
  if(id==='clampZero'||id==='clampReverse'){run(id==='clampZero'?{type:'clampZero'}:{type:'clampReverse'});return;}
  if(id==='repairTarget'){if(isChargeCase(s.variant)){openWorldDetail('charge');return;}if(isBodyCase(s.variant)){openWorldDetail('body');return;}if(s.guess==='ground'){
   const safe=!!s.isolated&&!s.lights&&!s.red&&!s.black&&!s.clampWire;
   if(safe&&s.contactWork&&s.contactWork.stage!=='ready'){openContact();return;}
   run({type:'repair',fault:'ground'});if(!panelOpen)setDialog(careerMessage(logState().message));return;
  }if(s.contactWork&&s.contactWork.stage!=='ready'){openPanel('order');setDialog('Осмотри контакт массы и согласуй метод по видимому состоянию.');requestAnimationFrame(()=>document.querySelector('[data-testid="contact-inspection"]')?.scrollIntoView({block:'start'}));return;}if(s.shortWork&&!shortReady(s.shortWork)){openPanel('order');setDialog('F1 сработал. В панели ремонта проверь ответвления, найди и устрани причину.');requestAnimationFrame(()=>document.querySelector('[data-testid="short-work"]')?.scrollIntoView({block:'start'}));return;}if(s.guess&&isHarnessFault(s.guess)&&!harnessReady(s.harness)){openWorldDetail('harness');return;}if(s.guess)run({type:'repair',fault:s.guess});return;}
  if(id==='master'){if(s.phase==='intro'){setTab('order');run({type:'start',seed:s.seed});if(storyEnabled&&story.stage==='arrival')setDialog(text('text.npc.master.scene',presentation)+': '+text('text.story.scene.master.arrival',presentation));else if(logState().phase==='diagnose')setDialog(careerMessage(logState().message));}else if(storyEnabled&&s.phase==='done'){openPanel('progress');const line=storyScene('master',story.stage);setDialog(story.ending?text(STORY_ENDINGS[story.ending.choiceUid].mentorReplyTextUid as TextUid,presentation):text('text.npc.master.scene',presentation)+': '+text(line??story.narrativeTextUid,presentation));}else if(s.phase!=='done'){const module=recommendMentorModule(s.seed);run({type:'hint'});setDialog(careerMessage(logState().message));if(module&&!(s.readCourseModules||[]).includes(module.id)){setCourseFocus(module.id);openPanel('course');}else{setTab('order');if(panelOpen)closePanel();}}return;}
  if(String(id)==='homeJournal'&&storyEnabled){openPanel('progress');setDialog(text('text.story.notebook.title',presentation)+': '+text(storyNotebook(story.stage,story.ending),presentation));return;}
  if(id==='lena'){if(s.cafeQuest?.phase==='done'){setDialog(text('text.cafe.adapter.closed',presentation));return;}if(!s.cafeQuest||s.cafeQuest.phase==='offered')run({type:'cafeQuest',action:'discover'});else run({type:'cafeQuest',action:'finish'});setDialog(careerMessage(logState().cafeQuest?.message||worldLine('lena',s,presentation).line));return;}
  if(id==='cafeAdapter'){if(!s.cafeQuest||s.cafeQuest.phase==='offered'){setDialog(text('text.world.object.cafeAdapter.line.read',presentation));return;}openWorldDetail('cafeAdapter');return;}
  if(id==='arkady'){if(panelOpen)closePanel();setTab('order');const d=worldLine('arkady',s,presentation);setDialog(d.name+': '+d.line);return;}
  if(id==='sandboxVehicle'){if(s.practice&&s.debugActivity!=='sandbox'){setDialog('Дополнительный заказ доступен в основной смене.');return;}run({type:'sandboxWork',action:{type:'enter'}});setSandboxView('overview');openWorldDetail('sandboxDrive');return;}
  if(id==='tuningDesk'){openWorldDetail('tuningDesk');return;}
  if(id==='advancedLab'){openWorldDetail('advancedLab');return;}
  if(id==='bench'){setBenchMode('voltage');openWorldDetail('benchDesk');return;}
  if(id==='notice'){openWorldDetail('orderBoard');return;}
  if(['buyer','seller','purchaseHistory','purchaseScan','purchaseCondition','purchaseCost'].includes(id)){
   const sources:Partial<Record<InteractId,PurchaseSource>>={seller:'offer',purchaseHistory:'history',purchaseScan:'scan',purchaseCondition:'condition',purchaseCost:'cost'};
   const source=sources[id];
   if(source&&purchaseUnlocked(s)&&s.purchaseCareer?.stage==='work')dispatch({type:'purchaseCareer',action:{type:'observe',source}});
   setPurchaseSource(source);openWorldDetail('purchaseVisit');return;
  }
  if(id==='compatBench'){openWorldDetail('compatBench');return;}
  if(id==='pavel'||DONOR_IDS.includes(id as DonorId)){setDonorPhysical(id!=='pavel');if(id!=='pavel')setDonor(id as DonorId);openWorldDetail('donors');return;}
  if(id==='shopkeeper'){dispatch({type:'visitShop'});openPanel('inventory');const d=worldLine('shopkeeper',s,presentation);setDialog(d.name+': '+d.line);return;}
  if(isTiming(s.variant)&&['timingTdc','timingSpark','timingGround'].includes(String(id))){run({type:'scopeProbe',node:id==='timingTdc'?'scopeSource':id==='timingSpark'?'scopeReceived':'scopeGround'});return;}
  if(isSignalCase(s.variant)&&String(id).startsWith('scope')){run({type:'scopeProbe',node:id as import('./model').ScopeNode});return;}
  if(id in POINTS){run({type:'probe',point:id as Point});return;}
  if(id in WIRES){run({type:'clamp',wire:id as ClampWire});return;}
  const dialogue=worldLine(id as WorldInteract,s,presentation);setTab('order');const scene=storyEnabled&&(s.phase==='intro'||s.phase==='done')?storyScene(id,story.stage):undefined;setDialog(dialogue.name+': '+(scene?text(scene,presentation)+(id==='tamara'?' '+dialogue.line:''):dialogue.line));
 };
 const physicalHarness=physicalHarnessWorkflow(s),physicalRelay=physicalRelayWorkflow(s),physicalFuse=physicalFuseWorkflow(s),physicalGround=physicalGroundWorkflow(s),physicalIgnition=physicalIgnitionWorkflow(s),physicalInjector=physicalInjectorWorkflow(s),physicalKe=physicalKeWorkflow(s),physicalCkp=physicalCkpWorkflow(s),physicalGdi=physicalGdiWorkflow(s),physicalDrive=physicalDriveWorkflow(s),physicalFan=physicalFanWorkflow(s),physicalIdle=physicalIdleWorkflow(s),physicalVvt=physicalVvtWorkflow(s),physicalMapped=physicalMappedWorkflow(s),physicalRelayUpgrade=physicalRelayUpgradeWorkflow(s),physicalIgnitionUpgrade=physicalIgnitionUpgradeWorkflow(s),physicalGeneratorUpgrade=physicalGeneratorUpgradeWorkflow(s),physicalCharge=physicalChargeWorkflow(s),physicalNtc=physicalNtcWorkflow(s),physicalSensor=physicalSensorWorkflow(s),physicalSleep=physicalSleepWorkflow(s),physicalMixture=physicalMixtureWorkflow(s),physicalSignal=physicalSignalWorkflow(s),physicalTiming=physicalTimingWorkflow(s),physicalDoorHarness=physicalDoorHarnessWorkflow(s),physicalBody=physicalBodyWorkflow(s),physicalStarter=physicalStarterWorkflow(s),freePhysical=freePhysicalWorkflow(s),timing=isTiming(s.variant),starting=isStarterCase(s.variant),relay=isRelayCase(s.variant),mixture=isMixtureCase(s.variant),signal=isSignalCase(s.variant),sleep=isSleepCase(s.variant),charge=isChargeCase(s.variant),body=isBodyCase(s.variant),sensor=isSensorCase(s.variant),ntc=isNtc(s.variant);
 const starterService=starterContactService(s.variant),starterProfile=physicalStarter&&isContactFault(s.variant)?contactProfile(s.variant):null;
 const gdiLive=s.gdiWork?gdiResult(s.gdiWork,!!s.isolated):null;
 const driveLive=s.driveWork?driveResult(s.driveWork,!!s.isolated):null;
 const fanLive=s.fanWork?fanResult(s.fanWork,!!s.isolated):null;
 const idleLive=s.idleWork?idleResult(s.idleWork,!!s.isolated):null;
 const vvtLive=s.vvtWork?vvtResult(s.vvtWork,!!s.isolated):null;
 const trimReadout=isMixtureCase(s.variant)&&s.trim&&s.lights&&!s.isolated&&scannerLinked(s)&&s.trim.bank==='B1'?trimFixture(s.variant,s.repaired,s.trim.mode,s.trim.adaptedModes.includes(s.trim.mode as 'idle'|'load')):null;
 const ntcReadout=isNtc(s.variant)&&!ntcScanProblem(s)?ntcFixture(s.variant,s.repaired,s.ntcTemp||20).scan:null;
 const sensorReadout=isSensorCase(s.variant)&&s.lights&&!s.isolated?sensorFixture(s.variant,s.repaired,s.sensorMode||'A').scan:null;
 const generatorStatus=physicalGeneratorUpgrade?generatorUpgradeResult(s):null;
 const ignitionStatus=physicalIgnitionUpgrade?ignitionUpgradeResult(s):ignitionResult(s);
 const currentPanel=panelTitle(tab,uid=>text(uid,presentation),{
  charge:()=>({dialog:physicalGeneratorUpgrade?GENERATOR_UPGRADE.dialog:CHARGE_SERVICE.dialog,caption:physicalGeneratorUpgrade?GENERATOR_UPGRADE.dialog:'Генератор и АКБ · система зарядки'}),
  relayService:()=>({dialog:RELAY_SERVICE.targets[relayTarget].dialog}),
  fuseService:()=>({dialog:FUSE_SERVICE.dialog}),
  gdiService:()=>({dialog:isDpfCase(s.variant)?DPF.dialog:GDI.dialog}),
  driveService:()=>({dialog:DRIVE.dialog}),fanService:()=>({dialog:FAN.dialog}),idleService:()=>({dialog:IDLE.dialog}),vvtService:()=>({dialog:VVT.dialog}),
  relayUpgradeService:()=>({dialog:RELAY_UPGRADE.dialog}),mappedService:()=>({dialog:MAPPED.dialog}),keService:()=>({dialog:KE_SERVICE.dialog}),
  injectorService:()=>({dialog:injectorProfile(s.variant).dialog}),
  ignitionService:()=>({dialog:physicalIgnitionUpgrade?IGNITION_UPGRADE.dialog:isElectronicIgnition(s.variant)?ELECTRONIC_IGNITION.dialog:IGNITION_SERVICE.dialog}),
  sensorService:()=>({dialog:SENSOR_SERVICE.dialog,caption:SENSOR_SERVICE.label}),
  sleepService:()=>({dialog:SLEEP_SERVICE.dialog,caption:SLEEP_SERVICE.label}),
  mixtureService:()=>({dialog:MIXTURE_SERVICE.dialog,caption:MIXTURE_SERVICE.label}),
  signalService:()=>({dialog:physicalCkp?ckpProfile(s.variant).dialog:SIGNAL_SERVICE.dialog,caption:physicalCkp?ckpProfile(s.variant).label:SIGNAL_SERVICE.label}),
  mechanicalService:()=>({dialog:MECHANICAL_SERVICE.dialog,caption:MECHANICAL_SERVICE.label}),
  timingService:()=>({dialog:TIMING_SERVICE.dialog,caption:TIMING_SERVICE.label}),
  timingReferenceService:()=>({dialog:TIMING_REFERENCE_SERVICE.dialog,caption:TIMING_REFERENCE_SERVICE.label}),
  contact:()=>({dialog:physicalStarter&&starterService?starterService.dialog:GROUND_SERVICE.dialog,caption:physicalStarter&&starterService?starterService.dialog:'Контакт массы · под капотом'})
 });
 const backToParent=()=>{const parent=panelParent(tab);if(parent)setTab(parent);else closePanel();};

 return <main className={'app immersive'+(panelOpen?' panel-open':' panel-closed')+(schemeDrawer||contextDrawer?' scheme-open':'')+(contextDrawer?' contact-open':'')+(ntcDrawer?' ntc-open':'')}>
  <header className="top" ref={headerRef}><div className="brand"><span className="logo">К<span>+</span></span><div><h1>КОНТАКТ</h1><p>Автоэлектрик · {storyEnabled&&story.ending?'Эпилог':storyEnabled&&story.ready?'Самостоятельная диагностика':'Глава 1 / Ученичество'}</p></div></div><div className="status"><span className="badge"><i/> {debugMode?'DEBUG':practice?'ТРЕНИРОВКА':'КАРЬЕРА'}</span><span>{career.rank} <strong>{campaign.xp} XP</strong></span><span className="cash">{campaign.cash.toLocaleString('ru-RU')} ₽</span><button type="button" className="career-hud" data-testid="campaign-progress" onClick={()=>{openPanel('progress');setDialog('');}} title="Открыть карьерные цели в КПК"><span><b>{career.count}/{career.total} заказов · {career.percent}%</b><small>{career.started}/{career.systems.length} систем попробовано</small></span><span className="career-hud-track" aria-hidden="true"><i style={{width:career.percent+'%'}}/></span><small className="career-hud-goal">{career.next?career.next.title+' · '+career.next.remaining:'Базовый этап завершён'}</small></button><span data-testid="save-writer" role="status" aria-live="polite" data-mode={debugMode?'debug':writerMode} className={'save-health '+(writerMode==='waiting'||/Не сохранено|недоступно|не читается|одной копии|другой вкладки|изменились/.test(saveStatus)?'save-warning':'')} title={saveStatus}>{debugMode?'DEBUG · память':writerMode==='waiting'?'⚠ Только чтение':/Не сохранено|недоступно|не читается|одной копии|другой вкладки|изменились/.test(saveStatus)?'⚠ Сохранение':/Новая карьера/.test(saveStatus)?'Новая карьера':'✓ Сохранение'}</span></div><button type="button" className="panel-toggle" data-testid="panel-toggle" aria-controls="diagnostic-panel" aria-expanded={panelOpen} onClick={()=>{if(panelOpen){if(tab==='orientation')setTab(mapReturnTab.current);closePanel();}else openPanel();}}><b>{panelOpen?'Закрыть панель':'Панель'}</b><kbd>I</kbd></button></header>
  {debugMode&&<div className="debug-session" data-testid="debug-session"><b>DEBUG · изолированная временная сессия</b><span>Консоль: <code>contactDebug.listOrders()</code>, <code>contactDebug.loadOrder(uid, 'diagnose')</code>, <code>contactDebug.loadSandbox(индекс)</code> (с нуля). Обновление страницы сбрасывает тест. Боевые сохранения и XP защищены.</span></div>}
  <div className="game-layout">
   <div className="world" ref={worldRef}><Workshop key={debugMode?'debug-'+debugRevision:'career-'+spawn} state={s} smoke={worldSmoke} portableFixture={portableFixture} onInteract={interact} onRendererEvent={reason=>actionJournal.append(logMode,'ui','runtime-observation',logState(),{reason,tab:tabRef.current,panelOpen})} onInteractionMiss={(input,control,observation)=>actionJournal.miss(logMode,logState(),{origin:'world',input,control,tab:tabRef.current},observation)} onMeterMode={mode=>withSource(worldSource('held-meter-mode'),()=>run({type:'mode',mode}))} onLampAction={a=>withSource(worldSource('held-control-lamp'),()=>run(a))} onJumperAction={a=>withSource(worldSource('held-jumper'),()=>run(a))} onScheme={openScheme} onVehicleCommand={id=>{const command=vehicleCommands(s).find(c=>c.id===id);if(command&&!command.disabled)withSource(worldSource('hud-'+id),()=>run(command.action));}} allowMeterSelector={!panelOpen} presentation={presentation} debugVisualRef={debugMode?debugVisualRef:undefined} spawn={debugMode?'workshop':spawn} inputBlocked={modalDrawer} onZoneChange={zoneUid=>actionJournal.append(logMode,'scene','zone',logState(),{zoneUid})}/>
    {arriving&&!panelOpen&&<button type="button" className="world-map-toggle" data-testid="world-map-toggle" onClick={openMap}>{text('text.world.orientation.open')}</button>}
    {dialog&&!panelOpen&&<div className="world-dialog" role="status"><span>{dialog}</span><button aria-label="Закрыть реплику" onClick={()=>setDialog('')}>×</button></div>}
    <div className="world-bottom">{tab==='purchase'?<div className="lights"><span>НЕЗАВИСИМЫЙ ОСМОТР · ТОЛЬКО ЧТЕНИЕ</span></div>:gdiLive&&physicalGdi?<div className="lights" data-testid="gdi-world-status"><span>{gdiLive.active?'ДВИГАТЕЛЬ РАБОТАЕТ':'СТОП'}</span>{s.gdiWork?.gaugeVisible&&<span data-testid="gdi-world-pressure">{isDpfCase(s.variant)?'Δp '+gdiLive.low+'/100 · G450 '+gdiLive.high+'/100':'ПОДАЧА '+gdiLive.low+'/100 · ВЫХОД '+gdiLive.high+'/100'}</span>}{gdiLive.active&&<span data-testid="gdi-world-traction">Тяга {gdiLive.traction}/100</span>}</div>:driveLive&&physicalDrive?<div className="lights" data-testid="drive-world-status"><span><i aria-hidden="true" className={'drive-indicator '+driveLive.phase}/>{driveLive.phase==='four'?'4WD · горит':driveLive.phase==='unconfirmed'?'4WD · мигает':driveLive.phase==='two'?'4WD · погашен':'Стенд остановлен'}</span><span>{driveLive.active?(driveLive.requested?'Запрос 4H':'Запрос 2H'):''}</span></div>:fanLive&&physicalFan?<div className="lights" data-testid="fan-world-status"><span>Вентилятор: {fanLive.phase==='high'?'II':fanLive.phase==='low'?'I':'стоит'}</span><span>Поток {fanLive.airflow}/100</span></div>:idleLive&&physicalIdle?<div className="lights" data-testid="idle-world-status"><span>{idleLive.running?'МОТОР РАБОТАЕТ':idleLive.active?'МОТОР ЗАГЛОХ':'СТОП'}</span><span>{s.idleWork?.mode==='throttle'?'Педаль нажата':s.idleWork?.mode==='idle'?'Педаль отпущена':''}</span></div>:vvtLive&&physicalVvt?<div className="lights" data-testid="vvt-world-status"><span>{vvtLive.active?'ДВИГАТЕЛЬ РАБОТАЕТ':'СТОП'}</span><span data-testid="vvt-world-phase">ФАЗА {vvtLive.phase==='advanced'?'ПЕРЕКЛЮЧЕНА':'БАЗОВАЯ'}</span>{vvtLive.active&&<span data-testid="vvt-world-torque">Тяга {vvtLive.torque}/100</span>}</div>:generatorStatus?<div className="lights" data-testid="genupgrade-world-status" data-state={generatorStatus.status}><span>ЗАРЯДКА <i data-testid="genupgrade-world-lamp" className={generatorStatus.lamp?'dim':''} aria-label={generatorStatus.lamp?'Лампа горит':'Лампа погашена'}/></span><span>{generatorStatus.running?'ДВИГАТЕЛЬ РАБОТАЕТ':'ДВИГАТЕЛЬ ОСТАНОВЛЕН'}</span></div> :physicalCkp&&s.ckpWork?<div className="lights" data-testid="ckp-world-status" data-state={ckpStatus(s)}><span>{ckpPublicStatus(s)}</span>{ckpHasMonitor(s.variant)&&<span data-testid="ckp-world-monitor" data-state={ckpMonitor(s)}>{ckpPublicMonitor(s)}</span>}</div>:physicalMapped&&s.mappedWork?<div className="lights" data-testid="mapped-world-status" data-state={mappedStatus(s.mappedWork)}><span>{mappedStatusText[mappedStatus(s.mappedWork)]}</span>{s.mappedWork.meterPoint&&<span>{mappedReading(s.mappedWork)} · F265</span>}</div>:physicalKe&&s.keWork?<div className="lights" data-testid="ke-world-status" data-state={s.keWork.engine}><span>{keResultText[s.keWork.engine]}</span>{s.keWork.connected&&<span>{kePressure(s.keWork)}% · индекс KE</span>}</div>:physicalInjector?<div className="lights" data-testid="injector-world-status" data-state={injectorResult(s)}><span>{injectorResultText[injectorResult(s)]}</span><i className={injectorResult(s)==='running'?'on':injectorResult(s)==='rough'?'dim':''}/></div>:physicalIgnition||physicalIgnitionUpgrade?<div className="lights" data-testid="ignition-world-status" data-state={ignitionStatus}><span>{ignitionResultText[ignitionStatus]}</span>{isElectronicIgnition(s.variant)&&ignitionPairs(s).map(pair=><span key={pair.id} title={pair.state==='spark'?'Искра есть':pair.state==='missing'?'Искры нет':'Остановлено'}>{pair.label} <i className={pair.state==='spark'?'on':pair.state==='missing'?'dim':''}/></span>)}<i className={ignitionStatus==='running'?'on':ignitionStatus==='cranking'||ignitionStatus==='rough'?'dim':''}/></div>:ntc?<div className="lights" data-testid="ntc-world-status"><span>ТЕРМОМЕТР {s.ntcTemp||20} °C</span><span>ECT {ntcReadout===null?'—':ntcReadout+' °C'}</span><span>X3 {s.ntcUnplugged?'СНЯТ':'СОЕДИНЁН'}</span></div>:sensor?<div className="lights" data-testid="sensor-status"><span>{s.isolated?'ДАТЧИКИ · БЕЗ ПИТАНИЯ':s.lights?'ДАТЧИКИ · '+(s.sensorMode||'A'):'ДАТЧИКИ · СТОП'}</span>{sensorReadout&&<span>A {sensorReadout[0].toFixed(2)} В · B {sensorReadout[1].toFixed(2)} В</span>}</div>:body?<div className="lights" data-testid="body-world-status"><span>ДВЕРЬ {s.doorPosition||'A'}</span><span>{s.isolated?'БЕЗ ПИТАНИЯ':!s.lights?'СТОП':isBodyCase(s.variant)&&bodyFixture(s.variant,s.repaired,s.doorPosition||'A',true).motion?'СТЕКЛО ДВИЖЕТСЯ':'СТЕКЛО НЕ ДВИЖЕТСЯ'}</span></div>:physicalCharge?<div className="lights" data-testid="charge-world-status" data-state={chargeStatus(s)}><span>{CHARGE_STATUS_TEXT[chargeStatus(s)].toUpperCase()}</span><i className={chargeStatus(s)==='normal'?'on':chargeStatus(s)==='weak'?'dim':''}/></div>:charge?<div className="lights"><span>ЗАРЯДКА · {s.isolated?'ОБЕСТОЧЕНА':s.lights?'РАБОЧИЙ РЕЖИМ':'ПОКОЙ'}</span></div>:sleep?<div className="lights" data-testid="sleep-world-status"><span>СЕТЬ · {s.isolated?'ОБЕСТОЧЕНА':isSleepCase(s.variant)&&sleepFixture(s.variant,s.repaired,s.sleepMinutes||0,s.sleepWork?.fusesOut).asleep?'СПИТ':'АКТИВНА'}</span><span>{s.sleepMinutes||0} мин</span></div>:timing?<div className="lights" data-testid="timing-world-status"><span>УГЛОВОЙ АРХИВ · {s.isolated?'ОБЕСТОЧЕН':s.lights?'АКТИВЕН':'СТОП'}</span></div>:mixture?<div className="lights" data-testid="mixture-world-status"><span>{s.lights&&!s.isolated?'ДВИГАТЕЛЬ РАБОТАЕТ':'СТОП'}</span>{trimReadout&&<span>{trimReadout.closed?'STFT '+trimReadout.stft+' % · LTFT '+trimReadout.ltft+' %':'OPEN LOOP'}</span>}</div>:signal?<div className="lights" aria-label="Двигатель"><span>МОТОР <i className={s.lights?'on':''}/></span><span>{s.lights?(s.repaired?'РОВНО':'НЕРОВНО'):'ОСТАНОВЛЕН'}</span></div>:starting?<div className="lights" aria-label="Состояние пуска"><span>ПУСК <i className={s.lights?(starterVoltage(s)<10.8?'dim':'on'):''}/></span><span>{s.lights?(starterVoltage(s)<10.8?'ВЯЛЫЙ':'НОРМА'):'ОСТАНОВЛЕН'}</span></div>:<div className="lights" aria-label="Состояние фар"><span>ЛЕВАЯ <i data-testid="left-headlamp-status" className={headlampPowered(s)?'on':''}/></span><span>ПРАВАЯ <i data-testid="right-headlamp-status" aria-label={!headlampPowered(s)||lampVoltage(s)<.1?'Не горит':lampVoltage(s)<11?'Тускло':'Горит ярко'} className={headlampPowered(s)?(lampVoltage(s)<.1?'':lampVoltage(s)<11?'dim':'on'):''}/></span></div>}</div>
   </div>
   <section id="diagnostic-panel" data-testid="diagnostic-panel" data-tab={tab} className="panel-shell" aria-label={currentPanel?.dialog??'Панель диагностики'} role={modalDrawer?'dialog':undefined} aria-modal={modalDrawer||undefined} hidden={!panelOpen} ref={drawerRef} onPointerDownCapture={e=>{if(e.pointerType!=='mouse'||(e.nativeEvent as MouseEvent&{sourceCapabilities?:{firesTouchEvents?:boolean}}).sourceCapabilities?.firesTouchEvents!==true)openingWorldTouch.current=0;}} onClickCapture={e=>{const opened=openingWorldTouch.current;openingWorldTouch.current=0;if(opened&&performance.now()-opened<750){e.preventDefault();e.stopPropagation();}}} onKeyDown={e=>{openingWorldTouch.current=0;
    if(!modalDrawer||e.key!=='Tab')return;
    const targets=Array.from(e.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href],[tabindex="0"]')).filter(el=>el.getClientRects().length>0);
    if(!targets.length)return;const first=targets[0],last=targets[targets.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
   }}>
    <nav className="tabs panel-tabs" aria-label={currentPanel?.dialog??'Разделы панели'}>
     <button type="button" className="panel-close" data-testid="panel-close" aria-label={contextDrawer?'Закрыть осмотр':schemeDrawer?'Закрыть схему':'Закрыть панель'} onClick={()=>{if(contextDrawer){closeWorldDetail();return;}if(schemeDrawer){closeScheme();return;}if(tab==='orientation'){closeMap();return;}if(tab==='inventory'){leaveBag();return;}closePanel();}}>×</button>
     {currentPanel&&<b className="scheme-caption" data-testid={currentPanel.captionId} tabIndex={-1}>{currentPanel.caption}</b>}
     {panelGroups.map(group=>{const selected=(group.children as readonly PanelTab[]).includes(tab);return <button key={group.tab} data-testid={group.tab==='inventory'?'bag-open-panel':undefined} aria-current={selected?'page':undefined} className={(group.tab==='inventory'?'bag-open-panel ':'')+(selected?'selected':'')} onClick={()=>{if(group.tab==='inventory'){openBag();return;}setTab(group.tab);if(group.tab==='progress')setDialog('');}}><span aria-hidden="true">{group.icon}</span><span>{group.label}{group.tab==='journal'&&<> <b>{s.readings.length+(s.mixture?.length||0)+(s.signal?.length||0)+(s.sleep?.length||0)+(s.charge?.length||0)+(s.body?.length||0)+(s.sensor?.length||0)+(s.ntc?.length||0)+(s.timingRecords?.length||0)+(s.trim?.records.length||0)+(s.shortWork?.records.length||0)}</b></>}</span></button>;})}
    {tab==='sandboxDrive'&&<div className="sandbox-meter-dock" ref={setSandboxMeterDock}/>}
    </nav>
    <aside className="console" aria-label="Содержание панели">
    {!currentPanel&&tab!=='order'&&tab!=='purchase'&&<div className="panel-breadcrumb" aria-label="Текущий раздел">{panelParent(tab)&&<button type="button" className="secondary" data-testid="panel-parent" onClick={backToParent} aria-label="Назад в КПК">‹ КПК</button>}<b>{panelHeading(tab)}</b></div>}
    {tab!=='sandboxDrive'&&!(tab==='inventory'&&bagReturn.current==='sandboxDrive')&&<div className="phase" data-testid="phase" data-phase={s.phase} style={tab!=='order'&&tab!=='purchase'&&tab!=='purchaseVisit'?{display:'none'}:undefined}>{(tab==='purchase'||tab==='purchaseVisit')?<><span className="kicker">ДОПОЛНИТЕЛЬНЫЙ ЗАКАЗ · ОСМОТР</span><strong>{!purchaseUnlocked(s)?'Закрыто':(s.purchaseCareer||purchaseInitial()).stage==='done'?'Отчёт выдан':(s.purchaseCareer||purchaseInitial()).stage==='work'?'Сбор и выводы':'Согласование'}</strong></>:<><span className="kicker">{debugMode?'DEBUG':practice?'ТРЕНИРОВКА':'ТЕКУЩИЙ ЗАКАЗ'} · КАРТОЧКА {String(s.seed+1).padStart(3,'0')}</span><strong>{phaseText[s.phase]}</strong></>}</div>}
    {writerMode==='waiting'&&<div className="task" data-testid="writer-notice"><b>Эта вкладка только для чтения</b><span>Закрой активную игру в другой вкладке, затем активируй эту. Старый прогресс не перезаписывается.</span><button className="secondary" onClick={acquireWriter}>Активировать вкладку</button></div>}
    {dialog&&!isWorldDetail(tab)&&<div role="status" className="message panel-dialog" data-testid="message">{tab==='order'&&s.phase!=='intro'&&s.phase!=='done'?<OrderFeedback state={s} dialog={dialog}/>:<span>{(tab==='bench'&&s.debugActivity!=='compatibility')||tab==='course'?dialog:careerMessage(dialog)}</span>}<button type="button" aria-label="Закрыть реплику" onClick={()=>setDialog('')}>×</button></div>}
    {tab==='sandboxDrive'&&s.sandbox?<SandboxVehicle state={s.sandbox} meterDock={sandboxMeterDock} view={sandboxView} setView={view=>{if(view!==sandboxView)actionJournal.sandboxZone(logMode,logState(),view);setSandboxView(view);}} debug={s.debugActivity==='sandbox'} onAction={action=>panelRun({type:'sandboxWork',action})} close={closeWorldDetail}/>:tab==='orderBoard'?<div className="contact-closeup"><section className="card" data-testid="order-board">
     {storyEnabled&&s.phase==='done'&&available.length?<><h3>Свободные заявки · {available.length}</h3><label className="tiny">Следующий клиент<select aria-label="Выбор следующего заказа" value={chosen} onChange={e=>setNextChoice(Number(e.target.value))}>{available.map(i=><option key={i} value={i}>№{i+1} · {complaint(FAULTS[i],presentation)}</option>)}</select></label>
     {chosen!==undefined&&<div className="task"><b>{customerFor(chosen,presentation)[0]} · {customerFor(chosen,presentation)[1]}</b><span>«{customerFor(chosen,presentation)[3]}»</span></div>}
     {story.trust&&!story.report&&story.candidates.length>0&&<p className="tiny">Мастер предложил для самостоятельной работы: {story.candidates.slice(0,3).map(order=>order.legacyCaseId+' · '+order.complaint).join('; ')}.</p>}
     <button className="primary" data-testid="order-board-select" onClick={()=>{panelRun({type:'nextOrder',seed:chosen});if(logState().phase==='intro'){setNextChoice(null);setTab('order');setDialog(text('text.world.object.notice.selected',presentation));closePanel();}}}>Выбрать заявку</button></>:s.phase==='done'?<p>Нет свободных заявок в этой смене.</p>:<><h3>Текущая заявка</h3><p>{complaint(s.variant,presentation)}</p>{s.phase==='intro'&&<p>{text('text.story.place.master',presentation)}</p>}</>}
     <button className="secondary" onClick={closeWorldDetail}>Вернуться в бокс</button></section></div>:tab==='villageExchange'?<DeferredPanel key={tab} report={reportPanel} dismiss={()=>isWorldDetail(tab)?closeWorldDetail():closePanel()} reload={reloadPanel} reloadLabel={unsavedRef.current?'Скачать сохранение':'Обновить страницу'}><VillageExchange readModules={s.readCourseModules||[]} onRead={id=>panelRun({type:'readCourseModule',id})} close={closeWorldDetail}/></DeferredPanel>:tab==='portableLamp'?<PortableLamp state={portableFixture} run={portableRun} close={closeWorldDetail}/>:tab==='charge'?<div className="contact-closeup">{physicalGeneratorUpgrade?<GeneratorUpgradeService state={s} run={panelRun}/>:<><ChargeOrder state={s} run={panelRun}/><div role="status" className="message" data-testid="message">{s.phase==='done'?careerMessage(s.message):<OrderFeedback state={s} dialog={dialog}/>}</div></>}{physicalCharge&&<button className="secondary" data-testid="charge-back-order" onClick={()=>{setTab('order');setDialog('');requestAnimationFrame(()=>drawerRef.current?.querySelector('[data-testid="order-handover"]')?.scrollIntoView({block:'start'}));}}>К заказу</button>}<button className="secondary" onClick={closeWorldDetail}>{contextReturn.current.tab==='scheme'?'Вернуться к схеме':'Вернуться к машине'}</button></div>:tab==='body'?<div className="contact-closeup"><BodyOrder state={s} run={panelRun}/><div role="status" className="message" data-testid="message">{s.phase==='done'?careerMessage(s.message):<OrderFeedback state={s} dialog={dialog}/>}</div>{physicalBody&&<button className="secondary" data-testid="body-back-order" onClick={()=>{setTab('order');setDialog('');requestAnimationFrame(()=>drawerRef.current?.querySelector('[data-testid="order-handover"]')?.scrollIntoView({block:'start'}));}}>К заказу</button>}<button className="secondary" onClick={closeWorldDetail}>{contextReturn.current.tab==='scheme'?'Вернуться к схеме':'Вернуться к машине'}</button></div>:tab==='gdiService'?<div className="contact-closeup"><GdiService state={s} run={panelRun}/><div role="status" className="message" data-testid="message">{s.message}</div><button className="secondary" onClick={closeWorldDetail}>{contextReturn.current.tab==='scheme'?'Вернуться к схеме':'Вернуться к машине'}</button></div>:tab==='driveService'?<div className="contact-closeup"><DriveService state={s} run={panelRun}/><div role="status" className="message" data-testid="message">{s.message}</div><button className="secondary" onClick={closeWorldDetail}>{contextReturn.current.tab==='scheme'?'Вернуться к схеме':'Вернуться к машине'}</button></div>:tab==='fanService'?<div className="contact-closeup"><FanService state={s} run={panelRun}/><div role="status" className="message" data-testid="message">{s.message}</div><button className="secondary" onClick={closeWorldDetail}>{contextReturn.current.tab==='scheme'?'Вернуться к схеме':'Вернуться к машине'}</button></div>:tab==='idleService'?<div className="contact-closeup"><IdleService state={s} run={panelRun}/><div role="status" className="message" data-testid="message">{s.message}</div><button className="secondary" onClick={closeWorldDetail}>{contextReturn.current.tab==='scheme'?'Вернуться к схеме':'Вернуться к машине'}</button></div>:tab==='vvtService'?<div className="contact-closeup"><VvtService state={s} run={panelRun}/><div role="status" className="message" data-testid="message">{s.message}</div><button className="secondary" onClick={closeWorldDetail}>{contextReturn.current.tab==='scheme'?'Вернуться к схеме':'Вернуться к машине'}</button></div>:tab==='relayUpgradeService'?<div className="contact-closeup"><RelayUpgradeService state={s} run={panelRun}/><button className="secondary" onClick={closeWorldDetail}>{contextReturn.current.tab==='scheme'?'Вернуться к схеме':'Вернуться к машине'}</button></div>:tab==='mappedService'?<div className="contact-closeup"><MappedCoolingService state={s} run={panelRun}/><button className="secondary" data-testid="mapped-back-order" onClick={()=>{setTab('order');setDialog('');requestAnimationFrame(()=>drawerRef.current?.querySelector('[data-testid="order-handover"]')?.scrollIntoView({block:'start'}));}}>К заказу</button><button className="secondary" onClick={closeWorldDetail}>{contextReturn.current.tab==='scheme'?'Вернуться к схеме':'Вернуться к машине'}</button></div>:tab==='keService'?<div className="contact-closeup"><KeService state={s} run={panelRun}/><button className="secondary" data-testid="ke-back-order" onClick={()=>{setTab('order');setDialog('');requestAnimationFrame(()=>drawerRef.current?.querySelector('[data-testid="order-handover"]')?.scrollIntoView({block:'start'}));}}>К заказу</button><button className="secondary" onClick={closeWorldDetail}>{contextReturn.current.tab==='scheme'?'Вернуться к схеме':'Вернуться к машине'}</button></div>:tab==='injectorService'?<div className="contact-closeup"><InjectorService state={s} run={panelRun}/><button className="secondary" data-testid="injector-back-order" onClick={()=>{setTab('order');setDialog('');requestAnimationFrame(()=>drawerRef.current?.querySelector('[data-testid="order-handover"]')?.scrollIntoView({block:'start'}));}}>К заказу</button><button className="secondary" onClick={closeWorldDetail}>{contextReturn.current.tab==='scheme'?'Вернуться к схеме':'Вернуться к машине'}</button></div>:tab==='ignitionService'?<div className="contact-closeup">{physicalIgnitionUpgrade?<IgnitionUpgradeService state={s} run={panelRun}/>:<IgnitionService state={s} run={panelRun}/>}<button className="secondary" onClick={closeWorldDetail}>{contextReturn.current.tab==='scheme'?'Вернуться к схеме':'Вернуться к машине'}</button></div>:tab==='fuseService'?<div className="contact-closeup"><FuseService state={s} run={panelRun} onOrder={()=>{setTab('order');setDialog('');requestAnimationFrame(()=>drawerRef.current?.querySelector('[data-testid="order-handover"]')?.scrollIntoView({block:'start'}));}} feedback={<div role="status" className="message" data-testid="message">{s.message}</div>}/><button className="secondary" onClick={closeWorldDetail}>{contextReturn.current.tab==='scheme'?'Вернуться к схеме':'Вернуться к машине'}</button></div>:tab==='relayService'?<div className="contact-closeup"><RelayService state={s} target={relayTarget} run={panelRun} feedback={<div role="status" className="message" data-testid="message">{s.phase==='done'?careerMessage(s.message):<OrderFeedback state={s} dialog={dialog}/>}</div>}/><div className="control-grid"><button className="secondary" data-testid="relay-back-order" onClick={()=>{setRelayResume({seed:s.seed,target:relayTarget});setTab('order');setDialog('');requestAnimationFrame(()=>drawerRef.current?.querySelector('[data-testid="relay-order-controls"]')?.scrollIntoView({block:'start'}));}}>К заказу</button><button className="secondary" onClick={closeWorldDetail}>{contextReturn.current.tab==='scheme'?'Вернуться к схеме':'Вернуться к машине'}</button></div></div>:tab==='harness'?<div className="contact-closeup"><HarnessRepair state={s} run={panelRun} onOrder={()=>{setTab('order');setDialog('');requestAnimationFrame(()=>drawerRef.current?.querySelector('[data-testid="order-handover"]')?.scrollIntoView({block:'start'}));}} feedback={<div role="status" className="message" data-testid="message">{s.phase==='done'?careerMessage(s.message):<OrderFeedback state={s} dialog={dialog}/>}</div>}/><button className="secondary" onClick={closeWorldDetail}>{contextReturn.current.tab==='scheme'?'Вернуться к схеме':'Вернуться к машине'}</button></div>:tab==='timingService'?<div className="contact-closeup"><TimingService state={s} run={panelRun}/><div role="status" className="message" data-testid="message">{dialog||s.message}</div><button className="secondary" onClick={closeWorldDetail}>{contextReturn.current.tab==='scheme'?'Вернуться к схеме':'Вернуться к машине'}</button></div>:tab==='timingReferenceService'?<div className="contact-closeup"><TimingReferencePost state={s} run={panelRun}/><div role="status" className="message" data-testid="message">{dialog||s.message}</div><button className="secondary" onClick={closeWorldDetail}>{contextReturn.current.tab==='scheme'?'Вернуться к схеме':'Вернуться к машине'}</button></div>:tab==='signalService'?<div className="contact-closeup">{physicalCkp?<CkpService state={s} run={panelRun}/>:<SignalService state={s} run={panelRun}/>}<div role="status" className="message" data-testid="message">{dialog||s.message}</div><button className="secondary" data-testid="signal-back-order" onClick={()=>{setTab('order');setDialog('');requestAnimationFrame(()=>drawerRef.current?.querySelector('[data-testid="order-handover"]')?.scrollIntoView({block:'start'}));}}>К заказу</button><button className="secondary" onClick={closeWorldDetail}>{contextReturn.current.tab==='scheme'?'Вернуться к схеме':'Вернуться к машине'}</button></div>:tab==='mechanicalService'?<div className="contact-closeup"><MechanicalPost state={s} run={panelRun}/><div role="status" className="message" data-testid="message">{dialog||s.message}</div><button className="secondary" onClick={closeWorldDetail}>{contextReturn.current.tab==='scheme'?'Вернуться к схеме':'Вернуться к машине'}</button></div>:tab==='mixtureService'?<div className="contact-closeup"><TrimOrder state={s} run={panelRun} smoke={panelSmoke} scannerOnly={contextAnchor.current==='scannerCabin'}/><div role="status" className="message" data-testid="message">{dialog||s.message}</div><button className="secondary" onClick={closeWorldDetail}>{contextReturn.current.tab==='scheme'?'Вернуться к схеме':'Вернуться к машине'}</button></div>:tab==='sleepService'?<div className="contact-closeup"><SleepService state={s} run={panelRun}/><div role="status" className="message" data-testid="message">{dialog||s.message}</div><button className="secondary" data-testid="sleep-back-order" onClick={()=>{setTab('order');setDialog('');requestAnimationFrame(()=>drawerRef.current?.querySelector('[data-testid="order-handover"]')?.scrollIntoView({block:'start'}));}}>К заказу</button><button className="secondary" onClick={closeWorldDetail}>{contextReturn.current.tab==='scheme'?'Вернуться к схеме':'Вернуться к машине'}</button></div>:tab==='sensorService'?<div className="contact-closeup"><SensorService state={s} run={panelRun}/><div role="status" className="message" data-testid="message">{dialog||s.message}</div><button className="secondary" data-testid="sensor-back-order" onClick={()=>{setTab('order');setDialog('');requestAnimationFrame(()=>drawerRef.current?.querySelector('[data-testid="order-handover"]')?.scrollIntoView({block:'start'}));}}>К заказу</button><button className="secondary" onClick={closeWorldDetail}>{contextReturn.current.tab==='scheme'?'Вернуться к схеме':'Вернуться к машине'}</button></div>:tab==='ntc'?<div className="contact-closeup"><NtcWork state={s} run={panelRun}/><div role="status" className="message" data-testid="message">{dialog||s.message}</div><button className="secondary" data-testid="ntc-back-order" onClick={()=>{setTab('order');setDialog('');requestAnimationFrame(()=>drawerRef.current?.querySelector('[data-testid="order-handover"]')?.scrollIntoView({block:'start'}));}}>К заказу</button><button className="secondary" onClick={closeWorldDetail}>{contextReturn.current.tab==='scheme'?'Вернуться к схеме':'Вернуться к машине'}</button></div>:tab==='contact'?<div className="card contact-closeup">{physicalGround||physicalStarter?<GroundService state={s} run={panelRun} onOrder={()=>{setTab('order');setDialog('');requestAnimationFrame(()=>drawerRef.current?.querySelector('[data-testid="order-handover"]')?.scrollIntoView({block:'start'}));}}/>:<><ContactInspection state={s} run={panelRun}/><div role="status" className="message" data-testid="message"><OrderFeedback state={s} dialog={dialog}/></div></>}<button className="secondary" onClick={closeContact}>{contextReturn.current.tab==='scheme'?'Вернуться к схеме':'Вернуться к машине'}</button></div>:tab==='orientation'?<OrientationPanel onClose={closeMap} presentation={presentation}/>:tab==='tuningDesk'?<DeferredPanel key={tab} report={reportPanel} dismiss={()=>isWorldDetail(tab)?closeWorldDetail():closePanel()} reload={reloadPanel} reloadLabel={unsavedRef.current?'Скачать сохранение':'Обновить страницу'}><TuningCareer state={s} onAction={action=>panelRun({type:'tuningCareer',action})}/><button className="secondary" data-testid="tuning-desk-close" onClick={closeWorldDetail}>Вернуться в бокс</button></DeferredPanel>:tab==='purchaseVisit'?<DeferredPanel key={tab} report={reportPanel} dismiss={()=>isWorldDetail(tab)?closeWorldDetail():closePanel()} reload={reloadPanel} reloadLabel={unsavedRef.current?'Скачать сохранение':'Обновить страницу'}><PurchasePanel key={purchaseSource??'buyer'} state={s} source={purchaseSource} onAction={purchaseSource?undefined:action=>panelRun({type:'purchaseCareer',action})} onBack={closeWorldDetail}/></DeferredPanel>:tab==='purchase'?<DeferredPanel key={tab} report={reportPanel} dismiss={()=>isWorldDetail(tab)?closeWorldDetail():closePanel()} reload={reloadPanel} reloadLabel={unsavedRef.current?'Скачать сохранение':'Обновить страницу'}><PurchasePanel state={s} onBack={()=>setTab('progress')}/></DeferredPanel>:tab==='donors'?<DeferredPanel key={tab} report={reportPanel} dismiss={()=>isWorldDetail(tab)?closeWorldDetail():closePanel()} reload={reloadPanel} reloadLabel={unsavedRef.current?'Скачать сохранение':'Обновить страницу'}><DonorYard state={s} selected={donor} physical={donorPhysical} onSelect={setDonor} close={closeWorldDetail} onCarry={id=>{if(donorPhysical&&donorEligible(s.compatCareer,donor,compatUnlocked(s))&&id===donorRecord(donor).candidate){panelRun({type:'compatCareer',action:{type:'select',id}});closeWorldDetail();setDialog(text('text.world.donorJournal.selected',presentation));}}}/></DeferredPanel>:tab==='compatBench'?<DeferredPanel key={tab} report={reportPanel} dismiss={()=>isWorldDetail(tab)?closeWorldDetail():closePanel()} reload={reloadPanel} reloadLabel={unsavedRef.current?'Скачать сохранение':'Обновить страницу'}><CompatCareerPanel state={s} physical onAction={action=>panelRun({type:'compatCareer',action})}/><button className="secondary" data-testid="compat-bench-close" onClick={closeWorldDetail}>{text('text.world.donorJournal.return',presentation)}</button></DeferredPanel>:tab==='scheme'?<OrderDiagram state={s} run={panelRun} onBack={closeScheme} backLabel={schemeFromWorld.current?'Вернуться к машине':undefined} inspectActions={schemeInspectionActions} onReference={()=>setTab('terminals')}/>:tab==='course'?<DeferredPanel key={tab} report={reportPanel} dismiss={()=>isWorldDetail(tab)?closeWorldDetail():closePanel()} reload={reloadPanel} reloadLabel={unsavedRef.current?'Скачать сохранение':'Обновить страницу'}><CoursePanel key={courseFocus??'catalog'} state={campaign} readModules={s.readCourseModules||[]} focusId={courseFocus} onRead={id=>panelRun({type:'readCourseModule',id})} onReturn={returnFromCourse} onBrowse={()=>setCourseFocus(null)}/></DeferredPanel>:tab==='cafeAdapter'?<CafeQuest state={s} onAction={action=>panelRun({type:'cafeQuest',action})} close={closeWorldDetail}/>:tab==='terminals'?<TerminalReference/>:tab==='progress'?<Progress presentation={presentation} state={campaign} onPractice={startPractice} onReference={()=>setTab('terminals')} onCourse={()=>{setCourseFocus(null);setTab('course');}} onPurchase={()=>{setTab('purchase');setDialog('');}} storyEnabled={storyEnabled} onStoryEnding={choice=>panelRun({type:'storyChoose',choice})}/>:tab==='inventory'?<div className="card inventory">
      <span className="kicker">ЛИЧНЫЙ НАБОР · ИГРОВЫЕ РУБЛИ</span><h2>Инструменты и каталог</h2>
      {bagReturn.current==='sandboxDrive'&&s.sandbox?<><div className="inventory-row"><span className="item-icon">V⎓</span><div><b>{text('text.tool.multimeter.name',presentation)}</b><button data-testid="bag-meter" aria-label={s.sandbox.meterHeld?'Убрать мультиметр':'Взять мультиметр'} aria-pressed={s.sandbox.meterHeld} onClick={()=>{panelRun({type:'sandboxWork',action:{type:s.sandbox!.meterHeld?'returnMeter':'takeMeter'}});leaveBag();}}>{s.sandbox.meterHeld?'Убрать':'Взять'}</button></div></div><div className="inventory-row"><span className="item-icon">▤</span><div><b>{text('text.sandbox.valve.gaugeTitle')}</b><button data-testid="bag-feeler" aria-pressed={!!s.sandbox.feelerHeld} onClick={()=>{panelRun({type:'sandboxWork',action:{type:s.sandbox!.feelerHeld?'returnFeeler':'takeFeeler'}});leaveBag();}}>{s.sandbox.feelerHeld?'Убрать':'Взять'}</button></div></div><div className="inventory-row"><span className="item-icon">≋</span><div><b>{text('text.sandbox.intake.tracerName')}</b><button data-testid="bag-tracer" aria-pressed={!!s.sandbox.tracerHeld} onClick={()=>{panelRun({type:'sandboxWork',action:{type:s.sandbox!.tracerHeld?'returnTracer':'takeTracer'}});leaveBag();}}>{s.sandbox.tracerHeld?'Убрать':'Взять'}</button></div></div><div className="inventory-row"><span className="item-icon">↯</span><div><b>{text('text.sandbox.timing.tool')}</b><button data-testid="bag-strobe" aria-pressed={!!s.sandbox.timing?.held} onClick={()=>{panelRun({type:'sandboxWork',action:{type:'timing',action:{type:s.sandbox!.timing?.held?'return':'take'}}});leaveBag();}}>{s.sandbox.timing?.held?'Убрать':'Взять'}</button></div></div>{sandboxView==='harness'&&s.sandbox.harness&&HARNESS_TOOLS.filter(t=>s.sandbox!.harness!.work.phase==='locate'?['receiver','tester','cutters'].includes(t):!['receiver','tester'].includes(t)).map(t=>{const held=s.sandbox!.harness!.held&&s.sandbox!.harness!.work.tool===t;return <div key={t} className="inventory-row"><span className="item-icon">⌁</span><div><b>{HARNESS_TOOL_LABELS[t]}</b><button data-testid={'bag-harness-'+t} aria-pressed={held} onClick={()=>{panelRun({type:'sandboxWork',action:held?{type:'returnHarnessTool'}:{type:'harness',action:{type:'tool',tool:t}}});leaveBag();}}>{held?'Убрать':'Взять'}</button></div></div>;})}</>:<><div className="inventory-row"><span className="item-icon">V⎓</span><div><b>{text('text.tool.multimeter.name',presentation)}</b><button data-testid="bag-meter" aria-label={(physicalMapped?s.mappedWork?.meterHeld:s.tool)?'Убрать мультиметр':'Взять мультиметр'} aria-pressed={physicalMapped?!!s.mappedWork?.meterHeld:s.tool} disabled={physicalMapped?!!s.mappedWork?.meterPoint||s.phase==='done':!s.tool&&(noMeter(s.variant)||!jumperAllowsHandheld(s)||!!(s.lampMode&&(s.red||s.black))||!!s.injectorWork||physicalIgnition||physicalIgnitionUpgrade||!['diagnose','repair','retest'].includes(s.phase))} onClick={()=>bagEquip(physicalMapped?{type:'mappedWork',action:{type:s.mappedWork?.meterHeld?'return':'take',tool:'meter'}}:{type:s.tool?'returnTool':'takeTool'})}>{(physicalMapped?s.mappedWork?.meterHeld:s.tool)?'Убрать':'Взять'}</button></div></div>
      <div className="inventory-row"><span className="item-icon lamp-icon">◉</span><div><b>Контрольная лампа 12 В</b><small data-testid="lamp-owned">{s.ownedLamp?'Куплена':'Не куплена'}</small><button data-testid="bag-lamp" aria-label={s.lampMode?'Убрать контрольку':'Взять контрольную лампу'} aria-pressed={!!s.lampMode} disabled={!s.lampMode&&(!controlLampAvailable(s)||!jumperAllowsHandheld(s)||!!(s.tool&&(s.red||s.black||s.clampWire)))} onClick={()=>bagEquip({type:s.lampMode?'returnLamp':'takeLamp'})}>{s.lampMode?'Убрать':'Взять'}</button></div></div>
      <div className="inventory-row"><span className="item-icon">⌁</span><div><b>Защищённая перемычка</b>{s.jumper?.first&&<small>{s.jumper.second?'Подключена к цепи':'1 зажим подключён'}</small>}<button data-testid="bag-jumper" aria-label={s.jumper?'Убрать перемычку':'Взять перемычку'} aria-pressed={!!s.jumper} disabled={s.jumper?jumperAttached(s)&&!s.isolated:!jumperAvailable(s)||s.tool||!!s.lampMode} onClick={()=>bagEquip({type:s.jumper?'returnJumper':'takeJumper'})}>{s.jumper?'Убрать':'Взять'}</button></div></div>
      {physicalCkp&&s.ckpWork&&<div className="inventory-row"><span className="item-icon">∿</span><div><b>Осциллограф</b><button data-testid="bag-ckp-scope" aria-label={s.ckpWork.held?'Убрать осциллограф':'Взять осциллограф'} aria-pressed={s.ckpWork.held} disabled={s.phase==='done'} onClick={()=>bagEquip({type:'ckpWork',action:{type:s.ckpWork!.held?'return':'take'}})}>{s.ckpWork.held?'Убрать':'Взять'}</button></div></div>}
      {physicalMapped&&s.mappedWork&&<div className="inventory-row"><span className="item-icon">▣</span><div><b>Сканер Simos</b><button data-testid="bag-mapped-scanner" aria-label={s.mappedWork.scannerHeld?'Убрать сканер':'Взять сканер'} aria-pressed={s.mappedWork.scannerHeld} disabled={s.mappedWork.scannerConnected||s.phase==='done'} onClick={()=>bagEquip({type:'mappedWork',action:{type:s.mappedWork!.scannerHeld?'return':'take',tool:'scanner'}})}>{s.mappedWork.scannerHeld?'Убрать':'Взять'}</button></div></div>}
      {physicalKe&&s.keWork&&<div className="inventory-row"><span className="item-icon">◴</span><div><b>{KE_SERVICE.tool}</b><button data-testid="bag-ke" aria-label={s.keWork.held?'Убрать манометр':'Взять манометр'} aria-pressed={s.keWork.held} disabled={s.keWork.connected||s.phase==='done'} onClick={()=>bagEquip({type:'keWork',action:{type:s.keWork!.held?'return':'take'}})}>{s.keWork.held?'Убрать':'Взять'}</button></div></div>}
      {physicalInjector&&s.injectorWork&&<div className="inventory-row"><span className="item-icon">⊙</span><div><b>Тестер форсунок</b>{s.injectorWork.connected&&<small>Подключён</small>}<button data-testid="bag-injector" aria-label={s.injectorWork.held?'Убрать тестер':'Взять тестер'} aria-pressed={s.injectorWork.held} disabled={s.injectorWork.connected||s.phase==='done'} onClick={()=>bagEquip({type:'injectorWork',action:{type:s.injectorWork!.held?'return':'take'}})}>{s.injectorWork.held?'Убрать':'Взять'}</button></div></div>}
      {harnessWorldActive(s)&&<div className="card"><b>Инструменты жгута</b><div className="control-grid">{HARNESS_TOOLS.filter(t=>t!=='inspect').map(t=>{const h=harnessWorldState(s),held=h.held!==false&&h.tool===t;return <div key={t} className="inventory-row"><span className="item-icon">⌁</span><div><b>{HARNESS_TOOL_LABELS[t]}</b><button data-testid={'bag-harness-'+t} aria-pressed={held} onClick={()=>bagEquip({type:'harness',action:held?{type:'returnTool'}:{type:'tool',tool:t}})}>{held?'Убрать':'Взять'}</button></div></div>;})}</div></div>}
      {s.variant==='doorHarness'&&s.doorWork&&(physicalDoorHarness?['diagnose','repair','retest'].includes(s.phase):s.phase==='repair'&&s.guess==='doorHarness')&&<div className="card"><b>Инструменты X2</b>{(Object.entries(CONNECTOR_TOOLS) as [ConnectorTool,string][]).filter(([tool])=>!physicalDoorHarness||tool!=='inspect').map(([tool,label])=>{const held=s.doorWork?.connector.held!==false&&s.doorWork?.connector.tool===tool;return <div className="inventory-row" key={tool}><span className="item-icon">⌁</span><div><b>{label}</b><button data-testid={'bag-connector-'+tool} aria-pressed={held} onClick={()=>bagEquip({type:'connector',action:physicalDoorHarness&&held?{type:'returnTool'}:{type:'tool',tool}})}>{held?'Убрать':'Взять'}</button></div></div>;})}</div>}
      {!s.ownedLamp&&(!s.shopKnown?<p>Каталог пока закрыт. Выйди во двор, пройди через боковую калитку на улицу Мира, зайди в «Радиатор» и поговори с Сергеем.</p>:<><p>Индикатор полярности и отдельная нагрузочная проба 6 Ом на клеммах правой фары. Не заменяет мультиметр.</p><button className="primary" disabled={s.cash<LAMP_PRICE} onClick={()=>panelRun({type:'buyLamp'})}>{`Купить контрольную лампу · ${LAMP_PRICE} ₽`}</button>{s.cash<LAMP_PRICE&&<p className="tiny">Пока не хватает игровых рублей. Заказы не требуют покупки.</p>}</>)}
</>}
<button className="secondary" onClick={()=>bagReturn.current==='sandboxDrive'?leaveBag():setTab('order')}>Вернуться к заказу</button></div>:tab==='benchDesk'?<><div className="lab-mode-grid"><button className={benchMode==='voltage'?'active-control':''} onClick={()=>setBenchMode('voltage')}>Падение напряжения</button><button className={benchMode==='protection'?'active-control':''} onClick={()=>setBenchMode('protection')}>Защита F2</button><button className={benchMode==='courseLabs'?'active-control':''} onClick={()=>setBenchMode('courseLabs')}>Лабораторные курса</button></div>{benchMode==='voltage'?<Bench/>:benchMode==='protection'?<ProtectionBench/>:<DeferredPanel key={tab} report={reportPanel} dismiss={()=>isWorldDetail(tab)?closeWorldDetail():closePanel()} reload={reloadPanel} reloadLabel={unsavedRef.current?'Скачать сохранение':'Обновить страницу'}><CourseLabs completed={s.courseBadges||[]} onComplete={lab=>panelRun({type:'completeCourseLab',lab})}/></DeferredPanel>}<button className="secondary" data-testid="bench-desk-close" onClick={closeWorldDetail}>Вернуться в бокс</button></>:tab==='advancedLab'?<><DeferredPanel key={tab} report={reportPanel} dismiss={()=>isWorldDetail(tab)?closeWorldDetail():closePanel()} reload={reloadPanel} reloadLabel={unsavedRef.current?'Скачать сохранение':'Обновить страницу'}><AdvancedLab completed={s.advancedBadges||[]} onComplete={lab=>panelRun({type:'completeLab',lab})}/></DeferredPanel><button className="secondary" data-testid="advanced-lab-close" onClick={closeWorldDetail}>Вернуться в бокс</button></>:tab==='bench'?(s.debugActivity==='compatibility'?<DeferredPanel key={tab} report={reportPanel} dismiss={()=>isWorldDetail(tab)?closeWorldDetail():closePanel()} reload={reloadPanel} reloadLabel={unsavedRef.current?'Скачать сохранение':'Обновить страницу'}><CompatCareerPanel state={s} onAction={action=>panelRun({type:'compatCareer',action})}/></DeferredPanel>:<div className="card" data-testid="bench-guide"><h2>{text('text.world.bench.guide.title',presentation)}</h2><p>{text('text.world.object.bench.line',presentation)}</p><p>{text('text.world.object.advancedLab.line',presentation)}</p><small>{text('text.world.bench.guide.hint',presentation)}</small></div>):tab==='journal'?<div className="card journal">
     <div className="task"><b>Лог действий</b><span>Хранится только в этом браузере. Скачай файл и отправь вручную, если нужен разбор проблемы.</span><button type="button" className="secondary" data-testid="journal-action-log" onClick={()=>void exportActionLog()}>Скачать лог действий</button></div>
     <h2>Записанные измерения</h2>{timing?<ol>{(s.timingRecords||[]).map((r,i)=><li key={i}><span>{timingRecordText(r)}</span><small>{r.afterRepair?'после':'до'} ремонта</small></li>)}</ol>:ntc?<ol>{(s.ntc||[]).map((r,i)=><li key={i}><span>{ntcRecordText(r)}</span><small>{r.afterRepair?'после':'до'}</small></li>)}</ol>:sensor?<ol>{(s.sensor||[]).map((r,i)=><li key={i}><span>{sensorRecordText(r)}</span><small>{r.afterRepair?'после':'до'}</small></li>)}</ol>:body?<ol>{(s.body||[]).map((r,i)=><li key={i}><span>{bodyRecordText(r)}</span><small>{r.afterRepair?'после':'до'}</small></li>)}</ol>:charge?<ol>{(s.charge||[]).map((r,i)=><li key={i}><span>{chargeRecordText(r)}</span><small>{r.afterRepair?'после':'до'}</small></li>)}</ol>:sleep?<ol>{(s.sleep||[]).map((r,i)=><li key={i}><span>{sleepRecordText(r)}</span><small>{r.minutes} мин · {r.afterRepair?'после':'до'}</small></li>)}</ol>:signal?<ol>{(s.signal||[]).map((r,i)=><li key={i}><span>{signalRecordText(r)}</span><small>{r.afterRepair?'после':'до'} ремонта</small></li>)}</ol>:mixture?<ol>{(s.trim?.records||[]).map((r,i)=><li key={'trim'+i}><span>{trimRecordText(r)}</span><small>{r.afterRepair?'после':'до'} ремонта</small></li>)}{(s.mixture||[]).map((r,i)=><li key={i}><span>{recordText(r)}</span><small>{r.afterRepair?'после':'до'} ремонта</small></li>)}</ol>:s.readings.length===0?<p>Пока нет записей. Сними показания мультиметра.</p>:<ol>{s.readings.map((m,i)=><li key={i}><strong>{m.value.toFixed(2)} В</strong><span>{POINTS[m.red]} → {POINTS[m.black]}</span><small>{m.lights?'под нагрузкой':'без нагрузки'} · {m.afterRepair?'после':'до'} ремонта</small></li>)}</ol>}
     {s.doorWork&&<><h3>Повторяемость работы привода</h3><ol>{[...s.doorWork.before.map(r=>'До: '+r.position+' · '+r.voltage.toFixed(2)+' В'),...s.doorWork.after.map(r=>'После: '+r.position+' · '+r.voltage.toFixed(2)+' В'),...(s.variant==='doorHarness'?connectorArchive(s.doorWork.connector):[])].map((x,i)=><li key={i}>{x}</li>)}</ol></>}{s.shortWork&&<><h3>Проверка ответвлений F1</h3><ol>{s.shortWork.records.map((r,i)=><li key={i}>{shortText(r)}</li>)}</ol></>}{s.harness&&<><h3>Трассировка жгута</h3><ol>{Object.entries(s.harness.tones).map(([n,v])=><li key={n}>{n}: {toneLabel(v!)}</li>)}{Object.entries(s.harness.sections).map(([id,v])=><li key={id}>{sectionLabel(id as import('./harnessModel').HarnessSegment)}: {sectionResultLabel(v!)}</li>)}</ol></>}
     <button className="secondary" onClick={()=>setTab('order')}>Вернуться к заказу</button>
    </div>:<>
     <div className="card order"><span className="kicker">ИГОРЬ САНЫЧ · МАСТЕР</span>
      {practice&&<div className="task"><b>Тренировка без начисления XP</b><span>Основной заказ и архив защищены. <button className="secondary" onClick={exitPractice}>Выйти из практики</button></span></div>}
      <h2>{arriving?text('text.story.arrival.heading'):s.phase==='intro'&&!completedSeeds(campaign).length?'Добро пожаловать':complaint(s.variant,presentation)}</h2>{arriving?<div className="task" data-testid="arrival-orientation"><b>{text('text.story.arrival.goal')}</b><span>{text('text.story.arrival.route')}</span><button type="button" className="primary" onClick={openMap}>{text('text.world.orientation.open')}</button><small>{text('text.story.arrival.shortcut')}</small><button type="button" className="secondary" data-testid="arrival-travel-workshop" onClick={()=>{setSpawn('workshop');setTab('order');setDialog(text('text.story.place.master',presentation));closePanel();}}>{text('text.story.arrival.travel')}</button></div>:<div className="task" data-testid="client-card" data-order-uid={requireOrder(s.seed).uid} data-customer-uid={requireOrder(s.seed).customerUid} data-vehicle-uid={requireOrder(s.seed).vehicleUid}><b>{customerFor(s.seed,presentation)[0]} · {customerFor(s.seed,presentation)[1]}</b><span>«{customerFor(s.seed,presentation)[3]}»</span><VehiclePassport seed={s.seed} presentation={presentation}/></div>}
      {!arriving&&s.phase==='intro'&&<p data-testid={firstOrder?'first-order-guidance':'order-acceptance-guidance'}>{storyEnabled?text('text.story.place.master',presentation):'«Следующая машина в боксе. Сначала поговори с клиентом и выбери приборы».'}</p>}
      {storyEnabled&&(s.phase==='intro'||s.phase==='done')&&<div className="task" data-testid="story-teaser"><b>{story.ending?'Твоё место в Берёзовке':story.stage==='offer'?'Мастер готов обсудить будущее':story.stage==='final'?'Самостоятельный заказ':'Твой путь в Берёзовке'}</b>{story.stage==='arrival'&&!arriving&&<span>{text(STORY.arrivalTextUid as TextUid)}</span>}<span>{Math.min(story.count,STORY.readyOrders)}/{STORY.readyOrders} заказов · {Math.min(story.systems,STORY.readySystems)}/{STORY.readySystems} системы для основной истории</span><button className="secondary" data-testid="story-open" onClick={()=>{setTab('progress');setDialog('');}}>{story.ending?'Открыть эпилог':'Открыть сюжет и цели'}</button></div>}
      {s.phase==='intro'&&(practice||debugMode)&&<button className="primary" onClick={()=>panelRun({type:'start',seed:s.seed})}>Принять заказ</button>}
      {s.phase!=='intro'&&s.phase!=='done'&&<button className="secondary" data-testid="order-scheme-open" onClick={openScheme}>Схема текущего заказа</button>}
      {s.phase==='diagnose'&&!freePhysical&&<div className="task"><strong>Установи причину</strong><span>{physicalRelay?'Осмотри реле K1 и командную цепь S1.':physicalHarness?'Осмотри жгут и найди повреждённый участок.':physicalCharge?'Сравни напряжение и пульсации генератора в рабочих режимах.':physicalTiming?'Сравни цель ЭБУ, событие искры, температуру и фазовую опору.':physicalSignal?'Сравни сигнал до и после соединения, вклад цилиндров и независимый архив.':physicalMixture?'Сравни коррекции, герметичность и подачу на ХХ и нагрузке.':physicalSleep?'Сравни ток и статус сна, затем защищённые ветви.':physicalSensor?'Сравни опору и сигналы до и после соединений. Записи по желанию.':physicalNtc?'Сравни показание ECT с независимой температурой, напряжение и сопротивление.':physicalBody?'Сравни работу стеклоподъёмника при движении двери. Записи по желанию.':hintGoal(s.variant,false)}</span></div>}
      {s.phase==='repair'&&!freePhysical&&<div className="task"><strong>Ремонт разрешён</strong><span>{physicalRelay?'Выполни работу на выбранном узле и собери его.':physicalHarness?'Выполни физическую работу на выбранном участке, проверь оба стыка и собери разъёмы.':timing?'Останови архив, сними щупы и отключи питание для работы с входом или передачи на профильный пост.':ntc?'Выключи цепь ECT, сними щупы и отключи питание перед ремонтом.':sensor?'Останови датчики и отключи питание для работы с контактами.':body?(physicalDoorHarness?'Работа с разъёмом X2 у двери.':'Осмотри механизм и направляющие при отключённом питании.'):physicalCharge?'Работа с генератором в крупном плане.':charge?'Останови двигатель и отключи питание, затем устрани согласованную причину.':sleep?'Работа с предохранителями и модулями только при отключённом питании.':signal?'Работа с сигнальными контактами у подключённого узла или профильный пост.':mixture?'Останови двигатель и отключи питание для работы с деталями.':starting?(freePhysical?'Останови пуск, сними щупы и отключи питание перед работой.':'Останови пуск, сними щупы, отключи питание цепи. Устрани согласованный дефект.'):(freePhysical?'Выключи фары, сними щупы и отключи питание перед работой.':'Выключи фары, сними щупы, отключи питание цепи. Устрани согласованный дефект.')}</span></div>}
      {s.phase!=='intro'&&s.phase!=='done'&&(body||charge)&&<MentorGuidance/>}
      {s.phase==='retest'&&!freePhysical&&<div className="task"><strong>Проверь работу</strong><span>{hintGoal(s.variant,true)}</span></div>}
      {s.phase==='done'&&<div className="success"><b>✓ Заказ завершён</b><span>{physicalStarter?'Работа выполнена, пусковая цепь восстановлена.':(physicalGeneratorUpgrade||physicalCharge)?'Работа выполнена, зарядка под нагрузкой восстановлена.':physicalGdi?'Работа выполнена, подача топлива восстановлена.':physicalDrive?'Работа выполнена, переключение подтверждено.':physicalFan?'Работа выполнена, две скорости восстановлены.':physicalIdle?'Работа выполнена, холостой ход восстановлен.':physicalVvt?'Работа выполнена, переключение фаз восстановлено.':physicalCkp?(isEgsSignalCase(s.variant)?'Работа выполнена, сигналы EGS восстановлены.':isNissanCkp(s.variant)?'Работа выполнена, диагностический монитор восстановлен.':'Работа выполнена, двигатель запускается.'):physicalMapped?'Работа выполнена, температурный режим под нагрузкой восстановлен.':physicalKe?'Работа выполнена, горячий пуск восстановлен.':physicalInjector?'Работа выполнена, двигатель работает ровно.':(physicalIgnition||physicalIgnitionUpgrade)?'Работа выполнена, двигатель запускается.':physicalTiming?'Работа выполнена, угловой режим и входы восстановлены.':physicalSignal?'Работа выполнена, сигналы и двигатель восстановлены.':physicalMixture?'Работа выполнена, герметичность и подача восстановлены.':physicalSleep?'Работа выполнена, ток покоя нормальный.':physicalSensor?'Работа выполнена, сигналы датчиков восстановлены.':physicalNtc?'Работа выполнена, ECT показывает температуру правильно.':physicalBody?'Работа выполнена, стеклоподъёмник работает.':freePhysical?'Работа выполнена, свет восстановлен.':'Диагноз подтверждён измерением, ремонт проверен.'}</span>{debugMode?<span data-testid="debug-complete">DEBUG · работа выполнена, XP не начислен. Следующая карточка через консоль.</span>:practice?<button className="primary" onClick={exitPractice}>Вернуться к основной смене</button>:available.length?<span data-testid="next-order-guidance">{text('text.world.object.notice.next',presentation)} Свободных заявок: {available.length}.</span>:<span data-testid="campaign-end">Первые {FAULTS.length} заказов завершены. Новые системы появятся в следующих сборках. Стенд остаётся доступным.</span>}</div>}
     </div>
     {s.phase!=='intro'&&s.phase!=='done'&&(physicalDrive?<div className="card" data-testid="drive-world-info"><span className="kicker">М31 · ПОЛНЫЙ ПРИВОД</span><p>Сравни запрос режима, движение муфты и индикацию.</p></div>:physicalFan?<div className="card" data-testid="fan-world-info"><span className="kicker">М14 · ОХЛАЖДЕНИЕ</span><p>Сравни запрошенную скорость и фактический поток воздуха.</p></div>:physicalIdle?<div className="card" data-testid="idle-world-info"><span className="kicker">М21 · РХХ</span><p>Сравни работу двигателя при нажатой и отпущенной педали.</p></div>:physicalGdi?<div className="card" data-testid="gdi-world-info"><span className="kicker">М23 · {isDpfCase(s.variant)?'DPF':'GDI'}</span><h3>Мотор плохо тянет</h3><p>{isDpfCase(s.variant)?'Сравни независимый перепад и показание G450 на сухом посту при одинаковом потоке.':'Сравни работу на холостом ходу и под нагрузкой. Две ступени подачи можно наблюдать на сухом измерительном посту под капотом.'}</p></div>:physicalVvt?<div className="card" data-testid="vvt-world-info"><span className="kicker">М46 · ДВУХПОЗИЦИОННОЕ VVT</span><h3>Мотор плохо тянет</h3><p>Сравни холостой ход и нагрузку, электрическую команду и фактический отклик фаз. Измеряй у клапана под капотом; схема справочная.</p></div>:timing?<TimingOrder state={s} run={panelRun}/>:ntc?<NtcOrder state={s} run={panelRun}/>:sensor?<SensorOrder state={s} run={panelRun}/>:body?<BodySummary state={s}/>:physicalGeneratorUpgrade?<div className="card" data-testid="genupgrade-world-info"><h3>Инженерная адаптация у машины</h3><p>У генератора под капотом открой крупный план. Режимы двигателя — в HUD. Сравни баланс АКБ, подбери согласованный донор, привод и электрические интерфейсы. Схема справочная.</p><MentorGuidance state={s}/></div>:charge?<ChargeSummary state={s}/>:sleep?<SleepOrder state={s} run={panelRun}/>:signal?<SignalOrder state={s} run={panelRun}/>:mixture?(s.trim?<TrimSummary state={s}/>:<MixtureOrder state={s} run={panelRun} smoke={panelSmoke}/>):physicalRelayUpgrade?<div className="card" data-testid="upgrade-world-info"><h3>Инженерная адаптация у машины</h3><p>У правой фары открой крупный план. Сначала проверь исходную цепь, затем собери релейный поджгут: комплект, смета и контроль штатной команды. Схема справочная.</p><MentorGuidance state={s}/></div>:physicalCkp?<div className="card" data-testid="ckp-world-info"><h3>Работа у машины</h3><p>{isEgsSignalCase(s.variant)?'Архив запускается в HUD. Осциллограф в сумке, точки у разъёма АКПП.':isNissanCkp(s.variant)?'Пуск в HUD. Проверь сигналы вращения двигателя у адаптера Nissan; осциллограф в сумке.':'Пуск в HUD. Для проверки синхронизации подойди к ДПКВ под капотом; осциллограф в сумке.'}</p><MentorGuidance state={s}/></div>:physicalMapped?<div className="card" data-testid="mapped-world-info"><h3>Работа у машины</h3><p>У термостата F265 под капотом открой сухой макет. Сканер и мультиметр в сумке. Пуск и остановка в HUD.</p><MentorGuidance state={s}/></div>:physicalKe?<div className="card" data-testid="ke-world-info"><h3>Работа у машины</h3><p>Сухой стенд KE рядом с машиной. Манометр в сумке; пуск и остановка в HUD. Схема справочная.</p><MentorGuidance state={s}/></div>:physicalInjector?<div className="card" data-testid="injector-world-info"><h3>Работа у машины</h3><p>{isCentralInjector(s.variant)?'Пуск и остановка — в HUD. Тестер в сумке, центральный узел впрыска под капотом.':'Пуск и остановка — в HUD. Тестер в сумке, работа у рампы.'} Щелчок подтверждает только электрический отклик.</p><MentorGuidance state={s}/></div>:physicalIgnitionUpgrade?<div className="card" data-testid="ignupgrade-world-info"><h3>Инженерная адаптация у машины</h3><p>У распределителя под капотом открой крупный план. Проверь снятый штатный узел, подбери согласованный комплект БСЗ и проверь запуск через HUD. В КПК — справочная информация.</p><MentorGuidance state={s}/></div>:physicalIgnition?<div className="card" data-testid="ignition-world-info"><h3>Работа у машины</h3><p>{isElectronicIgnition(s.variant)?'У модуля зажигания под капотом открой крупный план.':'У распределителя под капотом открой крупный план.'} Пуск и остановка — в HUD, снятие деталей и проверка — у узла. Схема в КПК справочная.</p><MentorGuidance state={s}/></div>:physicalStarter&&s.variant==='battery'?<div className="card" data-testid="starter-battery-world-info"><h3>Работа у машины</h3><p>У АКБ под капотом открой крупный план. Пусковая нагрузка — в HUD. Сравни показания АКБ, при необходимости используй зарядное устройство. Записи по желанию.</p><MentorGuidance state={s}/></div>:starterProfile?<div className="card" data-testid={starterProfile.prefix+'-world-info'}><h3>Работа у машины</h3><p>{starterProfile.repairInfo} Пусковая нагрузка — в HUD. Записи по желанию.</p><MentorGuidance state={s}/></div>:physicalGround?<div className="card" data-testid="ground-world-info"><h3>Работа у машины</h3><p>Мультиметр в сумке. Щупы ставятся на точки в мире, записи по желанию. У крепления массы под капотом открой крупный план для работы.</p><MentorGuidance state={s}/></div>:physicalFuse?<div className="card" data-testid="fuse-world-info"><h3>Работа у машины</h3><p>Мультиметр в сумке. Измерения в мире можно записать клавишей R. Защита F1 и ответвления открываются у блока под капотом. Работа у блока.</p><MentorGuidance/></div>:physicalRelay?<RelayOrderControls state={s} run={panelRun} resume={relayResume?.seed===s.seed?relayResume.target:undefined} onResume={()=>{if(!relayResume||relayResume.seed!==s.seed||!relayServiceAvailable(s))return;setRelayTarget(relayResume.target);contextAnchor.current=relayResume.target==='K1'?'relayServiceK1':'relayServiceS1';contextOrigin.current='panel';setRelayResume(null);setDialog('');setTab('relayService');requestAnimationFrame(()=>{const pane=drawerRef.current?.querySelector('.console');if(pane)pane.scrollTop=0;drawerRef.current?.querySelector<HTMLElement>('[data-testid="relayService-caption"]')?.focus({preventScroll:true});});}}/>:physicalHarness?<><HarnessSummary state={s}/><div className="card" data-testid="harness-world-info"><h3>Работа у машины</h3><p>Мультиметр берётся в сумке. Щупы — на контрольных точках; R записывает показание, Q снимает щупы. У жгута под капотом открой крупный план: питание, разъёмы и ремонт доступны там. Записи по желанию.</p><MentorGuidance/>{s.lastLamp&&<p data-testid="lamp-result">{s.lastLamp.condition==='bright'?'Ярко':s.lastLamp.condition==='dim'?'Тускло':'Не горит'} · {s.lastLamp.relative}% расчётной мощности</p>}</div></>:<>
      <div className="card controls">
       <OrderEvidence state={s}/>
       {!headlampLoadControl(s)&&<div className="control-grid"><button className={s.lights?'active-control':''} onClick={()=>panelRun({type:'toggleLights'})}>{starting?(s.lights?'Остановить пуск':'Включить пусковую нагрузку'):(s.lights?'Выключить фары':'Включить фары')}</button></div>}
       {s.lampMode?<p className="tiny">Контрольная лампа в руках. Закрой панель и касайся точек в мире; R — запись нагрузочной пробы, Q — снять выводы.</p>:<MeterPanel state={s} run={panelRun} showTake={false}/>}
       <button className="secondary" onClick={()=>panelRun({type:'isolate'})}>{s.isolated?'Подключить питание цепи':'Отключить питание цепи'}</button>
       <p className="tiny">{starting?'Схема: АКБ 30 → силовой вывод стартера 30 → эквивалентная нагрузка → масса двигателя 31.':relay?'Схема: АКБ 30 → F1 → K1/30–87 → обе фары → 31. Отдельная цепь: S1 → K1/86 → обмотка → K1/85 → 31.':'Схема: АКБ 30 → F1 → питающий контакт → фара → 31.'}</p>

      </div>
      {s.ownedLamp&&!starting&&s.phase!=='repair'&&<div className="card auxiliary"><h3>Контрольная лампа</h3><p>Достань из сумки, подключи два щупа. Индикатор показывает полярность, а отдельный режим 6 Ом допустим только между питанием и массой правой фары этой модели.</p>
       {s.lastLamp&&<div className="lamp-result" data-testid="lamp-result"><i style={{opacity:Math.max(.15,s.lastLamp.relative/100)}} className={s.lastLamp.condition}/><div><strong>{s.lastLamp.condition==='bright'?'Ярко':s.lastLamp.condition==='dim'?'Тускло':'Не горит'}</strong><small>Последний опыт: {s.lastLamp.relative}% расчётной мощности · основной свет {s.lastLamp.mainLoad?'вкл.':'выкл.'}</small></div></div>}
      </div>}
      {s.phase==='diagnose'&&<div className="card decision"><h3>Диагноз</h3><div className="control-grid">{relay?<><button onClick={()=>panelRun({type:'diagnose',fault:'relay'})}>Не замыкается контакт K1</button><button onClick={()=>panelRun({type:'diagnose',fault:'relayControl'})}>Нет напряжения на выводе обмотки реле K1</button></>:starting?<><button onClick={()=>panelRun({type:'diagnose',fault:'battery'})}>Недозаряд АКБ</button><button onClick={()=>panelRun({type:'diagnose',fault:'starterSupply'})}>Потери по плюсу стартера</button><button onClick={()=>panelRun({type:'diagnose',fault:'starterGround'})}>Потери по массе двигателя</button></>:<><button onClick={()=>panelRun({type:'diagnose',fault:'ground'})}>Плохая масса</button><button onClick={()=>panelRun({type:'diagnose',fault:'supply'})}>Питающий контакт</button><button onClick={()=>panelRun({type:'diagnose',fault:'fuse'})}>Разрыв в F1</button><button onClick={()=>panelRun({type:'diagnose',fault:'wire'})}>Обрыв после F1</button></>}</div></div>}
      {s.phase==='repair'&&s.shortWork&&<ShortWorkPanel state={s} run={panelRun}/>}
      {s.phase==='repair'&&isHarnessFault(s.variant)&&<HarnessSummary state={s}/> }
      {s.phase==='repair'&&s.contactWork&&s.variant!=='ground'&&<ContactInspection state={s} run={panelRun}/>}
      {s.phase==='repair'&&s.variant==='ground'&&<div className="card decision" data-testid="ground-world-repair-info"><h3>Ремонт · у автомобиля</h3><p>{s.contactWork?.stage==='ready'?'Осмотр завершён. Вернись к отмеченному контакту массы под капотом и взаимодействуй с ним, затем проверь цепь под нагрузкой.':'Останови нагрузку, сними щупы и отключи питание. Подойди к отмеченному контакту массы под капотом: E или касание откроет крупный план.'}</p></div>}
      {s.phase==='repair'&&s.variant!=='ground'&&<div className="card decision"><h3>Ремонт</h3>{s.guess==='fuse'&&<p>{s.shortWork?'Разрыв F1 — следствие. До восстановления защиты найди и устрани причину срабатывания, повтори измерения и соедини разъёмы.':'Эта ранее начатая карточка сохраняет прежний маршрут. При повторном заказе доступен поиск причины по ответвлениям.'} Не увеличивай номинал защиты.</p>}<button className="primary" onClick={()=>panelRun({type:'repair',fault:s.guess!})}>{s.guess==='relay'?'Восстановить контакт реле':s.guess==='relayControl'?'Восстановить командную цепь':s.guess==='battery'?'Восстановить заряд АКБ':s.guess==='starterSupply'?'Восстановить силовой плюс':s.guess==='starterGround'?'Восстановить массу двигателя':s.guess==='fuse'?'Восстановить цепь F1':s.guess==='wire'?'Восстановить провод':'Восстановить согласованный контакт'}</button></div>}
      {s.phase==='retest'&&<div className="card decision"><button className="primary" onClick={()=>panelRun({type:'finish'})}>Выдать автомобиль</button></div>}
      {s.phase==='repair'&&<MentorGuidance/>}
     </>)}
     {tab==='order'&&s.phase!=='intro'&&s.phase!=='done'&&freePhysical&&<div className="card decision" data-testid="order-handover"><button className="primary" data-testid="order-issue" onClick={()=>panelRun({type:'finish'})}>Сдать автомобиль</button>{(physicalGround||physicalStarter||physicalFuse||physicalBody||physicalHarness||physicalCharge||physicalNtc||physicalSensor||physicalSignal||physicalSleep||physicalMixture||physicalInjector||physicalKe||physicalMapped||physicalCkp||physicalDrive||physicalFan||physicalIdle||physicalVvt||physicalGdi)&&<button className="secondary" data-testid="order-retry" onClick={()=>panelRun({type:'retryOrder'})}>Начать заявку заново</button>}</div>}
    </>}
    {!isWorldDetail(tab)&&!dialog&&<div role="status" className="message" data-testid="message">{tab==='order'&&s.phase!=='intro'&&s.phase!=='done'?<OrderFeedback state={s} dialog={dialog}/>:((tab==='bench'&&s.debugActivity!=='compatibility')||tab==='course'?(dialog||s.message):careerMessage(dialog||s.message))}</div>}
    <footer><button type="button" className="text-button" data-testid="export-action-log" onClick={()=>void exportActionLog()}>Скачать лог действий</button><span data-testid="save-status" role="status">{practice?'Прогресс карьеры защищён · ':''}{saveStatus}</span>{!debugMode&&<><button className="text-button" onClick={exportSave}>Скачать сохранение</button>{conflictCopy&&<button className="text-button" onClick={()=>download(JSON.stringify(conflictCopy,null,2),'contact-conflict-copy.json')}>Скачать копию до конфликта</button>}<label className="text-button">Загрузить сохранение<input aria-label="Загрузить сохранение" type="file" disabled={writerMode==='waiting'} accept="application/json,.json" onChange={e=>{const file=e.target.files?.[0];if(file)void importSave(file);e.target.value='';}}/></label>{blocked.current&&<button className="text-button" onClick={exportOld}>Скачать нечитаемую копию</button>}{!practice&&campaign.xp===0&&!completedSeeds(campaign).length&&!campaign.recoveredIntro&&<button data-testid="recover-intro" className="text-button" disabled={writerMode==='waiting'} onClick={()=>{if(window.confirm('Восстановить четыре ранее пройденных заказа фар? 400 XP и 6000 игровых ₽ до учёта покупок. Измерений в архиве не будет.')){panelRun({type:'recoverIntro'});setTab('order');}}}>Восстановить 4 вводных заказа</button>}{practice?<button className="text-button" onClick={exitPractice}>Выйти из тренировки</button>:<button className="text-button" disabled={writerMode==='waiting'} onClick={()=>{if(window.confirm('Начать заново? Текущий локальный прогресс будет сброшен.')){setTab('order');setNextChoice(null);panelRun({type:'reset',seed:0});}}}>Новая игра</button>}</>}</footer>
    </aside>
   </section>
  </div>
  <div className="bottom-note">СИМУЛЯТОР · Есть реальные модели автомобилей; схемы, показания, цены и действия условны, история вымышлена. Не руководство по ремонту.</div>
 </main>
}
