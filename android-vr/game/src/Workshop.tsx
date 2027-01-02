import dryConnectorScene from './data/dryConnectorScene.json';
import {readableLabelGeometry} from './readableLabelGeometry';
import type {ActionInput,WorldObservation} from './actionJournal';
import {cafeInitial,cafeOutput} from './cafeQuest';
import {portableLit,type PortableState} from './portableLampModel';
import './held-meter.css';
import ClampControls from './ClampControls';
import {HudDisclosure,HudSettings,HudSettingsProvider,type HudName} from './HudDisclosure';
import ControlLampHud,{type LampAction} from './ControlLampHud';
import {addSmokeScene} from './SmokeScene';
import {MIXTURE_SERVICE,isSmokeWorldId,smokeSafe,smokePlume,type SmokeWorldId,type SmokeSession} from './smokeWorld';
import {tracerCanRecord,type TracerTool} from './tracerPuzzle';
import {addSensorScene} from './SensorScene';
import {SLEEP_SERVICE,SIGNAL_SERVICE,MECHANICAL_SERVICE,TIMING_SERVICE,TIMING_REFERENCE_SERVICE,sleepPositions,signalPositions,timingPositions,trimPositions} from './sleepWorld';
import {sensorPositions,isSensorPoint,SENSOR_REPAIR_ANCHORS,SENSOR_SERVICE} from './sensorWorld';
import {addNtcScene} from './NtcScene';
import {ntcPositions,ntcConnectorPosition,ntcWorldActive,ntcPointExposed,isNtcPoint} from './ntcWorld';
import JumperHud from './JumperHud';
import {jumperPoints,jumperInHand,type JumperAction} from './diagnosticJumper';
import {RELAY_SERVICE,RELAY_TARGETS,relayPosition,relayServiceAvailable,type RelayComponentPoint} from './relayWork';
import {addHarnessScene} from './HarnessScene';
import {HARNESS_TRAY_POSITION,harnessWorldActive,harnessServiceAvailable,harnessWorldToolHeld,harnessWorldHud,harnessWorldTarget,isHarnessWorldId,type HarnessWorldId} from './harnessWorld';
import './harness-world.css';
import {text,type TextUid} from './data/texts';
import type {PresentationPort} from './data/presentationPort';
import {createWorldProjection,npcById,masterAnchor,orderBoardAnchor,cafeAdapterAnchor,compatBenchAnchor,tuningDeskAnchor,benchAnchor,advancedLabAnchor,sandboxVehicleAnchor,donorAnchors} from './data/worldCatalog';
import {createNpcVisualFactory} from './NpcVisual';
import {requireOrder,vehicleBodyProfileFor,vehicleModelUidFor,vehicleVisualStyleFor,vehicleTransmissionKindFor} from './data/orderCatalog';
import {generatorUpgradeResult} from './generatorUpgrade';
import {ignitionUpgradeResult} from './ignitionUpgrade';
import {RELAY_UPGRADE} from './relayUpgrade';
import {CKP,NISSAN_CKP,EGS_SCOPE,IDSI_SCOPE,SMART_CHARGE_SCOPE,isSmartChargeCase,isEgsSignalCase,isIdsiSignalCase,isArchivePulseCase,isNissanCkp,ckpStatus} from './ckpWork';
import {MAPPED,mappedStatus} from './mappedCooling';
import {KE_SERVICE} from './keWork';
import {INJECTOR_SERVICE,MONO_INJECTOR_SERVICE,isCentralInjector,injectorResult} from './injectorWork';
import {IGNITION_SERVICE,ELECTRONIC_IGNITION,isElectronicIgnition,ignitionResult,ignitionPairs} from './ignitionWork';
import {GDI,DPF,isDpfCase,isGdiPoint,gdiPointExposed,gdiResult} from './gdiWork';
import {READY,isReadyPoint,readyResult} from './readyWork';
import {DRIVE,driveProfile,isDrivePoint,drivePointExposed,driveResult} from './driveWork';
import {FAN,isFanPoint,fanPointExposed,fanResult} from './fanWork';
import {IDLE,idleProfile,isCvtCase,isIdlePoint,idlePointExposed,idlePowerExposed,idleMeterHint,IDLE_POWER_POINTS,idleResult} from './idleWork';
import {VVT,isDualVvtCase,isVvtPoint,vvtPointExposed,vvtResult} from './vvtWork';
import {physicalFuseWorkflow,physicalGroundWorkflow,physicalIgnitionWorkflow,physicalInjectorWorkflow,physicalKeWorkflow,physicalCkpWorkflow,physicalGdiWorkflow,physicalReadyWorkflow,physicalDriveWorkflow,physicalFanWorkflow,physicalIdleWorkflow,physicalVvtWorkflow,physicalMappedWorkflow,physicalRelayUpgradeWorkflow,physicalIgnitionUpgradeWorkflow,physicalGeneratorUpgradeWorkflow,physicalChargeWorkflow,physicalTimingWorkflow,physicalSignalWorkflow,physicalMixtureWorkflow,physicalSleepWorkflow,physicalSensorWorkflow,physicalNtcWorkflow,physicalStarterWorkflow} from './orderWorkflow';
import {vehicleCommands} from './vehicleCommands';
import {CHARGE_SERVICE,FUSE_SERVICE,GROUND_SERVICE,STARTER_CONTACT_SERVICES,starterContactService} from './data/vehicleProfiles';
import {isTiming} from './engineEvidenceModel';
import {isNtc} from './ntcModel';
import {EXTRA_POINTS,WIRES,meterPoints,meterModes,clampWires,clampSetupFor,INSTRUMENT_MODE_LABELS,type InstrumentMode,type ClampWire,type ExtraPoint} from './instrument';
import {meterReading,meterText,controlLampPoints,controlLampVisual} from './model';
import {PURCHASE_JOBS} from './purchaseCareer';
import {customerFor} from './orders';
import {advanceXZ,frameDelta} from './movement';
import {bodyFixture} from './bodyModel';
import {useEffect,useRef,useState} from 'react';
import * as T from 'three';
import {addWorkbenchProps} from './WorkbenchProps';
import {addPegboardProps} from './PegboardProps';
import {addHomeScene} from './HomeScene';
import {addRouteScenery} from './RouteScenery';
import {sandboxModelUid,sandboxVehicleTitle} from './data/sandboxCaseIdentity';
import {sandboxSnapshot} from './sandboxVehicle';
import {addWorkshopVehicleShell,addParkedVehicleShell,addEngineBayVisual,WORKSHOP_CAR_DIMENSIONS} from './VehicleVisual';
import {addVehicleContactShadows} from './VehicleContactShadow';
import {DEBUG_VISUAL_PRESETS,type DebugVisualPresetId,type DebugVisualRenderPort,type DebugVisualSnapshot,type DebugGeometryBounds} from './debugVisual';
import {homeAnchors} from './homeAccess';
import {sceneSpawn,type SceneSpawnId} from './sceneSpawn';
import {canWalk,zoneUid,type WorldInteract} from './world';
import {isStarterCase,isRelayCase,isMixtureCase,isSignalCase,isSleepCase,isChargeCase,isBodyCase,isSensorCase,headlampPowered,headlampBrightness,starterVoltage,voltage,POINTS,type GameState,type Point} from './model';

export type InteractId = 'master'|Point|'sandboxVehicle'|'bench'|'notice'|'recordMeter'|'clearMeter'|'clampZero'|'clampReverse'|'repairTarget'|'advancedLab'|WorldInteract|ClampWire|HarnessWorldId|SmokeWorldId|'scannerCabin'|'ntcConnector'|'ntcService'|'sensorService'|'sleepService'|'mixtureService'|'signalService'|'mechanicalService'|'timingService'|'timingReferenceService'|'harnessService'|'bodyService'|'chargeService'|'relayServiceK1'|'relayServiceS1'|'fuseService'|'groundService'|'ignitionService'|'ignitionElectronicService'|'injectorService'|'monoInjectorService'|'keService'|'idsiService'|'smartChargeService'|'egsService'|'ckpService'|'nissanCkpService'|'gdiService'|'gdiGauge'|'dpfService'|'dpfGauge'|'readyService'|'driveService'|'fanService'|'idleService'|'idleConnector'|'vvtConnector'|'vvtService'|'mappedService'|'relayUpgradeService'|'starterGroundService'|'starterFeedService'|'starterBatteryService';
interface Props {state:GameState;smoke:SmokeSession;portableFixture:PortableState;onInteract:(id:InteractId,input?:ActionInput,control?:string,observation?:WorldObservation)=>void;onInteractionMiss?:(input:ActionInput,control:string,observation?:WorldObservation)=>void;onMeterMode:(mode:InstrumentMode)=>void;onLampAction:(action:LampAction)=>void;onJumperAction:(action:JumperAction)=>void;onScheme:()=>void;onVehicleCommand:(id:string)=>void;allowMeterSelector:boolean;presentation?:PresentationPort;debugVisualRef?:{current:DebugVisualRenderPort|null};spawn?:SceneSpawnId;inputBlocked?:boolean;onZoneChange?:(uid:string)=>void;sandboxContext?:boolean;onSandboxFocus?:(near:boolean)=>void;onRendererEvent?:(reason:'webgl-init-failed')=>void}
type MarkerCue={visual:T.Object3D;ring:T.Mesh<T.RingGeometry,T.MeshBasicMaterial>;color:string};
type Target = {mesh:T.Object3D;id:InteractId;label:string;marker?:MarkerCue};

