import {MentorGuidance} from './OrderEvidence';
import {SENSOR_LABELS as sensorLabels} from './orderEvidence';
import MeterPanel from './MeterPanel';
import {SENSOR_MODES,sensorFixture,type SensorRecord} from './sensorModel';
import {POINTS,isSensorCase,type GameState,type Action,type Point} from './model';
import type {KeyboardEvent,ReactNode} from 'react';
import {SENSOR_CONTACTS,type SensorContact,type SensorWorkAction} from './sensorWork';
export const sensorRecordText=(r:SensorRecord)=>sensorLabels[r.kind]+': '+r.values.map(v=>v.toFixed(2)).join(' / ')+' В · режим '+r.mode;
const schematicNodes:[Point,number,number,string,number,number][]=[
 ['sensorRefSource',160,44,'5 В источник',171,43],['sensorRefA',80,68,'Опора A',43,66],['sensorRefB',240,68,'Опора B',250,66],
 ['sensorASignal',54,145,'Сигнал A',15,141],['sensorBSignal',266,145,'Сигнал B',272,141],
 ['sensorGndA',111,145,'Масса A',103,136],['sensorGndB',209,145,'Масса B',197,136],
 ['sensorAInput',54,190,'Вход A',16,181],['sensorBInput',266,190,'Вход B',272,181],
 ['batteryMinus',160,175,'АКБ −',171,174]
];
export function SensorDiagram({state,run}:{state?:GameState;run?:(a:Action)=>void}={}){
 const pick=(point:Point)=>run?.({type:'probe',point});
 const key=(e:KeyboardEvent<SVGGElement>,point:Point)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(point);}};
 return <svg className="scope-plot sensor-schematic" viewBox="0 0 320 226" role={run?'group':'img'} aria-label="Общая опора и две независимые сигнальные ветви">
  <g stroke="#9ab9ac" strokeWidth="2" fill="none"><path d="M160 34V54H80V88M160 54H240V88"/><path d="M54 128V190M266 128V190" stroke="#82bba8"/><path d="M111 128V162H209V128M160 162V175"/><path d="M160 175v5m-8 0h16m-12 4h8"/></g>
  <g fill="#344f50" stroke="#a4b9ae"><rect x="103" y="8" width="114" height="26" rx="4"/><rect x="26" y="88" width="108" height="40" rx="4"/><rect x="186" y="88" width="108" height="40" rx="4"/><rect x="24" y="190" width="272" height="30" rx="4"/></g>
  <g textAnchor="middle" fontSize="11"><text x="160" y="25">Источник 5 В</text><text x="80" y="110">Датчик A</text><text x="240" y="110">Датчик B</text><text x="160" y="207">ЭБУ · адаптер</text></g>
  {schematicNodes.map(([point,x,y,label,lx,ly])=><g key={point}>
   <text x={lx} y={ly} fontSize="9" fill="#d9e4d9" textAnchor="start" pointerEvents="none">{label}</text>
   {run?<g role="button" tabIndex={0} aria-label={POINTS[point]} aria-pressed={state?.red===point||state?.black===point} data-testid={'sensor-node-'+point} onClick={()=>pick(point)} onKeyDown={e=>key(e,point)}>
    <circle cx={x} cy={y} r="13" fill="transparent"/><circle cx={x} cy={y} r="7" fill={state?.red===point?'#eb795f':state?.black===point?'#8190a0':'#d7b971'} stroke="#172728" strokeWidth="2"/>
   </g>:<circle cx={x} cy={y} r="5" fill="#d7b971" stroke="#172728" strokeWidth="1"/>}
  </g>)}
 </svg>;
}

