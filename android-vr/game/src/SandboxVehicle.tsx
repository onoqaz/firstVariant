import type {KeyboardEvent,ReactNode} from 'react';
import {useEffect,useRef} from 'react';
import VehiclePassport from './VehiclePassport';
import LabMeter,{LabTerminal} from './LabMeter';
import {labMeterInitial,type LabMeterState,type LabMeterAction} from './labMeter';
import {HarnessWorkView} from './HarnessRepair';
import {harnessTargetAllowed,playHarnessTone} from './harnessWorld';
import {HARNESS_PHASE_LABELS,type HarnessAction,type HarnessNode} from './harnessModel';
import {ContactWorkView} from './ContactInspection';
import {contactOpen} from './contactInspection';
import {TracerStation} from './SmokeTracer';
import {tracerConnected} from './tracerPuzzle';
import {CHARGE_WIRES} from './chargeModel';
import {CHARGE_PARTS,type ChargePart} from './chargeWork';
import {COOLING,coolingParts,coolingLabel,coolingObservationText} from './coolingWork';
import {OIL,oilLabel,pressureWork,pressureLabel,pressureParts,isPressureGauge} from './oilWork';
import {INTAKE,INTAKE_ZONES} from './intakeWork';
import {VALVE} from './valveMechanics';
import {CYLINDERS,SECONDARY_PARTS,secondaryLabel,type SecondaryPart} from './secondaryIgnition';
import {IGNITION_COMPONENTS,type IgnitionTarget,type IgnitionWork,type IgnitionAction} from './ignitionWork';
import {CLASSIC_TIMING,classicTimingLabel,type ClassicTimingState,type ClassicTimingAction,type TimingObservation} from './classicTiming';
import {text,type TextUid} from './data/texts';
import {sandboxArchitecture,sandboxModelUid} from './data/sandboxCaseIdentity';
import {IntegratedChargeRepair} from './ChargeOrder';
import {sandboxIntegratedCharge,sandboxElectricCooling,sandboxOilPressure} from './data/sandboxCaseIdentity';
import {PulseWorkView} from './CkpService';
import {pulsePathTrace} from './ckpWork';
import {KeReference,KeWorkView} from './KeService';
import {InjectorRail,InjectorToolWork} from './InjectorService';
import {sandboxUsesMono,sandboxUsesMpi,sandboxMpiSpec,sandboxDirectLightSwitch,sandboxLightSystem,sandboxDualBeam,sandboxLightingSpec,sandboxUsesCarb,sandboxUsesKe,sandboxClassicIgnition,sandboxHasSystem} from './data/sandboxCaseIdentity';
import {sandboxKeView,sandboxRpmProfile,keRelayState,KE_PUMP_POINTS,pressureTestPoints,fanSwitchTestPoints,sandboxRpmState,sandboxRpmFaulted,sandboxInjectorFaulted,sandboxInjectorFailedCylinder,sandboxInjectorKind,mpiModuleState,sandboxInjectorState,SANDBOX,ignitionBenchPoints,sandboxVehicleName,sandboxSnapshot,sandboxTimingState,sandboxTimingDisplacement,centrifugalState,centrifugalBenchSpread,sandboxPointLabels,sandboxWireLabels,pumpState,carbNeedleState,carbMeteringState,carbFilterState,carbFilterDirty,airFilterState,airFilterDirty,exhaustState,exhaustObstructed,solenoidState,feedState,feedDamaged,feedRepair,STARTER_CONTACT_PATHS,sandboxComplaint,sandboxComplete,secondaryState,secondaryLeadAvailable,valveState,intakeState,oilState,coolingState,sandboxChargeState,LAMP_SIDES,lampFuseIds,lampFuseState,lampSwitchState,LAMP_CONTACT_TARGETS,lampContactState,lampContactDamaged,lampContactRepair,openLampContact,sandboxThermostatMoves,sandboxRadiatorBenchFlow,sandboxOilSealWorn,sandboxTracerState,sandboxTracerSafe,sandboxLeakAt,sandboxHarnessSafe,sandboxHarnessTone,type SandboxState,type SandboxAction,type VehicleContactPath,type LampSide,type LampFuseId,type LampContactTarget} from './sandboxVehicle';
const ignitionTargets=(['breaker','condenser','coil','rotor'] as const) satisfies readonly IgnitionTarget[];
const outputLabels={stopped:'Двигатель остановлен',blocked:'Пуск недоступен — цепь разомкнута',noCrank:'Стартер не проворачивает двигатель',cranking:'Стартер крутит, двигатель не запускается',rough:'Двигатель работает неровно',running:'Двигатель работает'};
// One component descriptor for name, view identity and map footprint.
const zones={
 starting:{name:'АКБ и стартер',rect:[24,22,130,155,8]},
 ignition:{name:'Зажигание',rect:[173,22,139,76,7]},
 charging:{name:'Генератор',rect:[175,111,78,60,7]},
 mechanical:{name:'Механика двигателя',rect:[260,111,52,60,7]},
 fuel:{name:'Топливоподача',rect:[23,183,142,41,5]},
 air:{name:'Впуск и выпуск',rect:[173,183,139,41,5]},
 lighting:{name:'Освещение',rect:[23,231,289,80,6]},
 oil:{name:text('text.sandbox.oil.title'),rect:[23,318,142,42,6]},
 cooling:{name:text('text.sandbox.cooling.title'),rect:[173,318,139,42,6]},
} as const;
type SystemZone=keyof typeof zones;
export type SandboxView='lightSwitch'|'harness'|'overview'|SystemZone;
function SandboxZone({id,view,select,enabled,children}:{id:SystemZone;view:SandboxView;select:(view:SandboxView)=>void;enabled:readonly string[];children:ReactNode}){
 if(!enabled.includes(id))return null;
 const [x,y,width,height,rx]=zones[id].rect,active=view===id||id==='lighting'&&(view==='harness'||view==='lightSwitch');
 return <Hit id={'sandbox-zone-'+id} label={zones[id].name} onClick={()=>select(id)}><rect {...{x,y,width,height,rx}} fill={active?'#536c62':'#304748'} stroke="#9bada6"/>{children}</Hit>;
}
function Hit({id,label,children,onClick}:{id:string;label:string;children:ReactNode;onClick:()=>void}){
 return <g role="button" tabIndex={0} aria-label={label} data-testid={id} className="lab-terminal" onClick={onClick} onKeyDown={(e:KeyboardEvent)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onClick();}}}>{children}</g>;
}
function OilGauge({bar}:{bar:number}){
 const angle=(1-Math.min(3,Math.max(0,bar))/3)*Math.PI;
 return <span className="sandbox-oil-gauge" data-testid="sandbox-oil-gauge" data-value={bar.toFixed(1)} role="status" aria-label={'Указатель давления масла '+bar.toFixed(1)+' бар, модель'}>
  <svg viewBox="0 0 140 58" aria-hidden="true"><path d="M27 46A43 43 0 0 1 113 46" stroke="#91a39d" strokeWidth="2" fill="none"/>
   {[0,1,2,3].map(n=>{const t=(1-n/3)*Math.PI;return <g key={n}><path d={`M${70+36*Math.cos(t)} ${46-36*Math.sin(t)}L${70+43*Math.cos(t)} ${46-43*Math.sin(t)}`} stroke="#d3d9c6" strokeWidth="2"/><text x={70+53*Math.cos(t)} y={49-47*Math.sin(t)} textAnchor="middle" fill="#dce0cf" fontSize="10">{n}</text></g>;})}
   <path d={`M70 46L${70+37*Math.cos(angle)} ${46-37*Math.sin(angle)}`} stroke="#e7ab68" strokeWidth="2.8" strokeLinecap="round"/><circle cx="70" cy="46" r="3" fill="#e7ab68"/></svg><span>Масло · {bar.toFixed(1)} бар (модель)</span>
 </span>;
}
function CylinderTargets({prefix,label,onSelect}:{prefix:string;label:string;onSelect:(c:number)=>void}){
 return <svg className="sandbox-map scope-plot" viewBox="0 0 340 64" role="group" aria-label={label}>
  {CYLINDERS.map((c,i)=><Hit key={c} id={prefix+c} label={label+' · цилиндр '+c} onClick={()=>onSelect(c)}><rect x={7+i*83} y="6" width="76" height="52" rx="6" fill="#394e50" stroke="#819692"/><text x={45+i*83} y="27" textAnchor="middle">Цилиндр</text><text x={45+i*83} y="45" textAnchor="middle" style={{fontSize:15}}>{c}</text></Hit>)}
 </svg>;
}
// Isolated contact set: the cam moves the arm; probe continuity is a separate observation.
function IgnitionBenchTerminals({state,dispatch,y}:{state:LabMeterState;dispatch:(a:LabMeterAction)=>void;y:number}){
 return <>{ignitionBenchPoints.map((id,i)=><LabTerminal key={id} id={id} label={i?'B':'A'} x={i?293:47} y={y} state={state} dispatch={dispatch} hitRadius={21}/>)}</>;
}
function BreakerSpecimen({work:w,state,dispatch,action}:{work:IgnitionWork;state:LabMeterState;dispatch:(a:LabMeterAction)=>void;action:(a:IgnitionAction)=>void}){
 const closed=w.cam==='closed';
 return <><svg className="sandbox-map scope-plot" viewBox="0 0 340 118" role="group" aria-label="Снятая контактная группа прерывателя">
  <rect x="3" y="3" width="334" height="112" rx="7" fill="#20343b" stroke="#617a7a"/>
  <path d="M72 55H158" stroke="#a7a99a" strokeWidth="8" strokeLinecap="round"/>
  <circle cx="164" cy="55" r="6" fill="#c7b991" stroke="#ead8b0"/>
  <path d={closed?'M268 55H176':'M268 55L176 33'} stroke="#a7a99a" strokeWidth="8" strokeLinecap="round"/>
  <circle cx="176" cy={closed?55:33} r="6" fill="#c7b991" stroke="#ead8b0"/>
  <circle cx="257" cy="55" r="6" fill="#627d77" stroke="#b8c8bc" strokeWidth="2"/>
  <path d={closed?'M194 87Q178 71 165 87Q170 100 184 101Z':'M194 87Q181 59 165 87Q170 100 184 101Z'} fill="#647d76" stroke="#b0bdb0" strokeWidth="2"/>
  <text x="170" y="15" textAnchor="middle">Контакты</text>
  <IgnitionBenchTerminals state={state} dispatch={dispatch} y={55}/>
  <text x="170" y="111" textAnchor="middle">Кулачок · условно</text>
 </svg><div className="control-grid"><button data-testid="sandbox-ignition-cam" aria-pressed={closed} onClick={()=>action({type:'cam',mode:closed?'open':'closed'})}>{closed?'Разомкнуть контакты':'Замкнуть контакты'}</button><span data-testid="sandbox-ignition-cam-state" aria-live="polite">{closed?'Контакты сведены':'Контакты разведены'}</span></div></>;
}
function IgnitionSpecimen({work,state,dispatch,action}:{work:IgnitionWork;state:LabMeterState;dispatch:(a:LabMeterAction)=>void;action:(a:IgnitionAction)=>void}){
 const meterState=state.mode==='ohm'?state:labMeterInitial();
 if(work.target==='breaker')return <><BreakerSpecimen work={work} state={meterState} dispatch={dispatch} action={action}/><p className="tiny">Снятая деталь · режим Ω.</p></>;
 return <><svg className="sandbox-map scope-plot" viewBox="0 0 340 100" role="group" aria-label="Снятая деталь, два вывода условной цепи">
 <rect x="3" y="3" width="334" height="94" rx="7" fill="#20343b" stroke="#617a7a"/>
 <path d="M47 50H100 M240 50H293" stroke="#b9a479" strokeWidth="5"/>
 {work.target==='coil'?<path d="M100 50q10 -25 20 0t20 0t20 0t20 0t20 0t20 0t20 0" fill="none" stroke="#b78a61" strokeWidth="5"/>:work.target==='condenser'?<><path d="M100 50H159 M181 50H240 M159 28V72 M181 28V72" stroke="#b9a479" strokeWidth="5"/></>:<path d="M100 50H240" stroke="#b9a479" strokeWidth="7"/>}
 <IgnitionBenchTerminals state={meterState} dispatch={dispatch} y={50}/>
 <text x="170" y="88" textAnchor="middle">{work.target==='coil'?'Первичная обмотка':work.target==='condenser'?'Конденсатор · DC':'Проводящий участок'}</text>
 </svg><p className="tiny">{work.target==='condenser'?'Установившееся DC; не проверка ёмкости.':'Снятая деталь · режим Ω.'} Значения условны.</p></>;
}
// Shared specimen selection; the physical install target remains in each cutaway.
type FuelPartAction=Extract<SandboxAction,{type:'pump'}>['action'];
function SupplyPartChoices({prefix,work,send,inspect=true}:{prefix:string;work:ReturnType<typeof pumpState>;send:(a:FuelPartAction)=>void;inspect?:boolean}){
 if(work.stage!=='removed')return null;
 return <>{inspect&&<button data-testid={prefix+'-inspect'} onClick={()=>send({type:'inspect'})}>Осмотреть снятый узел</button>}<div className="control-grid"><button data-testid={prefix+'-original'} aria-pressed={work.candidate===work.installed} className={work.candidate===work.installed?'active-control':''} onClick={()=>send({type:'select',part:'original'})}>Прежний узел</button><button data-testid={prefix+'-replacement'} aria-pressed={work.candidate==='replacement'&&work.installed==='original'} className={work.candidate==='replacement'&&work.installed==='original'?'active-control':''} onClick={()=>send({type:'select',part:'replacement'})}>Совместимый новый узел</button></div></>;
}
function ClassicTimingView({work,displacement,observation,send}:{work:ClassicTimingState;displacement:number;observation:TimingObservation;send:(a:ClassicTimingAction)=>void}){
 const readout=observation.kind==='angle'?classicTimingLabel(observation.angle):text(('text.sandbox.timing.'+observation.kind) as TextUid);
 const markX=(angle:number)=>170-angle*2.25;
 return <section className="task" data-testid="sandbox-classic-timing">
  <h3>{text('text.sandbox.timing.title')}</h3>
  <p className="tiny">Паспорт модели: ХХ {classicTimingLabel(CLASSIC_TIMING.nominal)}, повышенные обороты {classicTimingLabel(CLASSIC_TIMING.nominal+CLASSIC_TIMING.raisedAdvance)}. {text('text.sandbox.timing.note')}</p>
  {work.held&&<>
   <svg className="sandbox-map scope-plot" viewBox="0 0 340 186" role="group" aria-label="Стробоскоп: виртуальный датчик и метка коленвала">
    <rect x="4" y="4" width="332" height="178" rx="8" fill="#253b40" stroke="#617a7a"/>
    <text x="16" y="19">Датчик на проводе</text>
    {CYLINDERS.map((c,i)=>{const x=46+i*83,selected=work.pickup===c;return <Hit key={c} id={'sandbox-strobe-lead-'+c} label={'Датчик на провод цилиндра '+c} onClick={()=>send({type:'pickup',cylinder:c})}><rect x={x-34} y="25" width="68" height="44" rx="5" fill={selected?'#526e64':'#34484a'} stroke={selected?'#e0be77':'#758e87'}/><path d={'M'+(x-20)+' 46 Q'+x+' 27 '+(x+20)+' 46'} stroke="#b38f60" strokeWidth="6" fill="none" strokeLinecap="round"/>{selected&&<rect x={x-8} y="32" width="16" height="20" rx="3" fill="#d4b474" stroke="#ead6a4"/>}<text x={x} y="63" textAnchor="middle">{c}</text></Hit>})}
    <Hit id="sandbox-strobe-aim" label="Навести стробоскоп на метку коленвала" onClick={()=>send({type:'aim'})}>
     <rect x="14" y="78" width="312" height="96" rx="6" fill="#192f37" stroke="#73918e"/>
     <text x="170" y="93" textAnchor="middle">Метка коленвала</text>
     <path d="M41 133H299" stroke="#b0c3b9" strokeWidth="2.5"/>
     {[60,30,0,-30,-60].map(a=><g key={a}><path d={'M'+markX(a)+' 126V140'} stroke="#9eada4" strokeWidth="2"/><text x={markX(a)} y="154" textAnchor="middle" style={{fontSize:11}}>{a===0?'0':a>0?'+'+a:'−'+Math.abs(a)}</text></g>)}
     <path d="M170 112V140" stroke="#f2ddb3" strokeWidth="2"/>
     {observation.kind==='angle'&&<><path d={'M'+markX(observation.angle)+' 107V140'} stroke="#f5bb6e" strokeWidth="4"/><circle cx={markX(observation.angle)} cy="133" r="5" fill="#f5bb6e" stroke="#fbe4b5"/></>}
     <text x="35" y="168" style={{fontSize:10}}>до ВМТ</text><text x="305" y="168" textAnchor="end" style={{fontSize:10}}>после ВМТ</text>
    </Hit>
   </svg>
   <div className="control-grid"><span data-testid="sandbox-strobe-reading" data-status={observation.kind} className="meter-value" aria-live="polite">{readout}</span><button data-testid="sandbox-strobe-clear" onClick={()=>send({type:'clear'})} disabled={work.pickup===null}>Снять датчик</button></div>
   <p className="tiny">Условный кадр вспышки, без мигания. Сам импульс не доказывает горение.</p>
  </>}
  <svg className="sandbox-map scope-plot" viewBox="0 0 340 138" role="group" aria-label="Корпус распределителя, виртуальное крепление">
   <rect x="4" y="4" width="332" height="130" rx="8" fill="#253b40" stroke="#617a7a"/>
   <path d="M170 21V27" stroke="#e3d2aa" strokeWidth="3"/>
   <circle cx="170" cy="60" r="36" fill="#455a56" stroke="#8ca39a" strokeWidth="2"/>
   <g transform={'rotate('+(-displacement/2)+' 170 60)'} aria-hidden="true" pointerEvents="none"><circle cx="170" cy="60" r="27" fill="#66766c" stroke="#a9b09a"/><path d="M170 33V46" stroke="#e2bd76" strokeWidth="5"/><circle cx="170" cy="60" r="9" fill="#c19b64"/></g>
   <Hit id="sandbox-timing-mount" label={work.unlocked?'Зафиксировать корпус':'Освободить крепление корпуса'} onClick={()=>send({type:work.unlocked?'lock':'unlock'})}><rect x="119" y="96" width="102" height="34" rx="5" fill={work.unlocked?'#936d43':'#536c62'} stroke="#bba978"/><text x="170" y="117" textAnchor="middle" style={{fontSize:11}}>{work.unlocked?'Зафиксировать':'Крепление'}</text></Hit>
   {work.unlocked&&<><Hit id="sandbox-timing-advance" label="Повернуть виртуальный корпус в сторону ранней искры" onClick={()=>send({type:'shift',direction:'advance'})}><rect x="15" y="38" width="99" height="49" rx="6" fill="#526e64" stroke="#aab7ab"/><text x="64" y="58" textAnchor="middle">Раньше</text><text x="64" y="73" textAnchor="middle">↶</text></Hit><Hit id="sandbox-timing-retard" label="Повернуть виртуальный корпус в сторону поздней искры" onClick={()=>send({type:'shift',direction:'retard'})}><rect x="226" y="38" width="99" height="49" rx="6" fill="#526e64" stroke="#aab7ab"/><text x="275" y="58" textAnchor="middle">Позже</text><text x="275" y="73" textAnchor="middle">↷</text></Hit></>}
   <text x="170" y="15" textAnchor="middle" style={{fontSize:10}}>Корпус распределителя</text>
  </svg>
  {work.unlocked&&<span className="tiny" data-testid="sandbox-timing-relative" data-relative={displacement}>Изменение в модели: {displacement>0?'+':''}{displacement}° коленвала.</span>}
 </section>;
}
export default function SandboxVehicle({state:s,onAction:go,close,view,setView,meterDock,debug=false,sound}:{sound:{enabled:boolean;toggle:()=>void};state:SandboxState;meterDock?:HTMLDivElement|null;onAction:(a:SandboxAction)=>void;close:()=>void;view:SandboxView;setView:(view:SandboxView)=>void;debug?:boolean}){
 const mono=sandboxUsesMono(s),mpi=sandboxUsesMpi(s),mpiSpec=sandboxMpiSpec(s),mpiModule=mpiModuleState(s),carb=sandboxUsesCarb(s),ke=sandboxUsesKe(s),classic=sandboxClassicIgnition(s),directLightSwitch=sandboxDirectLightSwitch(s),dualBeam=sandboxDualBeam(s),lightSystem=sandboxLightSystem(s),lightingSpec=sandboxLightingSpec(s),integratedCharge=sandboxIntegratedCharge(s),electricCooling=sandboxElectricCooling(s),architecture=sandboxArchitecture(s),vehicleName=sandboxVehicleName(s),model=sandboxSnapshot(s),b=s.battery,w=s.ignition,advanceUnit=centrifugalState(s),advanceSpread=centrifugalBenchSpread(s),p=pumpState(s),filter=carbFilterState(s),airFilter=airFilterState(s),exhaust=exhaustState(s),needle=carbNeedleState(s),metering=carbMeteringState(s),solenoid=solenoidState(s),secondary=secondaryState(s),leadAvailable=secondaryLeadAvailable(s),valve=valveState(s),intake=intakeState(s),tracer=sandboxTracerState(s),oil=oilState(s),cooling=coolingState(s),charge=sandboxChargeState(s),radiatorFlow=sandboxRadiatorBenchFlow(s),openContact=openLampContact(s),fuses=lampFuseState(s),lightSwitch=lampSwitchState(s),resistanceAvailable=!!model.fixture.resistance;
 const fanClutch=electricCooling?.drive==='clutch';
 const pressureSpec=sandboxOilPressure(s),gaugeSpec=pressureSpec&&isPressureGauge(pressureSpec),pressure=pressureWork(oil),rpmProfile=sandboxRpmProfile(s),keRelay=keRelayState(s);
 const mapRef=useRef<SVGSVGElement>(null),oilRef=useRef<HTMLElement>(null),dipRef=useRef<SVGSVGElement>(null),coolingRef=useRef<HTMLElement>(null),coolingPartRef=useRef<HTMLDivElement>(null),chargeRef=useRef<HTMLElement>(null),harnessRef=useRef<HTMLElement>(null),switchRef=useRef<HTMLElement>(null);
 useEffect(()=>{if(view==='oil')oilRef.current?.scrollIntoView({block:'start'});if(view==='cooling')coolingRef.current?.scrollIntoView({block:'start'});if(view==='charging')chargeRef.current?.scrollIntoView({block:'nearest'});if(view==='harness')harnessRef.current?.scrollIntoView({block:'start'});if(view==='lightSwitch')switchRef.current?.scrollIntoView({block:'start'});},[view]);
 useEffect(()=>{if(view==='cooling'&&cooling.bench)coolingPartRef.current?.scrollIntoView({block:'nearest'});},[view,cooling.bench]);
 useEffect(()=>{if(view==='oil'&&oil.dipOut)dipRef.current?.scrollIntoView({block:'nearest'});},[view,oil.dipOut]);
 // Render a distinct core color as well as power, avoiding saturation of dim lamps.
 const lampPower=model.lamp.mainRelative,peakPower=Math.max(lampPower,model.leftLamp.mainRelative);
 const lampVisual=(power:number)=>{const level=Math.min(1,power);return {status:power<=0?'off':power<.78||power<.78*peakPower?'dim':'on',color:level<=0?'#425354':`rgb(${Math.round(92+163*level)},${Math.round(83+157*level)},${Math.round(63+134*level)})`};};
 const lampStatus=lampVisual(lampPower).status;
 const lampLabels:Record<LampSide,string>={left:text('text.sandbox.lighting.left'),right:text('text.sandbox.lighting.right')};
 const fuseLabels:Record<LampFuseId,string>={left:text('text.sandbox.fuse.left'),right:text('text.sandbox.fuse.right'),leftHigh:'Дальний левый',rightHigh:'Дальний правый',...(lightingSpec&&'fuses' in lightingSpec?lightingSpec.fuses:{})};
 const contactLabel=({side,path}:LampContactTarget)=>text(side==='left'?(path==='ground'?'text.sandbox.lighting.leftGround':'text.sandbox.lighting.leftSupply'):(path==='ground'?'text.sandbox.lighting.rightGround':'text.sandbox.lighting.rightSupply'));
 const safe=s.isolated&&!s.command,feedSafe=safe&&!s.meter.red&&!s.meter.black&&!s.meter.wire&&!w.first&&!w.second,heldMeter=s.meterHeld?s.meter:labMeterInitial();
 const battery=(action:Extract<SandboxAction,{type:'battery'}>['action'])=>go({type:'battery',action});
 const floatY=model.chamberLevel==='normal'?109:model.chamberLevel==='low'?125:model.chamberLevel==='empty'?137:95,relativeDose=model.canCrank?Math.round(model.meteredFuel/INTAKE.nominalFuel*100):null;
 const ignition=(action:Extract<SandboxAction,{type:'ignition'}>['action'])=>go({type:'ignition',action});
 const exhaustAction=(action:FuelPartAction)=>go({type:'exhaust',action});
 const pressureReading=s.pressurePoint==='filter'?model.filterDrop:s.pressurePoint==='exhaust'?model.exhaustPressure:null;
 const pressureBaseline=s.pressurePoint==='filter'?model.filterBaseline:s.pressurePoint==='exhaust'?model.exhaustBaseline:null;
 const airFilterAction=(action:FuelPartAction)=>go({type:'airFilter',action});
 const carbFilter=(action:FuelPartAction)=>go({type:'carbFilter',action});
 const carbMetering=(action:FuelPartAction)=>go({type:'carbMetering',action});
 const carbNeedle=(action:Extract<SandboxAction,{type:'carbNeedle'}>['action'])=>go({type:'carbNeedle',action});
 const relayAction=(action:FuelPartAction)=>go({type:'keRelay',action});
 const pump=(action:Extract<SandboxAction,{type:'pump'}>['action'])=>go({type:'pump',action});
 const solenoidAction=(action:Extract<SandboxAction,{type:'solenoid'}>['action'])=>go({type:'solenoid',action});
 const switchAction=(action:Extract<SandboxAction,{type:'lampSwitch'}>['action'])=>go({type:'lampSwitch',action});
 const meter=(action:Extract<SandboxAction,{type:'meter'}>['action'])=>go({type:'meter',action});
 const workSecondary=(action:Extract<SandboxAction,{type:'secondary'}>['action'])=>go({type:'secondary',action});
 const chargeAction=(action:Extract<SandboxAction,{type:'charge'}>['action'])=>go({type:'charge',action});
 const chargeLabels:Record<ChargePart,string>={regulator:text('text.sandbox.charge.regulator'),rectifier:text('text.sandbox.charge.rectifier')};
 const thermal=(action:Extract<SandboxAction,{type:'cooling'}>['action'])=>go({type:'cooling',action});
 const oilAction=(action:Extract<SandboxAction,{type:'oil'}>['action'])=>go({type:'oil',action});
 const intakeAction=(action:Extract<SandboxAction,{type:'intake'}>['action'])=>go({type:'intake',action});
 const valveAction=(action:Extract<SandboxAction,{type:'valve'}>['action'])=>go({type:'valve',action});
 const select=(v:SandboxView)=>{setView(v);};
 const harness=s.harness,harnessAction=(action:HarnessAction)=>go({type:'harness',action}),harnessNode=(node:HarnessNode)=>{const tone=sandboxHarnessTone(s,node);if(tone)playHarnessTone(tone);harnessAction({type:'node',node});};
 const contactRow=(path:VehicleContactPath)=>{
     const ground=path==='ground',ignitionPath=path==='ignition',control=path==='control'||ignitionPath,feed=feedState(s,path),open=contactOpen(feed.work),color=ground?'#839b8c':control?'#9eb2c3':'#b7875f',title=text(ignitionPath?'text.sandbox.ignitionSupplyTitle':ground?'text.sandbox.starterGroundTitle':control?'text.sandbox.starterControlTitle':'text.sandbox.feedTitle');
     const measuring=control&&s.meterHeld&&(s.meter.mode==='V'||s.meter.mode==='ac');
     return <div key={path}>
      <svg className="sandbox-map scope-plot" viewBox="0 0 340 82" role="group" aria-label={title}>
       <rect x="3" y="3" width="334" height="76" rx="7" fill="#20343b" stroke="#617a7a"/>
       <rect x="16" y="21" width="63" height="40" rx="4" fill="#476269"/><text x="47" y="45" textAnchor="middle">{measuring?'':ground?'АКБ −':control?'Ключ':'АКБ +'}</text>
       <rect x="261" y="21" width="63" height="40" rx="4" fill="#476269"/><text x="292" y="45" textAnchor="middle">{measuring?'':ground?'Корпус':ignitionPath?'15':control?'50':'30'}</text>
       {open?<><path d="M79 41H133 M207 41H261" stroke={color} strokeWidth="7"/><text x="170" y="32" textAnchor="middle">Снят</text></>:<Hit id={ignitionPath?'sandbox-ignition-feed-detach':ground?'sandbox-ground-detach':control?'sandbox-control-detach':'sandbox-feed-detach'} label={title} onClick={()=>go({type:'detachFeed',path})}><rect x="80" y="12" width="180" height="58" rx="6" fill="transparent" pointerEvents="all"/><path d="M79 41H261" stroke={color} strokeWidth="7"/>{control?<><rect x="150" y="28" width="38" height="26" rx="4" fill="#a5aaa3" stroke="#d5d8ca"/><path d="M169 28V54" stroke="#536264" strokeWidth="3"/></>:<><circle cx="96" cy="41" r="9" fill="#bba985"/><circle cx="244" cy="41" r="9" fill="#bba985"/></>}<text x="170" y="21" textAnchor="middle">{ground?'Масса двигателя':ignitionPath?'Разъём 15':control?'Разъём 50':'Силовой провод'}</text></Hit>}
       {measuring&&Object.entries(ignitionPath?{ignitionSupplyIn:SANDBOX.ignition.supplyPoint,coilFeed:SANDBOX.ignition.coilPoint}:SANDBOX.starting.controlPoints).map(([id,p])=><LabTerminal key={id} id={id} label={id==='ignitionSupplyIn'?'Вх':id==='coilFeed'?'15':id==='startRequest'?'Ключ':'50'} x={p.x} y={p.y} state={heldMeter} dispatch={meter} hitRadius={17}/>)}
      </svg>
      {control&&<p className="tiny">{text(ignitionPath?'text.sandbox.ignitionSupplyNote':'text.sandbox.starterControlNote')}</p>}
      {open&&feed.work&&<ContactWorkView work={feed.work} fault={feedRepair(path)} free safe={feedSafe} damaged={feedDamaged(s,path)} go={action=>go({type:'feed',path,action})}/>}
     </div>;
 };
 const localKe=ke&&view==='fuel'&&!s.done,engineStatus=<div className="task" role="status" data-testid="sandbox-engine" data-state={model.engine}><b>{outputLabels[model.engine]}</b></div>,keyCommands=<div className="control-grid sandbox-commands"><button data-testid="sandbox-start" aria-pressed={s.command} onClick={()=>go({type:'start'})}>{s.command?'Остановить':'Повернуть ключ: пуск'}</button><button data-testid="sandbox-power" aria-pressed={s.isolated} onClick={()=>go({type:'power'})}>{s.isolated?'Подключить питание':'Отключить питание'}</button></div>;
 return <section className="card sandbox-vehicle" data-testid="sandbox-vehicle" data-model={sandboxModelUid(s)}>
  <div className="sandbox-caption"><span className="kicker">ЗАКАЗ КЛИЕНТА · {vehicleName}</span><button type="button" data-testid="sandbox-sound" className="sandbox-sound" aria-label="Звуки двигателя" aria-pressed={sound.enabled} onClick={sound.toggle}>{sound.enabled?'🔊':'🔇'}</button></div>
  <h2 data-testid="sandbox-complaint">{sandboxComplaint(s)}</h2>
  <VehiclePassport modelUid={sandboxModelUid(s)}/>
  {!localKe&&engineStatus}
  {s.done?<div className="success" data-testid="sandbox-done"><strong>{sandboxComplete(s,debug)}</strong>{s.index+1<SANDBOX.cases.length?<button data-testid="sandbox-next" onClick={()=>{go({type:'next'});select('overview');}}>Следующий автомобиль</button>:<span>{text('text.sandbox.allDone')}</span>}</div>:<>
   {!localKe&&keyCommands}
   {(model.engine==='running'||model.engine==='rough')&&<div className="sandbox-regime-dock" role="group" aria-label="Режим двигателя" data-testid="sandbox-regime-dock"><button data-testid="sandbox-regime-idle" aria-label="Холостой ход" aria-pressed={model.regime==='idle'} onClick={()=>go({type:'regime',regime:'idle'})}>ХХ</button><button data-testid="sandbox-regime-raised" aria-label="Повышенные обороты" aria-pressed={model.regime==='raised'} onClick={()=>go({type:'regime',regime:'raised'})}>Обороты</button>{model.regime==='raised'?<span role="status" data-testid="sandbox-raised-response" data-response={model.raisedResponse} title="Относительный отклик под условной нагрузкой">Отклик <strong>{model.raisedResponse}%</strong></span>:<span className="tiny">Холостой ход</span>}{model.oilPressure&&s.command&&(model.oilPressure.kind==='gauge'?<OilGauge bar={model.oilPressure.indicatedBar}/>:<span data-testid="sandbox-oil-warning" data-warning={model.oilPressure.warning?"on":"off"} className="sandbox-oil-warning" role="status">{model.oilPressure.warning?"● Масло"+(model.oilPressure.buzzer?" · зуммер":""):"○ Масло"}</span>)}</div>}
{view==='lighting'&&lightSystem&&<div className="sandbox-light-command">{dualBeam?<div className="control-grid sandbox-beams" role="group" aria-label="Свет фар"><button data-testid="sandbox-light-switch" aria-pressed={!s.lights} onClick={()=>{if(s.lights)go({type:'lights'});}}>Выкл.</button><button data-testid="sandbox-beam-low" aria-pressed={!!s.lights&&model.beam==='low'} onClick={()=>go({type:'beam',beam:'low'})}>Ближний</button><button data-testid="sandbox-beam-high" aria-pressed={!!s.lights&&model.beam==='high'} onClick={()=>go({type:'beam',beam:'high'})}>Дальний</button><span data-testid="sandbox-high-indicator" data-state={model.highIndicator?'on':'off'} aria-label={model.highIndicator?'Индикатор дальнего горит':'Индикатор дальнего погашен'} className="sandbox-high-indicator"><i/> Дальний</span></div>:<button data-testid="sandbox-light-switch" aria-pressed={!!s.lights} onClick={()=>go({type:'lights'})}>{lightingSpec?(s.lights?'Выключить ближний':'Включить ближний'):(s.lights?'Выключить фары':'Включить фары')}</button>}</div>}
   <svg ref={mapRef} className="sandbox-map scope-plot" viewBox="0 0 340 384" role="img" aria-label={'Подкапотное пространство · '+vehicleName}>
    <rect x="8" y="5" width="324" height="372" rx="13" fill="#293b3d" stroke="#7f9b97"/><rect x="21" y="18" width="298" height="346" rx="8" fill="#18282b" stroke="#516664"/>
    <SandboxZone id="starting" view={view} select={select} enabled={architecture.systems}><text x="89" y="35" textAnchor="middle">АКБ</text><rect x="36" y="64" width="107" height="36" rx="4" fill="#536262"/><text x="90" y="88" textAnchor="middle">12 В</text><rect x="37" y="115" width="103" height="22" rx="5" fill="#637574"/><text x="88" y="130" textAnchor="middle">Стартер</text><path d="M55 60V115M125 60V115" stroke="#b9a778" strokeWidth="2"/></SandboxZone>
    <SandboxZone id="ignition" view={view} select={select} enabled={architecture.systems}><circle cx="270" cy="58" r="20" fill="#7a5943"/><rect x="194" y="64" width="40" height="22" rx="5" fill="#667b75"/><text x="248" y="93" textAnchor="middle">Зажигание</text></SandboxZone>
    <SandboxZone id="charging" view={view} select={select} enabled={architecture.systems}><circle cx="214" cy="132" r="16" fill="#83928a" stroke="#c3bd9c"/><text x="214" y="165" textAnchor="middle">Генератор</text></SandboxZone>
    <SandboxZone id="mechanical" view={view} select={select} enabled={architecture.systems}>{[120,130,140,150].map(y=><rect key={y} x="271" y={y} width="30" height="6" rx="2" fill="#84948b"/>)}<text x="286" y="165" textAnchor="middle">Мотор</text></SandboxZone>
    <SandboxZone id="fuel" view={view} select={select} enabled={architecture.systems}><text x="94" y="200" textAnchor="middle">{ke?'KE-Jetronic':mono?'Моновпрыск':mpi?'MPI':'Карбюратор'}</text><text x="94" y="214" textAnchor="middle">Топливо</text></SandboxZone>
    <SandboxZone id="air" view={view} select={select} enabled={architecture.systems}><path d="M184 203H202l6 -8m-6 8l6 8" fill="none" stroke="#a7bbb0" strokeWidth="2"/><text x="249" y="207" textAnchor="middle">Впуск / выпуск</text></SandboxZone>
    <SandboxZone id="lighting" view={view} select={select} enabled={architecture.systems}>
     <g data-testid="sandbox-lights" data-state={lampStatus} data-power={Math.round(lampPower*100)}>
      {LAMP_SIDES.map(side=>{const cx=side==='left'?95:245,power=side==='left'?model.leftLamp.mainRelative:lampPower,visual=lampVisual(power);return <g key={side} data-testid={'sandbox-light-'+side} data-state={visual.status} data-power={Math.round(power*100)} aria-label={lampLabels[side]}><path d={`M${cx-40} 283V259H${cx-14}M${cx+14} 259H${cx+40}V283`} fill="none" stroke="#9a967b" strokeWidth="2"/><circle cx={cx} cy="259" r="13" fill={visual.color} stroke="#8b9b90"/><text x={cx} y="244" textAnchor="middle">{lampLabels[side]}</text></g>;})}
     </g><text x="170" y="302" textAnchor="middle">Фары</text>
    </SandboxZone>
    <SandboxZone id="oil" view={view} select={select} enabled={architecture.systems}><path d="M45 330Q34 344 45 348Q56 344 45 330" fill="#c6a064"/><text x="105" y="343" textAnchor="middle">{zones.oil.name}</text></SandboxZone>
    <SandboxZone id="cooling" view={view} select={select} enabled={architecture.systems}><path d="M184 332H200V347H184ZM188 332V347M192 332V347M196 332V347" fill="none" stroke="#9ec1bf" strokeWidth="2"/><text x="253" y="343" textAnchor="middle">{zones.cooling.name}</text></SandboxZone>
    {s.meterHeld&&(s.meter.mode==='V'||s.meter.mode==='ac')&&Object.entries(SANDBOX.nodes).filter(([id])=>(id!=='coilFeed'||view!=='ignition')&&(!dualBeam||!Object.hasOwn(SANDBOX.lighting.dualLampPoints,id))&&(lightSystem||!/^(lamp|leftLamp|leftFuse|rightFuse)/.test(id))&&(directLightSwitch||!/^switch/.test(id))&&(id!=='generatorPlus'||sandboxHasSystem(s,'charging'))).map(([id,p])=><LabTerminal key={id} id={id} label={id==='batteryPlus'?'30':id==='batteryMinus'?'31':id==='starterPlus'?'+S':id==='starterMinus'?'−S':id==='coilFeed'?'15':id==='generatorPlus'?'B+':id==='lampPlus'||id==='leftLampPlus'?'+':'31'} x={p.x} y={p.y} state={heldMeter} dispatch={meter}/>)}
    {s.meterHeld&&s.meter.mode==='clamp'&&<Hit id="sandbox-clamp-starter" label="Охватить один провод стартера" onClick={()=>meter({type:'clamp',wire:'starter'})}><ellipse cx="55" cy="105" rx="20" ry="12" fill="transparent" pointerEvents="all"/><ellipse cx="55" cy="105" rx="18" ry="8" stroke="#e4bb70" strokeWidth="4" fill="none" pointerEvents="none"/></Hit>}
    {s.meterHeld&&s.meter.mode==='clamp'&&lightSystem&&!dualBeam&&LAMP_SIDES.map(side=>{const wire=side==='left'?'leftLamp':'lamp',cx=side==='left'?55:205;return <Hit key={wire} id={'sandbox-clamp-'+wire} label={sandboxWireLabels[wire]} onClick={()=>meter({type:'clamp',wire})}><ellipse cx={cx} cy="273" rx="19" ry="12" fill="transparent" pointerEvents="all"/><ellipse cx={cx} cy="273" rx="17" ry="8" stroke="#e4bb70" strokeWidth="4" fill="none" pointerEvents="none"/></Hit>;})}
    {!s.meterHeld&&<text x="170" y="374" textAnchor="middle" style={{fontSize:10}}>Выбирай узлы под капотом</text>}
   </svg>
   {view==='lighting'&&<section className="card" data-testid="sandbox-fuse-box"><h3>{text('text.sandbox.fuse.box')}</h3><p className="tiny">{dualBeam?'Четыре отдельных предохранителя · 8 А по карте 1991 года.':lightingSpec?'Два отдельных предохранителя ближнего света. F-L и F-R — условные обозначения, не номера гнёзд VW.':text('text.sandbox.fuse.location')}</p>
    <svg className="sandbox-map scope-plot" viewBox={dualBeam?"0 0 340 240":"0 0 340 120"} role="group" aria-label={text('text.sandbox.fuse.box')}>
     <rect x="5" y="5" width="330" height={dualBeam?230:110} rx="8" fill="#263c40" stroke="#80948c"/>
     {lampFuseIds(s).map(side=>{const cx=side.startsWith('left')?86:254,removed=fuses.removed===side,dy=side.endsWith('High')?120:0;return <g key={side} transform={'translate(0 '+dy+')'}><Hit key={side} id={'sandbox-fuse-remove-'+side} label={text('text.sandbox.fuse.remove')+' '+fuseLabels[side]} onClick={()=>go({type:'fuseRemove',side})}><rect x={cx-76} y="11" width="152" height="98" rx="5" fill="#344a4b" stroke="#8ca49a"/>
      <text x={cx} y="28" textAnchor="middle">{fuseLabels[side]}</text><path d={`M${cx-43} 62H${cx-24}M${cx+24} 62H${cx+43}`} stroke="#bfc5b2" strokeWidth="9" strokeLinecap="round"/>
      {removed?<rect x={cx-24} y="49" width="48" height="26" rx="6" fill="none" stroke="#a6ada0" strokeDasharray="5 4"/>:lightingSpec?.fuseStyle==='blade'?<><rect x={cx-24} y="39" width="48" height="35" rx="4" fill="#93715e" stroke="#dfbd9a"/><path d={`M${cx-12} 49v12h24V49`} fill="none" stroke="#c9c7b9" strokeWidth="3"/><path d={`M${cx-13} 74v15M${cx+13} 74v15`} stroke="#c8c5b6" strokeWidth="8"/></>:<><rect x={cx-24} y="49" width="48" height="26" rx="6" fill="#c5b895" stroke="#e5d5aa" strokeWidth="2"/><rect x={cx-24} y="49" width="10" height="26" rx="3" fill="#909991"/><rect x={cx+14} y="49" width="10" height="26" rx="3" fill="#909991"/><rect x={cx-5} y="50" width="10" height="24" fill="#a9997a"/></>}
     </Hit></g>;})}
     {s.meterHeld&&(s.meter.mode==='V'||s.meter.mode==='ac')&&Object.entries({...SANDBOX.lighting.fusePoints,...(dualBeam?SANDBOX.lighting.highFusePoints:{})}).map(([id,node])=><LabTerminal key={id} id={id} label={id.endsWith('In')?'Вх':'Вых'} x={node.x} y={node.y} state={heldMeter} dispatch={meter}/>)}
    </svg>
    {fuses.removed&&<><svg className="sandbox-map scope-plot" viewBox="0 0 340 82" role="group" aria-label={text('text.sandbox.fuse.detachedSpecimen')}>
     <rect x="4" y="4" width="332" height="74" rx="7" fill="#253b40" stroke="#657b79"/>{lightingSpec?.fuseStyle==='blade'?<><rect x="84" y="11" width="172" height="43" rx="6" fill="#93715e" stroke="#dfbd9a"/><path d="M105 18v20h130V18" stroke="#c9c7b9" strokeWidth="4" fill="none"/><path d="M105 54V62H55V40M235 54V62H285V40" stroke="#c8c5b6" strokeWidth="7" fill="none"/></>:<><rect x="55" y="22" width="230" height="36" rx="11" fill="#c5b895" stroke="#e5d5aa" strokeWidth="2"/><rect x="55" y="22" width="22" height="36" rx="5" fill="#909991"/><rect x="263" y="22" width="22" height="36" rx="5" fill="#909991"/><rect x="156" y="23" width="28" height="34" fill="#a9997a"/></>}
     {s.meterHeld&&s.meter.mode==='ohm'&&<><LabTerminal id="fuseTestA" label="1" x={55} y={40} state={heldMeter} dispatch={meter} hitRadius={17}/><LabTerminal id="fuseTestB" label="2" x={285} y={40} state={heldMeter} dispatch={meter} hitRadius={17}/></>}<text x="170" y="73" textAnchor="middle">{text('text.sandbox.fuse.detachedSpecimen')} · {fuseLabels[fuses.removed]}</text>
    </svg><div className="control-grid"><button data-testid="sandbox-fuse-original" onClick={()=>go({type:'fuseInstall',replacement:false})}>{text('text.sandbox.fuse.old')}</button><button data-testid="sandbox-fuse-replacement" onClick={()=>go({type:'fuseInstall',replacement:true})}>{text('text.sandbox.fuse.new')}</button></div><p className="tiny">{text('text.sandbox.fuse.note')}</p></>}
   </section>}
   {view==='lightSwitch'&&directLightSwitch&&<section ref={switchRef} className="card" data-testid="sandbox-switch-work">
    <div className="control-grid"><h3>{text('text.sandbox.switch.title')}</h3><button data-testid="sandbox-switch-back" onClick={()=>select('lighting')}>К фарам</button></div>
    <p className="tiny">{text('text.sandbox.switch.location')}</p>
    {lightSwitch.stage==='mounted'?<svg className="sandbox-map scope-plot" viewBox="0 0 340 125" role="group" aria-label={text('text.sandbox.switch.title')}>
     <rect x="5" y="5" width="330" height="115" rx="8" fill="#253b40" stroke="#657b79"/>
     <path d="M45 66H102 M238 66H295" stroke="#bca27f" strokeWidth="6" fill="none"/>
     <circle cx="170" cy="64" r="33" fill="#2e4448" stroke="#92a69a" strokeWidth="3"/><circle cx="170" cy="64" r="24" fill="#405653" stroke="#7d928a"/>
     <Hit id="sandbox-switch-remove" label={text('text.sandbox.switch.remove')} onClick={()=>switchAction({type:'remove'})}><rect x="102" y="42" width="136" height="48" rx="7" fill="#66756c" stroke="#b1bdb0"/><path d={s.lights?"M172 66L217 48":"M172 66L217 82"} stroke="#b6b6a7" strokeWidth="8" strokeLinecap="round"/><rect x="209" y={s.lights?37:74} width="27" height="17" rx="5" fill="#263837" stroke="#a0ad9f"/><text x="170" y="112" textAnchor="middle">Снять узел</text></Hit>
     {s.meterHeld&&(s.meter.mode==='V'||s.meter.mode==='ac')&&Object.entries(SANDBOX.lighting.switchPoints).map(([id,n])=><LabTerminal key={id} id={id} label={id==='switchIn'?'Вх':'Вых'} x={n.x} y={n.y} state={heldMeter} dispatch={meter} hitRadius={17}/>)}
    </svg>:<>
     <svg className="sandbox-map scope-plot" viewBox="0 0 340 125" role="group" aria-label={text('text.sandbox.switch.detached')}>
      <rect x="5" y="5" width="330" height="115" rx="8" fill="#253b40" stroke="#657b79"/>
      <path d="M45 66H102 M238 66H295" stroke="#bca27f" strokeWidth="6" fill="none"/>
      <Hit id="sandbox-switch-bench" label={s.switchBenchClosed?'Переключить снятый узел в выкл.':'Переключить снятый узел во вкл.'} onClick={()=>switchAction({type:'benchToggle'})}><rect x="102" y="26" width="136" height="72" rx="9" fill="#66756c" stroke="#b1bdb0"/><circle cx="170" cy="59" r="12" fill="#3b4d47" stroke="#a7b2a0"/><path d={s.switchBenchClosed?'M170 59L213 38':'M170 59L213 80'} stroke="#c8c6ae" strokeWidth="8" strokeLinecap="round"/><text x="170" y="91" textAnchor="middle">{s.switchBenchClosed?'ВКЛ':'ВЫКЛ'}</text></Hit>
      {s.meterHeld&&s.meter.mode==='ohm'&&<><LabTerminal id="switchTestA" label="1" x={45} y={66} state={heldMeter} dispatch={meter} hitRadius={17}/><LabTerminal id="switchTestB" label="2" x={295} y={66} state={heldMeter} dispatch={meter} hitRadius={17}/></>}
     </svg>
     <button data-testid="sandbox-switch-inspect" onClick={()=>switchAction({type:'inspect'})}>Осмотреть узел</button>
     <div className="control-grid"><button data-testid="sandbox-switch-original" aria-pressed={lightSwitch.candidate==='original'} className={lightSwitch.candidate==='original'?'active-control':''} onClick={()=>switchAction({type:'select',part:'original'})}>Прежний переключатель</button><button data-testid="sandbox-switch-replacement" aria-pressed={lightSwitch.candidate==='replacement'} className={lightSwitch.candidate==='replacement'?'active-control':''} onClick={()=>switchAction({type:'select',part:'replacement'})}>Совместимый новый</button></div>
     {lightSwitch.candidate&&<button data-testid="sandbox-switch-install" className="primary" onClick={()=>switchAction({type:'install'})}>Установить выбранный</button>}
    </>}
   </section>}
   {s.meterHeld&&s.meter.mode==='ohm'&&leadAvailable&&<svg className="sandbox-map scope-plot" viewBox="0 0 340 82" role="group" aria-label="Снятый высоковольтный провод, два доступных конца"><rect x="4" y="4" width="332" height="74" rx="7" fill="#253b40" stroke="#657b79"/><path d="M55 42H110Q170 8 230 42H285" fill="none" stroke="#a58964" strokeWidth="6"/><LabTerminal id="secondaryLeadA" label="1" x={55} y={42} state={heldMeter} dispatch={meter} hitRadius={17}/><LabTerminal id="secondaryLeadB" label="2" x={285} y={42} state={heldMeter} dispatch={meter} hitRadius={17}/><text x="170" y="69" textAnchor="middle">Снятый провод</text></svg>}
   {s.meterHeld?<LabMeter dockTarget={meterDock} state={s.meter} dispatch={meter} fixture={model.fixture} pointLabels={sandboxPointLabels} wireLabels={sandboxWireLabels} modes={resistanceAvailable?['V','ac','ohm','clamp','off']:['V','ac','clamp','off']} onRecord={()=>go({type:'record'})} onRecordOpen={()=>go({type:'record'})} records={s.records} caption={vehicleName} showPoints={false} compactOff/>:<p className="tiny">Мультиметр можно взять в сумке.</p>}
   {view==='starting'&&<section className="card" data-testid="sandbox-starting"><h3>АКБ и пусковая цепь</h3><p>Подключение АКБ: {b.detached?'отсоединена':'подключена'}</p>
    {!b.detached?<button data-testid="sandbox-battery-detach" disabled={!safe} onClick={()=>battery({type:'detach'})}>Отсоединить АКБ</button>:<><div className="meter-probes"><span className="red">Зажим +: {b.red||'снят'}</span><span className="black">Зажим −: {b.black||'снят'}</span></div>
    <div className="control-grid"><button className={b.selected==='red'?'active-control':''} onClick={()=>battery({type:'select',lead:'red'})}>Красный зажим</button><button className={b.selected==='black'?'active-control':''} onClick={()=>battery({type:'select',lead:'black'})}>Чёрный зажим</button><button data-testid="sandbox-charger-plus" onClick={()=>battery({type:'connect',terminal:'plus'})}>Вывод +</button><button data-testid="sandbox-charger-minus" onClick={()=>battery({type:'connect',terminal:'minus'})}>Вывод −</button><button data-testid="sandbox-charger-cycle" onClick={()=>battery({type:'cycle'})}>Цикл зарядного устройства</button><button data-testid="sandbox-charger-remove-red" onClick={()=>battery({type:'remove',lead:'red'})}>Снять красный зажим</button><button data-testid="sandbox-charger-remove-black" onClick={()=>battery({type:'remove',lead:'black'})}>Снять чёрный зажим</button><button data-testid="sandbox-battery-reconnect" onClick={()=>battery({type:'reconnect'})}>Подсоединить АКБ</button></div></>}
    <h3>{text('text.sandbox.starterContactsTitle')}</h3>
    <p className="tiny">{text('text.sandbox.starterGroundNote')}</p>
    {STARTER_CONTACT_PATHS.map(contactRow)}
    <div data-testid="sandbox-solenoid" className="sandbox-solenoid">
     <svg className="sandbox-map scope-plot" viewBox="0 0 340 82" role="group" aria-label={text('text.sandbox.solenoid.title')}>
      <rect x="3" y="3" width="334" height="76" rx="7" fill="#20343b" stroke="#617a7a"/>
      <rect x="16" y="21" width="63" height="40" rx="4" fill="#476269"/><text x="47" y="45" textAnchor="middle">30</text>
      <rect x="261" y="21" width="63" height="40" rx="4" fill="#476269"/>{!(s.meterHeld&&(s.meter.mode==='V'||s.meter.mode==='ac'))&&<text x="292" y="45" textAnchor="middle">M</text>}
      {solenoid.stage==='mounted'?<Hit id="sandbox-solenoid-remove" label="Снять втягивающее реле" onClick={()=>solenoidAction({type:'remove'})}><rect x="80" y="12" width="180" height="58" rx="6" fill="transparent" pointerEvents="all"/><path d="M79 41H120M220 41H261" stroke="#b7875f" strokeWidth="7"/><rect x="120" y="29" width="100" height="27" rx="8" fill="#89948d" stroke="#bac3b6"/><rect x="125" y="29" width="18" height="27" rx="3" fill="#b5a47d"/><path d="M155 31V54M160 31V54M165 31V54M170 31V54M175 31V54M180 31V54" stroke="#5c6a65" strokeWidth="2"/><text x="170" y="21" textAnchor="middle">{text('text.sandbox.solenoid.title')}</text></Hit>:<><path d="M79 41H120M220 41H261" stroke="#b7875f" strokeWidth="7"/><rect x="120" y="29" width="100" height="27" rx="8" fill="none" stroke="#839b8c" strokeDasharray="4 3"/><text x="170" y="21" textAnchor="middle">Снято</text></>}
      {s.meterHeld&&(s.meter.mode==='V'||s.meter.mode==='ac')&&<LabTerminal id="starterMotor" label="M" x={SANDBOX.starting.motorPoint.x} y={SANDBOX.starting.motorPoint.y} state={heldMeter} dispatch={meter} hitRadius={17}/>}
     </svg>
     <p className="tiny">{text('text.sandbox.solenoid.note')}</p>
     {solenoid.stage==='removed'&&<><button data-testid="sandbox-solenoid-inspect" onClick={()=>solenoidAction({type:'inspect'})}>Проверить снятый узел</button><div className="control-grid"><button data-testid="sandbox-solenoid-original" aria-pressed={solenoid.candidate===solenoid.installed} className={solenoid.candidate===solenoid.installed?'active-control':''} onClick={()=>solenoidAction({type:'select',part:'original'})}>Снятый узел</button>{solenoid.installed==='original'&&<button data-testid="sandbox-solenoid-replacement" aria-pressed={solenoid.candidate==='replacement'} className={solenoid.candidate==='replacement'?'active-control':''} onClick={()=>solenoidAction({type:'select',part:'replacement'})}>Совместимый новый</button>}</div>{solenoid.candidate&&<button data-testid="sandbox-solenoid-install" className="primary" onClick={()=>solenoidAction({type:'install'})}>Установить выбранный</button>}</>}
    </div>
   </section>}
   {view==='ignition'&&<section className="card" data-testid="sandbox-ignition"><h3>{ke?'Электронное зажигание · распределитель':mono?'TSZ-H · бесконтактное зажигание':mpi?'Модуль зажигания · DIS':'Распределитель и катушка'}</h3><p>{mpi?'Проверяй искру в цилиндрах по отдельности.':s.command&&model.engine!=='noCrank'&&model.engine!=='blocked'?(model.spark?'Искра на виртуальном индикаторе присутствует.':'Виртуальный индикатор: искры нет.'):'Индикатор искры доступен при вращении двигателя.'}</p>
    {contactRow('ignition')}
    {mpiSpec&&<section className="task" data-testid="sandbox-mpi-module"><h3>Модуль {mpiSpec.module}</h3><p className="tiny">{mpiSpec.ecu} · две катушки и коммутатор.</p>
     <svg className="sandbox-map scope-plot" viewBox="0 0 340 138" role="group" aria-label="Модуль зажигания с двумя каналами">
      <rect x="5" y="5" width="330" height="128" rx="8" fill="#253b40" stroke="#617a7a"/>
      {mpiModule.stage==='mounted'?<Hit id="sandbox-mpi-module-remove" label="Снять модуль зажигания" onClick={()=>go({type:'mpiModule',action:{type:'remove'}})}>
       <rect x="34" y="18" width="272" height="89" rx="9" fill="#4c5b58" stroke="#b2bca7"/>
       {mpiSpec.ignitionPairs.map((pair,i)=>{const x=53+i*145;return <g key={i}><rect x={x} y="30" width="88" height="65" rx="5" fill="#283c40" stroke="#b7b5a0"/>{pair.map((c,j)=><g key={c}><circle cx={x+22+j*44} cy="52" r="13" fill="#aeb3a0" stroke="#d7c9a3"/><text x={x+22+j*44} y="56" textAnchor="middle" style={{fill:'#192c30'}}>{c}</text></g>)}<text x={x+44} y="87" textAnchor="middle">Пара {pair.join('/')}</text></g>;})}
       <rect x="144" y="109" width="52" height="14" rx="4" fill="#948874"/><text x="170" y="120" textAnchor="middle" style={{fontSize:10}}>Разъём</text>
      </Hit>:<><rect x="34" y="18" width="272" height="89" rx="9" fill="none" stroke="#b2bca7" strokeDasharray="5 4"/>{mpiModule.candidate?<Hit id="sandbox-mpi-module-install" label="Установить модуль" onClick={()=>go({type:'mpiModule',action:{type:'install'}})}><rect x="65" y="39" width="210" height="47" rx="6" fill="#536c62" stroke="#c5b994"/><text x="170" y="67" textAnchor="middle">Установить модуль</text></Hit>:<text x="170" y="67" textAnchor="middle">Модуль снят</text>}</>}
     </svg>
     <SupplyPartChoices prefix="sandbox-mpi-module" work={mpiModule} send={action=>go({type:'mpiModule',action})} inspect={false}/>
     <p className="tiny">Пары на рисунке — функциональная схема, не положение выводов. Высоковольтная проверка только виртуальная. <a href={mpiSpec.ignitionSource} target="_blank" rel="noreferrer">ИТЦ АВТО · зажигание</a></p>
    </section>}
    {rpmProfile&&<section className="task" data-testid="sandbox-rpm-path"><h3>{ke?'Сигнал TD':mpi?'ДПКВ':'Сигнал оборотов'}</h3><PulseWorkView work={sandboxRpmState(s)} profile={rpmProfile} active={model.canCrank} isolated={s.isolated} kind={ke?'ke':mpi?'ckp':'mono'} act={action=>go({type:'rpmPath',action})} trace={(point,full)=>pulsePathTrace(rpmProfile,sandboxRpmState(s),point,full,model.rpmSource,sandboxRpmFaulted(s))}/></section>}
    {classic&&<>
    {w.stage==='idle'&&!safe&&<p className="tiny">Чтобы снять детали распределителя, останови двигатель и отключи питание.</p>}
    {w.stage==='idle'&&safe&&<><button data-testid="sandbox-ignition-cap" disabled={!safe} onClick={()=>ignition({type:'cap'})}>{w.capOpen?'Установить крышку':'Снять крышку распределителя'}</button><div className="control-grid">{ignitionTargets.map(t=><button key={t} data-testid={'sandbox-ignition-remove-'+t} disabled={!safe||!w.capOpen&&t!=='coil'} onClick={()=>ignition({type:'remove',target:t})}>Снять: {IGNITION_COMPONENTS[t].label}</button>)}</div></>}
    {w.target&&<><b>{IGNITION_COMPONENTS[w.target].label}</b>{w.stage==='removed'?<><button onClick={()=>ignition({type:'inspect'})}>Осмотреть</button><IgnitionSpecimen work={w} state={heldMeter} dispatch={meter} action={ignition}/><div className="control-grid"><button data-testid="sandbox-ignition-original" onClick={()=>ignition({type:'fit',part:'original'})}>Прежняя деталь</button><button data-testid="sandbox-ignition-replacement" onClick={()=>ignition({type:'fit',part:'replacement'})}>Совместимая новая деталь</button></div></>:<button data-testid="sandbox-ignition-install" onClick={()=>ignition({type:'install'})}>Установить деталь</button>}</>}
    <ClassicTimingView work={sandboxTimingState(s)} displacement={sandboxTimingDisplacement(s)} observation={model.timingObservation} send={action=>go({type:'timing',action})}/>
    {w.capOpen&&safe&&w.stage==='idle'&&<section className="task" data-testid="sandbox-centrifugal"><h3>{text('text.sandbox.advance.title')}</h3>
     <svg className="sandbox-map scope-plot" viewBox="0 0 340 148" role="group" aria-label="Грузики и пружины центробежного регулятора">
      <rect x="4" y="4" width="332" height="140" rx="8" fill="#253b40" stroke="#617a7a"/>
      <circle cx="170" cy="61" r="49" fill="#354947" stroke="#768e84"/><circle cx="170" cy="61" r="12" fill="#cfab72" stroke="#eee0ad"/>
      {[-1,1].map(side=>{const x=170+side*(advanceSpread?42:26);return <g key={side}><path d={`M170 55 L${170+side*9} 47 L${170+side*14} 58 L${170+side*20} 47 L${x} 53`} fill="none" stroke="#c4cbbc" strokeWidth="2.5"/><ellipse cx={x} cy="70" rx="14" ry="22" fill="#87968c" stroke="#c8d0b6" transform={`rotate(${side*(advanceSpread?28:5)} ${x} 70)`}/><circle cx={170+side*20} cy="82" r="4" fill="#c7a875"/></g>})}
      {advanceUnit.stage==='mounted'?<Hit id="sandbox-advance-remove" label="Снять узел грузиков" onClick={()=>go({type:'centrifugal',action:{type:'remove'}})}><rect x="48" y="108" width="244" height="32" rx="5" fill="#536c62" stroke="#bba978"/><text x="170" y="129" textAnchor="middle">Снять узел</text></Hit>:<Hit id="sandbox-advance-inspect" label="Проверить ход грузиков снятого узла" onClick={()=>go({type:'centrifugal',action:{type:'inspect'}})}><rect x="48" y="108" width="244" height="32" rx="5" fill="#536c62" stroke="#bba978"/><text x="170" y="129" textAnchor="middle">Проверить ход грузиков</text></Hit>}
     </svg>
     {advanceUnit.stage==='removed'&&<><span className="tiny" data-testid="sandbox-advance-spread" data-moved={!s.advanceChecked?'untested':advanceSpread?'yes':'no'}>{!s.advanceChecked?'Снятый узел':advanceSpread?'Грузики разошлись':'Грузики не разошлись'}</span><div className="control-grid"><button data-testid="sandbox-advance-original" aria-pressed={advanceUnit.candidate===advanceUnit.installed} onClick={()=>go({type:'centrifugal',action:{type:'select',part:'original'}})}>Снятый узел</button>{advanceUnit.installed==='original'&&<button data-testid="sandbox-advance-replacement" aria-pressed={advanceUnit.candidate==='replacement'} onClick={()=>go({type:'centrifugal',action:{type:'select',part:'replacement'}})}>Совместимый новый</button>}</div>{advanceUnit.candidate&&<button data-testid="sandbox-advance-install" className="primary" onClick={()=>go({type:'centrifugal',action:{type:'install'}})}>Установить выбранный</button>}</>}
    </section>}
    </>}
    <h3>Цилиндры и вторичная цепь</h3>
    <p className="tiny">Коснись номера цилиндра для отдельной виртуальной проверки искры. Она не доказывает воспламенение смеси.</p>
    <svg className="sandbox-map scope-plot" viewBox="0 0 340 186" role="group" aria-label="Четыре цилиндра, провода и свечи">
     <rect x="3" y="3" width="334" height="180" rx="7" fill="#22363b" stroke="#617a7a"/>
     {CYLINDERS.map((cylinder,i)=>{const x=45+i*83;return <g key={cylinder}>
      <Hit id={'sandbox-spark-'+cylinder} label={'Проверить искру в цилиндре '+cylinder} onClick={()=>go({type:'observeSpark',cylinder})}><rect x={x-38} y="9" width="76" height="48" rx="6" fill="#394e50" stroke="#819692"/><circle cx={x} cy="29" r="12" fill="#5d7574" stroke="#adbaaa"/><text x={x} y="33" textAnchor="middle">{cylinder}</text><text x={x} y="51" textAnchor="middle">Искра</text></Hit>
      {SECONDARY_PARTS.map((part:SecondaryPart,n)=>{const y=62+n*58,removed=secondary.removed?.cylinder===cylinder&&secondary.removed.part===part;return <Hit key={part} id={'sandbox-secondary-'+part+'-'+cylinder} label={'Снять: '+secondaryLabel(part)+', цилиндр '+cylinder} onClick={()=>workSecondary({type:'remove',target:{cylinder,part}})}><rect x={x-38} y={y} width="76" height="52" rx="5" fill={removed?'#22363b':'#34484a'} stroke={removed?'#c3a56e':'#758e87'} strokeDasharray={removed?'4 3':undefined}/>{removed?<text x={x} y={y+25} textAnchor="middle">Снята</text>:part==='lead'?<path d={`M${x-20} ${y+24}Q${x} ${y+4} ${x+20} ${y+24}`} stroke="#b38f60" strokeWidth="7" fill="none" strokeLinecap="round"/>:<><rect x={x-7} y={y+7} width="14" height="24" rx="3" fill="#dfd9bb" stroke="#819492"/><rect x={x-12} y={y+23} width="24" height="9" fill="#85938a"/><path d={`M${x} ${y+32}v5h6`} stroke="#b5bca9" strokeWidth="3" fill="none"/></>}<text x={x} y={y+45} textAnchor="middle">{part==='lead'?'Провод':'Свеча'}</text></Hit>})}
     </g>})}
    </svg>
    <details><summary>Сравнить работу цилиндров (мотортестер)</summary><p className="tiny">Относительный вклад — следствие сгорания, не причина пропуска.</p><CylinderTargets prefix="sandbox-contribution-" label="Сравнить работу" onSelect={cylinder=>go({type:'observeCylinder',cylinder})}/></details>
    {secondary.removed&&<section className="task" data-testid="sandbox-secondary-work"><b>{secondaryLabel(secondary.removed.part)} · цилиндр {secondary.removed.cylinder}</b>
     <button data-testid="sandbox-secondary-inspect" onClick={()=>workSecondary({type:'inspect'})}>Осмотреть</button>
     {secondary.removed.part==='plug'?<><button data-testid="sandbox-plug-test" onClick={()=>workSecondary({type:'testPlug'})}>Проверить в закрытой виртуальной камере</button><p className="tiny">Отдельная модель разряда под условиями камеры; не проверка открытой искры на автомобиле.</p></>:<p className="tiny">Проверь снятый провод омметром: два конца показаны рядом с прибором. Значение относится только к этому макету.</p>}
     <div className="control-grid"><button data-testid="sandbox-secondary-original" aria-pressed={secondary.candidate==='original'} onClick={()=>workSecondary({type:'select',part:'original'})}>Прежняя деталь</button><button data-testid="sandbox-secondary-replacement" aria-pressed={secondary.candidate==='replacement'} onClick={()=>workSecondary({type:'select',part:'replacement'})}>Совместимая новая</button></div>
     {secondary.candidate&&<button className="primary" data-testid="sandbox-secondary-install" onClick={()=>workSecondary({type:'install'})}>Установить деталь</button>}
    </section>}
   </section>}
   {view==='fuel'&&ke&&<section className="card" data-testid="sandbox-ke-service"><h3>KE-Jetronic · непрерывный впрыск</h3><p className="tiny">Дозатор распределяет топливо по четырём механическим форсункам. ЭГРД корректирует смесь, а не подаёт импульсы форсункам.</p><KeWorkView embedded work={sandboxKeView(s,model.engine)} send={action=>go({type:'ke',action})} showEngine={false} busy={s.command} commands={<>{engineStatus}{keyCommands}
     <section className="task" data-testid="sandbox-ke-relay"><b>Реле бензонасоса</b>
      <svg className="sandbox-map scope-plot" viewBox="0 0 340 132" role="group" aria-label="Учебный макет реле бензонасоса и контрольные клеммы">
       <rect x="4" y="4" width="332" height="124" rx="8" fill="#20343b" stroke="#617a7a"/>
       <path d="M55 95V52H117M223 52H170V95M285 95V52H245" stroke="#9cb0a9" strokeWidth="3" fill="none"/>
       <Hit id="sandbox-ke-relay-part" label={keRelay.stage==='mounted'?'Снять реле':'Установить выбранное реле'} onClick={()=>relayAction({type:keRelay.stage==='mounted'?'remove':'install'})}>
        <rect x="115" y="16" width="110" height="59" rx="7" fill={keRelay.stage==='mounted'?'#586e66':'#273b40'} stroke="#c1c7ad" strokeDasharray={keRelay.stage==='removed'?'5 4':undefined}/>
        {keRelay.stage==='mounted'?<><path d="M126 61H214M135 61V69M157 61V69M183 61V69M205 61V69" stroke="#bac5ae" strokeWidth="3"/><text x="170" y="42" textAnchor="middle">Реле насоса</text><text x="170" y="55" textAnchor="middle" fontSize="9">Снять</text></>:<text x="170" y="48" textAnchor="middle">{keRelay.candidate?'Установить':'Гнездо пустое'}</text>}
       </Hit>
       {Object.entries(KE_PUMP_POINTS).map(([id,p],i)=><g key={id}>{s.meterHeld&&s.meter.mode==='V'?<LabTerminal id={id} label={['Вх','Вых','31'][i]} x={p.x} y={p.y} state={heldMeter} dispatch={meter} hitRadius={20}/>:<circle cx={p.x} cy={p.y} r="8" fill="#aab4a2" stroke="#344848"/>}<text x={p.x} y="119" textAnchor="middle">{['Питание','Выход','Масса'][i]}</text></g>)}
      </svg>
      <SupplyPartChoices prefix="sandbox-ke-relay" work={keRelay} send={relayAction} inspect={false}/>
      <small>Условные точки адаптера, не распиновка автомобиля.</small>
     </section></>} feedback={<div className="message" role="status" data-testid="sandbox-message">{s.message}</div>}/><details><summary>Схема узла</summary><KeReference/></details></section>}
   {view==='fuel'&&(mono||mpi)&&<section className="card" data-testid={mpi?'sandbox-mpi-service':'sandbox-mono-service'}><h3>{mpi?'Распределённый впрыск · рампа':'Mono-Jetronic · центральная форсунка'}</h3><button data-testid="sandbox-fuel" onClick={()=>go({type:'fuel'})}>{mpi?'Подача к рампе':'Подача к узлу впрыска'}</button>{mpiSpec&&<p className="tiny">{mpiSpec.ecu} · команды групп {mpiSpec.injectionPairs.map(pair=>pair.join('/')).join(' и ')}. Щелчок одной форсунки не доказывает отклик другой. <a href={mpiSpec.fuelSource} target="_blank" rel="noreferrer">ИТЦ АВТО · стратегия впрыска</a>.</p>}<InjectorRail work={sandboxInjectorState(s)} fault={sandboxInjectorKind(s)} choose={n=>go({type:'injector',action:{type:'disconnect',cylinder:n}})}/><InjectorToolWork work={sandboxInjectorState(s)} fault={sandboxInjectorKind(s)} faulted={sandboxInjectorFaulted(s)} failedCylinder={sandboxInjectorFailedCylinder(s)} active go={action=>go({type:'injector',action})}/><p className="tiny">Сухой виртуальный адаптер, без топлива и давления.</p></section>}
   {view==='fuel'&&carb&&<section className="card" data-testid="sandbox-fuel-service"><h3>{text('text.sandbox.pumpTitle')}</h3>
    <button data-testid="sandbox-fuel" onClick={()=>go({type:'fuel'})}>Подача к карбюратору</button>
    <svg className="sandbox-map scope-plot" viewBox="0 0 340 128" aria-label="Закрытый модельный узел бензонасоса">
     <rect x="10" y="8" width="320" height="110" rx="8" fill="#253b40" stroke="#577173"/><rect x="24" y="24" width="124" height="76" rx="7" fill="#385255" stroke="#819692"/><text x="86" y="111" textAnchor="middle">Посадочное место</text>
     {p.stage==='mounted'?<Hit id="sandbox-pump-remove" label="Снять модельный насос" onClick={()=>pump({type:'remove'})}><rect x="47" y="31" width="80" height="52" rx="12" fill="#81948d" stroke="#aebbb4" strokeWidth="2"/><circle cx="87" cy="57" r="17" fill="#53665f" stroke="#c2c9b7"/><text x="87" y="61" textAnchor="middle" fill="#e8ecdf">Насос</text></Hit>:<><rect x="47" y="31" width="80" height="52" rx="12" fill="none" stroke="#839d93" strokeDasharray="5 4"/><text x="87" y="61" textAnchor="middle">Снят</text>{p.candidate&&<Hit id="sandbox-pump-install" label="Установить выбранный модельный насос" onClick={()=>pump({type:'install'})}><rect x="190" y="31" width="116" height="55" rx="9" fill="#526e64" stroke="#b1c5b8"/><text x="248" y="54" textAnchor="middle">Установить</text><text x="248" y="71" textAnchor="middle">узел</text></Hit>}</>}
    </svg>
    <SupplyPartChoices prefix="sandbox-pump" work={p} send={pump}/>
    <h3>{text('text.sandbox.filter.title')}</h3>
    <svg className="sandbox-map scope-plot" viewBox="0 0 340 112" role="group" aria-label="Сетка между входом карбюратора и игольчатым узлом">
     <rect x="7" y="5" width="326" height="102" rx="8" fill="#253b40" stroke="#577173"/>
     <text x="20" y="23">От насоса</text><text x="320" y="23" textAnchor="end">К игле</text>
     <path d="M25 52H123M217 52H315" stroke="#7c9796" strokeWidth="8" strokeLinecap="round"/>
     {filter.stage==='mounted'?<Hit id="sandbox-carb-filter-remove" label="Снять сетку с входа карбюратора" onClick={()=>carbFilter({type:'remove'})}><rect x="123" y="33" width="94" height="38" rx="6" fill="#788982" stroke="#bdc6b4"/><path d="M137 38V66M146 38V66M155 38V66M164 38V66M173 38V66M182 38V66M191 38V66M200 38V66" stroke="#d1c6a3" strokeWidth="2"/><text x="170" y="87" textAnchor="middle">Снять сетку</text></Hit>:<>
      <rect x="123" y="33" width="94" height="38" rx="6" fill="none" stroke="#95a49a" strokeDasharray="5 4"/>
      <g data-testid="sandbox-carb-filter-specimen" aria-label="Снятая сетка"><rect x="28" y="72" width="96" height="25" rx="5" fill="#b7ab7f" stroke="#d9d5af"/>{Array.from({length:9},(_,i)=><path key={i} d={'M'+(36+i*10)+' 75V94'} stroke="#566d66" strokeWidth="1.6"/>)}<path d="M33 81H118M33 88H118" stroke="#566d66" strokeWidth="1.4"/>{carbFilterDirty(s)&&<path d="M39 78l13 3 3 9 22 2 7-10 19 4 8 7H43Z" fill="#7d5b40" opacity=".88"/>}</g>
      {filter.candidate&&<Hit id="sandbox-carb-filter-install" label="Установить выбранную сетку" onClick={()=>carbFilter({type:'install'})}><rect x="200" y="72" width="121" height="28" rx="6" fill="#526e64" stroke="#b1c5b8"/><text x="260" y="90" textAnchor="middle">Установить</text></Hit>}
     </>}
    </svg>
    <SupplyPartChoices prefix="sandbox-carb-filter" work={filter} send={carbFilter}/>
    <h3>{text('text.sandbox.carb.title')}</h3>
    <svg className="sandbox-map scope-plot" viewBox="0 0 340 182" role="group" aria-label="Разрез карбюратора: вход, игольчатый узел и поплавковая камера">
     <rect x="7" y="5" width="326" height="171" rx="8" fill="#253b40" stroke="#577173"/>
     <path d="M25 45H111V57" fill="none" stroke="#7c9796" strokeWidth="8" strokeLinecap="round"/>
     <text x="25" y="23">Вход от насоса</text>
     <rect x="69" y="67" width="194" height="90" rx="7" fill="#1a2e35" stroke="#8c9a91" strokeWidth="3"/>
     <Hit id="sandbox-chamber-observe" label="Осмотреть уровень поплавковой камеры" onClick={()=>go({type:'chamberLevel'})}>
      <rect x="73" y="71" width="186" height="82" fill="#233c43" stroke="none"/>
      {(model.chamberLevel==='normal'||model.chamberLevel==='low')&&<rect x="73" y={model.chamberLevel==='normal'?113:129} width="186" height={model.chamberLevel==='normal'?40:24} fill="#bc984f"/>}
      <path d="M74 113H258" stroke="#e1dfca" strokeWidth="1.5" strokeDasharray="5 4"/>
      <text x="268" y="117" style={{fontSize:9,fill:'#e1dfca'}}>отметка</text>
     </Hit>
     {needle.stage==='mounted'&&<g pointerEvents="none" aria-hidden="true">
       <circle cx="112" cy="74" r="4" fill="#bcc6ba"/><path d={'M112 74 L181 '+floatY} fill="none" stroke="#b8bda8" strokeWidth="4"/>
       <rect data-testid="sandbox-carb-float" data-height={floatY} x="176" y={floatY-8} width="57" height="16" rx="7" fill={model.chamberLevel===null?'#84918a':'#d6b875'} stroke="#e3d5a9"/>
     </g>}
     {needle.stage==='mounted'?<Hit id="sandbox-carb-needle-remove" label="Снять игольчатый узел" onClick={()=>carbNeedle({type:'remove'})}>
      <rect x="87" y="27" width="135" height="39" rx="5" fill="transparent" stroke="none" pointerEvents="all"/>
      <path d="M111 48L103 63H119Z" fill="#c8c4aa" stroke="#879a91" strokeWidth="2"/>
      <text x="172" y="53" textAnchor="middle">Игольчатый узел</text>
     </Hit>:<><rect x="89" y="30" width="110" height="35" rx="6" fill="none" stroke="#819692" strokeDasharray="5 4"/><text x="144" y="51" textAnchor="middle">Узел снят</text>{needle.candidate&&<Hit id="sandbox-carb-needle-install" label="Установить выбранный игольчатый узел" onClick={()=>carbNeedle({type:'install'})}><rect x="209" y="23" width="113" height="41" rx="7" fill="#526e64" stroke="#b1c5b8"/><text x="265" y="41" textAnchor="middle">Установить</text><text x="265" y="55" textAnchor="middle">узел</text></Hit>}</>}
     <text x="166" y="171" textAnchor="middle" style={{fontSize:11,fill:'#edf3ec'}} data-testid="sandbox-chamber-level" data-level={model.chamberLevel??'unknown'}>{model.chamberLevel==='normal'?'Уровень нормальный':model.chamberLevel==='low'?'Уровень ниже отметки':model.chamberLevel==='empty'?'Камера пуста':'Уровень не оценён'}</text>
    </svg>
    <div className="tiny" data-testid="sandbox-replenishment" data-flow={model.canCrank?model.replenished:'unknown'} data-demand={model.canCrank?model.demand:'unknown'}>{model.canCrank?'Пополнение / запрос: '+model.replenished+' / '+model.demand+' усл. ед.':'Пополнение / запрос: —'}</div>
    <SupplyPartChoices prefix="sandbox-carb-needle" work={needle} send={carbNeedle}/>
    <p className="tiny">{text('text.sandbox.carb.note')}</p>
    <h3>{text('text.sandbox.metering.title')}</h3>
    <svg className="sandbox-map scope-plot" viewBox="0 0 340 157" role="group" aria-label="Условный дозирующий канал и относительное количество топлива">
     <rect x="7" y="5" width="326" height="146" rx="8" fill="#253b40" stroke="#577173"/>
     <path d="M27 52H310" stroke="#78938a" strokeWidth="7" strokeLinecap="round"/>
     <text x="27" y="27">Камера</text><text x="310" y="27" textAnchor="end">Впуск</text>
     {metering.stage==='mounted'?<Hit id="sandbox-carb-meter-remove" label="Снять дозирующий узел модели" onClick={()=>carbMetering({type:'remove'})}><rect x="106" y="33" width="128" height="39" rx="6" fill="#526e64" stroke="#b1c5b8"/><path d="M121 52H137L145 44L153 60L161 52H172" stroke="#d7ccb0" strokeWidth="3" fill="none"/><text x="202" y="56" textAnchor="middle">Узел</text></Hit>:<><rect x="106" y="33" width="128" height="39" rx="6" fill="#233c43" stroke="#819692" strokeDasharray="5 4"/>{metering.candidate?<Hit id="sandbox-carb-meter-install" label="Установить выбранный дозирующий узел" onClick={()=>carbMetering({type:'install'})}><rect x="106" y="33" width="128" height="39" rx="6" fill="#526e64" stroke="#b1c5b8"/><text x="170" y="56" textAnchor="middle">Установить узел</text></Hit>:<text x="170" y="56" textAnchor="middle">Снят</text>}</>}
     <Hit id="sandbox-metering-observe" label="Наблюдать относительную дозу топлива" onClick={()=>go({type:'metering'})}>
      <rect x="22" y="83" width="296" height="58" rx="6" fill="#1b3138" stroke="#637e7a"/>
      <text x="32" y="99">Доза / потребность · модель</text>
      <rect x="32" y="107" width="276" height="15" rx="4" fill="#354b50" stroke="#718b87"/>
      {relativeDose!==null&&relativeDose>0&&<rect x="32" y="107" width={276*relativeDose/100} height="15" rx="4" fill="#d5b66c"/>}
      <text x="170" y="136" textAnchor="middle" style={{fontSize:11,fill:'#edf3ec'}} data-testid="sandbox-metering-value" data-dose={relativeDose??'unknown'}>{relativeDose===null?'—':relativeDose+'% от потребности'}</text>
     </Hit>
    </svg>
    <SupplyPartChoices prefix="sandbox-carb-meter" work={metering} send={carbMetering}/>
    <p className="tiny">{text('text.sandbox.metering.note')} {text('text.sandbox.pumpGuard')}</p>
   </section>}
   {view==='air'&&<section className="card" data-testid="sandbox-air-service"><h3>{text('text.sandbox.air.title')}</h3><svg className="sandbox-map scope-plot" viewBox="0 0 340 100" role="group" aria-label="Поток воздуха к двигателю">
     <rect x="5" y="5" width="330" height="90" rx="8" fill="#253b40" stroke="#617a7a"/>
     <Hit id="sandbox-air" label="Наблюдать поток воздуха" onClick={()=>go({type:'air'})}><rect x="16" y="12" width="308" height="75" rx="6" fill="#1b3138" stroke="#637e7a"/>
      <text x="27" y="30">Поток / запрос · модель</text><rect x="27" y="42" width="286" height="20" rx="4" fill="#354b50" stroke="#718b87"/>{model.canCrank&&<rect x="27" y="42" width={286*model.airDelivered/model.airDemand} height="20" rx="4" fill="#9dbbb4"/>}
      <text x="170" y="78" textAnchor="middle" data-testid="sandbox-air-flow" data-flow={model.canCrank?model.airDelivered:'unknown'} data-demand={model.canCrank?model.airDemand:'unknown'}>{model.canCrank?model.airDelivered+' / '+model.airDemand+' усл. ед.':'—'}</text>
     </Hit>
    </svg><CylinderTargets prefix="sandbox-air-cylinder-" label="Проверить наполнение воздухом" onSelect={cylinder=>go({type:'observeAir',cylinder})}/><p className="tiny">Относительное наполнение в модели, не измерение реального расхода воздуха. {text('text.sandbox.intake.note')}</p>
    <h3>{text('text.sandbox.airPressure.title')}</h3>
    <svg className="sandbox-map scope-plot" viewBox="0 0 340 166" role="group" aria-label="Две точки виртуального измерительного стенда">
     <rect x="5" y="5" width="330" height="156" rx="8" fill="#253b40" stroke="#617a7a"/>
     <path d="M24 44H133M207 44H316" stroke="#8ea49d" strokeWidth="6" strokeLinecap="round"/><rect x="133" y="26" width="74" height="36" rx="5" fill="#526e64" stroke="#b7c6b7"/><text x="170" y="48" textAnchor="middle">Мотор</text>
     {(['filter','exhaust'] as const).map((point,i)=>{const x=i===0?80:260,selected=s.pressurePoint===point;return <Hit key={point} id={'sandbox-pressure-'+point} label={text(point==='filter'?'text.sandbox.airPressure.filter':'text.sandbox.airPressure.exhaust')} onClick={()=>go({type:'airPressure',point})}><rect x={x-65} y="17" width="130" height="65" rx="6" fill="transparent" pointerEvents="all" stroke={selected?'#e6be77':'#647c78'}/><circle cx={x} cy="44" r="12" fill={selected?'#d8b665':'#718e88'} stroke="#d3d9b9" strokeWidth="2"/><text x={x} y="75" textAnchor="middle" style={{fontSize:10}}>{point==='filter'?'На фильтре':'Перед глушителем'}</text></Hit>})}
     <rect x="43" y="93" width="254" height="59" rx="6" fill="#192f37" stroke="#718e88"/>
     <text x="170" y="117" textAnchor="middle" data-testid="sandbox-air-pressure" data-point={s.pressurePoint??'none'} data-value={pressureReading??'unknown'} style={{fontSize:16,fontWeight:700}}>{pressureReading===null?'—':pressureReading.toFixed(1)+' усл. ед.'}</text>
     <text x="170" y="139" textAnchor="middle" style={{fontSize:10}}>{pressureBaseline===null?'Выбери точку стенда':'Эталон при этом потоке: '+pressureBaseline.toFixed(1)}</text>
    </svg>
    <p className="tiny">{text('text.sandbox.airPressure.note')}</p>
    {s.tracerHeld?<TracerStation session={{state:tracer,safe:sandboxTracerSafe(s),send:action=>go({type:'tracer',action}),record:()=>go({type:'recordTracer'})}} plumeAt={zone=>sandboxLeakAt(s,zone)}/>:<p className="tiny">Для проверки герметичности можно взять дымогенератор в сумке.</p>}
    {!tracerConnected(tracer)&&<><h3>{text('text.sandbox.airFilter.title')}</h3>
     <svg className="sandbox-map scope-plot" viewBox="0 0 340 152" role="group" aria-label="Круглый воздушный фильтр и корпус">
      <rect x="5" y="5" width="330" height="142" rx="8" fill="#253b40" stroke="#617a7a"/>
      <path d="M30 52H102" stroke="#839793" strokeWidth="12" strokeLinecap="round"/><text x="25" y="28">Вход воздуха</text>
      <ellipse cx="170" cy="67" rx="67" ry="47" fill="#394f50" stroke="#94a9a2" strokeWidth="2"/>
      {airFilter.stage==='mounted'?<Hit id="sandbox-air-filter-remove" label="Снять фильтрующий элемент" onClick={()=>airFilterAction({type:'remove'})}><ellipse cx="170" cy="64" rx="58" ry="39" fill="#687a74" stroke="#b0c0b1"/><ellipse cx="170" cy="64" rx="22" ry="17" fill="#405654" stroke="#9aafa5"/><circle cx="170" cy="62" r="4" fill="#e2c78b"/><rect x="96" y="111" width="148" height="29" rx="5" fill="#526e64" stroke="#b1c5b8"/><text x="170" y="130" textAnchor="middle">Снять элемент</text></Hit>:<>
       <ellipse cx="170" cy="65" rx="43" ry="29" fill="#1b3138" stroke="#91a5a0" strokeDasharray="5 4"/>
       <g data-testid="sandbox-air-filter-specimen" aria-label="Снятый складчатый элемент"><ellipse cx="73" cy="111" rx="51" ry="24" fill="#b6a06b" stroke="#ded0a3" strokeWidth="2"/><ellipse cx="73" cy="111" rx="30" ry="13" fill="#253b40" stroke="#d9c78c"/>{Array.from({length:20},(_,i)=>{const a=i*Math.PI/10;return <path key={i} d={`M${73+31*Math.cos(a)} ${111+13*Math.sin(a)} L${73+49*Math.cos(a)} ${111+22*Math.sin(a)}`} stroke={airFilterDirty(s)&&i%3!==1?'#694c35':'#e0c98c'} strokeWidth={airFilterDirty(s)?4:2}/>})}</g>
       {airFilter.candidate&&<Hit id="sandbox-air-filter-install" label="Установить выбранный фильтр" onClick={()=>airFilterAction({type:'install'})}><rect x="201" y="109" width="122" height="31" rx="5" fill="#526e64" stroke="#b1c5b8"/><text x="262" y="129" textAnchor="middle">Установить</text></Hit>}
      </>}
     </svg>
     <SupplyPartChoices prefix="sandbox-air-filter" work={airFilter} send={airFilterAction}/>
     <p className="tiny">{text('text.sandbox.airFilter.note')}</p>
     <h3>{text('text.sandbox.intake.title')}</h3>
     <svg className="sandbox-map scope-plot" viewBox="0 0 340 126" role="group" aria-label="Соединения впускного тракта">
      <rect x="4" y="4" width="332" height="118" rx="7" fill="#253b40" stroke="#617a7a"/><path d="M48 49H164V85H283" fill="none" stroke="#728c80" strokeWidth="14" strokeLinejoin="round"/>
      {INTAKE_ZONES.map((zone,i)=>{const x=59+i*112,y=i===2?76:40,removed=intake.removed===zone;return <Hit key={zone} id={'sandbox-intake-'+(['filter','joint','vacuum'][i])} label={'Разъединить: '+zone} onClick={()=>intakeAction({type:'remove',zone})}><rect x={x-49} y={y-24} width="98" height="48" rx="5" fill={removed?'#22363b':'#53665f'} stroke={removed?'#d7b36d':'#8aab9c'} strokeDasharray={removed?'5 3':undefined}/>{!removed&&<path d={`M${x-30} ${y}H${x+30}`} stroke="#bba57e" strokeWidth="7" strokeLinecap="round"/>}<text x={x} y={y-7} textAnchor="middle">{removed?'Снято':i===0?'Стык корпуса':i===1?'Стык впуска':'Вакуум'}</text></Hit>})}
     </svg>
     {intake.removed&&<section className="task" data-testid="sandbox-intake-work"><b>{intake.removed}</b><button data-testid="sandbox-intake-inspect" onClick={()=>intakeAction({type:'inspect'})}>Осмотреть уплотнение</button><div className="control-grid"><button data-testid="sandbox-intake-original" onClick={()=>intakeAction({type:'reinstall'})}>Установить прежнее</button><button data-testid="sandbox-intake-replacement" onClick={()=>intakeAction({type:'replace'})}>Установить совместимое новое</button></div></section>}
     <h3>{text('text.sandbox.exhaust.title')}</h3>
     <svg className="sandbox-map scope-plot" viewBox="0 0 340 144" role="group" aria-label="Выпуск под днищем: основной глушитель и соединения">
      <rect x="5" y="5" width="330" height="134" rx="8" fill="#253b40" stroke="#617a7a"/>
      <text x="22" y="23">От резонатора</text><text x="320" y="23" textAnchor="end">Выход</text>
      <path d="M23 48H104M240 48H315" stroke="#a2a99a" strokeWidth="11" strokeLinecap="round"/>
      {exhaust.stage==='mounted'?<Hit id="sandbox-exhaust-remove" label="Снять основной глушитель" onClick={()=>exhaustAction({type:'remove'})}><rect x="95" y="24" width="153" height="105" rx="7" fill="transparent" pointerEvents="all"/><rect x="104" y="28" width="136" height="42" rx="13" fill="#7b8880" stroke="#b7c3ad" strokeWidth="2"/><rect x="116" y="34" width="112" height="30" rx="10" fill="#566a65" stroke="#a9b5a3"/><rect x="100" y="88" width="144" height="36" rx="6" fill="#526e64" stroke="#b1c5b8"/><text x="172" y="110" textAnchor="middle">Снять узел</text></Hit>:<>
       <rect x="104" y="28" width="136" height="42" rx="13" fill="none" stroke="#9ca9a0" strokeDasharray="6 4"/>
       <g data-testid="sandbox-exhaust-specimen" aria-label="Снятый образец, условный разрез"><rect x="28" y="88" width="156" height="40" rx="10" fill="#606f69" stroke="#abb8ae"/><path d="M39 108H173" stroke="#d0d4b9" strokeWidth="9" fill="none"/><path d="M70 93V102M70 114V123M120 93V102M120 114V123" stroke="#9ca89e" strokeWidth="5"/>{exhaustObstructed(s)&&<path d="M114 93L139 120" stroke="#a67b49" strokeWidth="10" strokeLinecap="round"/>}</g>
       {exhaust.candidate&&<Hit id="sandbox-exhaust-install" label="Установить выбранный глушитель" onClick={()=>exhaustAction({type:'install'})}><rect x="201" y="88" width="122" height="36" rx="6" fill="#526e64" stroke="#b1c5b8"/><text x="262" y="110" textAnchor="middle">Установить</text></Hit>}
      </>}
     </svg>
     <SupplyPartChoices prefix="sandbox-exhaust" work={exhaust} send={exhaustAction}/>
     <p className="tiny">{text('text.sandbox.exhaust.note')}</p>
    </>}
   </section>}
   {view==='mechanical'&&<section className="card" data-testid="sandbox-mechanical"><h3>Компрессия</h3><button data-testid="sandbox-compression" onClick={()=>go({type:'compression'})}>Сравнить цилиндры</button><p className="tiny">{text('text.sandbox.compression.compareNote')}</p><CylinderTargets prefix="sandbox-compression-cylinder-" label="Измерить давление сжатия" onSelect={cylinder=>go({type:'observeCompression',cylinder})}/><p className="tiny">{text('text.sandbox.compression.referenceNote')}</p>
    {classic&&<><h3>{text('text.sandbox.valve.title')}</h3>
    <button data-testid="sandbox-valve-cover" onClick={()=>valveAction({type:'cover'})}>{valve.coverOpen?'Установить крышку':'Снять крышку клапанного механизма'}</button>
    {valve.coverOpen&&<><CylinderTargets prefix="sandbox-valve-cylinder-" label="Выбрать зону клапана" onSelect={cylinder=>valveAction({type:'select',cylinder})}/>
     {valve.selected!==null&&<section className="task" data-testid="sandbox-valve-work"><b>Цилиндр {valve.selected}</b>
      <svg className="sandbox-map scope-plot" viewBox="0 0 340 124" role="group" aria-label="Увеличенный модельный клапанный механизм"><rect x="4" y="4" width="332" height="116" rx="7" fill="#20343b" stroke="#617a7a"/><path d="M34 28H180L220 42" stroke="#8e9e93" strokeWidth="14" strokeLinecap="round"/><path d="M222 68V102H257" stroke="#b5bca9" strokeWidth="10" fill="none"/><rect x="195" y="18" width="52" height="18" rx="4" fill="#a99a78"/><path d="M220 36V53" stroke="#c0b397" strokeWidth="8"/>
       <Hit id="sandbox-valve-insert" label={valve.inserted?'Вынуть щуп':'Ввести выбранный щуп в зазор'} onClick={()=>valveAction({type:valve.inserted?'withdraw':'insert'})}><rect x="92" y="45" width="171" height="40" rx="5" fill="transparent" pointerEvents="all"/>{valve.inserted?<path d="M105 59H221" stroke="#dfc177" strokeWidth="6"/>:<path d="M105 65H197" stroke="#657b79" strokeWidth="3" strokeDasharray="5 4"/>}<text x="143" y="88" textAnchor="middle">{valve.inserted?'Вынуть щуп':'Зазор'}</text></Hit>
       <text x="220" y="114" textAnchor="middle">Клапан</text></svg>
      {s.feelerHeld?<div className="lab-mode-grid">{VALVE.gauges.map(width=><button key={width} data-testid={'sandbox-valve-gauge-'+width} aria-pressed={valve.gauge===width} onClick={()=>valveAction({type:'gauge',width})}>Щуп {width}</button>)}</div>:<p>Возьми набор щупов в сумке.</p>}
      <p className="tiny">Паспорт модели: щуп {VALVE.nominalGap} проходит с лёгким сопротивлением.</p><div className="control-grid"><button data-testid="sandbox-valve-minus" onClick={()=>valveAction({type:'adjust',direction:-1})}>Уменьшить зазор</button><button data-testid="sandbox-valve-plus" onClick={()=>valveAction({type:'adjust',direction:1})}>Увеличить зазор</button></div>
      <p className="tiny">{text('text.sandbox.valve.modelNote')}</p>
     </section>}
    </>}
   </>}</section>}
   {view==='oil'&&<section ref={oilRef} className="card" data-testid="sandbox-oil-service"><div className="control-grid"><h3>{text('text.sandbox.oil.title')}</h3><button className="secondary" onClick={()=>{select('overview');mapRef.current?.scrollIntoView({block:'start'});}}>Другие узлы</button></div>
    {s.message&&<div className="message" role="status" data-testid="sandbox-message">{s.message}</div>}
    {pressureSpec&&model.oilPressure&&<div className="task" data-testid="sandbox-oil-pressure"><b>{gaugeSpec?"Указатель давления масла":"Сигнализация давления масла"}</b>
     <svg className="sandbox-map scope-plot" viewBox="0 0 340 154" role="group" aria-label={gaugeSpec?"Датчик B5 у масляного фильтра":"Два датчика давления масла"}>
      <rect x="5" y="5" width="330" height="144" rx="7" fill="#253b40" stroke="#617a7a"/>
      <path d="M24 78H316" stroke="#b79966" strokeWidth="12"/><text x="170" y="145" textAnchor="middle">Масляная магистраль</text>
      {pressureParts(pressureSpec).map((part,i)=>{const x=gaugeSpec?107:25+i*165,selected=pressure.selected===part,removed=pressure.removed===part;return <Hit key={part} id={'sandbox-oil-pressure-'+part} label={pressureLabel(pressureSpec,part)} onClick={()=>oilAction({type:'pressureSelect',part})}><rect x={x} y="15" width="125" height="87" rx="6" fill={selected?"#536c62":"#34474a"} stroke={selected?"#e1ba77":"#82958e"}/><path d={removed?`M${x+62} 58v-23`:`M${x+62} 80V44`} stroke="#c2b591" strokeWidth="17"/><rect x={x+44} y={removed?20:34} width="36" height="22" rx="5" fill={part==='F22'?"#946c4c":"#d4d5c5"} stroke="#a9b2a4"/><text x={x+62} y="95" textAnchor="middle">{part}{removed?" снят":""}</text></Hit>})}
      <text x="170" y="120" textAnchor="middle">{gaugeSpec?"Датчик у масляного фильтра":"Два контакта · разные пороги"}</text>
     </svg>
     <button data-testid="sandbox-oil-pressure-observe" onClick={()=>oilAction({type:'pressureObserve'})}>Контрольный манометр стенда</button>
     {pressure.observed&&<div className="task"><b data-testid="sandbox-oil-pressure-reading">{model.oilPressure.kind==='gauge'?model.oilPressure.referenceBar.toFixed(1)+' бар (модель)':model.oilPressure.pressure+' дел.'}</b><p className="tiny">{gaugeSpec?"Независимая модельная величина, не заводской допуск.":"Независимое давление; условная шкала, не бары."}</p></div>}
     {pressure.selected&&<div><p><b>{pressureLabel(pressureSpec,pressure.selected)}</b></p>
       {pressure.removed?<><svg className="sandbox-map scope-plot" viewBox="0 0 340 104" role="group" aria-label="Сухой изолированный датчик давления"><rect x="5" y="5" width="330" height="94" rx="7" fill="#263a40" stroke="#617a7a"/><rect x="124" y="23" width="92" height="52" rx="7" fill={pressure.bench?"#8f7650":"#596e67"} stroke="#c3c6ad"/><path d="M47 49H124M216 49H293" stroke="#afbaa4" strokeWidth="5"/><text x="170" y="45" textAnchor="middle">{pressure.removed}</text><text x="170" y="65" textAnchor="middle">{gaugeSpec?(pressure.bench?"3 бар (макет)":"0 бар (макет)"):(pressure.bench?"Давление":"Без давления")}</text>{s.meterHeld&&s.meter.mode==='ohm'&&pressureTestPoints.map((id,i)=><LabTerminal key={id} id={id} label={i?"Корпус":"Контакт"} x={i?293:47} y={49} state={heldMeter} dispatch={meter} hitRadius={20}/>)}</svg><button data-testid="sandbox-oil-pressure-bench" onClick={()=>oilAction({type:'pressureBench'})}>{pressure.bench?"Сбросить давление макета":"Подать условное давление"}</button><div className="control-grid"><button data-testid="sandbox-oil-pressure-refit" onClick={()=>oilAction({type:'pressureRefit'})}>Установить прежний</button><button data-testid="sandbox-oil-pressure-replace" onClick={()=>oilAction({type:'pressureReplace'})}>Установить новый</button></div></>:<button data-testid="sandbox-oil-pressure-remove" onClick={()=>oilAction({type:'pressureRemove'})}>Снять датчик</button>}
     </div>}
     <details><summary>Схема и принцип</summary>{gaugeSpec?<p>B5 меняет сопротивление при изменении давления. Разрыв сигнальной цепи в представленной схеме может привести к верхнему пределу указателя. Манометр отдельно. Давление модели условно, не режимы OEM.</p>:<p>F22 замкнут без давления, размыкается при росте. F1 наоборот; его контролируют на повышенных оборотах. Шкалы и пороги условные, не реальные нормы.</p>}<a href={pressureSpec.source} target="_blank" rel="noreferrer">{gaugeSpec?"Mercedes-Benz · M102, 18-005":"Руководство VW · датчики"}</a> · <a href={pressureSpec.clusterSource} target="_blank" rel="noreferrer">Комбинация приборов</a><p className="tiny">При подозрении на нехватку давления на реальной машине безопасно останови двигатель. Проверки здесь только на виртуальной модели и сухом макете.</p></details>
    </div>}
    <svg className="sandbox-map scope-plot" viewBox="0 0 340 94" role="group" aria-label="Масляный щуп и горловина">
     <rect x="3" y="3" width="334" height="88" rx="7" fill="#23363b" stroke="#617a7a"/>
     <Hit id="sandbox-oil-dip" label={oil.dipOut?'Вернуть масляный щуп':'Вынуть масляный щуп'} onClick={()=>oilAction({type:'dip'})}><rect x="10" y="12" width="100" height="75" rx="6" fill="#344b4d" stroke="#8ca49a"/><circle cx="60" cy="33" r="12" stroke="#e4ba68" strokeWidth="5" fill="none"/><path d={oil.dipOut?'M60 45L83 61':'M60 45V63'} stroke="#c9b47e" strokeWidth="4"/><text x="60" y="77" textAnchor="middle">{oil.dipOut?'Вернуть щуп':'Щуп'}</text></Hit>
     <Hit id="sandbox-oil-cap" label={oil.capOpen?'Закрыть маслозаливную горловину':'Открыть маслозаливную горловину'} onClick={()=>oilAction({type:'cap'})}><rect x="118" y="12" width="100" height="75" rx="6" fill="#344b4d" stroke="#8ca49a"/><circle cx="168" cy="39" r="16" fill={oil.capOpen?'#172429':'#c1a06a'} stroke="#b1a98e" strokeWidth="3"/>{!oil.capOpen&&<path d="M156 35H180M156 43H180" stroke="#635947" strokeWidth="3"/>}<text x="168" y="77" textAnchor="middle">{oil.capOpen?'Закрыть':'Горловина'}</text></Hit>
     {oil.capOpen&&<Hit id="sandbox-oil-topup" label="Долить моторное масло" onClick={()=>oilAction({type:'topUp'})}><rect x="226" y="12" width="103" height="75" rx="6" fill="#536c62" stroke="#b5c4a4"/><path d="M243 32H285V60H243ZM254 24H272V32M285 39H310V46H285" fill="#c6a064" stroke="#c6a064" strokeWidth="3"/><text x="278" y="77" textAnchor="middle">Долить</text></Hit>}

    </svg>
    {oil.dipOut&&<svg ref={dipRef} className="sandbox-map scope-plot" viewBox="0 0 340 82" role="group" aria-label="Масляный след на щупе"><rect x="5" y="6" width="330" height="70" rx="6" fill="#253b40" stroke="#617a7a"/>
     <path d="M30 40H305" stroke="#d6c5a3" strokeWidth="12" strokeLinecap="round"/><path d={`M30 40H${30+275*oil.level/OIL.maximum}`} stroke="#a57439" strokeWidth="9" strokeLinecap="round"/>
     <path d={`M${30+275*OIL.minimum/OIL.maximum} 27V52M305 27V52`} stroke="#1d292b" strokeWidth="3"/><text x={30+275*OIL.minimum/OIL.maximum} y="21" textAnchor="middle">MIN</text><text x="302" y="21" textAnchor="middle">MAX</text><text data-testid="sandbox-oil-level" x="170" y="68" textAnchor="middle">{oil.level}% шкалы модели</text></svg>}

    <svg className="sandbox-map scope-plot" viewBox="0 0 340 182" role="group" aria-label="Наружные стыки двигателя, клапанный узел и выхлоп">
     <rect x="3" y="3" width="334" height="176" rx="7" fill="#23363b" stroke="#617a7a"/>
     <path d="M22 15H242V113L222 147H42L22 113Z" fill="#465e60" stroke="#8a9d93" strokeWidth="2"/>
     {(['cover','valveSeal','sump'] as const).map((zone,i)=>{const y=16+i*45,selected=oil.observed===zone,wet=selected&&oil.wet.includes(zone),removed=oil.removed===zone;return <Hit key={zone} id={'sandbox-oil-'+zone} label={'Осмотреть: '+oilLabel(zone)} onClick={()=>oilAction({type:'inspect',zone})}><rect x="29" y={y} width="206" height="38" rx="5" fill={selected?'#536c62':'#304748'} stroke={selected?'#e1ba77':'#9aaca1'}/><path d={`M39 ${y+9}H225`} stroke={removed?'#81938c':'#c0a779'} strokeWidth="4" strokeDasharray={removed?'5 4':undefined}/><text x="132" y={y+30} textAnchor="middle">{removed?'Снято':zone==='cover'?'Клапанная крышка':zone==='sump'?'Поддон':text('text.sandbox.oil.head')}</text>{wet&&<g data-testid="sandbox-oil-trace" aria-label={text('text.sandbox.oil.traceWet')}><path d={`M217 ${y+7}Q208 ${y+24} 217 ${y+29}Q226 ${y+24}217 ${y+7}`} fill="#9b6832" stroke="#edb864"/><path d={`M202 ${y+9}l-5 13 9 3`} stroke="#d59b48" strokeWidth="2" fill="none"/></g>}</Hit>})}
     <Hit id="sandbox-oil-exhaust" label="Наблюдать выхлоп" onClick={()=>oilAction({type:'inspectExhaust'})}><rect x="248" y="15" width="82" height="142" rx="6" fill="#344b4d" stroke="#8ca49a"/><path d="M245 104H267V78H300" stroke="#b6bcb2" strokeWidth="10" fill="none" strokeLinecap="round"/>{oil.exhaustObserved&&oil.exhaustOil&&<g data-testid="sandbox-oil-plume" aria-label={text('text.sandbox.oil.exhaustOil')} fill="#7194b7" fillOpacity=".85"><ellipse cx="302" cy="64" rx="10" ry="8"/><ellipse cx="307" cy="49" rx="15" ry="11"/><ellipse cx="295" cy="36" rx="16" ry="12"/></g>}<text x="289" y="145" textAnchor="middle">{text('text.sandbox.oil.exhaust')}</text></Hit>
     <text x="170" y="170" textAnchor="middle">Зоны осмотра</text>
    </svg>
    {oil.observed&&<div className="task" data-testid="sandbox-oil-inspection"><b>{oilLabel(oil.observed)}</b>
     {oil.observed==='valveSeal'&&<><svg className="sandbox-map scope-plot" viewBox="0 0 340 116" role="group" aria-label="Условный разрез направляющей клапана и колпачка"><rect x="4" y="4" width="332" height="108" rx="6" fill="#253b40" stroke="#617a7a"/><path d="M150 10V89L124 101H202L176 89V10" fill="#9cae9e" stroke="#d4d5bb" strokeWidth="2"/><rect x="136" y="49" width="54" height="37" rx="4" fill="none" stroke="#b8a788" strokeWidth="8"/>{oil.removed==='valveSeal'?<><path d="M42 33H89V68H42Z" fill="#3f5555" stroke="#b8c5b4" strokeWidth="3"/>{sandboxOilSealWorn(s)?<path data-testid="sandbox-oil-seal-damage" d="M64 33l-9 12 12 5-6 14" stroke="#e7b776" strokeWidth="4" fill="none"/>:<path d="M50 33H81" stroke="#8ac5a3" strokeWidth="3"/>}<text x="66" y="88" textAnchor="middle">Снят</text></>:<rect x="136" y="26" width="54" height="23" rx="4" fill="#52646a" stroke="#b8c5b4" strokeWidth="3"/>}<text x="253" y="40" textAnchor="middle">Колпачок</text><path d="M196 37H216" stroke="#b2bcad"/><text x="253" y="80" textAnchor="middle">Втулка</text><path d="M195 70H219" stroke="#b2bcad"/></svg>
      {oil.removed==='valveSeal'&&<p data-testid="sandbox-oil-seal-condition">{text(sandboxOilSealWorn(s)?'text.sandbox.oil.sealWorn':'text.sandbox.oil.sealIntact')}</p>}<p className="tiny">{text('text.sandbox.oil.internalNote')}</p></>}
     {oil.removed?<div className="control-grid"><button data-testid="sandbox-oil-original" onClick={()=>oilAction({type:'reinstall'})}>Установить прежнее</button><button data-testid="sandbox-oil-replacement" onClick={()=>oilAction({type:'replace'})}>Установить новое</button></div>:<button data-testid="sandbox-oil-remove" onClick={()=>oilAction({type:'remove'})}>{oil.observed==='valveSeal'?'Снять колпачок модели':'Снять уплотнение'}</button>}</div>}
    <button data-testid="sandbox-oil-cycle" onClick={()=>oilAction({type:'cycle'})}>{text('text.sandbox.oil.cycle')}</button>
    <p className="tiny">{text('text.sandbox.oil.note')}</p>
   </section>}
   {view==='cooling'&&<section ref={coolingRef} className="card" data-testid="sandbox-cooling-service">
    <div className="control-grid"><h3>{zones.cooling.name}</h3><button className="secondary" onClick={()=>{select('overview');mapRef.current?.scrollIntoView({block:'start'});}}>Другие узлы</button></div>
    <svg className="sandbox-map scope-plot" viewBox="0 0 340 180" role="group" aria-label={'Контур охлаждения · '+vehicleName}>
     <rect x="5" y="6" width="330" height="168" rx="8" fill="#253b40" stroke="#617a7a"/>
     <path d="M100 55H213V35H268M268 114V140H172V110H100V90" fill="none" stroke={cooling.flow>0?'#d2a86c':'#728d8c'} strokeWidth="7" strokeLinecap="round"/>
     <path d="M82 91V139H172" stroke="#8faaa4" strokeWidth="7" fill="none" strokeLinecap="round"/>
     <path d="M106 139h20l-8 -5m8 5l-8 5M217 35h20l-8 -5m8 5l-8 5" fill="none" stroke="#d8ddd0" strokeWidth="2"/>
     <Hit id="sandbox-cooling-head" label="Головка блока: оценить температуру" onClick={()=>thermal({type:'observe',point:'head'})}><rect x="24" y="30" width="100" height="67" rx="6" fill="#4b6264" stroke={cooling.observed==='head'?'#e6ba70':'#a6b7ae'} strokeWidth="2"/><path d="M36 49H112M36 63H112M36 77H112" stroke="#a9b7ab" strokeWidth="6"/><text x="74" y="90" textAnchor="middle">Двигатель</text></Hit>
     <rect x="235" y="28" width="82" height="92" rx="5" fill="#485c5e" stroke="#8aa29d"/>{[244,254,264,274,284,294,304].map(x=><path key={x} d={`M${x} 39V109`} stroke="#93a9a2" strokeWidth="3"/>)}
     {(['inlet','outlet'] as const).map((point,i)=><Hit key={point} id={'sandbox-cooling-'+point} label={text(('text.sandbox.cooling.'+point) as 'text.sandbox.cooling.inlet'|'text.sandbox.cooling.outlet')} onClick={()=>thermal({type:'observe',point})}><rect x="230" y={i===0?16:106} width="92" height="25" rx="5" fill="#3e585a" stroke={cooling.observed===point?'#e6ba70':'#a6b7ae'}/><text x="276" y={i===0?33:123} textAnchor="middle">{i===0?'Верх':'Низ'}</text></Hit>)}
     <circle cx="172" cy="110" r="14" fill="#668582" stroke="#aebfb3" strokeWidth="2"/><path d="M164 110H180M172 102V118" stroke="#d8ddd0" strokeWidth="3"/><text x="172" y="89" textAnchor="middle">Насос</text>
     <rect x="147" y="129" width="51" height="24" rx="5" fill="#b5a17c" stroke="#cfc6a2"/><path d="M156 141H188" stroke="#655f50" strokeWidth="3"/><text x="172" y="167" textAnchor="middle">Термостат</text>
     <text x="61" y="154" textAnchor="middle">Обход</text><text x="272" y="149" textAnchor="middle">Радиатор</text>
    </svg>
    <div className="task" data-testid="sandbox-cooling-gauge"><b>{text('text.sandbox.cooling.temperature')}</b>
     <svg className="scope-plot" viewBox="0 0 340 59" role="img" aria-label="Условная шкала температуры двигателя"><rect x="10" y="12" width="320" height="18" rx="5" fill="#32474b"/><rect x="10" y="12" width={320*cooling.heat/COOLING.limit} height="18" rx="5" fill={cooling.heat>=COOLING.limit?'#d46a54':cooling.heat>=COOLING.openingStart?'#d7aa64':'#87b3b3'}/><path d={`M${10+320*COOLING.openingFull/COOLING.limit} 8V34`} stroke="#dfe3d0" strokeWidth="2"/><text x="10" y="46">Холодный</text><text x="330" y="46" textAnchor="end">Перегрев</text></svg>
     <b data-testid="sandbox-cooling-heat">{cooling.heat} дел.</b>
     {cooling.observed&&<p data-testid="sandbox-cooling-reading">{coolingObservationText(cooling,cooling.observed)}</p>}
    </div>
    <div className="control-grid"><button data-testid="sandbox-cooling-cycle" onClick={()=>thermal({type:'cycle'})}>{text('text.sandbox.cooling.warm')}</button><button data-testid="sandbox-cooling-cool" onClick={()=>thermal({type:'cool'})}>{text('text.sandbox.cooling.coolButton')}</button></div>
    <p className="tiny">{text(fanClutch?'text.sandbox.cooling.clutchRoute':electricCooling?'text.sandbox.cooling.rpRoute':'text.sandbox.cooling.route')}</p>
    {electricCooling&&<div className="task" data-testid="sandbox-electric-fan"><b>{fanClutch?'Вентилятор · электромагнитная муфта':'Электровентилятор · F18'}</b><svg className="sandbox-map scope-plot" viewBox="0 0 340 148" role="group" aria-label={fanClutch?'Термовыключатель ГБЦ, муфта и механический привод':'Радиатор, F18 и электровентилятор'}><rect x="6" y="6" width="328" height="136" rx="7" fill="#20343b" stroke="#617a7a"/><path d="M50 84V47H115M155 47H290V84" fill="none" stroke="#a9b8a8" strokeWidth="4"/><rect x="103" y="31" width="53" height="32" rx="4" fill="#546e6e" stroke="#a8b8ae"/><path d={cooling.removed==='fanSwitch'?'M115 47h9m14 0h7':'M115 47h29'} stroke="#d7bc80" strokeWidth="3"/><text x="129" y="25" textAnchor="middle">{fanClutch?'ГБЦ':'F18'}</text><path d="M170 47V84" stroke="#a9b8a8" strokeWidth="3"/><circle cx="229" cy="47" r="28" fill="#1a2c31" stroke="#94a49b" strokeWidth="2"/>{cooling.removed!=='fanMotor'&&cooling.removed!=='fanClutch'&&<g data-testid="sandbox-fan-rotor" data-running={model.coolingFan.running?'yes':'no'} >{model.coolingFan.running&&<animateTransform attributeName="transform" type="rotate" from="0 229 47" to="360 229 47" dur="0.7s" repeatCount="indefinite"/>}{[0,1,2,3].map(i=><path key={i} d="M229 47Q238 18 249 30Q243 46 229 47" transform={`rotate(${i*90} 229 47)`} fill={model.coolingFan.running?'#9ebca6':'#768983'}/>)}<circle cx="229" cy="47" r="6" fill="#c9b989"/></g>}<text x="229" y="16" textAnchor="middle">{fanClutch?'Муфта':'Мотор'}</text><text x="170" y="133" textAnchor="middle">{model.coolingFan.running?'Вентилятор вращается':fanClutch?'Нет принудительного привода':'Вентилятор стоит'}</text>
     {s.meterHeld&&s.meter.mode==='V'&&Object.entries(SANDBOX.cooling.electricPoints).map(([id,p])=><LabTerminal key={id} id={id} label={id==='fanSupply'?'Вход':id==='fanOutput'?'Выход':'31'} x={p.x} y={p.y} state={heldMeter} dispatch={meter} hitRadius={20}/>)}
    </svg>{fanClutch&&<div data-testid="sandbox-fan-shaft" data-running={model.coolingFan.shaft?'yes':'no'} className="tiny"><svg viewBox="0 0 340 65" className="scope-plot" role="img" aria-label="Передача вращения от шкива к крыльчатке"><rect width="340" height="65" rx="6" fill="#20343b"/><circle cx="60" cy="29" r="18" fill="#60766f" stroke="#c9b989"/><path d="M47 29H73M60 16V42" stroke="#d8ddd0" strokeWidth="3"/><path d="M78 29H143M197 29H263" stroke="#a9b8a8" strokeWidth="6"/><rect x="143" y="15" width="54" height="28" rx="5" fill="#64736c" stroke="#c9b989"/><text x="170" y="33" textAnchor="middle">Муфта</text><circle cx="280" cy="29" r="17" fill="#60766f" stroke="#c9b989"/><text x="60" y="58" textAnchor="middle">Шкив помпы</text><text x="280" y="58" textAnchor="middle">Крыльчатка</text></svg>{model.coolingFan.shaft?'Шкив вращается':'Шкив остановлен'} · {model.coolingFan.running?'привод крыльчатки есть':'привода крыльчатки нет'}</div>}<p className="tiny">{fanClutch?'Сравни тепло ГБЦ, питание катушки и фактическое вращение. Свободное прокручивание от воздуха не моделируется.':'Сравни тепло у радиатора, питание, выход термовыключателя и вращение. Одна условная ступень, не заводская распиновка.'}</p><details><summary>Документация</summary><a href={electricCooling.source} target="_blank" rel="noreferrer">{fanClutch?'Mercedes W201 · 20-330':'ETKA: электровентилятор '+electricCooling.fan}</a> · <a href={electricCooling.serviceSource} target="_blank" rel="noreferrer">{fanClutch?'Привод муфты':'F18 в контуре'}</a></details></div>}
    <div className="control-grid">{coolingParts(electricCooling).map(part=><button key={part} data-testid={'sandbox-cooling-'+part} aria-pressed={cooling.selected===part} onClick={()=>thermal({type:'select',part})}>{coolingLabel(part,electricCooling)}</button>)}</div>
    {cooling.selected&&<div className="task" ref={coolingPartRef} data-testid="sandbox-cooling-part"><b>{coolingLabel(cooling.selected,electricCooling)}</b>
    {cooling.selected==='thermostat'&&<svg className="sandbox-map scope-plot" viewBox="0 0 340 106" role="img" aria-label="Условный разрез термостата"><rect x="5" y="5" width="330" height="96" rx="6" fill="#20343b" stroke="#617a7a"/><path d="M20 45H99V20H237V45H320V67H237V87H99V67H20Z" fill="#52696a" stroke="#b3c2b6" strokeWidth="3"/><path d="M137 53H203M170 53V82" stroke="#c2a97a" strokeWidth="7"/><path data-testid="sandbox-cooling-valve" d={cooling.bench&&sandboxThermostatMoves(s)?'M135 37H205':'M135 53H205'} stroke="#e6c591" strokeWidth="9" strokeLinecap="round"/><path d="M170 6V24H155V30H185V36H170" stroke="#b4b9a7" strokeWidth="3" fill="none"/><text x="262" y="28" textAnchor="middle">{cooling.removed?'Снят':'В контуре'}</text></svg>}
    {cooling.selected==='radiator'&&<><svg className="sandbox-map scope-plot" viewBox="0 0 340 125" role="img" aria-label={text('text.sandbox.cooling.radiatorSection')}><rect x="5" y="5" width="330" height="115" rx="6" fill="#20343b" stroke="#617a7a"/><rect x="48" y="20" width="244" height="90" rx="5" fill="#40575a" stroke="#a2b7ae" strokeWidth="2"/><path d="M12 33H48M292 97H329M48 33H292M48 97H292" fill="none" stroke="#8bacaf" strokeWidth="9" strokeLinecap="round"/>{Array.from({length:8},(_,i)=>{const x=66+i*29,conducting=radiatorFlow!==null&&i<Math.round(radiatorFlow*8);return <g key={i}><path d={`M${x} 41V89`} stroke={conducting?'#91c4b9':'#72817a'} strokeWidth="10" strokeLinecap="round"/>{radiatorFlow!==null&&(conducting?<path d={`M${x-4} 65l4 6 4 -6`} stroke="#d2f2da" strokeWidth="2" fill="none"/>:<rect x={x-5} y="58" width="10" height="15" rx="2" fill="#bb9964"/>)}</g>})}<text x="170" y="14" textAnchor="middle">{cooling.removed?'Снят':'В контуре'}</text></svg>{cooling.removed&&<p className="tiny">{text('text.sandbox.cooling.radiatorBenchNote')}</p>}</>}
    {cooling.removed==='fanSwitch'&&electricCooling&&<svg className="sandbox-map scope-plot" viewBox="0 0 340 100" role="group" aria-label="Сухой изолированный термовыключатель"><rect x="7" y="7" width="326" height="86" rx="8" fill="#253b40" stroke="#617a7a"/><rect x="135" y="20" width="70" height="52" rx="8" fill={cooling.bench?'#a18458':'#6a7e75'} stroke="#b7b7a3"/><path d="M47 46H135M205 46H293" stroke="#b4bea9" strokeWidth="5"/><text x="170" y="49" textAnchor="middle">{cooling.bench?'Нагрет':'Холоден'}</text>{fanSwitchTestPoints.map((id,i)=><LabTerminal key={id} id={id} label={i?'B':'A'} x={i?293:47} y={46} state={heldMeter} dispatch={meter} hitRadius={20}/>)}</svg>}
    {cooling.removed?<>{cooling.removed!=='fanMotor'&&cooling.removed!=='fanClutch'&&<button data-testid="sandbox-cooling-bench" onClick={()=>thermal({type:'bench'})}>{cooling.removed==='fanSwitch'?(cooling.bench?'Охладить сухой макет':'Прогреть сухой макет'):text(cooling.removed==='thermostat'?'text.sandbox.cooling.bench':'text.sandbox.cooling.radiatorBench')}</button>}{cooling.bench&&s.message&&!(cooling.observed&&s.message===coolingObservationText(cooling,cooling.observed))&&<div className="message" role="status" data-testid="sandbox-message">{s.message}</div>}<div className="control-grid"><button data-testid="sandbox-cooling-original" onClick={()=>thermal({type:'reinstall'})}>{text('text.sandbox.cooling.old')}</button><button data-testid="sandbox-cooling-replacement" onClick={()=>thermal({type:'replace'})}>{text('text.sandbox.cooling.new')}</button></div></>:<button data-testid="sandbox-cooling-remove" onClick={()=>thermal({type:'remove'})}>{text('text.sandbox.cooling.remove')}</button>}</div>}
    {s.message&&!cooling.bench&&!(cooling.observed&&s.message===coolingObservationText(cooling,cooling.observed))&&<div className="message" role="status" data-testid="sandbox-message">{s.message}</div>}
    <p className="tiny">{text(electricCooling?'text.sandbox.cooling.rpNote':'text.sandbox.cooling.note')}</p>
   </section>}
   {view==='charging'&&integratedCharge&&<section ref={chargeRef} className="card" data-testid="sandbox-charging"><h3>Генератор {integratedCharge.generator} · {integratedCharge.ratedCurrent} А</h3><p className="tiny">Выбранный совместимый вариант. Регулятор со щётками установлен на генераторе, а не отдельно на кузове.</p><button data-testid="sandbox-charge-load" aria-pressed={!!s.chargeLoad} disabled={s.isolated||charge.open||s.battery.detached} onClick={()=>go({type:'chargeLoad'})}>{s.chargeLoad?'Отключить контрольную нагрузку':'Включить контрольную нагрузку'}</button><p className="tiny">Условная нагрузка, независимая от фар. Измеряй DC и AC на АКБ и выходе B+; значения учебные.</p><svg viewBox="0 0 340 132" role="group" aria-label="Два отдельных проводника генератора и батареи" className="sandbox-map scope-plot">
     <rect x="4" y="4" width="332" height="124" rx="7" fill="#23383d" stroke="#617a7a"/>
     <rect x="12" y="16" width="80" height="42" rx="7" fill="#576e68" stroke="#a9b9a8"/><circle cx="35" cy="36" r="14" fill="#9fac97"/><text x="61" y="49" textAnchor="middle">Ген.</text>
     <rect x="248" y="16" width="80" height="42" rx="7" fill="#56656a" stroke="#a9b9a8"/><path d="M261 14h13m37 0h6" stroke="#d9b377" strokeWidth="5"/><text x="288" y="43" textAnchor="middle">АКБ</text>
     <path d="M170 42V94" stroke="#a8b9ac" strokeWidth="4" fill="none"/><circle cx="170" cy="42" r="5" fill="#d1b981"/>
     <rect x="104" y="89" width="132" height="28" rx="5" fill="#374f51" stroke="#78958e"/><text x="170" y="107" textAnchor="middle">Потребители</text>
     {CHARGE_WIRES.map((wire,i)=>{const x=i?207:131,body=<><path d={i?'M175 42H248':'M92 42H165'} stroke={s.meter.wire===wire?'#e0bb73':'#aaa68d'} strokeWidth="6" fill="none"/><path d={i?'M222 34l8 8-8 8':'M133 34l8 8-8 8'} stroke="#f0e8d2" strokeWidth="2.5" fill="none"/><text x={x} y="72" textAnchor="middle">{i?'I АКБ':'I ген.'}</text></>;return s.meterHeld&&s.meter.mode==='clamp'?<Hit key={wire} id={'sandbox-clamp-'+wire} label={sandboxWireLabels[wire]} onClick={()=>meter({type:'clamp',wire})}><rect x={x-35} y="23" width="70" height="56" rx="5" fill="transparent" pointerEvents="all"/>{body}<ellipse cx={x} cy="42" rx="13" ry="19" stroke="#d7ba80" strokeWidth="3" fill="none"/></Hit>:<g key={wire}>{body}</g>;})}
    </svg><small>Стрелки задают знак тока. Минус на ветви АКБ = разряд.</small><IntegratedChargeRepair work={charge} send={chargeAction}/><details><summary>Каталог узла</summary><p>Регулятор: {integratedCharge.regulator}; выпрямитель: {integratedCharge.rectifier}. <a href={integratedCharge.source} target="_blank" rel="noreferrer">{text(integratedCharge.sourceLabelTextUid as TextUid)}</a> · <a href={integratedCharge.componentSource} target="_blank" rel="noreferrer">{text(integratedCharge.componentSourceLabelTextUid as TextUid)}</a>{'serviceSource' in integratedCharge&&typeof integratedCharge.serviceSource==='string'&&<> · <a href={integratedCharge.serviceSource} target="_blank" rel="noreferrer">Операция проверки Mercedes 15-600</a></>}. Перед подбором сверяй маркировку узла.</p></details></section>}
   {view==='charging'&&!integratedCharge&&<section ref={chargeRef} className="card" data-testid="sandbox-charging"><h3>{text('text.sandbox.charge.title')}</h3>
    <svg className="sandbox-map scope-plot" viewBox="0 0 340 182" role="group" aria-label={text('text.sandbox.charge.title')}>
     <rect x="4" y="4" width="332" height="174" rx="8" fill="#24383d" stroke="#80958d"/>
     <path d="M24 34V147H310V34" fill="none" stroke="#748782" strokeWidth="4"/>
     <path d="M93 62H159V97H219" fill="none" stroke="#a78e68" strokeWidth="4" strokeDasharray="7 4"/>
     <Hit id="sandbox-charge-remove-regulator" label={chargeLabels.regulator} onClick={()=>chargeAction({type:'remove',part:'regulator'})}>
      <rect x="29" y="34" width="106" height="78" rx="6" fill="#3c5354" stroke="#829a91"/>
      {charge.removed==='regulator'?<rect x="52" y="48" width="60" height="35" rx="4" fill="none" stroke="#a0a799" strokeDasharray="5 4"/>:<><rect x="52" y="48" width="60" height="35" rx="4" fill={CHARGE_PARTS.regulator.color} stroke="#d5c4a6"/><path d="M60 57H104M60 64H104M60 71H104" stroke="#dac697" strokeWidth="2"/></>}
      <text x="82" y="96" textAnchor="middle">{SANDBOX.charging.regulator}</text><text x="82" y="107" textAnchor="middle" style={{fontSize:9}}>Внешний</text>
     </Hit>
     <Hit id="sandbox-charge-remove-rectifier" label={chargeLabels.rectifier} onClick={()=>chargeAction({type:'remove',part:'rectifier'})}>
      <rect x="185" y="26" width="125" height="109" rx="7" fill="#3c5354" stroke="#829a91"/>
      <circle cx="246" cy="71" r="35" fill="#798b82" stroke="#c6c9b6" strokeWidth="3"/>
      {charge.removed==='rectifier'?<circle cx="246" cy="71" r="22" fill="#253b40" stroke="#d0b68a" strokeDasharray="5 4"/>:<><circle cx="246" cy="71" r="21" fill={CHARGE_PARTS.rectifier.color} stroke="#cadaae" strokeWidth="2"/>{[0,1,2,3,4,5].map(i=><circle key={i} cx={246+15*Math.cos(i*Math.PI/3)} cy={71+15*Math.sin(i*Math.PI/3)} r="3.5" fill="#d6b275"/>)}</>}
      <text x="246" y="119" textAnchor="middle">{SANDBOX.charging.generator}</text><text x="246" y="130" textAnchor="middle" style={{fontSize:9}}>Выпрямитель внутри</text>
     </Hit>
     <text x="170" y="166" textAnchor="middle" style={{fontSize:10}}>{text('text.sandbox.charge.front')}</text>
    </svg>
    <p className="tiny">{text('text.sandbox.charge.architecture')}</p>
    {!charge.open?<><p>{text('text.sandbox.charge.measure')}</p><button data-testid="sandbox-charge-open" onClick={()=>chargeAction({type:'open'})}>{text('text.sandbox.charge.open')}</button></>:charge.removed?<div className="task" data-testid="sandbox-charge-part"><b>{chargeLabels[charge.removed]} · {text('text.sandbox.charge.removed').toLowerCase()}</b><button data-testid="sandbox-charge-inspect" onClick={()=>chargeAction({type:'inspect'})}>{text('text.sandbox.charge.inspect')}</button><div className="control-grid"><button data-testid="sandbox-charge-original" onClick={()=>chargeAction({type:'reinstall'})}>{text('text.sandbox.charge.original')}</button><button data-testid="sandbox-charge-replacement" onClick={()=>chargeAction({type:'replace'})}>{text('text.sandbox.charge.replacement')}</button></div></div>:<button data-testid="sandbox-charge-close" onClick={()=>chargeAction({type:'close'})}>{text('text.sandbox.charge.close')}</button>}
    <p className="tiny">{text('text.sandbox.charge.note')}</p>
   </section>}
   {view==='lighting'&&<section className="card" data-testid="sandbox-lighting"><h3>{dualBeam?'Фары H4':lightingSpec?'Ближний свет':'Освещение'}</h3><p className="tiny">{text('text.sandbox.lighting.note')}</p>{lightingSpec&&<details><summary>Схема и границы модели</summary>{'fuses' in lightingSpec?<><p>H4 60/55 Вт, четыре защищённые ветви. 56a/56b/31 — функции, не распиновка колодки. Условный индикатор дальнего связан с выходом правой защиты. Сверяй фактический свет.</p><a href={lightingSpec.source} target="_blank" rel="noreferrer">Mercedes-Benz · руководство W201 1991</a> · <a href={lightingSpec.lampSource} target="_blank" rel="noreferrer">HELLA · H4</a></>:<><p>Общая команда ближнего света, отдельные ветви левой и правой фар. Условная модель цепей, без заводских номеров контактов, дальнего света и ДХО.</p><a href={lightingSpec.source} target="_blank" rel="noreferrer">VW · лампы</a> · <a href={lightingSpec.branchSource} target="_blank" rel="noreferrer">VW · ветви B3 (9A)</a> · <a href={lightingSpec.rpDiagramSource} target="_blank" rel="noreferrer">Схема RP 1990</a></>}</details>}
    <svg className="sandbox-map scope-plot" viewBox={directLightSwitch?"0 0 340 352":dualBeam?"0 0 340 300":"0 0 340 210"} role="group" aria-label={text('text.sandbox.lighting.contacts')}>
     <rect x="4" y="4" width="332" height={directLightSwitch?344:dualBeam?292:202} rx="7" fill="#20343b" stroke="#617a7a"/>
     {LAMP_CONTACT_TARGETS.map(target=>{const {side,path}=target,cx=side==='left'?86:254,y=path==='supply'?10:109,removed=contactOpen(lampContactState(s,target).work);return <Hit key={side+'.'+path} id={'sandbox-lamp-'+path+'-'+side} label={contactLabel(target)} onClick={()=>go({type:'detachLampContact',target})}><rect x={cx-77} y={y} width="154" height="90" rx="6" fill="#344b4d" stroke="#8ca49a"/>
      <text x={cx} y={y+15} textAnchor="middle">{contactLabel(target)}</text>
      <path d={`M${cx-53} ${y+44}H${cx-19}`} stroke={path==='supply'?'#ab795e':'#929f8f'} strokeWidth="10" strokeLinecap="round"/>
      {path==='ground'?<><circle cx={cx} cy={y+44} r="17" fill="#b7ad82" stroke="#e1d1a0" strokeWidth="3"/><circle cx={cx} cy={y+44} r="6" fill="#253b40"/>{removed?<path d={`M${cx-16} ${y+21}l32 -10`} stroke="#cea784" strokeWidth="6"/>:<path d={`M${cx-20} ${y+44}H${cx+20}`} stroke="#c5c0a5" strokeWidth="4"/>}</>:<><rect x={cx+5} y={y+30} width="37" height="28" rx="4" fill="#697a70" stroke="#bac3ab" strokeWidth="2"/><rect x={removed?cx-24:cx-15} y={y+38} width={removed?20:32} height="12" rx="2" fill="#bca376" stroke="#ddcda2" strokeWidth="2"/></>}
      <text x={cx} y={y+78} textAnchor="middle" style={{fontSize:10}}>{text(removed?'text.sandbox.lighting.groundRemoved':'text.sandbox.lighting.groundMounted')}</text></Hit>;})}
     {dualBeam&&<>{LAMP_SIDES.map(side=>{const cx=side==='left'?86:254;return <g key={side}><rect x={cx-78} y="208" width="156" height="82" rx="5" fill="#344b4d" stroke="#8ca49a"/><text x={cx} y="222" textAnchor="middle">H4 · {side==='left'?'левая':'правая'}</text>{[-49,0,49].map(dx=><path key={dx} d={`M${cx+dx} 230v20`} stroke={dx===49?"#929f8f":"#b9a77e"} fill="none" strokeWidth="3"/>)}</g>;})}
      {s.meterHeld&&(s.meter.mode==='V'||s.meter.mode==='ac')?Object.entries(SANDBOX.lighting.dualLampPoints).map(([id,p])=><LabTerminal key={id} id={id} label={id.includes('High')?'56a':id.endsWith('Minus')?'31':'56b'} x={p.x} y={p.y} state={heldMeter} dispatch={meter} hitRadius={17}/>):Object.entries(SANDBOX.lighting.dualLampPoints).map(([id,p])=><g key={id}><circle cx={p.x} cy={p.y} r="6" fill="#b9a77e"/><text x={p.x} y={p.y+22} textAnchor="middle" style={{fontSize:10}}>{id.includes('High')?'56a':id.endsWith('Minus')?'31':'56b'}</text></g>)}
      {s.meterHeld&&s.meter.mode==='clamp'&&LAMP_SIDES.flatMap(side=>(['low','high'] as const).map(mode=>{const wire=(side==='left'?'leftLamp':'lamp')+(mode==='high'?'High':''),x=(side==='left'?37:205)+(mode==='high'?49:0);return <Hit key={wire} id={'sandbox-clamp-'+wire} label={sandboxWireLabels[wire]} onClick={()=>meter({type:'clamp',wire})}><ellipse cx={x} cy="239" rx="17" ry="10" fill="transparent" pointerEvents="all"/><ellipse cx={x} cy="239" rx="13" ry="7" stroke="#e4bb70" strokeWidth="3" fill="none" pointerEvents="none"/></Hit>;}))}
     </>}
     {directLightSwitch&&LAMP_SIDES.map(side=>{const cx=side==='left'?86:254;return <Hit key={side} id={'sandbox-harness-'+side} label={side==='left'?'Жгут левой фары':'Жгут правой фары'} onClick={()=>{go({type:'openHarness',side});select('harness');}}><rect x={cx-77} y="211" width="154" height="67" rx="6" fill="#344b4d" stroke="#8ca49a"/><path d={`M${cx-52} 231h32q20 0 20 10t20 10h32`} stroke="#c7a67c" strokeWidth="8" fill="none"/><path d={`M${cx-52} 239h32q20 0 20 10t20 10h32`} stroke="#728e84" strokeWidth="4" fill="none"/><text x={cx} y="271" textAnchor="middle">Жгут · {side==='left'?'левый':'правый'}</text></Hit>;})}
     {directLightSwitch&&<Hit id="sandbox-switch-open" label={text('text.sandbox.switch.cabin')} onClick={()=>select('lightSwitch')}><rect x="9" y="285" width="322" height="58" rx="6" fill="#344b4d" stroke="#8ca49a"/><circle cx="39" cy="314" r="17" fill="none" stroke="#a7b4a8" strokeWidth="3"/><circle cx="39" cy="314" r="5" fill="#9aa99c"/><path d="M39 314L76 301" stroke="#b8bbab" strokeWidth="5" strokeLinecap="round"/><text x="197" y="316" textAnchor="middle">{text('text.sandbox.switch.cabin')}</text></Hit>}
    </svg>
    {openContact&&lampContactState(s,openContact).work&&<div data-testid={'sandbox-lamp-'+openContact.path+'-work'}><b>{contactLabel(openContact)}</b><ContactWorkView key={openContact.side+'.'+openContact.path} work={lampContactState(s,openContact).work!} fault={lampContactRepair(openContact.path)} free safe={feedSafe} damaged={lampContactDamaged(s,openContact)} go={action=>go({type:'lampContact',target:openContact,action})}/></div>}
   </section>}
   {view==='harness'&&harness&&<section ref={harnessRef} className="card harness-card" data-testid="sandbox-harness-work"><div className="control-grid"><h3>{harness.side==='left'?'Жгут левой фары':'Жгут правой фары'}</h3><button data-testid="sandbox-harness-back" onClick={()=>select('lighting')}>К фарам</button></div>
    <p className="tiny">Схема участка модели: медь K1, изоляция H, гильзы K1, клеевые манжеты.</p>
    <strong data-testid="harness-stage">{HARNESS_PHASE_LABELS[harness.work.phase]}</strong>
    {!sandboxHarnessSafe(s)?<p className="harness-warning">Останови двигатель, сними щупы и отключи питание.</p>:<HarnessWorkView h={harness.work} send={harnessAction} onNode={harnessNode} targetAllowed={id=>harness.held&&harnessTargetAllowed(harness.work,id)} feedback={<div className="message" role="status" data-testid="sandbox-message">{s.message}</div>} free held={harness.held}/>}
    {harness.work.phase==='ready'&&<button data-testid="sandbox-harness-reopen" onClick={()=>go({type:'openHarness',side:harness.side})}>Снова осмотреть жгут</button>}
   </section>}
   <div className="control-grid"><button data-testid="sandbox-retry" onClick={()=>{go({type:'retry'});select('overview');}}>Повторить заказ</button><button data-testid="sandbox-finish" className="primary" onClick={()=>go({type:'finish'})}>Выдать автомобиль</button></div>
  </>}
  {s.message&&!localKe&&((view!=='oil'&&view!=='cooling'&&(view!=='harness'||!sandboxHarnessSafe(s)))||s.done)&&<div className="message" role="status" data-testid="sandbox-message">{s.message}</div>}<button className="secondary" data-testid="sandbox-close" onClick={close}>Вернуться во двор</button>
 </section>;
}