export default function Workshop({state,smoke,portableFixture,onInteract,onInteractionMiss,onMeterMode,onLampAction,onJumperAction,onScheme,onVehicleCommand,allowMeterSelector,presentation,debugVisualRef,spawn='workshop',inputBlocked=false,onZoneChange,onRendererEvent,sandboxContext=false,onSandboxFocus}:Props){
 const {npcSceneRecords,npcLabel,clientLabel,placeLabel,worldObjectLabel}=createWorldProjection((uid:TextUid)=>text(uid,presentation));
 const zone=(z:number,x:number)=>placeLabel(zoneUid(z,x));
 const host=useRef<HTMLDivElement>(null),meterModeRef=useRef<HTMLSelectElement>(null);
 const stateRef=useRef(state), actionRef=useRef(onInteract),missRef=useRef(onInteractionMiss); stateRef.current=state;actionRef.current=onInteract;missRef.current=onInteractionMiss;
 const smokeRef=useRef(smoke);smokeRef.current=smoke;
 const portableRef=useRef(portableFixture);portableRef.current=portableFixture;
 const zoneChangeRef=useRef(onZoneChange);zoneChangeRef.current=onZoneChange;
 const sandboxFocusRef=useRef(onSandboxFocus);sandboxFocusRef.current=onSandboxFocus;
 const rendererEventRef=useRef(onRendererEvent);rendererEventRef.current=onRendererEvent;
 const inputBlockedRef=useRef(inputBlocked);inputBlockedRef.current=inputBlocked;
 const [error,setError]=useState(''),[aim,setAim]=useState(''),[missNotice,setMissNotice]=useState(false),[location,setLocation]=useState(()=>zone(sceneSpawn(spawn).z,sceneSpawn(spawn).x));
 const [hudCollapsed,setHudCollapsed]=useState(false),[hudSettings,setHudSettings]=useState<HudName|null>(null),[hudOptions,setHudOptions]=useState<HTMLDivElement|null>(null);
 const toggleHudSettings=(name:HudName)=>setHudSettings(active=>active===name?null:name);
 useEffect(()=>{if(hudOptions)hudOptions.scrollTop=0;},[hudOptions,hudSettings]);
 useEffect(()=>{if(hudSettings==='meter'&&!state.tool||hudSettings==='jumper'&&!state.jumper||hudSettings==='lamp'&&!state.lampMode)setHudSettings(null);},[hudSettings,state.tool,state.jumper,state.lampMode]);
 const [touchControls,setTouchControls]=useState(()=>typeof window!=='undefined'&&window.matchMedia('(pointer: coarse)').matches);
 const touchKeys=useRef(new Set<string>());const touchUse=useRef<(input:ActionInput)=>void>(()=>{});
 const lockFn=useRef<()=>void>(()=>{});
 useEffect(()=>{
  const el=host.current;if(!el)return;
  const scene=new T.Scene();scene.background=new T.Color('#84969a');scene.fog=new T.Fog('#84969a',16,42);
  let renderer:T.WebGLRenderer;
  try {renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});}
  catch {rendererEventRef.current?.('webgl-init-failed');setError('WebGL недоступен. Проверь поддержку графики браузером. Диагностическая панель остаётся доступной.');return;}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.shadowMap.enabled=false;renderer.domElement.tabIndex=0;renderer.domElement.setAttribute('aria-label','3D-бокс СТО, вид от первого лица');renderer.domElement.setAttribute('aria-keyshortcuts','C');renderer.domElement.setAttribute('aria-description','Перетаскивание мышью поворачивает камеру. C — захват мыши, Esc — выход.');renderer.domElement.dataset.testid='workshop-canvas';
  el.appendChild(renderer.domElement);
  const start=sceneSpawn(spawn);
  const camera=new T.PerspectiveCamera(70,1,.05,60);camera.position.set(start.x,1.65,start.z);scene.add(camera);
  renderer.domElement.dataset.spawn=spawn;renderer.domElement.dataset.zoneUid=zoneUid(start.z,start.x);
  let yaw=start.yaw,pitch=start.pitch;camera.rotation.order='YXZ'; camera.rotation.set(pitch,yaw,0);
  let visualSelection:{id:DebugVisualPresetId;frame:number}|null=null,visualResult:DebugVisualSnapshot|null=null,visualSerial=0;
  // Raycast-only proxies never enter the normal camera render list. Their
  // geometry/transform remain available to the same physical picker.
  const HIT_PROXY_LAYER=1;
  const targetList:Target[]=[];const pointPositions=new Map<Point,T.Vector3>();const occluders:T.Object3D[]=[]; const palette={
   wall:'#a8aaa0',floor:'#686f71',dark:'#30373a',steel:'#5c7278',blue:'#365b72',orange:'#d59b43',black:'#20272b',
  };
  // Original procedural 128px textures: deterministic grit, aged paint and metal.
  const grain=(kind:'concrete'|'paint'|'asphalt'|'wood')=>{
   const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d')!;
   let seed=9711;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
   const pixels=ctx.createImageData(128,128);
   for(let i=0;i<pixels.data.length;i+=4){const base=kind==='asphalt'?164:kind==='wood'?184:kind==='paint'?218:196;const variation=(random()-.5)*(kind==='paint'?30:64);const v=Math.round(base+variation);pixels.data[i]=v;pixels.data[i+1]=v;pixels.data[i+2]=v;pixels.data[i+3]=255;}
   ctx.putImageData(pixels,0,0);
   if(kind==='wood'){ctx.strokeStyle='#66666655';for(let i=0;i<22;i++){const y=random()*128;ctx.beginPath();ctx.moveTo(0,y);ctx.bezierCurveTo(40,y+random()*5,90,y-random()*7,128,y);ctx.stroke();}}
   else if(kind==='concrete'||kind==='asphalt'){ctx.strokeStyle='#33333335';for(let i=0;i<16;i++){const x=random()*128,y=random()*128;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+random()*8,y+random()*6);ctx.stroke();}}
   const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),4);return t;
  };
  const grains={concrete:grain('concrete'),paint:grain('paint'),asphalt:grain('asphalt'),wood:grain('wood')};
  const mat=(color:string,roughness=.82)=>new T.MeshStandardMaterial({color,roughness});
  const surface=(m:T.Mesh,kind:keyof typeof grains,repeatX:number,repeatY:number)=>{
   const tex=grains[kind].clone();tex.repeat.set(repeatX,repeatY);tex.needsUpdate=true;(m.material as T.MeshStandardMaterial).map=tex;return m;
  };
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,color:string,parent:T.Object3D=scene)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(color));m.position.set(x,y,z);parent.add(m);return m;};
  const cylinder=(x:number,y:number,z:number,r:number,h:number,color:string,parent:T.Object3D=scene)=>{const m=new T.Mesh(new T.CylinderGeometry(r,r,h,12),mat(color));m.position.set(x,y,z);parent.add(m);return m;};
  const txt=(message:string,w:number,h:number,x:number,y:number,z:number,rot=0,fg='#d9e8e5',bg='#24363c',fontPx=42)=>{
    const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d')!;
    ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+fontPx+'px sans-serif';ctx.fillText(message,256,64,490);
    const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
    const m=new T.Mesh(readableLabelGeometry(w,h),new T.MeshBasicMaterial({map:texture,side:T.FrontSide}));m.position.set(x,y,z);m.rotation.y=rot;scene.add(m);return m;
  };
  const marker=(x:number,y:number,z:number,id:InteractId,label:string,color='#e9bb68',visualScale=1,hitRadius=.23)=>{
    const precision=id in POINTS||id in WIRES;
    const a=new T.Mesh(new T.SphereGeometry(.095,12,10),new T.MeshBasicMaterial({color}));a.position.set(x,y,z);scene.add(a);
    // Compact visible pin, independent generous hit radius. Even crowded
    // F1/K1 terminals remain distinct; only the active ring turns white.
    const scale=precision?visualScale*.44:visualScale*(color==='#e9bb68'&&visualScale>=.85 ? .65 : .78);
    const ring=new T.Mesh(new T.RingGeometry(.13,.16,20),new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,opacity:.78,depthWrite:false}));
    a.add(ring);a.scale.setScalar(scale);
    const hit=new T.Mesh(new T.SphereGeometry(hitRadius,8,8),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));hit.layers.set(HIT_PROXY_LAYER);hit.position.copy(a.position);scene.add(hit);
    targetList.push({mesh:hit,id,label,marker:{visual:a,ring,color}});if(id in POINTS)pointPositions.set(id as Point,a.position.clone());return a;
  };
  const register=(mesh:T.Object3D,id:InteractId,label:string)=>targetList.push({mesh,id,label});
  // daylight, ceiling luminaires, and warm task light.
  scene.add(new T.HemisphereLight('#ebf4f1','#4b4640',1.8));
  const sun=new T.DirectionalLight('#fff1d2',2.0);sun.position.set(-3,6,7);scene.add(sun);
  const warm=new T.PointLight('#ffe5bd',12,9,1.5);warm.position.set(-2.3,2.45,-2.3);scene.add(warm);
  // Continuous ground below all playable surfaces; no sky-coloured holes
  // between the private plots, roadside and the public square.
  box(12,-.18,7,55,.16,43,'#89927b');
  // Room: open front with roll-up door fixed overhead, low-poly workshop.
  surface(box(0,-.08,0,9.5,.16,11,'#9da3a1'),'concrete',6,7);
  for(let z=-5;z<=5;z+=1.7)box(0,.005,z,9.15,.012,.018,'#545e60');
  occluders.push(surface(box(0,1.5,-5.45,9.5,3.1,.18,'#c1c0b3'),'paint',7,3));
  occluders.push(surface(box(-4.7,1.5,0,.18,3.1,11,'#c1c0b3'),'paint',6,3),surface(box(4.7,1.5,0,.18,3.1,11,'#c1c0b3'),'paint',6,3));
  box(0,3.1,0,9.5,.15,11,'#788482');
  for(const x of [-4.45,4.45])box(x,.42,0,.08,.82,10.9,'#4c6970');
  box(0,.42,-5.31,9.3,.82,.06,'#4c6970');
  for(const x of [-4.35,4.35])occluders.push(box(x,1.5,5.35,.6,3,.25,'#4c5f63'));
  box(0,2.8,5.35,8.2,.45,.24,'#415f6c');
  for(let i=0;i<7;i++)box(0,3.0,5.15-i*.12,8.1,.055,.08,'#768990');
  for(const x of [-2.7,2.7])for(const z of [-3,1,4]){
    box(x,2.98,z,1.3,.06,.18,'#374b50');box(x,2.94,z,1.1,.035,.12,'#f2e9cf');
  }
  for(const x of [-2.7,2.7]){box(x,2.15,-5.30,2.05,.95,.09,'#53808f');box(x,2.15,-5.23,.07,.95,.05,'#374e52');box(x,2.15,-5.23,2.05,.06,.05,'#374e52');}
  txt('КОНТАКТ · СТО',3.1,.6,0,2.65,-5.28);txt('ДИАГНОСТИКА',1.6,.36,-4.54,2.55,-1.8,Math.PI/2);
  txt('ПРИЁМКА',1.4,.32,4.54,2.25,3.7,-Math.PI/2);
  // Service bay lines/road and walkable enclosed yard.
  for(const x of [-1.55,1.55])box(x,.018,-.5,.055,.018,6.4,'#d6ad54');
  box(0,.018,2.7,3.15,.018,.06,'#d6ad54');
  surface(box(0,-.1,10,18,.15,10,'#afb1a5'),'asphalt',14,8);box(0,1.05,14,18.5,2.1,.3,'#a6a39a');
  occluders.push(box(-9,1.05,9.7,.18,2.1,8.5,'#91968b'),box(9,1.05,6.12,.18,2.1,1.45,'#91968b'),box(9,1.05,11.8,.18,2.1,4.5,'#91968b'));
  for(let z=6;z<14;z+=1.7)box(-9,1.15,z,.20,2.3,.11,'#626861');
  for(const z of [5.55,6.78,9.48,11.8,13.95])box(9,1.15,z,.25,2.3,.22,'#626861');
  txt('УЛ. МИРА →',1.15,.30,8.88,1.85,10.15,-Math.PI/2,'#efdfad','#40555b');
  box(9.25,.025,8.18,.9,.025,2.2,'#a9a687');
  for(const x of [-7,7]){box(x,.02,8.85,.06,.022,4.8,'#c6b784');box(x+1.65,.02,8.85,.06,.022,4.8,'#c6b784');box(x+.8,.02,11.20,1.65,.022,.06,'#c6b784');}
  for(let i=0;i<12;i++)box(-2.6+(i%4)*1.7,.015,7+Math.floor(i/4)*2.2,.8,.012,.17,'#717c75');
  // Puddles, hose, worn pavement and light-test markings.
  box(1.9,.019,8.9,1.05,.018,.57,'#545f60');box(-.4,.019,11.4,.8,.018,.3,'#57666a');
  box(0,1.45,13.78,3.2,1.55,.08,'#c7c5b4');for(const y of [.85,1.32,1.78])box(0,y,13.73,3.15,.028,.025,'#65716c');box(0,1.45,13.72,.035,1.5,.02,'#65716c');
  txt('КОНТРОЛЬ СВЕТА',2.4,.29,0,2.12,13.70,Math.PI);marker(0,1.5,13.2,'testWall',worldObjectLabel('testWall','scene'));
  // Fence beyond the lot, rubbish container, pallets, old tyres and distant low-poly roofs.
  box(7.25,.68,12.2,1.55,1.32,1.05,'#4e665d');box(7.25,1.38,12.2,1.65,.12,1.18,'#6d7a63');
  for(let j=0;j<4;j++)box(6.3,.15+j*.14,10.6,1.15,.08,.82,'#84694b');
  box(-7.5,.46,11.4,1.6,.15,.55,'#a78c69');for(const x of [-8.1,-6.9])box(x,.22,11.4,.1,.4,.45,'#454f4b');
  for(let j=0;j<3;j++)cylinder(-8.1,.25+j*.35,12.2,.40,.28,'#333a3b');
  for(const [x,z,c] of [[-10,18,'#aa9274'],[5,19,'#9ba592'],[12,22,'#987e69']] as const){
   surface(box(x,1.5,z,5,3,4,c),'paint',4,3);const roof=new T.Mesh(new T.ConeGeometry(3.9,1.8,4),mat('#6a6c68'));roof.rotation.y=Math.PI/4;roof.position.set(x,3.8,z);scene.add(roof);
   for(const d of [-1.6,1.6]){box(x+d,1.77,z-2.03,1.1,.94,.08,'#d1c5ab');box(x+d,1.77,z-2.08,.95,.79,.035,'#5d7c85');box(x+d,1.77,z-2.11,.045,.80,.025,'#d1c5ab');}
   box(x,.86,z-2.03,.8,1.6,.1,'#625948');box(x+.28,.89,z-2.10,.05,.06,.05,'#bcb198');box(x+1.65,4.05,z+.5,.38,1.08,.35,'#716253');
  }
  // Birch silhouette outside the fence, utility pole and weathered service props.
  for(const [x,z] of [[-7,15],[2,17]] as const){cylinder(x,2.6,z,.11,5.2,'#d2cdb9');for(let j=0;j<7;j++)box(x-.02,.45+j*.6,z-.08,.17,.05,.13,'#66675f');for(let j=0;j<3;j++){const t=new T.Mesh(new T.IcosahedronGeometry(.95+j*.2,1),mat(j%2?'#7b8f66':'#607b57'));t.position.set(x+(j-1)*.65,4.6+j*.24,z);scene.add(t);}}
  cylinder(-6.25,2.9,12.9,.10,5.8,'#79725e');box(-6.25,5.4,12.9,1.1,.10,.12,'#625e55');for(const x of [-6.7,-5.8])box(x,5.51,12.9,.10,.13,.10,'#b7b6a7');
  box(-6.2,.42,7.3,.64,.77,.62,'#6b7973');box(-6.2,.84,7.3,.70,.08,.68,'#434f4c');txt('ВЕТОШЬ',.5,.14,-6.2,.55,7.62,0,'#d6cfb5','#43524d');
  // W02 street & W06 shop: real continuous pedestrian route through the gate.
  surface(box(15.8,-.10,10.35,13.6,.15,9.7,'#a8aaa0'),'asphalt',9,7);
  surface(box(15.8,.005,10.0,13.6,.08,1.02,'#c1bca8'),'concrete',8,2);
  for(let x=9.7;x<22.6;x+=1.6)box(x,.018,7.85,.70,.018,.08,'#e0d6af');
  for(const x of [10.1,14.1,21.1]){cylinder(x,2.3,5.95,.075,4.6,'#737d7b');box(x,4.53,6.16,.12,.09,.44,'#677673');box(x,4.48,6.29,.26,.07,.43,'#dabf88');}
  // W07 cafe interior: an open doorway and furniture that reads as a local meeting place.
  surface(box(12.35,-.02,12.65,4.65,.10,4.45,'#b4a58b'),'wood',3,3);
  occluders.push(surface(box(12.35,1.5,14.77,4.65,3,.16,'#c1b49f'),'paint',4,2),box(10.07,1.5,12.65,.16,3,4.45,'#b9aa95'),box(14.67,1.5,12.65,.16,3,4.45,'#b9aa95'));
  occluders.push(box(11.52,1.5,10.48,3.04,3,.16,'#b0a18a'),box(14.49,1.5,10.48,.36,3,.16,'#b0a18a'));
  box(13.70,2.72,10.48,1.40,.56,.16,'#9f927d');box(12.35,3.02,12.65,4.95,.16,4.7,'#775c54');
  txt('КАФЕ · У ПОВОРОТА',3.8,.33,12.35,2.63,10.39,0,'#ede0bd','#786254');
  box(10.95,1.66,10.38,1.35,1.04,.09,'#576977');box(11.02,1.66,10.31,.055,.95,.025,'#bfb7a4');
  txt('ОТКРЫТО',.64,.23,13.75,2.13,10.30);marker(12.75,1.55,10.03,'cafeMenu',worldObjectLabel('cafeMenu','scene'));
  surface(box(11.4,.84,13.82,1.7,.16,.66,'#a1835b'),'wood',2,1);box(11.4,.4,13.82,1.6,.75,.6,'#776b56');
  txt('ЧАЙ · ПИРОЖКИ',1.55,.31,11.35,2.30,14.65,0,'#e6ddba','#515e54');
  for(const x of [11.1,11.5,11.9]){cylinder(x,1.01,13.71,.095,.15,'#cebea0');}
  surface(box(11.3,.76,11.95,1.12,.11,.72,'#b09876'),'wood',2,1);
  for(const x of [10.9,11.7])for(const z of [11.70,12.20])box(x,.37,z,.07,.72,.08,'#515653');
  box(10.73,.46,11.95,.44,.10,.45,'#8b795b');box(10.52,.78,11.95,.10,.63,.45,'#8b795b');
  box(11.5,.85,11.95,.36,.04,.25,'#3c5356');box(11.5,.98,11.82,.36,.25,.04,'#445b5c');
  const {x:adapterX,y:adapterY,z:adapterZ}=cafeAdapterAnchor;
  box(adapterX,.85,adapterZ,.16,.09,.16,'#354745');box(adapterX-.18,.85,adapterZ,.20,.025,.035,'#4c5955');
  const cafeIndicator=box(adapterX,.905,adapterZ,.06,.022,.045,'#94d2a3');cafeIndicator.material=new T.MeshStandardMaterial({color:'#94d2a3',emissive:'#397c4c'});
  marker(adapterX,adapterY,adapterZ,'cafeAdapter',worldObjectLabel('cafeAdapter','scene'),'#e9bb68',.60,.19);
  box(11.09,.87,12.06,.14,.13,.13,'#bfae95');box(12.1,1.6,14.62,.85,.60,.035,'#c5b89d');
  txt('БЕРЁЗОВКА · 1986',.79,.15,12.1,1.76,14.58,0,'#483f32','#c5b89d');
  const cafeLight=new T.PointLight('#f4dfae',5.5,5,2);cafeLight.position.set(12.2,2.4,12.75);scene.add(cafeLight);
  // Accessible shop, entry between x=17.1 and 18.65.
  surface(box(17.95,-.02,12.6,5.6,.10,4.7,'#b2a998'),'concrete',4,4);
  occluders.push(surface(box(17.95,1.5,14.8,5.6,3.0,.18,'#c2beb1'),'paint',4,2),box(15.25,1.5,12.62,.16,3,4.48,'#b8b9ae'),box(20.65,1.5,12.62,.16,3,4.48,'#b8b9ae'));
  occluders.push(box(16.2,1.5,10.48,1.92,3.0,.18,'#a9b1a2'),box(19.68,1.5,10.48,1.96,3.0,.18,'#a9b1a2'));
  box(17.86,2.7,10.48,1.5,.6,.18,'#84958e');box(17.95,3.04,12.61,5.72,.15,4.63,'#6c7674');
  txt('РАДИАТОР · ЗАПЧАСТИ',4.65,.45,17.95,2.66,10.34,0,'#f4e6bc','#354c50');
  txt('ВХОД',.9,.25,17.85,2.20,10.34,0,'#f1deaf','#4a6262');
  for(const x of [16.15,19.62]){box(x,1.55,10.34,1.2,.88,.08,'#577483');box(x,1.55,10.29,.06,.87,.03,'#bdc2b5');}
  surface(box(17.95,.82,13.1,3.85,.18,.77,'#ad9672'),'wood',3,1);box(17.95,.4,13.1,3.7,.73,.7,'#5b777a');
  txt('КАТАЛОГ · СОВМЕСТИМОСТЬ',2.8,.26,17.95,.68,12.70,0,'#e7daba','#52686c');
  for(let j=0;j<4;j++){const y=.48+j*.52;box(16.15,y,14.38,1.5,.07,.60,'#637774');for(let k=0;k<3;k++)box(15.72+k*.42,y+.2,14.38,.32,.30,.4,k%2?'#a38b67':'#8d9e94');}
  box(17.2,1.02,13.03,.32,.22,.41,'#d7ad60');box(18.1,1.03,13.03,.25,.25,.25,'#46595d');txt('12 В',.25,.12,17.2,1.03,12.82,0,'#eee3be','#836947');
  // Bus stop and local noticeboard as inspectable world context, not travel shortcuts.
  box(21.87,1.36,11.95,.9,2.7,.10,'#647b7d');box(21.87,2.74,11.38,1.25,.12,1.4,'#758c8c');
  for(const x of [21.43,22.31])box(x,1.35,10.88,.09,2.7,.09,'#4d6366');
  box(21.87,.45,11.70,.85,.12,.4,'#957c5e');
  txt('МЕХАНИЧЕСКАЯ',1.15,.24,21.87,2.45,11.88,Math.PI,'#e8e2c5','#395659');marker(21.86,1.78,11.01,'busStop',worldObjectLabel('busStop','scene'),'#e9bb68',.48);
  box(10.0,1.38,9.8,.76,1.05,.12,'#746b54');txt('ОБЪЯВЛЕНИЯ',.7,.19,10.0,1.75,9.69,Math.PI);marker(10.0,1.4,9.56,'streetNotice',worldObjectLabel('streetNotice','scene'),'#e9bb68',.50);
  for(let x=10.5;x<22.5;x+=2.0)box(x,.16,15.1,1.9,.35,.25,'#83918a');
  // W03: continuous route from street to the protagonist's modest room.
  addHomeScene({scene,box,surface,txt,readText:uid=>text(uid,presentation),occluders});
  const village=addRouteScenery({scene,txt,readText:uid=>text(uid,presentation),marker,occluders});renderer.domElement.dataset.villageLamp='off';
  const homeJournal=homeAnchors.journal.position;
  marker(homeJournal[0],homeJournal[1],homeJournal[2],'homeJournal',worldObjectLabel('homeJournal','scene'),'#e9bb68',.48);
  // W26: continuous eastern approach and dismantler's yard, behind the bus stop.
  surface(box(23.3,-.10,10.35,1.6,.15,9.7,'#a8aaa0'),'asphalt',2,7);
  surface(box(29.65,-.09,10.25,10.7,.16,9.1,'#9d9684'),'concrete',8,7);
  for(let x=22.8;x<24.2;x+=.7)box(x,.018,7.85,.4,.018,.08,'#e0d6af');
  const fence='#777c72';
  occluders.push(box(24.2,.95,6.29,.18,1.9,1.38,fence),box(24.2,.95,12.25,.18,1.9,5.5,fence),
    box(29.7,.95,5.7,11,.2+1.7,.18,fence),box(29.7,.95,15,11,1.9,.18,fence),box(35,.95,10.35,.18,1.9,9.3,fence));
  for(let x=25.1;x<34.9;x+=1.4){box(x,.9,14.89,.035,1.75,.025,'#58645b');box(x,.9,5.82,.035,1.75,.025,'#58645b');}
  box(29.7,.32,14.88,10.6,.17,.035,'#595e50');box(29.7,.32,5.82,10.6,.17,.035,'#595e50');
  for(const x of [24.2,26.3,28.4,30.5,32.6,34.9])for(const z of [5.7,15])box(x,1.1,z,.18,2.2,.20,'#565d55');
  for(const z of [6.9,9.5])box(24.2,1.35,z,.2,2.7,.2,'#515f5a');
  box(24.2,2.55,8.2,.18,.32,2.7,'#515f5a');
  txt('ВТОРАЯ ЖИЗНЬ',2.45,.40,24.05,2.62,8.2,-Math.PI/2,'#efe2bb','#4b6059');
  txt('РАЗБОРКА / ДОНОРЫ',1.9,.32,24.0,1.65,11.25,-Math.PI/2);
  marker(24.72,1.62,9.85,'salvageBoard',worldObjectLabel('salvageBoard','scene'));
  txt('ПРОИСХОЖДЕНИЕ · РЕВИЗИЯ',2.1,.30,24.36,1.65,10.55,Math.PI/2);
  const shell=(x:number,z:number,color:string,id:WorldInteract,label:string)=>{
   const group=new T.Group();group.position.set(x,0,z);scene.add(group);
   box(0,.45,0,1.10,.28,2.1,'#4d534d',group);box(0,.72,0,1.10,.35,2.08,color,group);
   box(0,1.09,-.24,.86,.41,1.04,color,group);box(0,1.11,.30,.8,.29,.04,'#333f41',group);
   for(const side of [-1,1]){box(side*.55,.92,-.26,.045,.31,.78,'#333f41',group);box(side*.37,.12,.75,.25,.22,.45,'#897b67',group);box(side*.37,.12,-.75,.25,.22,.45,'#897b67',group);}
   for(const side of [-1,1])for(const dz of [-.73,.73]){const hub=cylinder(side*.54,.37,dz,.22,.08,'#777165',group);hub.rotation.z=Math.PI/2;const center=cylinder(side*.58,.37,dz,.085,.035,'#434a44',group);center.rotation.z=Math.PI/2;}
   for(const d of [-.35,.35]){box(d,.76,1.065,.26,.15,.045,'#615b4d',group);}
   box(0,.87,.69,1.02,.055,.69,color,group);box(0,1.09,-.76,.80,.28,.045,'#354240',group);
   box(0,.73,1.08,.38,.13,.035,'#393e3c',group);
   register(group,id,label);marker(x,1.32,z-1.10,id,label);
   txt(label,1.18,.30,x,1.05,z-1.07,Math.PI,'#f4e4b4','#625747');
  };
  for(const [id,color] of [['donorUsed','#986b51'],['donor24','#71857e']] as const){const anchor=donorAnchors[id];shell(anchor.x,anchor.z+1.10,color,id,worldObjectLabel(id==='donor24'?'donorTwentyFour':id,'scene'));}
  // Stock rack with removable-component bins (no real dismantling procedures).
  for(const x of [31.5,34.3])box(x,.95,11.9,.10,1.9,.70,'#485753');
  for(const y of [.35,.83,1.33]){box(32.9,y,11.9,2.9,.09,.72,'#656c5c');for(let n=0;n<4;n++)box(31.8+n*.68,y+.18,11.9,.48,.30,.42,n%2?'#a58b67':'#74847b');}
  txt('S-17 / S-28',2.65,.30,32.9,1.82,11.45,Math.PI);for(const id of ['donorNew','donorRevision'] as const){const a=donorAnchors[id];marker(a.x,a.y,a.z,id,worldObjectLabel(id,'scene'));}
  surface(box(33,.86,6.58,2.65,.15,.65,'#927956'),'wood',3,1);for(const x of [31.9,34.1])box(x,.42,6.58,.10,.82,.55,'#505d57');
  box(32.1,.99,6.58,.42,.14,.31,'#5c6c6f');box(33.4,.96,6.56,.44,.04,.34,'#d7cbb1');
  txt('ПРИЁМ / ВОЗВРАТ',2.2,.31,33,1.65,6.22,Math.PI,'#e9dbb9','#58665e');
  const {x:expertX,y:expertY,z:expertZ}=compatBenchAnchor;box(expertX,.99,expertZ-.29,.46,.10,.32,'#394f51');box(expertX-.16,1.06,expertZ-.29,.14,.05,.18,'#c0b38c');box(expertX+.10,1.06,expertZ-.29,.15,.05,.12,'#63726b');txt(worldObjectLabel('compatBench','dialogue'),1.17,.19,expertX,.86,expertZ-.01,0,'#e9dbb9','#58665e',33);marker(expertX,expertY,expertZ,'compatBench',worldObjectLabel('compatBench','scene'),'#e9bb68',.65,.20);
  box(29.55,.40,6.55,.84,.76,.65,'#977d5e');txt('КАРАНТИН',.73,.22,29.55,.60,6.9,0,'#e9c7a4','#785e4d');
  for(let n=0;n<4;n++)box(25.55,.12+n*.15,13.55,.60,.10,1.65,'#a88f69');
  for(let n=0;n<3;n++)cylinder(34.0,.26+n*.28,12.6,.37,.23,'#343b39');
  box(30,.018,9.2,8.2,.018,.07,'#b7a77e');
  // Separate customer's 2101: one physical entry to the whole-car diagnostic close-up.
  const sandboxCar=new T.Group(),sa=sandboxVehicleAnchor;sandboxCar.position.set(sa.x,0,sa.z+2.0);sandboxCar.rotation.y=Math.PI;scene.add(sandboxCar);
  let parkedModel=sandboxModelUid(stateRef.current.sandbox),parkedState=stateRef.current.sandbox;
  const parkedCar=addParkedVehicleShell(sandboxCar,parkedModel,'#8caa96');
  const sandboxLabel=sandboxVehicleTitle(stateRef.current.sandbox);register(sandboxCar,'sandboxVehicle',sandboxLabel);marker(sa.x,sa.y,sa.z,'sandboxVehicle',sandboxLabel,'#d3bf8d',.58,.17);
  const refreshParkedLights=()=>{const model=parkedState?sandboxSnapshot(parkedState):undefined;parkedCar.setLights(model?.leftLamp.mainRelative??0,model?.lamp.mainRelative??0);};
  refreshParkedLights();
  // W29: walkable customer inspection area. The parked car and report stations are read-only teaching props.
  const inspectionCar=new T.Group();inspectionCar.position.set(-7.2,0,9.3);scene.add(inspectionCar);
  const inspectionPaint=box(0,.58,0,1.65,.52,2.18,'#849395',inspectionCar);inspectionPaint.material=(inspectionPaint.material as T.MeshStandardMaterial).clone();
  const inspectionRoof=box(0,1.02,-.20,1.33,.50,1.03,'#748489',inspectionCar);inspectionRoof.material=(inspectionRoof.material as T.MeshStandardMaterial).clone();
  box(0,1.06,.33,1.21,.32,.055,'#263d45',inspectionCar);box(0,1.06,-.73,1.21,.32,.055,'#263d45',inspectionCar);
  for(const x of [-.84,.84])for(const dz of [-.72,.72]){const wheel=cylinder(x,.31,dz,.27,.23,'#272e31',inspectionCar);wheel.rotation.z=Math.PI/2;const rim=cylinder(x+(x>0?.12:-.12),.31,dz,.16,.03,'#99a1a0',inspectionCar);rim.rotation.z=Math.PI/2;}
  box(0,.34,1.11,1.63,.15,.11,'#3b484c',inspectionCar);for(const d of [-.54,.54])box(d,.64,1.12,.28,.18,.035,'#bdbba2',inspectionCar);
  box(0,.5,-1.12,1.62,.14,.10,'#454c48',inspectionCar);for(const d of [-.54,.54])box(d,.61,-1.12,.25,.14,.04,'#b35f4d',inspectionCar);
  register(inspectionCar,'purchaseCondition','Условия независимого осмотра');marker(-7.2,1.36,8.05,'purchaseCondition','Отчёт условий осмотра');
  box(-7.2,0.025,7.93,2.05,.018,.08,'#d6ba73');box(-6.12,0.025,9.3,.08,.018,2.7,'#d6ba73');box(-8.27,0.025,9.3,.08,.018,2.7,'#d6ba73');
  // Desk and three individual files: history, scan and independent estimate.
  surface(box(-5.38,.83,12.38,.92,.13,.55,'#927956'),'wood',2,1);for(const x of [-5.75,-5.0])box(x,.42,12.38,.09,.8,.45,'#465a58');
  const hist=box(-5.74,.92,12.20,.23,.035,.29,'#c3b995');register(hist,'purchaseHistory','Независимая история');
  const scanner=box(-5.39,.97,12.20,.25,.13,.28,'#59777f');box(-5.39,1.04,12.18,.18,.018,.15,'#bfd1be');register(scanner,'purchaseScan','Диагностический отчёт');
  const cost=box(-5.04,.92,12.20,.22,.035,.29,'#e0dbc9');register(cost,'purchaseCost','Смета независимого сервиса');
  marker(-5.74,1.29,12.07,'purchaseHistory','История');marker(-5.39,1.47,12.07,'purchaseScan','Отчёт сканера');marker(-5.04,1.29,12.07,'purchaseCost','Смета');
  box(-5.40,1.85,12.72,1.55,.52,.12,'#53685f');txt('НЕЗАВИСИМЫЙ ОСМОТР',1.51,.27,-5.40,1.85,12.64,Math.PI,'#f4dca0','#53685f');
  let inspectedIndex=-1;
  // Board is inside the lot, facing the doorway.
  box(2.1,1.35,12.7,1.4,1.2,.10,'#7e7059');
  txt('СТО · БЕРЁЗОВКА',1.27,.25,2.1,1.76,12.63,Math.PI);marker(2.1,1.58,12.45,'yardBoard',worldObjectLabel('yardBoard','scene'));
  txt('КОНТАКТ · СТО',3.5,.55,0,2.76,5.52);
  for(let i=-10;i<=10;i+=2)box(i,1.1,13.8,.12,2.1,.12,'#6a6459');
  for(const [x,z] of [[-8,12],[7,12],[12,16.8]]){cylinder(x,1.9,z,.12,3.8,'#736a54');for(let tier=0;tier<3;tier++){const m=new T.Mesh(new T.ConeGeometry(1.4-tier*.32,2.35,7),mat(tier%2?'#58735d':'#49634d'));m.position.set(x,2.18+tier*1.04,z);scene.add(m);}}
  // Bench on left side; shadow-free silhouettes with actual props.
  surface(box(-3.65,.86,-2.25,1.7,.16,2.35,'#a78a68'),'wood',3,2);
  for(const x of [-4.25,-3.05])for(const z of [-3.2,-1.3])box(x,.43,z,.09,.8,.09,'#35484c');
  box(-4.55,1.72,-2.3,.08,1.05,2.25,'#465958');
  addPegboardProps(scene);
  const cancelWorkbenchProps=addWorkbenchProps(scene,renderer.domElement);
  const stand=box(-3.8,1.28,-3.5,.85,.8,.12,'#46666b');const benchLabel=worldObjectLabel('bench','scene');register(stand,'bench',benchLabel);txt('УЧЕБНЫЙ СТЕНД',.76,.17,-3.8,1.58,-3.426);marker(benchAnchor.x,benchAnchor.y,benchAnchor.z,'bench',benchLabel);
  for(let i=0;i<4;i++){const lamp=box(-4.10+i*.19,1.24,-3.40,.10,.12,.035,i%2?'#d4b46b':'#7d9e81');void lamp;}
  // Cable rack, pegboard, wall conduit, small signs and tool shapes.

  box(-4.58,2.82,0,.055,.06,9,'#697572');for(let z=-4.6;z<=4.6;z+=1.15)box(-4.55,2.82,z,.065,.12,.045,'#b7b8ac');
  txt('12 В · V⎓',.65,.23,-4.52,1.48,-3.35,Math.PI/2,'#e9e1c9','#555c51');
  // Separate calibration desk near the right wall.
  box(4.0,.72,-.46,.80,1.02,.88,'#536b72');const tuningScreen=box(4.0,1.30,-.46,.47,.32,.19,'#303b41');const tuningFace=box(3.75,1.30,-.46,.025,.23,.29,'#809f98');const tuningLabel=worldObjectLabel('tuningDesk','scene');register(tuningScreen,'tuningDesk',tuningLabel);register(tuningFace,'tuningDesk',tuningLabel);marker(tuningDeskAnchor.x,tuningDeskAnchor.y,tuningDeskAnchor.z,'tuningDesk',tuningLabel,'#d3bf8d',.76,.16);txt('КАЛИБРОВКА',1.18,.24,4.43,2.0,-.45,-Math.PI/2,'#e4d8a7','#405558');
  // Station for specialist bench experiments: a scope case, scanner and chart.
  const labCase=box(3.88,1.15,-2.77,.65,.30,.40,'#40595a');const labDisplay=box(3.88,1.20,-2.55,.49,.17,.025,'#97b2a5');const labLabel=worldObjectLabel('advancedLab','scene');register(labCase,'advancedLab',labLabel);register(labDisplay,'advancedLab',labLabel);txt('ЛАБОРАТОРИЯ',1.1,.28,4.43,2.27,-2.8,-Math.PI/2,'#e2d6a6','#3d5357');marker(advancedLabAnchor.x,advancedLabAnchor.y,advancedLabAnchor.z,'advancedLab',labLabel);
  // Drawer cabinet, old parts, shelves and notice board.
  box(-3.75,.93,.25,1.05,1.85,.82,'#426875');
  for(let i=0;i<5;i++){box(-3.75,.33+i*.32,.68,.89,.27,.055,'#63818a');box(-3.75,.37+i*.32,.72,.23,.045,.05,'#bbc6c2');}
  for(let y=.55;y<2.5;y+=.53){box(3.95,y,-3.85,1.16,.065,2.25,'#566970');for(let n=0;n<3;n++)box(3.95,y+.20,-4.5+n*.64,.77,.32,.48,n%2?'#ad9470':'#6e8184');}
  box(4.52,1.7,1.4,.075,.98,1.8,'#726751');txt('ЗАКАЗЫ / СМЕНА',1.45,.27,4.47,2.04,1.4,-Math.PI/2);
  for(let i=0;i<4;i++)box(4.45,1.52+i%2*.23,.8+(i%2)*.52,.02,.18,.33,'#e1ddd0');
  marker(orderBoardAnchor.x,orderBoardAnchor.y,orderBoardAnchor.z,'notice',worldObjectLabel('notice','scene'));
  // Reception desk and chair.
  surface(box(3.55,.85,3.65,1.55,.17,1.15,'#af9470'),'wood',2,2);box(3.55,.42,3.65,1.35,.78,.95,'#546c72');
  box(3.65,1.08,3.4,.55,.31,.18,'#26383d');box(3.65,1.1,3.5,.49,.22,.018,'#779c9e');
  box(3.1,1.0,3.9,.37,.025,.26,'#eee8d7');box(4.25,.46,4.55,.54,.08,.54,'#354b4e');box(4.25,.85,4.83,.54,.73,.12,'#354b4e');
  // Everyday interaction props: tea, cabinet, local newspaper.
  marker(-3.75,1.8,.72,'cabinet',worldObjectLabel('cabinet','scene'));
  cylinder(3.9,1.03,3.92,.14,.24,'#acb4b1');marker(3.9,1.35,3.92,'kettle',worldObjectLabel('kettle','scene'));
  marker(3.1,1.13,3.9,'newspaper',worldObjectLabel('newspaper','scene'));
  // Shared wardrobe/geometry, canonical UID appearance, independent legacy hits.
  const people=createNpcVisualFactory();
  const heads=npcSceneRecords().map(n=>{
   const person=people.make(n.appearance,n.color,n.capColor);
   person.body.position.set(n.x,0,n.z);scene.add(person.body);
   register(person.hit,n.id as WorldInteract,n.label);marker(n.x,1.83,n.z,n.id as WorldInteract,n.label);
   return person;
  });
  // The master keeps the fixed conversational anchor, facing +Z as before.
  const master=people.make(npcById('master').appearance,'#315e65','#41504a');
  master.body.position.set(masterAnchor.x,0,masterAnchor.z);scene.add(master.body);
  marker(masterAnchor.x,masterAnchor.markerY,masterAnchor.z,'master',npcLabel('master','scene'));
  register(master.hit,'master',npcLabel('master','target'));people.finish();
  // Vehicle, front facing positive z. Fictional blue sedan, open hood.
  const car=new T.Group();car.position.set(0,0,-.9);scene.add(car);
  // Floor sibling: the contact cue neither contributes to the vehicle bounds
  // nor enters the interaction registry or physical collision geometry.
  addVehicleContactShadows(scene,car.position,WORKSHOP_CAR_DIMENSIONS);
  const {bodyPaint,roofPaint,hood,left,right,doorWindow,setBodyProfile,rearCabin,setVisualStyle,setTransmissionKind}=addWorkshopVehicleShell(car);
  txt('К 021 КТ',.40,.10,0,.43,1.185,0,'#26302c','#d8d9cd');
  const lm=left.material as T.MeshStandardMaterial,rm=right.material as T.MeshStandardMaterial;
  const beamL=new T.PointLight('#fff1bb',0,4,2);beamL.position.set(-.61,.72,2.18);car.add(beamL);
  const beamR=new T.PointLight('#fff1bb',0,4,2);beamR.position.set(.61,.72,2.18);car.add(beamR);
  // Functional engine bay/anchors stay in the original metre coordinate system.
  let paintSeed=-1;
  const setEngineBayStyle=addEngineBayVisual(car,bodyPaint.material as T.Material);
  box(.54,.99,1.8,.13,.09,.15,'#c25547',car);box(.78,.99,1.8,.13,.09,.15,'#929f9d',car);
  // Point markers in world coordinates: engine bay and front lamp. Rock-solid IDs.
  const tagNodes=[
   marker(.68,1.33,.40,'batteryPlus','АКБ + (30)','#db6757'),
   marker(.48,1.33,.18,'batteryMinus','АКБ − (31)','#d8e5e4'),
   marker(...relayPosition(RELAY_SERVICE.jumper.extraPoint.position),'lampPlus',RELAY_SERVICE.jumper.extraPoint.label,'#db6757'),
   marker(...GROUND_SERVICE.probe.position,'lampMinus',GROUND_SERVICE.probe.label,'#d8e5e4'),
   marker(-.74,1.28,.37,'fuseIn','F1 вход','#db6757'),
   marker(-.49,1.28,.37,'fuseOut','F1 выход','#e4b768'),
  ];
  const relayTags=[
   ...(['relayIn','relayOut','relayCoil','relayReturn'] as const).map((id,i)=>marker(...relayPosition(RELAY_SERVICE.probes[id].position),id,RELAY_SERVICE.probes[id].label,['#db6757','#e4b768','#88c3bc','#88c3bc'][i]))
  ];
  box(-.79,1.13,.62,.27,.22,.25,'#303638');
  const starterTags=[
   marker(-.46,1.34,.22,'starterPlus','Стартер + (30)','#db6757'),
   marker(-.80,1.34,.22,'starterMinus','Масса двигателя (31)','#d8e5e4')
  ];
  box(-.59,1.12,.20,.22,.17,.35,'#718087');
  // Functional terminal labels attached to the actual selectable points, not invented OEM plug cavity numbers.
  const terminalMarkers:[Point,string][]=[['batteryPlus','30'],['batteryMinus','31'],['lampMinus','31'],['starterPlus','30'],['starterMinus','31'],['relayIn','K1/30'],['relayOut','K1/87'],['relayCoil','K1/86'],['relayReturn','K1/85']];
  const terminalLabels=terminalMarkers.map(([point,label])=>{const pos=pointPositions.get(point)!;const dy=point==='relayIn'||point==='relayOut'?-.115:.115;const mesh=txt(label,.25,.095,pos.x,pos.y+dy,pos.z+.015,0,'#f1e2af','#24363c',100);mesh.visible=false;return {point,label,mesh};});
  // All additional measuring points are physical, labeled teaching terminals; positions are not OEM pinouts.
  const extraPositions:Record<Exclude<ExtraPoint,RelayComponentPoint>,[number,number,number]>={
   generatorPlus:[-.26,1.35,.67],generatorCase:[-.81,1.35,.67],
   doorFeed:[-.99,1.05,-1.68],doorMotorPlus:[-.99,1.05,-1.13],doorMotorMinus:[-.99,1.05,-.58],
   ...sleepPositions,
   ...ntcPositions,
   ...sensorPositions,
   ...GDI.points,...DPF.points,...READY.points,...DRIVE.points,...FAN.points,...IDLE.points,...VVT.points,
   ...signalPositions,...trimPositions,...timingPositions
  };
  // Small, family-specific low-voltage specimens on the car. The generic
  // freestanding board is gone. Points and service anchors are authored in
  // one layout; these are illustrative fixtures, not OEM connector pinouts.
  const diagnosticFixture=(points:readonly [number,number,number][],kind:'fuses'|'connector'|'adapter'|'feed')=>{
   const group=new T.Group();scene.add(group);group.visible=false;
   if(kind==='fuses'){
    const x=(points[0][0]+points[points.length-1][0])/2,z=(points[0][2]+points[1][2])/2;
    box(x,1.40,z-.10,.79,.42,.19,'#303a39',group);
    for(const p of points.filter((_,i)=>i%2===0))box(p[0],1.42,z-.012,.16,.26,.07,'#96734f',group);
   }
   else if(kind==='connector'){
    const [a,b,c]=points;
    box((a[0]+b[0])/2,1.29,a[2],.78,.15,.22,'#344448',group);
    for(const p of [a,b])box(p[0],1.37,p[2],.19,.075,.15,'#5e716b',group);
    box(c[0],1.30,c[2],.17,.17,.16,'#434d49',group);
   }
   else for(const p of points)box(p[0],p[1]-.12,p[2],.19,.16,.16,kind==='feed'?'#3c4947':'#37484d',group);
   for(const [x,y,z] of points){const contact=cylinder(x,kind==='fuses'?y:y-.055,kind==='fuses'?z-.04:z,.038,.045,'#c6a66e',group);if(kind==='fuses')contact.rotation.x=Math.PI/2;}
   return group;
  };
  const sleepFixture=diagnosticFixture(Object.values(sleepPositions),'fuses');
  const signalFixture=diagnosticFixture(Object.values(signalPositions),'connector');
  const timingFixture=diagnosticFixture(Object.values(timingPositions),'adapter');
  // The source probe is at the real visible battery; only the feed connector
  // and its return acquire their own small illustrative housing.
  const trimFixtureWorld=diagnosticFixture([trimPositions.trimFeed,trimPositions.trimGround],'feed');
  const gen=cylinder(-.53,1.01,.60,.24,.32,'#85928d');gen.rotation.z=Math.PI/2;
  const genUpgradeVisual=new T.Group();scene.add(genUpgradeVisual);genUpgradeVisual.visible=false;const pulley=cylinder(-.31,1.01,.60,.13,.08,'#6f786c',genUpgradeVisual);pulley.rotation.z=Math.PI/2;box(-.53,.80,.60,.35,.07,.16,'#756f60',genUpgradeVisual);
  const extraTags=Object.entries(extraPositions).map(([name,xyz])=>({point:name as ExtraPoint,mesh:marker(...xyz,name as ExtraPoint,EXTRA_POINTS[name as ExtraPoint],name.includes('Minus')||name.includes('Gnd')||name.includes('Case')?'#d8e5e4':'#dcc16f',(isNtcPoint(name)||isSensorPoint(name)||isDrivePoint(name)||isFanPoint(name)||isIdlePoint(name)||name in sleepPositions||name in signalPositions||name in timingPositions||name in trimPositions) ? .62 : 1,(name in sleepPositions||name in signalPositions||name in timingPositions||name in trimPositions) ? .115 : isIdlePoint(name) ? .105 : (isNtcPoint(name)||isSensorPoint(name)||isDrivePoint(name)||isFanPoint(name)) ? .075 : .23)}));
  for(const [point,label] of [['generatorPlus','B+'],['generatorCase','31']] as const){const pos=pointPositions.get(point)!;const mesh=txt(label,.34,.135,pos.x,pos.y+.16,pos.z+.015,0,'#f1e2af','#24363c',100);mesh.visible=false;terminalLabels.push({point,label,mesh});}
  const wirePositions:Record<ClampWire,[number,number,number]>={
   starterCable:[-.51,1.10,.50],lampWire:[.68,1.01,.80],motorWire:[-1.0,.77,-1.12],motorPair:[-1.0,.77,-1.69],
   batteryCable:[.65,1.13,.55],generatorCable:[-.25,1.26,.72],sleepBodyWire:[1.55,.59,-1.18],sleepAudioWire:[1.55,.59,-.60],sleepComfortWire:[1.55,.59,-.02]
  };
  const wireTags=Object.entries(wirePositions).map(([wire,xyz])=>{
   const cable=box(xyz[0],xyz[1]-.10,xyz[2],.08,.055,.36,'#b46a47');
   return {wire:wire as ClampWire,mesh:marker(...xyz,wire as ClampWire,WIRES[wire as ClampWire],'#6bc8bd'),cable};
  });
  // First-person instrument: a camera-mounted model, real live reading and two leads.
  const handheld=new T.Group();handheld.position.set(.28,-.25,-.61);handheld.rotation.set(-.10,-.13,-.10);camera.add(handheld);
  const heldLamp=new T.Group();heldLamp.position.copy(handheld.position);heldLamp.rotation.copy(handheld.rotation);camera.add(heldLamp);heldLamp.visible=false;
  box(0,-.025,0,.082,.23,.045,'#a87a43',heldLamp);box(0,.085,.012,.074,.072,.05,'#263a37',heldLamp);
  const lampLightMaterial=new T.MeshBasicMaterial({color:'#263231'});const lampLight=new T.Mesh(new T.SphereGeometry(.026,12,8),lampLightMaterial);lampLight.position.set(0,.09,.046);heldLamp.add(lampLight);
  box(-.022,-.13,.02,.018,.03,.014,'#b34e41',heldLamp);box(.022,-.13,.02,.018,.03,.014,'#303c40',heldLamp);
  box(0,0,0,.18,.285,.055,'#b38a42',handheld);box(0,.046,.033,.143,.116,.014,'#263734',handheld);
  const lcdCanvas=document.createElement('canvas');lcdCanvas.width=256;lcdCanvas.height=128;const lcdCtx=lcdCanvas.getContext('2d')!;
  const lcdTex=new T.CanvasTexture(lcdCanvas);lcdTex.colorSpace=T.SRGBColorSpace;
  const lcd=new T.Mesh(new T.PlaneGeometry(.126,.083),new T.MeshBasicMaterial({map:lcdTex}));lcd.position.set(0,.048,.042);handheld.add(lcd);
  const dial=cylinder(0,-.052,.037,.034,.016,'#3d4845',handheld);dial.rotation.x=Math.PI/2;
  const dialPointer=new T.Group();dialPointer.position.set(0,-.052,.048);handheld.add(dialPointer);box(0,.018,0,.006,.022,.005,'#e3d7b0',dialPointer);
  box(-.052,-.106,.033,.027,.026,.012,'#b34e41',handheld);box(.053,-.106,.033,.027,.026,.012,'#303c40',handheld);
  box(-.123,-.047,-.008,.057,.12,.072,'#8c7760',handheld);box(.123,-.047,-.008,.057,.12,.072,'#8c7760',handheld);
  // The actual conductor runs along Z, so the jaw surrounds its XY cross-section.
  const attachedClamp=new T.Group();scene.add(attachedClamp);attachedClamp.visible=false;
  attachedClamp.add(new T.Mesh(new T.TorusGeometry(.105,.022,7,18),mat('#eba957')));
  box(.145,0,0,.11,.20,.10,'#435454',attachedClamp);
  const currentArrow=new T.ArrowHelper(new T.Vector3(0,0,1),new T.Vector3(0,.15,-.10),.25,0xe9da85,.075,.06);attachedClamp.add(currentArrow);
  const clampJaw=new T.Group();clampJaw.position.set(0,.19,0);handheld.add(clampJaw);const jaw=new T.Mesh(new T.TorusGeometry(.065,.014,7,18,Math.PI*1.74),mat('#475f5f'));jaw.rotation.z=.45;clampJaw.add(jaw);clampJaw.visible=false;
  let lastLCD='';
  const drawLCD=(value:string,unit:string)=>{
   const key=value+unit;if(key===lastLCD)return;lastLCD=key;
   lcdCtx.fillStyle='#c3caa6';lcdCtx.fillRect(0,0,256,128);lcdCtx.fillStyle='#233b2c';lcdCtx.font='bold 68px monospace';lcdCtx.textAlign='right';lcdCtx.fillText(value,230,80,210);lcdCtx.font='bold 22px monospace';lcdCtx.fillText(unit,230,112);lcdTex.needsUpdate=true;
  };
  function lead(color:string){
   const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(12),3));
   const line=new T.Line(geometry,new T.LineBasicMaterial({color}));line.frustumCulled=false;scene.add(line);return line;
  }
  const redLead=lead('#e56153'),blackLead=lead('#a1acaa'),jumperLead=lead('#f3c261');
  const heldJumper=new T.Group();heldJumper.position.copy(handheld.position);heldJumper.rotation.copy(handheld.rotation);camera.add(heldJumper);heldJumper.visible=false;
  const jumperLoop=new T.Mesh(new T.TorusGeometry(.065,.012,8,24),mat('#e6b75b'));heldJumper.add(jumperLoop);
  for(const x of [-.06,.06]){box(x,-.065,.018,.035,.11,.032,'#d1a04c',heldJumper);box(x,-.115,.018,.022,.039,.025,'#a6b4aa',heldJumper);}
  function updateJumper(s:GameState){
   heldJumper.visible=!!s.jumper&&!s.jumper.second;
   const start=s.jumper?.first?pointPositions.get(s.jumper.first):undefined,end=s.jumper?.second?pointPositions.get(s.jumper.second):undefined;
   jumperLead.visible=!!start;renderer.domElement.dataset.jumper=s.jumper?(end?'connected':start?'first':'empty'):'stowed';
   if(!start)return;const finish=end||heldJumper.localToWorld(new T.Vector3(0,-.11,.02)),mid=start.clone().lerp(finish,.5);mid.y+=.16;
   const a=jumperLead.geometry.getAttribute('position') as T.BufferAttribute;
   a.setXYZ(0,start.x,start.y,start.z);a.setXYZ(1,start.x,start.y+.09,start.z);a.setXYZ(2,mid.x,mid.y,mid.z);a.setXYZ(3,finish.x,finish.y,finish.z);a.needsUpdate=true;
  }
  function updateLead(line:T.Line,point:Point|null,side:number){
   const target=point?pointPositions.get(point):undefined,holder=handheld.visible?handheld:heldLamp.visible?heldLamp:null;line.visible=!!target&&!!holder;if(!target||!holder)return;
   const start=holder.localToWorld(new T.Vector3(side*(heldLamp.visible?.022:.055),heldLamp.visible?-.145:-.125,.02));
   const mid=start.clone().lerp(target,.48);mid.y-=.3;
   const end=target.clone();const a=line.geometry.getAttribute('position') as T.BufferAttribute;
   a.setXYZ(0,start.x,start.y,start.z);a.setXYZ(1,start.x,start.y-.16,start.z);a.setXYZ(2,mid.x,mid.y,mid.z);a.setXYZ(3,end.x,end.y,end.z);a.needsUpdate=true;
  }
  // Exterior access to the driver's cabin. The small marker opens the actual
  // lower-dashboard close-up rather than pretending the DLC sits outside.
  const scannerCabinMark=marker(-.98,1.36,-1.15,'scannerCabin','Салон · диагностический разъём','#86c7c0',.8);scannerCabinMark.visible=false;
  const repairMark=marker(.88,1.2,.9,'repairTarget','Согласованный ремонт','#87cba6');
  const repairHit=targetList.find(t=>t.id==='repairTarget')!.mesh;
  const sensorScene=addSensorScene(scene);let lastSensorVisual:ReturnType<typeof sensorScene.update>|undefined;
  const ntcScene=addNtcScene(scene);let lastNtcVisual:ReturnType<typeof ntcScene.update>|undefined;
  const ntcConnectorMark=marker(...ntcConnectorPosition(false),'ntcConnector','Разъём ECT X3','#86c7c0',.75,.09);ntcConnectorMark.visible=false;
  const ntcConnectorHit=targetList.find(t=>t.id==='ntcConnector')!.mesh;
  const chargeServiceMark=marker(...CHARGE_SERVICE.position,'chargeService',CHARGE_SERVICE.label,'#86c7c0',.9,.14);chargeServiceMark.visible=false;
   const bodyServiceMark=marker(-1.02,1.48,-.68,'bodyService','Дверь · привод и X2','#86c7c0',.9,.18);bodyServiceMark.visible=false;
   const mechStation=new T.Group();scene.add(mechStation);mechStation.visible=false;
   const [mx,,mz]=MECHANICAL_SERVICE.position;
   box(mx-.20,.79,mz,.67,.09,.45,'#768985',mechStation);
   box(mx-.20,.40,mz,.11,.75,.30,'#4b6468',mechStation);
   box(mx-.20,1.12,mz,.48,.52,.16,'#344e54',mechStation);
   box(mx-.20,1.20,mz+.09,.39,.31,.025,'#8cae9f',mechStation);
   const timingServiceMark=marker(...TIMING_SERVICE.position,'timingService',TIMING_SERVICE.label,'#86c7c0',.85,.12);timingServiceMark.visible=false;
   const timingReferenceServiceMark=marker(...TIMING_REFERENCE_SERVICE.position,'timingReferenceService',TIMING_REFERENCE_SERVICE.label,'#86c7c0',.85,.12);timingReferenceServiceMark.visible=false;
   const signalServiceMark=marker(...SIGNAL_SERVICE.position,'signalService',SIGNAL_SERVICE.label,'#86c7c0',.85,.12);signalServiceMark.visible=false;
   const mechanicalServiceMark=marker(...MECHANICAL_SERVICE.position,'mechanicalService',MECHANICAL_SERVICE.label,'#86c7c0',.85,.12);mechanicalServiceMark.visible=false;
   const mixtureServiceMark=marker(...MIXTURE_SERVICE.position,'mixtureService',MIXTURE_SERVICE.label,'#86c7c0',.85,.12);mixtureServiceMark.visible=false;
   const sleepServiceMark=marker(...SLEEP_SERVICE.position,'sleepService',SLEEP_SERVICE.label,'#86c7c0',.85,.12);sleepServiceMark.visible=false;
   const sensorServiceMark=marker(...SENSOR_SERVICE.position,'sensorService',SENSOR_SERVICE.label,'#86c7c0',.85,.12);sensorServiceMark.visible=false;
   const ntcServiceMark=marker(.48,1.62,.83,'ntcService','Контрольный адаптер ECT','#86c7c0',.85,.12);ntcServiceMark.visible=false;
  const smokeScene=addSmokeScene(scene,camera,register);let lastSmokeVisual:ReturnType<typeof smokeScene.update>|undefined;
  const upgradeMark=marker(...RELAY_UPGRADE.position,'relayUpgradeService',RELAY_UPGRADE.label,'#86c7c0',.9,.1);upgradeMark.visible=false;
  const upgradeVisual=new T.Group();car.add(upgradeVisual);upgradeVisual.visible=false;
  const [ux,uy,uzWorld]=RELAY_UPGRADE.position,uz=uzWorld-car.position.z;
  box(ux,uy-.22,uz,.25,.14,.17,'#526762',upgradeVisual);box(ux-.065,uy-.13,uz,.08,.06,.08,'#303f3b',upgradeVisual);box(ux+.07,uy-.13,uz,.065,.05,.10,'#b18755',upgradeVisual);box(ux,uy-.22,uz+.14,.04,.04,.18,'#b4a371',upgradeVisual);
  const gdiMark=marker(...GDI.position,'gdiService',GDI.label,'#86c7c0',.75,.082);gdiMark.visible=false;
  const gdiGauge=marker(...GDI.gauge,'gdiGauge','Индикаторы двух ступеней GDI','#86c7c0',.72,.078);gdiGauge.visible=false;
  const dpfMark=marker(...DPF.position,'dpfService',DPF.label,'#86c7c0',.75,.09);dpfMark.visible=false;
  const dpfGauge=marker(...DPF.gauge,'dpfGauge','Дифманометр · отчёт G450','#86c7c0',.72,.078);dpfGauge.visible=false;
  const dpfVisual=new T.Group();scene.add(dpfVisual);dpfVisual.visible=false;
  box(.94,.94,.58,.19,.14,.25,'#34494b',dpfVisual);box(-.50,1.20,1.25,.76,.13,.16,'#405957',dpfVisual);for(const x of [-.78,-.49,-.24])box(x,1.29,1.25,.055,.05,.055,'#bcaa75',dpfVisual);
  for(const z of [.52,.64]){const hose=new T.CatmullRomCurve3([new T.Vector3(.95,.93,z),new T.Vector3(1.06,.87,z),new T.Vector3(1.11,.76,z+.08)]);const mesh=new T.Mesh(new T.TubeGeometry(hose,8,.025,7,false),mat('#9aa39a'));dpfVisual.add(mesh);}
  const fanVisual=new T.Group();scene.add(fanVisual);fanVisual.visible=false;
  box(-.40,1.20,.53,.91,.16,.19,'#253638',fanVisual);
  for(const x of [-.79,-.52,-.25,.02])box(x,1.29,.53,.055,.05,.055,'#bcaa75',fanVisual);
  box(-.66,1.28,.55,.13,.12,.11,'#556963',fanVisual);box(-.40,1.28,.55,.13,.12,.11,'#556963',fanVisual);
  const fanRotor=new T.Group();fanRotor.position.set(.02,1.05,.78);fanVisual.add(fanRotor);
  const fanRing=new T.Mesh(new T.TorusGeometry(.23,.019,8,32),mat('#475956'));fanRing.position.copy(fanRotor.position);fanVisual.add(fanRing);
  const hub=cylinder(0,0,0,.055,.05,'#53645d',fanRotor);hub.rotation.x=Math.PI/2;
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5;const blade=box(Math.cos(a)*.125,Math.sin(a)*.125,0,.18,.065,.02,'#87958a',fanRotor);blade.rotation.z=a+.31;}
  let fanAngle=0,fanLast=0;
  // Visible dry training connector near the front axle. No lifting or
  // traversing under a live vehicle; this accessible breakout is virtual.
  const readyVisual=new T.Group();scene.add(readyVisual);readyVisual.visible=false;
  box(.99,.83,.50,.13,.12,.83,'#34494b',readyVisual);
  for(const z of [.78,.50,.22])box(1.035,.88,z,.055,.05,.055,'#bdad78',readyVisual);
  const readyLamp=box(.91,1.03,.78,.10,.08,.10,'#493c38',readyVisual);
  const readyIndicator=box(.91,1.03,.50,.10,.08,.10,'#34494b',readyVisual);
  const readyMark=marker(...READY.position,'readyService',READY.label,'#86c7c0',.75,.095);readyMark.visible=false;
  const readyExposed=(s:GameState,p:string)=>isReadyPoint(p)&&!!s.readyWork&&!s.readyWork.removed&&!s.readyWork.unplugged&&!s.isolated&&s.mode==='V';
  const driveVisual=new T.Group();scene.add(driveVisual);driveVisual.visible=false;
  box(.99,.83,.50,.13,.12,.83,'#34494b',driveVisual);
  for(const z of [.78,.50,.22])box(1.035,.88,z,.055,.05,.055,'#bdad78',driveVisual);
  const driveHousing=cylinder(.94,.64,.57,.13,.23,'#677a73',driveVisual);driveHousing.rotation.z=Math.PI/2;
  const driveLink=box(.98,.64,.57,.20,.055,.07,'#bea77b',driveVisual);
  const driveMark=marker(...DRIVE.position,'driveService',DRIVE.label,'#86c7c0',.75,.095);driveMark.visible=false;
  const fanMark=marker(...FAN.position,'fanService',FAN.label,'#86c7c0',.75,.095);fanMark.visible=false;
  // Shared visual for direct dry connector interactions. The detached pose,
  // selected label and hit geometry come from the same physical state.
  const dryWorldConnector=(id:'idleConnector'|'vvtConnector',anchor:[number,number,number],label:string)=>{
   const [x,y,z]=anchor,base=box(x,y-.10,z,.12,.11,.13,'#454f4d'),plug=box(x,y-.046,z,.12,.075,.12,'#9c956e');
   const cue=marker(...anchor,id,label,'#86c7c0',.72,.09);const hit=targetList.find(t=>t.id===id)!;
   const delta=dryConnectorScene.detachedOffset as [number,number,number];
   const apply=(active:boolean,detached:boolean)=>{
    cue.visible=base.visible=plug.visible=active;
    const [dx,dy,dz]=detached?delta:[0,0,0];cue.position.set(x+dx,y+dy,z+dz);hit.mesh.position.copy(cue.position);
    plug.position.set(x+dx,y+dy-.046,z+dz);hit.label=label+' · '+(detached?'отсоединён':'соединён');
    cue.quaternion.copy(camera.quaternion);
   };
   apply(false,false);return apply;
  };
  const idleMark=marker(...IDLE.position,'idleService',IDLE.label,'#86c7c0',.75,.095);idleMark.visible=false;
  const updateIdleConnector=dryWorldConnector('idleConnector',IDLE.connector,'Разъём РХХ');
  // Exposed component terminals: one canonical layout drives geometry, labels,
  // meter raycasts and browser touch tests. The contact side is toward the player.
  const dryPinRow=(points:readonly Point[])=>{
   const group=new T.Group();scene.add(group);group.visible=false;
   const positions=points.map(p=>IDLE.points[p as keyof typeof IDLE.points]);
   const [x,y,z]=positions[0],last=positions[positions.length-1][0];
   box((x+last)/2,y-.045,z-.122,last-x+.16,.115,.145,'#303e40',group);
   for(const [px,py,pz] of positions){
    const pin=cylinder(px,py,pz-.018,.034,.075,'#d2b878',group);pin.rotation.x=Math.PI/2;
   }
   const labels=positions.map(([px,py,pz],i)=>txt(EXTRA_POINTS[points[i] as ExtraPoint].split(' · ')[1],.15,.072,px,py+.10,pz+.032,0,'#f1e2af','#24363c',98));
   return (visible:boolean)=>{group.visible=visible;for(const label of labels){label.visible=visible;label.quaternion.copy(camera.quaternion);}};
  };
  const showIdlePins=dryPinRow(idleProfile('geelyIdleStuck').points);
  const showIdlePower=dryPinRow(IDLE_POWER_POINTS);
  const showCvtPins=dryPinRow(idleProfile('qashqaiCvtCoilOpen').points);
  const vvtMark=marker(...VVT.position,'vvtService',VVT.label,'#86c7c0',.75,.095);vvtMark.visible=false;
  const updateVvtConnector=dryWorldConnector('vvtConnector',VVT.connector,'Разъём клапана VVT');
  const egsVisual=new T.Group();scene.add(egsVisual);egsVisual.visible=false;
  box(.94,.90,.58,.15,.15,.34,'#34494b',egsVisual);
  const egsPlug=cylinder(1.04,.98,.58,.095,.11,'#9caa94',egsVisual);egsPlug.rotation.z=Math.PI/2;
  const idsiVisual=new T.Group();scene.add(idsiVisual);idsiVisual.visible=false;
  box(-.38,1.22,1.34,.44,.12,.20,'#354b4a',idsiVisual);
  for(const x of [-.53,-.38,-.23])box(x,1.30,1.34,.07,.06,.08,'#c3ad7c',idsiVisual);
  const smartChargeMark=marker(...SMART_CHARGE_SCOPE.position,'smartChargeService',SMART_CHARGE_SCOPE.label,'#86c7c0',.85,.10);smartChargeMark.visible=false;
  const idsiMark=marker(...IDSI_SCOPE.position,'idsiService',IDSI_SCOPE.label,'#86c7c0',.85,.10);idsiMark.visible=false;
  const egsMark=marker(...EGS_SCOPE.position,'egsService',EGS_SCOPE.label,'#86c7c0',.85,.10);egsMark.visible=false;
  const ckpMark=marker(...CKP.position,'ckpService',CKP.label,'#86c7c0',.85,.12);ckpMark.visible=false;
  const nissanCkpMark=marker(...NISSAN_CKP.position,'nissanCkpService',NISSAN_CKP.label,'#86c7c0',.85,.12);nissanCkpMark.visible=false;
  const mappedMark=marker(...MAPPED.position,'mappedService',MAPPED.label,'#86c7c0',.9,.12);mappedMark.visible=false;
  const keMark=marker(...KE_SERVICE.position,'keService',KE_SERVICE.label,'#86c7c0',.9,.12);keMark.visible=false;
  const keRig=new T.Group();scene.add(keRig);keRig.visible=false;
  const [kx,ky,kz]=KE_SERVICE.position;
  // A recognizable dry service cart beside the car, not an OEM under-hood location.
  box(kx-.19,.82,kz,.39,.08,.42,'#607672',keRig);
  box(kx-.19,.44,kz,.07,.72,.25,'#3c5556',keRig);
  box(kx-.19,1.03,kz,.28,.30,.33,'#3c5556',keRig);
  box(kx-.20,1.17,kz+.13,.20,.11,.025,'#a9bfa7',keRig);
  cylinder(kx-.25,.94,kz,.066,.15,'#8b9a91',keRig);
  box(kx-.05,.94,kz,.075,.07,.15,'#b4a174',keRig);
  const injectorMark=marker(...INJECTOR_SERVICE.position,'injectorService',INJECTOR_SERVICE.label,'#86c7c0',.9,.1);injectorMark.visible=false;
  const monoInjectorMark=marker(...MONO_INJECTOR_SERVICE.position,'monoInjectorService',MONO_INJECTOR_SERVICE.label,'#86c7c0',.9,.1);monoInjectorMark.visible=false;
  const injectorVisual=new T.Group();car.add(injectorVisual);injectorVisual.visible=false;
  const [jx,jy,jzWorld]=INJECTOR_SERVICE.position,jz=jzWorld-car.position.z;
  box(jx-.32,jy-.17,jz+.16,.18,.09,.25,'#a67b42',injectorVisual);box(jx-.32,jy-.115,jz+.16,.14,.015,.13,'#334d45',injectorVisual);
  box(jx,jy-.22,jz,.46,.075,.18,'#8d9e90',injectorVisual);for(const [i] of INJECTOR_SERVICE.cylinders.entries()){const x=jx-.17+.11*i;cylinder(x,jy-.32,jz,.035,.18,'#536b64',injectorVisual);box(x,jy-.25,jz+.095,.06,.06,.09,'#ad9f76',injectorVisual);}
  const ignitionServiceMark=marker(...IGNITION_SERVICE.position,'ignitionService',IGNITION_SERVICE.label,'#86c7c0',.9,.1);ignitionServiceMark.visible=false;
  const electronicMark=marker(...ELECTRONIC_IGNITION.position,'ignitionElectronicService',ELECTRONIC_IGNITION.label,'#86c7c0',.9,.1);electronicMark.visible=false;
  const electronicVisual=new T.Group();car.add(electronicVisual);electronicVisual.visible=false;
  const [ex,ey,ezWorld]=ELECTRONIC_IGNITION.position,ez=ezWorld-car.position.z;
  box(ex,ey-.24,ez,.32,.18,.25,'#425454',electronicVisual);box(ex,ey-.13,ez,.29,.045,.22,'#697a77',electronicVisual);
  for(const dx of [-.10,-.033,.033,.10]){cylinder(ex+dx,ey-.07,ez+.035,.027,.10,'#293838',electronicVisual);box(ex+dx,ey-.025,ez-.07,.025,.025,.13,'#a79c6a',electronicVisual);}
  const ignitionVisual=new T.Group();car.add(ignitionVisual);ignitionVisual.visible=false;
  const contactDistributor=new T.Group(),contactCoil=new T.Group(),contactlessSwitch=new T.Group();ignitionVisual.add(contactDistributor,contactCoil,contactlessSwitch);contactlessSwitch.visible=false;
  const [ix,iy,anchorZ]=IGNITION_SERVICE.position,iz=anchorZ-car.position.z;
  cylinder(ix,iy-.32,iz,.125,.22,'#676b62',contactDistributor);cylinder(ix,iy-.15,iz,.14,.13,'#53433a',contactDistributor);
  for(const dx of [-.075,.075])for(const dz of [-.075,.075])cylinder(ix+dx,iy-.04,iz+dz,.025,.08,'#433d36',contactDistributor);
  const contactCondenser=cylinder(ix+.21,iy-.31,iz,.065,.19,'#a7aaa1',contactDistributor);
  box(ix+.25,iy-.28,iz-.13,.18,.07,.14,'#718782',contactlessSwitch);for(const dx of [-.05,0,.05])box(ix+.25+dx,iy-.23,iz-.13,.012,.04,.13,'#a1b0a7',contactlessSwitch);
  cylinder(ix-.29,iy-.30,iz+.06,.092,.23,'#495452',contactCoil);cylinder(ix-.29,iy-.17,iz+.06,.082,.045,'#6d6856',contactCoil);cylinder(ix-.29,iy-.12,iz+.06,.035,.08,'#293735',contactCoil);
  const groundServiceMark=marker(...GROUND_SERVICE.position,'groundService',GROUND_SERVICE.label,'#86c7c0',.82,.085);groundServiceMark.visible=false;
  const starterContactMarks=Object.entries(STARTER_CONTACT_SERVICES).map(([fault,service])=>{const mark=marker(...service.position,service.id,service.label,'#86c7c0',.82,.085);mark.visible=false;return {fault,mark};});
  const fuseServiceMark=marker(...FUSE_SERVICE.position,'fuseService',FUSE_SERVICE.label,'#86c7c0',.82,.085);fuseServiceMark.visible=false;
  // Both serviceable parts have real, equally visible neutral world cues.
  // The clickable nameplate is attached to the same canonical target as
  // the precision pin; no diagnosis-dependent highlighting.
  const relayServiceMarks=RELAY_TARGETS.map(id=>{
   const spec=RELAY_SERVICE.targets[id],[x,y,z]=relayPosition(spec.position),target=id==='K1'?'relayServiceK1':'relayServiceS1';
   const part=new T.Group();scene.add(part);
   // K1 base already exists below the terminal cluster. Give it a physical
   // relay body, and the S1 connector two halves with a visible latch/wires.
   if(id==='K1'){
    box(x,y-.16,z,.22,.15,.19,'#536062',part);
    box(x,y-.075,z,.20,.025,.17,'#8a9992',part);
   }else{
    box(x-.065,y-.10,z,.13,.13,.13,'#526b70',part);
    box(x+.065,y-.10,z,.13,.13,.13,'#607d80',part);
    box(x,y-.02,z,.075,.035,.085,'#c4b17b',part);
    box(x-.18,y-.10,z,.12,.030,.035,'#9b7655',part);
    box(x+.18,y-.10,z,.12,.030,.035,'#9b7655',part);
   }
   const mark=marker(x,y,z,target,spec.label,'#86c7c0',.95,.11);
   // K1's plate stays above the 85/86 probe labels; S1's is above its own pin.
   const [dx,dy,dz]=spec.labelOffset;const plate=txt(spec.dialog,spec.labelWidth,.135,x+dx,y+dy,z+dz,0,'#edf3de','#174646',56);
   register(plate,target,spec.label);
   part.visible=mark.visible=plate.visible=false;
   return {id,mark,plate,part};
  });
  const harnessServiceMark=marker(...HARNESS_TRAY_POSITION,'harnessService','Инструменты и крупный план жгута','#86c7c0',.85,.12);harnessServiceMark.visible=false;
  const harnessScene=addHarnessScene(scene,camera,register);let lastHarnessVisual:ReturnType<typeof harnessScene.update>|undefined,lastJointLabelBoxes:ReturnType<typeof harnessScene.layoutJointLabels>|undefined;
  const repairLocations:Record<string,T.Vector3>={
   ground:new T.Vector3(...GROUND_SERVICE.position),supply:new T.Vector3(.42,1.24,.90),
   fuse:new T.Vector3(...FUSE_SERVICE.position),wire:new T.Vector3(-.18,1.26,.70),
   battery:new T.Vector3(.58,1.40,.28),starterSupply:new T.Vector3(-.46,1.46,.22),
   starterGround:new T.Vector3(-.80,1.46,.22),relay:new T.Vector3(-.78,1.42,.62),
   relayControl:new T.Vector3(-.78,1.60,.55),intakeLeak:new T.Vector3(-.23,1.32,.50),fuelSupply:new T.Vector3(.12,1.22,.65),signalDropout:new T.Vector3(-.33,1.35,.42),cylinderWeak:new T.Vector3(...MECHANICAL_SERVICE.position),sleepLeak:new T.Vector3(.50,1.18,.62),awakeModule:new T.Vector3(-.50,1.20,.64),chargeControl:new T.Vector3(-.40,1.10,.55),chargeRipple:new T.Vector3(-.40,1.10,.55),doorHarness:new T.Vector3(-.83,.80,-.20),windowJam:new T.Vector3(-.82,1.05,-.5),ntcBias:new T.Vector3(-.54,1.42,.78),ntcReturn:new T.Vector3(...ntcPositions.ntcReturn),sensorSignal:new T.Vector3(...SENSOR_REPAIR_ANCHORS.sensorSignal),sharedReference:new T.Vector3(...SENSOR_REPAIR_ANCHORS.sharedReference)
  };
  // Renderer resize and camera controls.
  const resize=()=>{const w=Math.max(el.clientWidth,1),h=Math.max(el.clientHeight,1);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();if(debugVisualRef&&visualResult){visualResult=null;delete renderer.domElement.dataset.visualPreset;delete renderer.domElement.dataset.visualFrame;}};
  const ro=new ResizeObserver(resize);ro.observe(el);resize();
  const ray=new T.Raycaster(), keys=new Set<string>();ray.layers.enable(HIT_PROXY_LAYER);let down=false,lastX=0,lastY=0,dragged=false,dragDistance=0;
  let current:Target|undefined;let sandboxNear:boolean|undefined;let lastAim='',focusedMarker:MarkerCue|undefined;
  const markerOffset=new T.Vector3();
  const setMarkerFocus=(cue:MarkerCue|undefined)=>{if(cue===focusedMarker)return;if(focusedMarker){focusedMarker.ring.material.color.set(focusedMarker.color);focusedMarker.ring.material.opacity=.78;}focusedMarker=cue;if(cue){cue.ring.material.color.set('#ffffff');cue.ring.material.opacity=1;}};
  function pick(px?:number,py?:number){
   const rect=renderer.domElement.getBoundingClientRect();
   const ndc=px===undefined?new T.Vector2(0,0):new T.Vector2((px-rect.left)/rect.width*2-1,-((py!-rect.top)/rect.height*2-1));
   camera.updateMatrixWorld();ray.setFromCamera(ndc,camera);
   const starter=isStarterCase(stateRef.current.variant),relay=isRelayCase(stateRef.current.variant);
   const state=stateRef.current,points=jumperInHand(state)?jumperPoints():state.lampMode?controlLampPoints(state):meterPoints(state.variant),wires=clampWires(state.variant);
   const bodyActive=isBodyCase(state.variant)&&state.phase!=='intro'&&state.phase!=='done';
   const chargeActive=(isChargeCase(state.variant)||physicalGeneratorUpgradeWorkflow(state))&&state.phase!=='intro'&&state.phase!=='done';
   const selectable=targetList.filter(t=>((t.id!=='dpfService'&&t.id!=='dpfGauge')||physicalGdiWorkflow(state)&&isDpfCase(state.variant)&&['diagnose','repair','retest'].includes(state.phase))&&((t.id!=='gdiService'&&t.id!=='gdiGauge')||physicalGdiWorkflow(state)&&!isDpfCase(state.variant)&&['diagnose','repair','retest'].includes(state.phase))&&(!isGdiPoint(t.id)||gdiPointExposed(state,t.id))&&((t.id!=='idleService'&&t.id!=='idleConnector')||physicalIdleWorkflow(state)&&['diagnose','repair','retest'].includes(state.phase))&&(t.id!=='readyService'||physicalReadyWorkflow(state)&&['diagnose','repair','retest'].includes(state.phase))&&(!isReadyPoint(t.id)||readyExposed(state,t.id))&&(t.id!=='driveService'||physicalDriveWorkflow(state)&&['diagnose','repair','retest'].includes(state.phase))&&(!isDrivePoint(t.id)||drivePointExposed(state,t.id))&&(t.id!=='fanService'||physicalFanWorkflow(state)&&['diagnose','repair','retest'].includes(state.phase))&&(!isFanPoint(t.id)||fanPointExposed(state,t.id))&&(!isIdlePoint(t.id)||idlePointExposed(state,t.id))&&((t.id!=='vvtService'&&t.id!=='vvtConnector')||physicalVvtWorkflow(state)&&['diagnose','repair','retest'].includes(state.phase))&&(!isVvtPoint(t.id)||vvtPointExposed(state,t.id))&&(t.id!=='smartChargeService'||physicalCkpWorkflow(state)&&isSmartChargeCase(state.variant)&&['diagnose','repair','retest'].includes(state.phase))&&(t.id!=='idsiService'||physicalCkpWorkflow(state)&&isIdsiSignalCase(state.variant)&&['diagnose','repair','retest'].includes(state.phase))&&(t.id!=='egsService'||physicalCkpWorkflow(state)&&isEgsSignalCase(state.variant)&&['diagnose','repair','retest'].includes(state.phase))&&(t.id!=='ckpService'||physicalCkpWorkflow(state)&&!isNissanCkp(state.variant)&&!isArchivePulseCase(state.variant)&&['diagnose','repair','retest'].includes(state.phase))&&(t.id!=='nissanCkpService'||physicalCkpWorkflow(state)&&isNissanCkp(state.variant)&&['diagnose','repair','retest'].includes(state.phase))&&(t.id!=='chargeService'||chargeActive)&&(t.id!=='bodyService'||bodyActive)&&((t.id!=='ntcConnector'&&t.id!=='ntcService')||ntcWorldActive(state))&&(!isNtcPoint(t.id)||ntcPointExposed(state,t.id))&&((t.id!=='timingService'&&t.id!=='timingReferenceService')||physicalTimingWorkflow(state)&&['diagnose','repair','retest'].includes(state.phase))&&((t.id!=='signalService'&&t.id!=='mechanicalService')||physicalSignalWorkflow(state)&&['diagnose','repair','retest'].includes(state.phase))&&(t.id!=='mixtureService'||physicalMixtureWorkflow(state)&&['diagnose','repair','retest'].includes(state.phase))&&(t.id!=='sleepService'||physicalSleepWorkflow(state)&&['diagnose','repair','retest'].includes(state.phase))&&(t.id!=='sensorService'||physicalSensorWorkflow(state)&&['diagnose','repair','retest'].includes(state.phase))&&(t.id!=='scannerCabin'||!!state.scanner&&(state.phase==='diagnose'||state.phase==='retest'))&&(!isSmokeWorldId(t.id)||smokeSafe(state))&&(!isHarnessWorldId(t.id)||harnessWorldTarget(state,t.id))&&(t.id!=='harnessService'||harnessServiceAvailable(state))&&(t.id!=='ignitionService'||(physicalIgnitionWorkflow(state)&&!isElectronicIgnition(state.variant)||physicalIgnitionUpgradeWorkflow(state))&&['diagnose','repair','retest'].includes(state.phase))&&(t.id!=='ignitionElectronicService'||physicalIgnitionWorkflow(state)&&isElectronicIgnition(state.variant)&&['diagnose','repair','retest'].includes(state.phase))&&((t.id!=='injectorService'&&t.id!=='monoInjectorService')||physicalInjectorWorkflow(state)&&['diagnose','repair','retest'].includes(state.phase)&&(t.id==='monoInjectorService')===isCentralInjector(state.variant))&&(t.id!=='mappedService'||physicalMappedWorkflow(state)&&['diagnose','repair','retest'].includes(state.phase))&&(t.id!=='keService'||physicalKeWorkflow(state)&&['diagnose','repair','retest'].includes(state.phase))&&(t.id!=='relayUpgradeService'||physicalRelayUpgradeWorkflow(state)&&['diagnose','repair','retest'].includes(state.phase))&&((t.id!=='starterGroundService'&&t.id!=='starterFeedService'&&t.id!=='starterBatteryService')||physicalStarterWorkflow(state)&&starterContactService(state.variant)?.id===t.id&&['diagnose','repair','retest'].includes(state.phase))&&(t.id!=='groundService'||physicalGroundWorkflow(state)&&['diagnose','repair','retest'].includes(state.phase))&&(t.id!=='fuseService'||physicalFuseWorkflow(state)&&['diagnose','repair','retest'].includes(state.phase))&&((t.id!=='relayServiceK1'&&t.id!=='relayServiceS1')||relayServiceAvailable(state))&&(t.id!=='repairTarget'||state.phase==='repair'&&!physicalInjectorWorkflow(state)&&!physicalKeWorkflow(state)&&!physicalMappedWorkflow(state)&&!physicalRelayUpgradeWorkflow(state)&&!physicalIgnitionUpgradeWorkflow(state)&&!physicalGeneratorUpgradeWorkflow(state)&&!physicalStarterWorkflow(state)&&!bodyActive&&!chargeActive&&!physicalNtcWorkflow(state)&&!physicalSensorWorkflow(state)&&!physicalSleepWorkflow(state)&&!physicalMixtureWorkflow(state)&&!physicalSignalWorkflow(state)&&!physicalTimingWorkflow(state)&&!harnessServiceAvailable(state)&&!relayServiceAvailable(state))&&(!(t.id in POINTS)||((isSignalCase(state.variant)&&String(t.id).startsWith('scope')||isTiming(state.variant)&&String(t.id).startsWith('timing'))&&['diagnose','retest'].includes(state.phase))||(((jumperInHand(state)||state.lampMode)?state.phase==='diagnose'||state.phase==='retest':state.tool&&state.phase!=='repair'&&state.mode!=='off'&&state.mode!=='clamp')&&points.includes(t.id as Point)))&&(!(t.id in WIRES)||(state.tool&&state.phase!=='repair'&&state.mode==='clamp'&&wires.includes(t.id as ClampWire))));
   const hits=ray.intersectObjects(selectable.map(x=>x.mesh),true);
   const wall=ray.intersectObjects(occluders,false)[0];
   // A large sphere's near surface is not its visible center. Among real
   // ray-hits on available cues, choose the closest angular center. Stop at
   // an intervening solid object/wall, and prefer the nearer center on ties.
   let best:Target|undefined,bestScore=Infinity,bestDepth=Infinity;
   for(const hit of hits){
    if(hit.distance>6||(wall&&wall.distance<hit.distance))break;
    const found=targetList.find(x=>{let o:T.Object3D|null=hit.object;while(o){if(o===x.mesh)return true;o=o.parent;}return false});
    if(!found)continue;
    if(!found.marker){if(!best)return found;break;}
    if(!found.marker.visual.visible)continue;
    markerOffset.subVectors(found.mesh.position,ray.ray.origin);
    const depth=markerOffset.dot(ray.ray.direction);if(depth<=0)continue;
    const score=Math.max(0,markerOffset.lengthSq()-depth*depth)/(depth*depth);
    if(score<bestScore-1e-7||(Math.abs(score-bestScore)<=1e-7&&depth<bestDepth)){best=found;bestScore=score;bestDepth=depth;}
   }
   return best;
  }
  const observation=(target?:Target):WorldObservation=>({
   pose:{x:Math.round(camera.position.x*10)/10,y:Math.round(camera.position.y*10)/10,z:Math.round(camera.position.z*10)/10,yaw:Math.round(yaw*100)/100,pitch:Math.round(pitch*100)/100},
   zoneUid:zoneUid(camera.position.z,camera.position.x),
   ...(target?{targetDistance:Math.round(camera.position.distanceTo(target.mesh.getWorldPosition(new T.Vector3()))*10)/10}:{})
  });
  let missTimer:number|undefined;
  const usePicked=(target:Target|undefined,input:ActionInput,control:string)=>{const context=observation(target);if(missTimer!==undefined)window.clearTimeout(missTimer);if(target){setMissNotice(false);actionRef.current(target.id,input,control,context);}else{setMissNotice(true);missTimer=window.setTimeout(()=>setMissNotice(false),1400);missRef.current?.(input,control,context);}};
  let touchId:number|null=null,touchX=0,touchY=0,touchDragged=false,touchDistance=0,lastTouchAt=-10000;
  let completedTouch:{x:number;y:number}|null=null;
  // One tap commits on pointerup (including browsers that omit compatibility click).
  // Consume only its matching compatibility click, even if a new drawer was mounted.
  // A subsequent independent pointerdown invalidates the guard. Never expire
  // it by wall time: on a slow renderer the same tap's click can arrive late.
  const fromTouch=(e:MouseEvent)=>(e instanceof PointerEvent&&e.pointerType==='touch')||(e as MouseEvent&{sourceCapabilities?:{firesTouchEvents?:boolean}}).sourceCapabilities?.firesTouchEvents===true;
  const clearCompletedTouch=(e:PointerEvent)=>{if(e.pointerType!=='mouse'||!fromTouch(e))completedTouch=null;};
  const consumeCompletedTouch=(e:MouseEvent)=>{
   const tap=completedTouch;
   if(!tap||Math.abs(e.clientX-tap.x)>6||Math.abs(e.clientY-tap.y)>6||e.detail===0&&!fromTouch(e))return;
   const source=(e as MouseEvent&{sourceCapabilities?:{firesTouchEvents?:boolean}}).sourceCapabilities;
   if(e instanceof PointerEvent&&e.pointerType==='mouse'&&source?.firesTouchEvents===false)return;
   completedTouch=null;e.preventDefault();e.stopImmediatePropagation();
  };
  const touchDown=(e:PointerEvent)=>{if(inputBlockedRef.current||e.pointerType!=='touch'||touchId!==null)return;e.preventDefault();touchId=e.pointerId;touchX=e.clientX;touchY=e.clientY;touchDragged=false;touchDistance=0;lastTouchAt=performance.now();renderer.domElement.setPointerCapture(e.pointerId);};
  const touchMove=(e:PointerEvent)=>{if(inputBlockedRef.current||e.pointerType!=='touch'||touchId!==e.pointerId)return;e.preventDefault();const dx=e.clientX-touchX,dy=e.clientY-touchY;touchDistance+=Math.abs(dx)+Math.abs(dy);if(touchDistance>2)touchDragged=true;yaw-=dx*.004;pitch=T.MathUtils.clamp(pitch-dy*.004,-1.35,1.35);touchX=e.clientX;touchY=e.clientY;};
  const touchUp=(e:PointerEvent)=>{if(e.pointerType!=='touch'||touchId!==e.pointerId)return;e.preventDefault();if(!inputBlockedRef.current&&!touchDragged&&e.type==='pointerup'){completedTouch={x:e.clientX,y:e.clientY};usePicked(pick(e.clientX,e.clientY),'touch','canvas-tap');}touchId=null;lastTouchAt=performance.now();if(renderer.domElement.hasPointerCapture(e.pointerId))renderer.domElement.releasePointerCapture(e.pointerId);};
  touchUse.current=input=>{if(inputBlockedRef.current)return;usePicked(pick(),input,'touch-use');};
  const mouseMove=(e:MouseEvent)=>{
   if(inputBlockedRef.current){down=false;return;}
   if(document.pointerLockElement===renderer.domElement){yaw-=e.movementX*.0023;pitch-=e.movementY*.0023;}
   else if(down){dragDistance+=Math.abs(e.clientX-lastX)+Math.abs(e.clientY-lastY);if(dragDistance>2)dragged=true;yaw-=(e.clientX-lastX)*.0032;pitch-=(e.clientY-lastY)*.0032;lastX=e.clientX;lastY=e.clientY;}
   pitch=T.MathUtils.clamp(pitch,-1.35,1.35);
  };
  const md=(e:MouseEvent)=>{if(inputBlockedRef.current||fromTouch(e)||performance.now()-lastTouchAt<500)return;renderer.domElement.focus();down=true;dragged=false;dragDistance=0;lastX=e.clientX;lastY=e.clientY;};
  const mu=()=>{down=false;};
  const click=(e:MouseEvent)=>{if(inputBlockedRef.current||dragged||fromTouch(e)||performance.now()-lastTouchAt<500)return;usePicked(document.pointerLockElement===renderer.domElement?pick():pick(e.clientX,e.clientY),'mouse','canvas-click');};
  let focusMeterAfterUnlock=false;
  const keydown=(e:KeyboardEvent)=>{
   const focused=e.target instanceof HTMLElement?e.target:null;
   if(inputBlockedRef.current||e.defaultPrevented||focused?.closest('input,textarea,select,[contenteditable="true"]'))return;
   const k=e.key.toLowerCase();
   // Optional capture is deliberate: only a keyboard shortcut with world focus.
   if(e.code==='KeyC'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&(focused===renderer.domElement||document.pointerLockElement===renderer.domElement)){e.preventDefault();if(document.pointerLockElement===renderer.domElement)document.exitPointerLock?.();else lockFn.current();return;}
   // Explicit physical KeyM works with both Latin and Russian keyboard layouts.
   // The selector exists only while the held tool is relevant and the drawer
   // is closed; this shortcut merely focuses it, never changes the mode.
   if((e.code==='KeyM'||k==='m')&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&meterModeRef.current){
    e.preventDefault();keys.clear();touchKeys.current.clear();setHudCollapsed(false);setHudSettings('meter');
    const focusMode=()=>requestAnimationFrame(()=>meterModeRef.current?.focus({preventScroll:true}));
    if(document.pointerLockElement===renderer.domElement){
     focusMeterAfterUnlock=true;document.exitPointerLock?.();
     if(!document.pointerLockElement)focusMode();
    }else focusMode();
    return;
   }
   if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){if(e.target===renderer.domElement||document.pointerLockElement===renderer.domElement){keys.add(k);e.preventDefault();}}
   if(k==='e'&&!e.repeat&&(e.target===renderer.domElement||document.pointerLockElement===renderer.domElement)){usePicked(pick(),'key','use');}
   if((k==='r'||k==='q')&&(e.target===renderer.domElement||document.pointerLockElement===renderer.domElement)){e.preventDefault();if(!e.repeat)actionRef.current(k==='r'?'recordMeter':'clearMeter','key',k==='r'?'record':'clear',observation());}
  };
  const keyup=(e:KeyboardEvent)=>keys.delete(e.key.toLowerCase());const blur=()=>{keys.clear();touchKeys.current.clear();};
  const change=()=>{const locked=document.pointerLockElement===renderer.domElement;keys.clear();if(!locked&&focusMeterAfterUnlock){focusMeterAfterUnlock=false;requestAnimationFrame(()=>meterModeRef.current?.focus({preventScroll:true}));}};
  lockFn.current=()=>{if(inputBlockedRef.current)return;renderer.domElement.focus();try {void Promise.resolve(renderer.domElement.requestPointerLock?.()).catch(()=>{});}catch{/* drag fallback */}};
  const returnView=()=>{if(document.pointerLockElement===renderer.domElement)document.exitPointerLock?.();};
  document.addEventListener('pointerdown',clearCompletedTouch,true);document.addEventListener('click',consumeCompletedTouch,true);
  renderer.domElement.addEventListener('pointerdown',touchDown);renderer.domElement.addEventListener('pointermove',touchMove);renderer.domElement.addEventListener('pointerup',touchUp);renderer.domElement.addEventListener('pointercancel',touchUp);
  renderer.domElement.addEventListener('mousedown',md);window.addEventListener('mouseup',mu);renderer.domElement.addEventListener('click',click);
  document.addEventListener('mousemove',mouseMove);document.addEventListener('pointerlockchange',change);
  window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',blur);
  let raf=0,last=performance.now(),acc=0,lastState:GameState|undefined,lastYaw=NaN,lastPitch=NaN;
  let lastZone=zone(camera.position.z,camera.position.x);
  // Debug-only presentation capability. No refs to this port are supplied by
  // the ordinary App; the public game camera and input use their usual path.
  const clearVisual=()=>{visualSelection=null;visualResult=null;delete renderer.domElement.dataset.visualPreset;delete renderer.domElement.dataset.visualFrame;};
  const rounded=(value:number)=>Number(value.toFixed(4));
  const measuredBounds=(object:T.Object3D):DebugGeometryBounds=>{
   const box=new T.Box3().setFromObject(object,true);
   if(box.isEmpty())throw new Error('Нет геометрии для выбранного ракурса.');
   return {min:box.min.toArray().map(rounded),max:box.max.toArray().map(rounded),size:box.getSize(new T.Vector3()).toArray().map(rounded)};
  };
  const visualPort:DebugVisualRenderPort|undefined=debugVisualRef?{
   selectPreset:id=>{
    const preset=DEBUG_VISUAL_PRESETS[id],[x,y,z]=preset.position;
    if(!canWalk(x,z))throw new RangeError('Ракурс находится вне свободной зоны.');
    returnView();keys.clear();touchKeys.current.clear();down=false;
    clearVisual();camera.position.set(x,y,z);yaw=preset.yaw;pitch=preset.pitch;camera.rotation.set(pitch,yaw,0);
    visualSelection={id,frame:++visualSerial};lastState=undefined;
   },
   snapshot:()=>{
    const v=visualResult,c=renderer.domElement;
    if(!v||v.viewport.width!==c.clientWidth||v.viewport.height!==c.clientHeight||v.viewport.canvasWidth!==c.width||v.viewport.canvasHeight!==c.height)return null;
    // Copies of measured geometry metadata only; no scene object, mutable
    // vector, target registry, diagnostic state or hidden answer leaves here.
    return structuredClone(v);
   }
  }:undefined;
  if(debugVisualRef&&visualPort)debugVisualRef.current=visualPort;
  function tick(now:number){
   if(inputBlockedRef.current){keys.clear();touchKeys.current.clear();down=false;}
   const held=(key:string)=>keys.has(key)||touchKeys.current.has(key);const forward=(held('w')||held('arrowup')?1:0)-(held('s')||held('arrowdown')?1:0);
   const side=(held('d')||held('arrowright')?1:0)-(held('a')||held('arrowleft')?1:0);
   const currentLamp=portableLit(portableRef.current),lampChanged=renderer.domElement.dataset.villageLamp!==(currentLamp?'on':'off');
   village.updateLamp(currentLamp,portableRef.current.power);if(lampChanged)renderer.domElement.dataset.villageLamp=currentLamp?'on':'off';
   const changed=stateRef.current!==lastState||yaw!==lastYaw||pitch!==lastPitch||lampChanged;
   if(visualResult&&(forward||side||changed))clearVisual();
   if(!forward&&!side&&!changed&&now-last<50){raf=requestAnimationFrame(tick);return;}
   const dt=frameDelta(now-last);last=now;lastState=stateRef.current;lastYaw=yaw;lastPitch=pitch;
   const speed=2.0*dt/Math.max(1,Math.hypot(forward,side));
   const dx=(-Math.sin(yaw)*forward+Math.cos(yaw)*side)*speed,dz=(-Math.cos(yaw)*forward-Math.sin(yaw)*side)*speed;
   const moved=advanceXZ({x:camera.position.x,z:camera.position.z},dx,dz,canWalk);camera.position.x=moved.x;camera.position.z=moved.z;
   camera.rotation.set(pitch,yaw,0);
   if(visualSelection){const p=DEBUG_VISUAL_PRESETS[visualSelection.id];if(Math.abs(yaw-p.yaw)>1e-5||Math.abs(pitch-p.pitch)>1e-5||Math.hypot(camera.position.x-p.position[0],camera.position.y-p.position[1],camera.position.z-p.position[2])>1e-5)clearVisual();}
   const newZone=zone(camera.position.z,camera.position.x);if(newZone!==lastZone){lastZone=newZone;setLocation(newZone);const uid=zoneUid(camera.position.z,camera.position.x);renderer.domElement.dataset.zoneUid=uid;zoneChangeRef.current?.(uid);}
   for(let n=0;n<heads.length;n++){const person=heads[n];person.head.rotation.y=Math.sin(now/1600+n)*.06;const dx=camera.position.x-person.body.position.x,dz=camera.position.z-person.body.position.z;if(Math.hypot(dx,dz)<6){const to=Math.atan2(dx,dz),delta=Math.atan2(Math.sin(to-person.body.rotation.y),Math.cos(to-person.body.rotation.y));person.body.rotation.y+=T.MathUtils.clamp(delta,-dt*3,dt*3);}}
   const s=stateRef.current;
   const nextParkedModel=sandboxModelUid(s.sandbox);
   if(parkedModel!==nextParkedModel){parkedModel=nextParkedModel;parkedCar.setModel(parkedModel);for(const t of targetList)if(t.id==='sandboxVehicle')t.label=sandboxVehicleTitle(s.sandbox);}
   if(parkedState!==s.sandbox){parkedState=s.sandbox;refreshParkedLights();}
   renderer.domElement.dataset.sandboxModel=parkedModel;
   const adapterOutput=cafeOutput(s.cafeQuest||cafeInitial());if(renderer.domElement.dataset.cafeAdapter!==adapterOutput){renderer.domElement.dataset.cafeAdapter=adapterOutput;const material=cafeIndicator.material as T.MeshStandardMaterial;material.color.set(adapterOutput==='on'?'#94d2a3':adapterOutput==='weak'?'#d5a55d':'#52645f');material.emissive.set(adapterOutput==='on'?'#397c4c':adapterOutput==='weak'?'#89612a':'#000000');}const inspectionIndex=s.purchaseCareer?.index??0;if(inspectedIndex!==inspectionIndex){inspectedIndex=inspectionIndex;const paint=['#849395','#63816a','#884957'][inspectionIndex]||'#849395';(inspectionPaint.material as T.MeshStandardMaterial).color.set(paint);(inspectionRoof.material as T.MeshStandardMaterial).color.set(paint).multiplyScalar(.85);renderer.domElement.dataset.inspectionCar=PURCHASE_JOBS[inspectionIndex].vehicle;}if(paintSeed!==s.seed){paintSeed=s.seed;const profile=vehicleBodyProfileFor(s.seed);setBodyProfile(profile);const visualStyle=vehicleVisualStyleFor(s.seed);setVisualStyle(visualStyle);setEngineBayStyle(visualStyle);const transmissionKind=vehicleTransmissionKindFor(s.seed);setTransmissionKind(transmissionKind);renderer.domElement.dataset.transmissionKind=transmissionKind;renderer.domElement.dataset.carVisualStyle=visualStyle;renderer.domElement.dataset.carModel=vehicleModelUidFor(s.seed)??'fictional';renderer.domElement.dataset.carBodyProfile=profile;const color=customerFor(s.seed,presentation)[2];(bodyPaint.material as T.MeshStandardMaterial).color.set(color);(hood.material as T.MeshStandardMaterial).color.set(color);(roofPaint.material as T.MeshStandardMaterial).color.set(color);renderer.domElement.dataset.carColor=color;renderer.domElement.dataset.orderUid=requireOrder(s.seed).uid;for(const t of targetList)if(t.id==='client')t.label=clientLabel(customerFor(s.seed,presentation)[0]);}const starting=isStarterCase(s.variant),mixture=isMixtureCase(s.variant)||isSignalCase(s.variant)||isTiming(s.variant);const p=headlampPowered(s)&&!starting&&!mixture&&!isSleepCase(s.variant)&&!isChargeCase(s.variant)&&!isBodyCase(s.variant)&&!isSensorCase(s.variant)&&!isNtc(s.variant)?1:0, brightness=headlampPowered(s)&&!starting&&!mixture&&!isSleepCase(s.variant)&&!isChargeCase(s.variant)&&!isBodyCase(s.variant)&&!isSensorCase(s.variant)&&!isNtc(s.variant)?headlampBrightness(s):0;
   lm.emissive.set('#ffe4a0');lm.emissiveIntensity=p*1.8;rm.emissive.set('#ffe4a0');rm.emissiveIntensity=brightness*1.8;
   beamL.intensity=p*3.5;beamR.intensity=brightness*3.5;renderer.domElement.dataset.leftHeadlamp=p>0?'on':'off';renderer.domElement.dataset.rightHeadlamp=brightness>0?'on':'off';renderer.domElement.dataset.rightHeadlampRelative=String(Math.round(brightness*100));
   const allowed=jumperInHand(s)?jumperPoints():s.lampMode?controlLampPoints(s):meterPoints(s.variant),allowedWires=clampWires(s.variant),probeOn=(jumperInHand(s)||s.lampMode)?s.phase==='diagnose'||s.phase==='retest':s.tool&&s.mode!=='off'&&s.mode!=='clamp'&&s.phase!=='repair';
   const legacyTags:Point[]=['batteryPlus','batteryMinus','lampPlus','lampMinus','fuseIn','fuseOut'];
   for(const [i,tag] of tagNodes.entries()){tag.visible=probeOn&&allowed.includes(legacyTags[i]);tag.quaternion.copy(camera.quaternion);}
   for(const [i,tag] of starterTags.entries()){tag.visible=probeOn&&allowed.includes(i===0?'starterPlus':'starterMinus');tag.quaternion.copy(camera.quaternion);}
   for(const [i,tag] of relayTags.entries()){tag.visible=probeOn&&allowed.includes((['relayIn','relayOut','relayCoil','relayReturn'] as const)[i]);tag.quaternion.copy(camera.quaternion);}
   for(const t of terminalLabels){t.mesh.visible=probeOn&&allowed.includes(t.point);t.mesh.quaternion.copy(camera.quaternion);}
   renderer.domElement.dataset.terminalMarkings=terminalLabels.filter(t=>t.mesh.visible).map(t=>t.label).join(',');
   for(const {point,mesh} of extraTags){mesh.visible=(probeOn&&allowed.includes(point)&&(!isNtcPoint(point)||ntcPointExposed(s,point))&&(!isReadyPoint(point)||readyExposed(s,point))&&(!isDrivePoint(point)||drivePointExposed(s,point))&&(!isFanPoint(point)||fanPointExposed(s,point))&&(!isIdlePoint(point)||idlePointExposed(s,point))&&(!isVvtPoint(point)||vvtPointExposed(s,point))&&(!isGdiPoint(point)||gdiPointExposed(s,point)))||((isSignalCase(s.variant)&&point.startsWith('scope')||isTiming(s.variant)&&point.startsWith('timing'))&&['diagnose','retest'].includes(s.phase));mesh.quaternion.copy(camera.quaternion);}
   for(const {wire,mesh,cable} of wireTags){mesh.visible=s.tool&&s.mode==='clamp'&&s.phase!=='repair'&&allowedWires.includes(wire);cable.visible=allowedWires.includes(wire);mesh.quaternion.copy(camera.quaternion);}
   const diagnosticActive=['diagnose','repair','retest'].includes(s.phase);
   sleepFixture.visible=diagnosticActive&&isSleepCase(s.variant);signalFixture.visible=diagnosticActive&&isSignalCase(s.variant);
   timingFixture.visible=diagnosticActive&&isTiming(s.variant);trimFixtureWorld.visible=diagnosticActive&&isMixtureCase(s.variant);
   renderer.domElement.dataset.diagnosticFixture=sleepFixture.visible?'fuses':signalFixture.visible?'connector':timingFixture.visible?'adapter':trimFixtureWorld.visible?'feed':'none';
   const genUpgrade=physicalGeneratorUpgradeWorkflow(s),genWork=s.generatorUpgradeWork;gen.visible=isChargeCase(s.variant)||genUpgrade&&(!genWork?.stockRemoved||!!genWork?.installed.includes('generator'));genUpgradeVisual.visible=genUpgrade&&!!genWork?.installed.includes('generator');
   const sensorVisual=sensorScene.update(s);if(lastSensorVisual!==sensorVisual){lastSensorVisual=sensorVisual;renderer.domElement.dataset.sensorWorld=String(sensorVisual.visible);renderer.domElement.dataset.sensorPosition=sensorVisual.visible?sensorVisual.mode:'';}
   const ntcVisual=ntcScene.update(s);if(lastNtcVisual!==ntcVisual){lastNtcVisual=ntcVisual;renderer.domElement.dataset.ntcWorld=String(ntcVisual.visible);renderer.domElement.dataset.ntcConnected=String(ntcVisual.connected);renderer.domElement.dataset.ntcPins=String(ntcVisual.pins);ntcConnectorMark.position.set(...ntcConnectorPosition(!!s.ntcUnplugged));ntcConnectorHit.position.copy(ntcConnectorMark.position);}
   mechStation.visible=(physicalSignalWorkflow(s)||physicalTimingWorkflow(s))&&['diagnose','repair','retest'].includes(s.phase);
   timingServiceMark.visible=timingReferenceServiceMark.visible=physicalTimingWorkflow(s)&&['diagnose','repair','retest'].includes(s.phase);timingServiceMark.quaternion.copy(camera.quaternion);timingReferenceServiceMark.quaternion.copy(camera.quaternion);
   signalServiceMark.visible=mechanicalServiceMark.visible=physicalSignalWorkflow(s)&&['diagnose','repair','retest'].includes(s.phase);signalServiceMark.quaternion.copy(camera.quaternion);mechanicalServiceMark.quaternion.copy(camera.quaternion);
   mixtureServiceMark.visible=physicalMixtureWorkflow(s)&&['diagnose','repair','retest'].includes(s.phase);mixtureServiceMark.quaternion.copy(camera.quaternion);
   sleepServiceMark.visible=physicalSleepWorkflow(s)&&['diagnose','repair','retest'].includes(s.phase);sleepServiceMark.quaternion.copy(camera.quaternion);
   sensorServiceMark.visible=physicalSensorWorkflow(s)&&['diagnose','repair','retest'].includes(s.phase);sensorServiceMark.quaternion.copy(camera.quaternion);
   ntcConnectorMark.visible=ntcWorldActive(s);ntcConnectorMark.quaternion.copy(camera.quaternion);ntcServiceMark.visible=ntcWorldActive(s);ntcServiceMark.quaternion.copy(camera.quaternion);
   const generatorUpgradeStatus=genUpgrade?generatorUpgradeResult(s):null;renderer.domElement.dataset.generatorUpgrade=generatorUpgradeStatus?.status||'not-applicable';renderer.domElement.dataset.generatorUpgradeLamp=generatorUpgradeStatus?.lamp?'on':'off';
   chargeServiceMark.visible=(isChargeCase(s.variant)||physicalGeneratorUpgradeWorkflow(s))&&s.phase!=='intro'&&s.phase!=='done';chargeServiceMark.quaternion.copy(camera.quaternion);
   bodyServiceMark.visible=isBodyCase(s.variant)&&s.phase!=='intro'&&s.phase!=='done';bodyServiceMark.quaternion.copy(camera.quaternion);
   scannerCabinMark.visible=!!s.scanner&&(s.phase==='diagnose'||s.phase==='retest');scannerCabinMark.quaternion.copy(camera.quaternion);
   if(isBodyCase(s.variant)){doorWindow.visible=true;const f=bodyFixture(s.variant,s.repaired,s.doorPosition||'A',s.lights);doorWindow.position.y=1.14-(f.motion ? .14+.10*Math.sin(now/650) : 0);}else {doorWindow.visible=true;doorWindow.position.y=1.14;}
   renderer.domElement.dataset.windowY=doorWindow.position.y.toFixed(2);
   if(physicalGdiWorkflow(s)&&s.gdiWork&&s.lights&&!s.isolated){car.position.y=Math.sin(now/85)*.004;}else if(physicalIdleWorkflow(s)&&s.idleWork&&idleResult(s.idleWork,!!s.isolated,s.variant).running){car.position.y=Math.sin(now/85)*.004;}else if(physicalVvtWorkflow(s)&&!isDualVvtCase(s.variant)&&s.vvtWork&&s.lights&&!s.isolated){car.position.y=Math.sin(now/85)*.004;}else if(physicalCkpWorkflow(s)&&!isArchivePulseCase(s.variant)&&s.lights&&!s.isolated){car.position.y=Math.sin(now/(ckpStatus(s)==='running'?85:145))*(ckpStatus(s)==='running'?.004:.012);}else if(physicalMappedWorkflow(s)&&s.mappedWork?.engine){car.position.y=Math.sin(now/85)*.004;}else if(physicalKeWorkflow(s)&&s.keWork?.engine==='running'){car.position.y=Math.sin(now/85)*.004;}else if(physicalGeneratorUpgradeWorkflow(s)&&s.lights&&!s.isolated){car.position.y=Math.sin(now/85)*.004;}else if(physicalInjectorWorkflow(s)&&s.lights&&!s.isolated){car.position.y=Math.sin(now/(injectorResult(s)==='running'?85:145))*(injectorResult(s)==='running'?.004:.014);}else if(physicalIgnitionUpgradeWorkflow(s)&&s.lights&&!s.isolated){car.position.y=Math.sin(now/(ignitionUpgradeResult(s)==='running'?85:145))*(ignitionUpgradeResult(s)==='running'?.004:.009);}else if(physicalIgnitionWorkflow(s)&&s.lights&&!s.isolated){car.position.y=Math.sin(now/(ignitionResult(s)==='running'?85:145))*(ignitionResult(s)==='running'?.004:ignitionResult(s)==='rough'?.014:.009);}else if(mixture&&s.lights){car.position.y=Math.sin(now/(s.repaired?70:140))*(s.repaired?.003:.014);}else if(starting&&s.lights){car.position.y=Math.sin(now/(starterVoltage(s)<10.8?100:45))*.008;}else car.position.y=0;
   const smokeVisual=smokeScene.update(s,smokeRef.current.state);if(lastSmokeVisual!==smokeVisual){lastSmokeVisual=smokeVisual;renderer.domElement.dataset.smokeHose=String(smokeVisual.hose);renderer.domElement.dataset.smokeCap=String(smokeVisual.cap);renderer.domElement.dataset.smokePlume=String(smokeVisual.plume);}
   const harnessVisual=harnessScene.update(s);renderer.domElement.dataset.harnessWorld=harnessWorldActive(s)?'active':'off';if(lastHarnessVisual!==harnessVisual){lastHarnessVisual=harnessVisual;renderer.domElement.dataset.harnessGap=String(harnessVisual.gap);renderer.domElement.dataset.harnessInsert=String(harnessVisual.inserted);renderer.domElement.dataset.harnessShrunk=harnessVisual.shrunk.join(',');}
   handheld.visible=s.tool&&!harnessWorldToolHeld(s)&&!smokeSafe(s);
   heldLamp.visible=!!s.lampMode;const lampStatus=heldLamp.visible?controlLampVisual(s).status:'unconnected';lampLightMaterial.color.set(lampStatus==='positive'?'#ff5149':lampStatus==='negative'?'#67e982':lampStatus==='bright'?'#ffe2a0':lampStatus==='dim'?'#a78a53':'#263231');renderer.domElement.dataset.controlLamp=heldLamp.visible?lampStatus:'stowed';
   const dialModes=meterModes(s.variant),dialIndex=Math.max(0,dialModes.indexOf(s.mode));dialPointer.rotation.z=dialModes.length>1?Math.PI*.7-(dialIndex/(dialModes.length-1))*Math.PI*1.4:0;
   const reading=meterReading(s);drawLCD(reading||meterText(s)==='OL'?meterText(s):'--',reading?.unit||(s.mode==='clamp'?'A dc':s.mode==='AC'?'V ac':s.mode==='mV'?'mV':s.mode==='ohm'?'Ω':'V dc'));clampJaw.visible=s.mode==='clamp';attachedClamp.visible=s.tool&&s.mode==='clamp'&&!!s.clampWire;if(s.clampWire&&attachedClamp.visible){const [x,y,z]=wirePositions[s.clampWire];attachedClamp.position.set(x,y-.10,z);attachedClamp.rotation.y=clampSetupFor(s).direction===1?0:Math.PI;}renderer.domElement.dataset.meterMode=s.mode;renderer.domElement.dataset.clampDirection=String(clampSetupFor(s).direction);renderer.domElement.dataset.clampAttached=String(attachedClamp.visible);
   camera.updateMatrixWorld();handheld.updateMatrixWorld();heldLamp.updateMatrixWorld();heldJumper.updateMatrixWorld();updateJumper(s);
   const jointLabelBoxes=harnessScene.layoutJointLabels();if(lastJointLabelBoxes!==jointLabelBoxes){lastJointLabelBoxes=jointLabelBoxes;renderer.domElement.dataset.harnessJointLabelBoxes=JSON.stringify(jointLabelBoxes);}
   updateLead(redLead,s.mode==='clamp'?null:s.red,-1);updateLead(blackLead,s.mode==='clamp'?null:s.black,1);
   upgradeMark.visible=physicalRelayUpgradeWorkflow(s)&&['diagnose','repair','retest'].includes(s.phase);upgradeMark.quaternion.copy(camera.quaternion);upgradeVisual.visible=physicalRelayUpgradeWorkflow(s)&&!!s.relayUpgradeWork?.installed;
   dpfVisual.visible=physicalGdiWorkflow(s)&&isDpfCase(s.variant);dpfMark.visible=dpfGauge.visible=dpfVisual.visible&&['diagnose','repair','retest'].includes(s.phase);dpfMark.quaternion.copy(camera.quaternion);dpfGauge.quaternion.copy(camera.quaternion);gdiMark.visible=gdiGauge.visible=physicalGdiWorkflow(s)&&!isDpfCase(s.variant)&&['diagnose','repair','retest'].includes(s.phase);gdiMark.quaternion.copy(camera.quaternion);gdiGauge.quaternion.copy(camera.quaternion);renderer.domElement.dataset.gdiOutput=s.gdiWork?String(gdiResult(s.gdiWork,!!s.isolated).high):'not-applicable';
   const fanOutput=s.fanWork?fanResult(s.fanWork,!!s.isolated):null;fanVisual.visible=physicalFanWorkflow(s);const fanDelta=fanLast?Math.min(50,now-fanLast):0;fanLast=now;fanAngle+=fanDelta*(fanOutput?.airflow||0)/650;fanRotor.rotation.z=fanAngle;
   readyVisual.visible=physicalReadyWorkflow(s);
   const readyOutput=s.readyWork?readyResult(s.readyWork,!!s.isolated):null;
   readyMark.visible=readyVisual.visible&&['diagnose','repair','retest'].includes(s.phase);readyMark.quaternion.copy(camera.quaternion);
   (readyLamp.material as T.MeshStandardMaterial).color.set(readyOutput?.lamp?'#e36b4f':'#493c38');
   (readyIndicator.material as T.MeshStandardMaterial).color.set(readyOutput?.ready?'#94d2a3':'#34494b');
   renderer.domElement.dataset.readyStatus=readyOutput?readyOutput.ready?'ready':'not-ready':'not-applicable';
   driveVisual.visible=physicalDriveWorkflow(s);const driveOutput=s.driveWork?driveResult(s.driveWork,!!s.isolated,s.variant):null;driveLink.position.x=driveOutput?.axle?1.04:.93;
   const driveTarget=targetList.find(t=>t.id==='driveService');if(driveTarget)driveTarget.label=driveProfile(s.variant).label;
   driveMark.visible=physicalDriveWorkflow(s)&&['diagnose','repair','retest'].includes(s.phase);driveMark.quaternion.copy(camera.quaternion);renderer.domElement.dataset.drivePhase=s.driveWork?driveResult(s.driveWork,!!s.isolated,s.variant).phase:'not-applicable';
   fanMark.visible=physicalFanWorkflow(s)&&['diagnose','repair','retest'].includes(s.phase);fanMark.quaternion.copy(camera.quaternion);renderer.domElement.dataset.fanPhase=s.fanWork?fanResult(s.fanWork,!!s.isolated).phase:'not-applicable';
   const idleTarget=targetList.find(t=>t.id==='idleService');if(idleTarget)idleTarget.label=idleProfile(s.variant).label;idleMark.visible=physicalIdleWorkflow(s)&&['diagnose','repair','retest'].includes(s.phase);updateIdleConnector(idleMark.visible&&!isCvtCase(s.variant),!!s.idleWork?.unplugged);idleMark.quaternion.copy(camera.quaternion);const idlePinsOpen=idleMark.visible&&!!s.idleWork?.unplugged&&!!s.isolated&&!s.idleWork.removed;showIdlePins(idlePinsOpen&&!isCvtCase(s.variant));showCvtPins(idlePinsOpen&&isCvtCase(s.variant));showIdlePower(idleMark.visible&&idlePowerExposed(s));renderer.domElement.dataset.idlePins=idlePinsOpen?(isCvtCase(s.variant)?'5':'4'):'0';renderer.domElement.dataset.idleConnector=idleMark.visible&&!isCvtCase(s.variant)?s.idleWork?.unplugged?'detached':'connected':'unavailable';renderer.domElement.dataset.idlePhase=s.idleWork?idleResult(s.idleWork,!!s.isolated,s.variant).phase:'not-applicable';
   vvtMark.visible=physicalVvtWorkflow(s)&&['diagnose','repair','retest'].includes(s.phase);updateVvtConnector(vvtMark.visible,!!s.vvtWork?.unplugged);renderer.domElement.dataset.vvtConnector=vvtMark.visible?s.vvtWork?.unplugged?'detached':'connected':'unavailable';vvtMark.quaternion.copy(camera.quaternion);renderer.domElement.dataset.vvtPhase=s.vvtWork?vvtResult(s.vvtWork,!!s.isolated,s.variant).phase:'not-applicable';
   idsiVisual.visible=physicalCkpWorkflow(s)&&(isIdsiSignalCase(s.variant)||isSmartChargeCase(s.variant));smartChargeMark.visible=idsiVisual.visible&&isSmartChargeCase(s.variant)&&['diagnose','repair','retest'].includes(s.phase);smartChargeMark.quaternion.copy(camera.quaternion);idsiMark.visible=idsiVisual.visible&&isIdsiSignalCase(s.variant)&&['diagnose','repair','retest'].includes(s.phase);idsiMark.quaternion.copy(camera.quaternion);
   egsVisual.visible=physicalCkpWorkflow(s)&&isEgsSignalCase(s.variant);egsMark.visible=egsVisual.visible&&['diagnose','repair','retest'].includes(s.phase);egsMark.quaternion.copy(camera.quaternion);
   ckpMark.visible=physicalCkpWorkflow(s)&&!isNissanCkp(s.variant)&&!isArchivePulseCase(s.variant)&&['diagnose','repair','retest'].includes(s.phase);ckpMark.quaternion.copy(camera.quaternion);nissanCkpMark.visible=physicalCkpWorkflow(s)&&isNissanCkp(s.variant)&&['diagnose','repair','retest'].includes(s.phase);nissanCkpMark.quaternion.copy(camera.quaternion);renderer.domElement.dataset.ckpStatus=physicalCkpWorkflow(s)?ckpStatus(s):'not-applicable';
   mappedMark.visible=physicalMappedWorkflow(s)&&['diagnose','repair','retest'].includes(s.phase);mappedMark.quaternion.copy(camera.quaternion);renderer.domElement.dataset.mappedStatus=physicalMappedWorkflow(s)&&s.mappedWork?mappedStatus(s.mappedWork):'not-applicable';
   keRig.visible=keMark.visible=physicalKeWorkflow(s)&&['diagnose','repair','retest'].includes(s.phase);keMark.quaternion.copy(camera.quaternion);renderer.domElement.dataset.keEngine=physicalKeWorkflow(s)?s.keWork?.engine??'stopped':'not-applicable';
   const injectorActive=physicalInjectorWorkflow(s),mono=isCentralInjector(s.variant);injectorVisual.visible=injectorActive&&!mono;injectorMark.visible=injectorVisual.visible&&['diagnose','repair','retest'].includes(s.phase);monoInjectorMark.visible=injectorActive&&mono&&['diagnose','repair','retest'].includes(s.phase);injectorMark.quaternion.copy(camera.quaternion);monoInjectorMark.quaternion.copy(camera.quaternion);renderer.domElement.dataset.injectorEngine=injectorActive?injectorResult(s):'not-applicable';
   const ignitionUpgradeActive=physicalIgnitionUpgradeWorkflow(s),upgradeWork=s.ignitionUpgradeWork,converted=ignitionUpgradeActive&&!!upgradeWork?.installed.includes('distributor');ignitionVisual.visible=physicalIgnitionWorkflow(s)&&!isElectronicIgnition(s.variant)||ignitionUpgradeActive;contactDistributor.visible=!ignitionUpgradeActive||!upgradeWork?.removed.includes('distributor')||!!upgradeWork?.installed.includes('distributor');contactCoil.visible=!ignitionUpgradeActive||!upgradeWork?.removed.includes('coil')||!!upgradeWork?.installed.includes('coil');contactCondenser.visible=!converted;contactlessSwitch.visible=ignitionUpgradeActive&&!!upgradeWork?.installed.includes('switcher');electronicVisual.visible=physicalIgnitionWorkflow(s)&&isElectronicIgnition(s.variant);ignitionServiceMark.visible=ignitionVisual.visible&&['diagnose','repair','retest'].includes(s.phase);electronicMark.visible=electronicVisual.visible&&['diagnose','repair','retest'].includes(s.phase);ignitionServiceMark.quaternion.copy(camera.quaternion);electronicMark.quaternion.copy(camera.quaternion);renderer.domElement.dataset.ignitionArchitecture=electronicVisual.visible?'wasted-spark':converted?'contactless':ignitionVisual.visible?'contact':'none';renderer.domElement.dataset.ignitionEngine=ignitionUpgradeActive?ignitionUpgradeResult(s):physicalIgnitionWorkflow(s)?ignitionResult(s):'not-applicable';if(electronicVisual.visible){for(const pair of ignitionPairs(s))renderer.domElement.setAttribute('data-ignition-pair-'+pair.id,pair.state);}else if(renderer.domElement.hasAttribute('data-ignition-pair-14')){renderer.domElement.removeAttribute('data-ignition-pair-14');renderer.domElement.removeAttribute('data-ignition-pair-23');}
   for(const {fault,mark} of starterContactMarks){mark.visible=physicalStarterWorkflow(s)&&s.variant===fault&&['diagnose','repair','retest'].includes(s.phase);mark.quaternion.copy(camera.quaternion);}
   groundServiceMark.visible=physicalGroundWorkflow(s)&&['diagnose','repair','retest'].includes(s.phase);groundServiceMark.quaternion.copy(camera.quaternion);
   fuseServiceMark.visible=physicalFuseWorkflow(s)&&['diagnose','repair','retest'].includes(s.phase);fuseServiceMark.quaternion.copy(camera.quaternion);
   const relayWork=relayServiceAvailable(s);for(const {mark,plate,part} of relayServiceMarks){mark.visible=plate.visible=part.visible=relayWork;mark.quaternion.copy(camera.quaternion);plate.quaternion.copy(camera.quaternion);}renderer.domElement.dataset.relayServiceLabels=relayWork?relayServiceMarks.map(x=>x.id).join(','):'off';const harnessWork=harnessServiceAvailable(s);const rp=s.guess?repairLocations[s.guess]:undefined;repairMark.visible=s.phase==='repair'&&!!rp&&!harnessWork&&!relayWork&&!physicalFuseWorkflow(s)&&!physicalGroundWorkflow(s)&&!physicalStarterWorkflow(s)&&!isBodyCase(s.variant)&&!isChargeCase(s.variant)&&!physicalNtcWorkflow(s)&&!physicalSensorWorkflow(s)&&!physicalSleepWorkflow(s)&&!physicalMixtureWorkflow(s)&&!physicalSignalWorkflow(s)&&!physicalTimingWorkflow(s);harnessServiceMark.visible=harnessWork;harnessServiceMark.quaternion.copy(camera.quaternion);
   if(rp&&repairMark.visible){repairMark.position.copy(rp);repairHit.position.copy(rp);repairMark.quaternion.copy(camera.quaternion);const target=targetList.find(t=>t.id==='repairTarget');if(target)target.label=s.guess==='ground'?'Контакт массы · '+(s.contactWork?.stage==='ready'?'завершить ремонт':'осмотр'):'Согласованный ремонт';}
   renderer.domElement.dataset.handheld=handheld.visible?'true':'false';
   current=pick();setMarkerFocus(current?.marker);
   const near=Math.hypot(camera.position.x-sa.x,camera.position.z-sa.z)<3;
   if(near!==sandboxNear){sandboxNear=near;sandboxFocusRef.current?.(near);}
const label=current?.label||'';if(label!==lastAim){lastAim=label;setAim(label);}
   acc+=dt;if(acc>.3){acc=0;renderer.domElement.dataset.position=camera.position.toArray().map(x=>x.toFixed(2)).join(',');renderer.domElement.dataset.yaw=yaw.toFixed(4);renderer.domElement.dataset.pitch=pitch.toFixed(4);}
   // Only a named debug capture performs the matched baseline submission;
   // normal play submits just one frame. Draw statistics are renderer counts,
   // CPU submission wall time is not GPU frame time or device FPS.
   const measureVisual=!!debugVisualRef&&!!visualSelection&&!visualResult;
   const renderSample=(started:number)=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,submitMs:rounded(performance.now()-started)});
   let withHitProxies:ReturnType<typeof renderSample>|undefined;
   if(measureVisual){
    camera.layers.enable(HIT_PROXY_LAYER);
    const started=performance.now();
    try{renderer.render(scene,camera);withHitProxies=renderSample(started);}
    finally{camera.layers.disable(HIT_PROXY_LAYER);}
   }
   const renderStarted=measureVisual?performance.now():0;
   renderer.render(scene,camera);renderer.domElement.dataset.ready='true';
   if(debugVisualRef&&visualSelection&&!visualResult&&withHitProxies){
    const normalRender=renderSample(renderStarted);
    const c=renderer.domElement;
    visualResult={preset:visualSelection.id,frame:visualSelection.frame,position:camera.position.toArray().map(rounded),yaw:rounded(yaw),pitch:rounded(pitch),
     bodyProfile:c.dataset.carBodyProfile??'',viewport:{width:c.clientWidth,height:c.clientHeight,canvasWidth:c.width,canvasHeight:c.height},
     bounds:{overall:measuredBounds(car),roof:measuredBounds(roofPaint),rearCabin:measuredBounds(rearCabin)},render:{normal:normalRender,withHitProxies}};
    c.dataset.visualPreset=visualSelection.id;c.dataset.visualFrame=String(visualSelection.frame);
   }
   raf=requestAnimationFrame(tick);
  }
  raf=requestAnimationFrame(tick);
  return()=>{if(debugVisualRef&&debugVisualRef.current===visualPort)debugVisualRef.current=null;sensorScene.dispose();ntcScene.dispose();smokeScene.dispose();harnessScene.dispose();cancelWorkbenchProps();cancelAnimationFrame(raf);ro.disconnect();returnView();touchKeys.current.clear();document.removeEventListener('pointerdown',clearCompletedTouch,true);document.removeEventListener('click',consumeCompletedTouch,true);if(missTimer!==undefined)window.clearTimeout(missTimer);renderer.domElement.removeEventListener('pointerdown',touchDown);renderer.domElement.removeEventListener('pointermove',touchMove);renderer.domElement.removeEventListener('pointerup',touchUp);renderer.domElement.removeEventListener('pointercancel',touchUp);renderer.domElement.removeEventListener('mousedown',md);window.removeEventListener('mouseup',mu);renderer.domElement.removeEventListener('click',click);
   document.removeEventListener('mousemove',mouseMove);document.removeEventListener('pointerlockchange',change);window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',blur);
   for(const t of Object.values(grains))t.dispose();
   for(const l of [redLead,blackLead,jumperLead]){l.geometry.dispose();(l.material as T.Material).dispose();}
   scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];for(const m of mats){if('map'in m&&(m.map instanceof T.Texture))m.map.dispose();m.dispose();}}});renderer.dispose();renderer.domElement.remove();
  };
 },[]);
 const harnessHUD=harnessWorldHud(state),heldModes=meterModes(state.variant);
 const smokeHUD=smoke.safe&&allowMeterSelector&&!inputBlocked;
 const canSelectHeldMode=state.tool&&!harnessHUD&&!smokeHUD&&allowMeterSelector&&!inputBlocked&&(state.phase==='diagnose'||state.phase==='retest')&&heldModes.length>1;
 const hasHud=!sandboxContext&&!!(state.tool||state.lampMode||state.jumper||harnessHUD||smokeHUD);
 const step=(key:string,aria:string,symbol:string)=> <button key={key} className={'move-'+key} data-testid={'move-'+key} aria-label={aria} onPointerDown={e=>{if(inputBlocked)return;e.preventDefault();touchKeys.current.add(key);e.currentTarget.setPointerCapture(e.pointerId);}} onPointerUp={e=>{touchKeys.current.delete(key);if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);}} onPointerCancel={()=>touchKeys.current.delete(key)} onLostPointerCapture={()=>touchKeys.current.delete(key)}>{symbol}</button>;
 return <section className="scene-frame"><div ref={host} className="scene-host"/>{error?<div className="scene-error">{error}</div>:<><div className="world-control-stack"><button className="touch-toggle" aria-label="Мобильное управление" onClick={()=>{touchKeys.current.clear();setTouchControls(!touchControls);}}>{touchControls?'Скрыть':'Сенсор'}</button>{!sandboxContext&&allowMeterSelector&&!inputBlocked&&['diagnose','repair','retest'].includes(state.phase)&&<button type="button" className="world-bag-toggle" data-testid="scheme-open-world" onClick={onScheme}>Схема</button>}{!sandboxContext&&allowMeterSelector&&!inputBlocked&&<div className="hud-vehicle-commands" role="group" aria-label="Управление автомобилем">{vehicleCommands(state).map(c=>c.id==='load-switch'?<button key={c.id} type="button" className="hud-load-switch" data-testid={'hud-'+c.id} aria-label={c.label} aria-pressed={c.pressed} disabled={c.disabled} title="Команда фар, а не фактическая яркость" onClick={()=>onVehicleCommand(c.id)}><span>{c.short}</span><b>{c.disabled?'Нет питания':c.pressed?'Вкл.':'Выкл.'}</b></button>:<button key={c.id} type="button" className="hud-vehicle-command" data-testid={'hud-'+c.id} aria-label={c.label} aria-pressed={c.pressed} disabled={c.disabled} title={c.label} onClick={()=>onVehicleCommand(c.id)}>{c.short}</button>)}</div>}</div><span className="crosshair" aria-hidden="true">+</span><span className="scene-zone-status" role="status" aria-live="polite" data-testid="world-zone">{location}</span>{touchControls&&<div className="touch-controls"><div className="touch-pad" aria-label="Перемещение">{step('w','Вперёд','↑')}{step('a','Влево','←')}{step('s','Назад','↓')}{step('d','Вправо','→')}</div><div className="touch-actions"><button aria-label="Действие" data-testid="touch-use" onClick={e=>{const p=(e.nativeEvent as PointerEvent).pointerType;touchUse.current(p==='touch'?'touch':p==='mouse'?'mouse':'unknown');}}>E</button><button aria-label="Записать показание" data-testid="touch-record" onClick={()=>{if(!inputBlocked)actionRef.current('recordMeter','unknown','touch-record');}}>R</button><button aria-label="Снять щупы" data-testid="touch-clear" onClick={()=>{if(!inputBlocked)actionRef.current('clearMeter','unknown','touch-clear');}}>Q</button></div></div>}{hasHud&&<HudSettingsProvider value={{active:hudSettings,toggle:toggleHudSettings,outlet:hudOptions}}><div className={'hud-tool-rail'+(touchControls?' touch-reserved':'')} data-testid="hud-tool-rail"><button type="button" className="hud-rail-toggle" data-testid="hud-rail-toggle" aria-label={hudCollapsed?'Показать приборы':'Свернуть приборы'} aria-expanded={!hudCollapsed} aria-controls="hud-instruments hud-options" onClick={()=>{setHudCollapsed(v=>!v);setHudSettings(null);}}><span aria-hidden="true">{hudCollapsed?'▣':'▾'}</span></button><div id="hud-instruments" className="hud-instruments" hidden={hudCollapsed}>{state.tool&&!harnessHUD&&!smokeHUD&&<div className="hud-meter" data-testid="hud-meter" aria-label="Показание прибора"><strong>{meterText(state)} <small>{meterReading(state)?.unit||({clamp:'А',AC:'В AC',mV:'мВ',ohm:'Ω',V:'В',off:''} as const)[state.mode]}</small></strong>{state.mode==='off'&&<span>Прибор выключен</span>}{canSelectHeldMode&&<HudDisclosure name="meter" icon={state.mode==='clamp'?'A':INSTRUMENT_MODE_LABELS[state.mode]} open={hudSettings==='meter'} onToggle={()=>toggleHudSettings('meter')}><label className="hud-mode-control"><span>Режим <kbd>M</kbd></span><select ref={meterModeRef} className="hud-mode-select" data-testid="hud-meter-mode" aria-label="Режим мультиметра" title="M — выбор режима" value={heldModes.includes(state.mode)?state.mode:''} onChange={event=>{const mode=heldModes.find(value=>value===event.currentTarget.value);if(mode&&mode!==state.mode)onMeterMode(mode);}}>{!heldModes.includes(state.mode)&&<option value="" disabled>Выбери режим</option>}{heldModes.map(mode=><option key={mode} value={mode}>{INSTRUMENT_MODE_LABELS[mode]}</option>)}</select></label><ClampControls state={state} run={a=>onInteract(a.type,'unknown','hud-clamp')} world/><small>R — запись · Q — снять</small></HudDisclosure>}{physicalIdleWorkflow(state)&&state.mode!=='off'&&<small data-testid="hud-idle-meter-guide">{idleMeterHint(state)||(state.red&&!state.black?'Красный: '+EXTRA_POINTS[state.red as ExtraPoint]?.split(' · ').at(-1)+' · выбери чёрный':state.red&&state.black?'Щупы подключены':'Подключи красный щуп')}</small>}<small aria-live="polite" data-testid="hud-meter-records">Записей: {state.readings.length+(state.instrumentReadings?.length||0)}</small></div>}<ControlLampHud state={state} run={onLampAction} interactive={allowMeterSelector&&!inputBlocked}/><JumperHud state={state} run={onJumperAction} interactive={allowMeterSelector&&!inputBlocked}/>{harnessHUD&&<div className="hud-meter hud-harness" data-testid="hud-harness" role="status" aria-live="polite"><strong>{harnessHUD.tool}</strong>{harnessHUD.phase!=='locate'&&<span data-testid="hud-harness-stage">{harnessHUD.stage}{harnessHUD.worked?' · '+harnessHUD.worked+'/2':''}</span>}{allowMeterSelector&&<><span data-testid="hud-harness-message">{harnessHUD.message}</span>{harnessHUD.probe&&<div className="hud-harness-probe" data-testid="hud-harness-probe"><span>Первый вывод: {harnessHUD.probe} · соседние: {harnessHUD.partners.join(', ')||'нет'}</span></div>}</>}<span>{harnessHUD.safe?'Источник отключён':'Сначала отключи питание'} · концы {harnessHUD.ends}/2 · TX {harnessHUD.transmitter?'подключён':'снят'}</span>{allowMeterSelector&&!inputBlocked&&harnessHUD.safe&&(harnessHUD.wires.length>0||!!harnessHUD.probe)&&<HudSettings name="harness" icon="⌁"><div className="hud-repair-controls">{harnessHUD.probe&&<button type="button" onClick={()=>actionRef.current('clearMeter','unknown','hud-clear')}>Снять щуп <kbd>Q</kbd></button>}{harnessHUD.wires.length>0&&<label className="hud-mode-control"><span>Вставка</span><select className="hud-mode-select" data-testid="hud-harness-wire" aria-label="Вставка жгута" value={harnessHUD.wire||''} onChange={event=>{const wire=harnessHUD.wires.find(row=>row.id===event.currentTarget.value);if(wire&&wire.id!==harnessHUD.wire)onInteract(`harness-wire-${wire.id}`,'unknown','hud-harness-wire');}}><option value="" disabled>Выбери</option>{harnessHUD.wires.map(row=><option key={row.id} value={row.id}>{row.label}</option>)}</select></label>}</div></HudSettings>}<small data-testid="hud-harness-records">Точки {harnessHUD.tones} · секции {harnessHUD.sections}</small></div>}{smokeHUD&&<div className="hud-meter hud-harness" data-testid="hud-smoke"><strong>Дымогенератор · {smoke.state.running?'подача':'стоп'}</strong><span data-testid="hud-smoke-message">{smoke.state.note}</span><span>Шланг {smoke.state.hose?'✓':'—'} · заглушка {smoke.state.sealed?'✓':'—'}</span>{tracerCanRecord(smoke.state,smoke.safe)&&<span data-testid="hud-smoke-observation">{smoke.state.observed} · {smokePlume(state,smoke.state)?'виден след трассера':'выход не наблюдается'}</span>}<HudSettings name="smoke" icon="≋"><label className="hud-mode-control"><span>Насадка</span><select className="hud-mode-select" data-testid="hud-smoke-tool" aria-label="Инструмент трассера" value={smoke.state.tool} onChange={e=>{const tool=e.currentTarget.value as TracerTool;if(tool==='hose'||tool==='plug'||tool==='lens')smoke.send({type:'tool',tool});}}><option value="hose">Шланг</option><option value="plug">Заглушка</option><option value="lens">Лупа</option></select></label>{tracerCanRecord(smoke.state,smoke.safe)&&<button className="hud-smoke-record" data-testid="hud-smoke-record" onClick={smoke.record}>Записать осмотр</button>}</HudSettings></div>}</div><div id="hud-options" ref={setHudOptions} className="hud-options" data-testid="hud-options" hidden={hudCollapsed||!hudSettings}/></div></HudSettingsProvider>}<div className="scene-help">{aim?'E / клик • '+aim:missNotice?'Нет точки под прицелом. Наведи на деталь или метку.':'WASD · мышь · E / клик · R запись · Q снять'}</div></>}</section>
}
