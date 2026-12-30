import {OrderEvidence} from './OrderEvidence';
import {SENSOR_LABELS as sensorLabels} from './orderEvidence';
import MeterPanel from './MeterPanel';
import {SENSOR_MODES,type SensorRecord} from './sensorModel';
import {POINTS,isSensorCase,type GameState,type Action,type Point} from './model';
import type {KeyboardEvent} from 'react';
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
export default function SensorOrder({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 if(!isSensorCase(s.variant))return null;const mode=s.sensorMode||'A',on=s.lights&&!s.isolated,records=s.sensor||[];
 return <><div className="card controls"><span className="kicker">М21 · М27</span><h3>Два аналоговых входа</h3><OrderEvidence state={s} testId="sensor-checklist"/><p>Под капотом два модельных датчика аналогового положения на разных кронштейнах. Проследи общую опору через жгут, отдельные сигналы и контрольный адаптер ЭБУ. Выбирай те же точки на схеме или в мире.</p>
 <SensorDiagram state={s} run={run}/><p className="tiny">Паспорт этой модели: источник и опора 5 В, массы 0 В; A: 2 / 4 В, B: 1,5 / 3 В в положениях A/B. Сигнал до соединения и на входе должен совпадать.</p>
 <div className="control-grid">{SENSOR_MODES.map(m=><button className={mode===m?'active-control':''} key={m} onClick={()=>run({type:'sensorMode',mode:m})}>Положение датчиков {m}</button>)}</div>
 <div className="control-grid"><button onClick={()=>run({type:'toggleLights'})}>{s.lights?'Остановить датчики':'Включить датчики'}</button><button onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить питание цепи':'Отключить питание цепи'}</button></div>
 <p data-testid="sensor-status">{on?'Сканер: '+(s.repaired?'отклик восстановлен':'сообщение S-A · низкий вход A'):'Входы без рабочего питания'}</p>
 <MeterPanel state={s} run={run}/>{s.phase!=='repair'&&<button className="secondary" onClick={()=>run({type:'sensorRecord',kind:'scan'})}>Записать Сканер: входы A/B</button>}
 {on&&records.length>0&&<p className="tiny" data-testid="sensor-current">Последняя записанная группа: {sensorRecordText(records[records.length-1])}. Для других точек сделай новый замер.</p>}
 <div className="journal"><h3>Доказательства</h3><ol>{records.map((r,i)=><li key={i}><span>{sensorRecordText(r)}</span><small>{r.afterRepair?'после':'до'} ремонта</small></li>)}</ol></div></div>
 {s.phase==='diagnose'&&<div className="card decision"><h3>Вывод</h3><div className="lab-options"><button onClick={()=>run({type:'diagnose',fault:'sensorSignal'})}>Локальная потеря сигнала A в соединении</button><button onClick={()=>run({type:'diagnose',fault:'sharedReference'})}>Потеря общей опоры после источника</button><button onClick={()=>run({type:'sensorDefer'})}>Причина пока не доказана</button></div></div>}
 {s.phase==='repair'&&<button className="primary" onClick={()=>run({type:'repair',fault:s.guess!})}>{s.guess==='sensorSignal'?'Восстановить сигнальный контакт':'Восстановить общую опору'}</button>}
 {s.phase==='retest'&&<button className="primary" onClick={()=>run({type:'finish'})}>Выдать автомобиль</button>}<button className="hint" aria-describedby={s.phase==='diagnose'||s.phase==='retest'?'mentor-hint-state':undefined} onClick={()=>run({type:'hint'})}>Спросить у мастера</button></>;
}
