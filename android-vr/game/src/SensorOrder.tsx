import {MentorGuidance} from './OrderEvidence';
import {SENSOR_LABELS as sensorLabels} from './orderEvidence';
import {type SensorRecord} from './sensorModel';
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
 return <div className="card harness-card" data-testid="sensor-contacts"><h3>Контрольный адаптер и жгут</h3>
 <svg className="harness-route connector-graphic" viewBox="0 0 320 158" aria-label="Адаптер A/B с контактами жгута">
 <rect x="10" y="8" width="300" height="142" rx="8" fill="#293b40" stroke="#91aaa8"/>
 <path d="M25 43H90M160 43H295M25 108H90M160 108H295" stroke="#b9a269" strokeWidth="7" fill="none"/>
 <path d="M210 43V70H295" stroke="#b9a269" strokeWidth="5" fill="none"/>
 {(['reference','signalA'] as const).map((part,i)=>{const y=i?108:43,open=selected===part;return node(part,<><rect x="85" y={y-14} width="40" height="28" rx="5" fill="#42585a" stroke="#a7c1bd"/><rect x={open?145:124} y={y-14} width="40" height="28" rx="5" fill="#42585a" stroke="#a7c1bd"/><path d={open?'M111 '+y+'h14':'M108 '+y+'h41'} stroke={serviced.includes(part)?'#e4c98c':'#b9a269'} strokeWidth="5"/><text x="20" y={y-23} pointerEvents="none">{i?'Сигнал A':'Общая опора 5 В'}</text><text x="206" y={y+16} pointerEvents="none">{open?'разъединён':'соединён'}</text><rect x="16" y={y-26} width="288" height="50" fill="transparent" pointerEvents="all"/></>);})}
 </svg>
 {selected&&<div className="control-grid"><button data-testid="sensor-install-contact" onClick={()=>act({type:'replace'})}>{SENSOR_CONTACTS[selected].replacement} · установить и соединить</button><button onClick={()=>act({type:'reconnect'})}>Соединить без замены</button></div>}
 <p className="tiny" data-testid="sensor-contact-state">{selected?SENSOR_CONTACTS[selected].label+' · разъединён':'Контакты соединены'}</p>
 <p className="tiny">Разъединяй контакт только в сервисном режиме.</p>
 </div>;
}
export function SensorService({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 if(!isSensorCase(s.variant))return null;
 if(s.phase==='done')return <div className="success"><b>✓ Заказ завершён</b><span>Сигналы восстановлены.</span></div>;
 return <div className="card controls" data-testid="sensor-work">
 <p data-testid="sensor-service-state" role="status">{s.isolated?'Питание отключено · сервисный режим':s.lights?'Датчики включены':'Питание подключено · датчики остановлены'}</p>
 <button data-testid="sensor-service-mode" aria-pressed={!!s.isolated} disabled={!!s.sensorWork?.disconnected} onClick={()=>run({type:'sensorServiceMode'})}>{s.isolated?'Подключить питание цепи':'Сервисный режим · остановить и снять щупы'}</button>
 <SensorContacts state={s} run={run}/>
 <p className="tiny">Измерения — у 3D-адаптера и датчиков. Прибор и его режимы — в HUD.</p>
 </div>;
}
export default function SensorOrder({state:s}:{state:GameState;run?:(a:Action)=>void}){
 if(!isSensorCase(s.variant))return null;
 return <div className="card controls" data-testid="sensor-summary"><span className="kicker">М21 · М27</span><h3>Два аналоговых входа</h3><p>Измеряй щупами на датчиках и адаптере A/B под капотом. В крупном плане — только работа с контактами; режимы датчиков в HUD.</p><p className="tiny">Расположение цепей и паспортные значения — в схеме заказа.</p><MentorGuidance/></div>;
}