function SensorContacts({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 const selected=s.sensorWork?.disconnected,serviced=s.sensorWork?.serviced||[],act=(action:SensorWorkAction)=>run({type:'sensorWork',action});
 const node=(part:SensorContact,children:ReactNode)=><g key={part} role="button" tabIndex={0} aria-label={(selected===part?'Соединить ':'Разъединить ')+SENSOR_CONTACTS[part].label} data-testid={'sensor-contact-'+part} onClick={()=>act(selected===part?{type:'reconnect'}:{type:'disconnect',part})} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();act(selected===part?{type:'reconnect'}:{type:'disconnect',part});}}}>{children}</g>;
 const probe=(point:Point,x:number,y:number,label:string)=><g key={point} role={s.tool?'button':undefined} tabIndex={s.tool?0:undefined} aria-label={POINTS[point]} data-testid={'sensor-node-'+point} onClick={()=>s.tool&&run({type:'probe',point})} onKeyDown={e=>{if(s.tool&&(e.key==='Enter'||e.key===' ')){e.preventDefault();run({type:'probe',point});}}}><rect x={x-23} y={y-17} width="46" height="37" rx="4" fill="transparent" pointerEvents="all"/><circle cx={x} cy={y} r="9" fill={s.red===point?'#eb795f':s.black===point?'#8190a0':'#d7b971'} stroke="#172728" strokeWidth="2"/><text x={x} y={y+22} textAnchor="middle" pointerEvents="none" style={{fontSize:10}}>{label}</text></g>;
 return <div className="card harness-card" data-testid="sensor-contacts"><h3>Контрольный адаптер и жгут</h3>
 <svg className="harness-route connector-graphic" viewBox="0 0 320 292" aria-label="Адаптер A/B с контактами жгута">
 <rect x="10" y="8" width="300" height="142" rx="8" fill="#293b40" stroke="#91aaa8"/>
 <path d="M25 43H90M160 43H295M25 108H90M160 108H295" stroke="#b9a269" strokeWidth="7" fill="none"/>
 <path d="M210 43V70H295" stroke="#b9a269" strokeWidth="5" fill="none"/>
 {(['reference','signalA'] as const).map((part,i)=>{const y=i?108:43,open=selected===part;return node(part,<><rect x="85" y={y-14} width="40" height="28" rx="5" fill="#42585a" stroke="#a7c1bd"/><rect x={open?145:124} y={y-14} width="40" height="28" rx="5" fill="#42585a" stroke="#a7c1bd"/><path d={open?'M111 '+y+'h14':'M108 '+y+'h41'} stroke={serviced.includes(part)?'#e4c98c':'#b9a269'} strokeWidth="5"/><text x="20" y={y-23} pointerEvents="none">{i?'Сигнал A':'Общая опора 5 В'}</text><text x="206" y={y+16} pointerEvents="none">{open?'разъединён':'соединён'}</text><rect x="16" y={y-26} width="288" height="50" fill="transparent" pointerEvents="all"/></>);})}
 <rect x="10" y="160" width="300" height="123" rx="8" fill="#394e52" stroke="#8aa29e"/><text x="160" y="174" textAnchor="middle">Контрольные точки адаптера</text>
 {!selected&&<>{probe('sensorRefSource',38,196,'5 В')}{probe('sensorRefA',99,196,'Опора A')}{probe('sensorRefB',160,196,'Опора B')}{probe('sensorGndA',221,196,'Масса A')}{probe('sensorGndB',282,196,'Масса B')}{probe('sensorASignal',38,253,'Датчик A')}{probe('sensorAInput',99,253,'Вход A')}{probe('sensorBSignal',160,253,'Датчик B')}{probe('sensorBInput',221,253,'Вход B')}{probe('batteryMinus',282,253,'АКБ −')}</>}
 </svg>
 {selected&&<div className="control-grid"><button data-testid="sensor-install-contact" onClick={()=>act({type:'replace'})}>{SENSOR_CONTACTS[selected].replacement} · установить и соединить</button><button onClick={()=>act({type:'reconnect'})}>Соединить без замены</button></div>}
 <p className="tiny" data-testid="sensor-contact-state">{selected?SENSOR_CONTACTS[selected].label+' · разъединён':'Контакты соединены'}</p>
 <p className="tiny">Для работы с клеммой: останови датчики, сними щупы и отключи питание.</p>
 </div>;
}
export function SensorService({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 if(!isSensorCase(s.variant))return null;
 if(s.phase==='done')return <div className="success"><b>✓ Заказ завершён</b><span>Сигналы восстановлены.</span></div>;
 const mode=s.sensorMode||'A',on=s.lights&&!s.isolated,records=s.sensor||[],f=sensorFixture(s.variant,s.repaired,mode);
 return <><div className="card controls" data-testid="sensor-work">
 <div className="control-grid">{SENSOR_MODES.map(m=><button className={mode===m?'active-control':''} aria-pressed={mode===m} key={m} disabled={!!s.sensorWork?.disconnected} onClick={()=>run({type:'sensorMode',mode:m})}>Положение датчиков {m}</button>)}</div>
 <div className="control-grid"><button onClick={()=>run({type:'toggleLights'})}>{s.lights?'Остановить датчики':'Включить датчики'}</button><button onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить питание цепи':'Отключить питание цепи'}</button></div>
 <p data-testid="sensor-status" aria-live="polite">{on?'Сканер: A '+f.scan[0].toFixed(2)+' В · B '+f.scan[1].toFixed(2)+' В':'Сканер: — · нет рабочего питания'}</p>
 {s.tool&&s.phase!=='repair'&&<MeterPanel state={s} run={run} pointView={<></>}/>}
 <SensorContacts state={s} run={run}/>
 <details className="journal"><summary>Записи · {records.length}</summary>{on&&<button className="secondary" onClick={()=>run({type:'sensorRecord',kind:'scan'})}>Записать входы сканера A/B</button>}<ol>{records.map((r,i)=><li key={i}><span>{sensorRecordText(r)}</span><small>{r.afterRepair?'после':'до'} ремонта</small></li>)}</ol></details></div></>;
}
export default function SensorOrder({state:s}:{state:GameState;run?:(a:Action)=>void}){
 if(!isSensorCase(s.variant))return null;
 return <div className="card controls" data-testid="sensor-summary"><span className="kicker">М21 · М27</span><h3>Два аналоговых входа</h3><p>Подойди к контрольному адаптеру A/B под капотом. В крупном плане доступны измерения и работа с контактами.</p><p className="tiny">Расположение цепей и паспортные значения — в схеме заказа.</p><MentorGuidance/></div>;
}
