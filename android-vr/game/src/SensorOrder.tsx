import MeterPanel from './MeterPanel';
import {SENSOR_POINTS,sensorPartialValues} from './instrument';
import {POINTS} from './model';
import {SENSOR_KINDS,SENSOR_MODES,type SensorRecord,type SensorKind} from './sensorModel';
import {isSensorCase,type GameState,type Action} from './model';
export const sensorLabels:Record<SensorKind,string>={scan:'Сканер: входы A/B',reference:'Опора: источник / A / B',ground:'Масса: A / B',signalA:'Канал A: датчик / вход',signalB:'Канал B: датчик / вход'};
export const sensorRecordText=(r:SensorRecord)=>sensorLabels[r.kind]+': '+r.values.map(v=>v.toFixed(2)).join(' / ')+' В · режим '+r.mode;
export function SensorDiagram(){
 return <svg className="scope-plot" viewBox="0 0 320 220" role="img" aria-label="Учебная общая опора и две независимые сигнальные ветви">
  <g stroke="#9ab9ac" strokeWidth="2" fill="none"><path d="M160 34V55H80V80M160 55H240V80"/><path d="M80 112V140H65V172M240 112V140H255V172"/><path d="M110 112V131H210V112M160 131V150"/></g>
  <g fill="#344f50" stroke="#a4b9ae"><rect x="103" y="8" width="114" height="26" rx="4"/><rect x="26" y="80" width="108" height="32" rx="4"/><rect x="186" y="80" width="108" height="32" rx="4"/><rect x="24" y="172" width="272" height="34" rx="4"/></g>
  <g textAnchor="middle"><text x="160" y="25">Источник 5 В</text><text x="160" y="50">Общая опора</text><text x="80" y="100">Датчик A</text><text x="240" y="100">Датчик B</text><text x="160" y="165">Масса</text><text x="65" y="190">Вход A</text><text x="255" y="190">Вход B</text><text x="160" y="202">Учебный контроллер</text></g>
 </svg>;
}
export default function SensorOrder({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 if(!isSensorCase(s.variant))return null;const mode=s.sensorMode||'A',on=s.lights&&!s.isolated,records=s.sensor||[];
 return <><div className="card controls"><span className="kicker">М21 · М27</span><h3>Два аналоговых входа</h3><p>Жалоба сканера указывает на вход A, а не на конкретную деталь. Исследуй обе ветви при двух заданных положениях учебных датчиков. Это условный стенд, не распиновка реального ЭБУ.</p>
 <SensorDiagram/><p className="tiny">Эталон стенда: источник и опора 5 В, массы 0 В; A: 2 / 4 В, B: 1,5 / 3 В в положениях A/B. Сигнал до соединения и на входе должен совпадать.</p>
 <div className="control-grid">{SENSOR_MODES.map(m=><button className={mode===m?'active-control':''} key={m} onClick={()=>run({type:'sensorMode',mode:m})}>Положение датчиков {m}</button>)}</div>
 <div className="control-grid"><button onClick={()=>run({type:'toggleLights'})}>{s.lights?'Остановить учебные датчики':'Включить учебные датчики'}</button><button onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить учебное питание':'Отключить учебное питание'}</button></div>
 <p data-testid="sensor-status">{on?'Сканер: '+(s.repaired?'отклик восстановлен':'учебное сообщение S-A · низкий вход A'):'Учебные входы без рабочего питания'}</p>
 <MeterPanel state={s} run={run}/>{s.phase!=='repair'&&<><button className="secondary" onClick={()=>run({type:'sensorRecord',kind:'scan'})}>Записать Сканер: входы A/B</button><div className="task" data-testid="sensor-checklist"><b>Доказательства · {records.filter(r=>r.afterRepair===s.repaired).length}/10 групп · режим {mode}</b><div className="tiny">{records.some(r=>r.kind==='scan'&&r.mode===mode&&r.afterRepair===s.repaired)?'✓':'○'} Сканер A/B</div>{(Object.keys(SENSOR_POINTS) as (keyof typeof SENSOR_POINTS)[]).map(kind=>{const old=records.find(r=>r.kind===kind&&r.mode===mode&&r.afterRepair===s.repaired);const vals=sensorPartialValues(s.instrumentReadings||[],mode,s.repaired,kind).map((v,i)=>v??old?.values[i]??null);return <div key={kind}><strong>{sensorLabels[kind]}</strong>{SENSOR_POINTS[kind].map((point,i)=><div className="tiny" key={point}>{vals[i]===null?'○':'✓ '+vals[i]?.toFixed(2)+' В ·'} {POINTS[point]}</div>)}</div>})}</div></>}
 {on&&records.length>0&&<p className="tiny" data-testid="sensor-current">Последняя записанная группа: {sensorRecordText(records[records.length-1])}. Для других точек сделай новый замер.</p>}
 <div className="journal"><h3>Доказательства</h3><ol>{records.map((r,i)=><li key={i}><span>{sensorRecordText(r)}</span><small>{r.afterRepair?'после':'до'} ремонта</small></li>)}</ol></div></div>
 {s.phase==='diagnose'&&<div className="card decision"><h3>Вывод</h3><div className="lab-options"><button onClick={()=>run({type:'diagnose',fault:'sensorSignal'})}>Локальная потеря сигнала A в соединении</button><button onClick={()=>run({type:'diagnose',fault:'sharedReference'})}>Потеря общей опоры после источника</button><button onClick={()=>run({type:'sensorDefer'})}>Причина пока не доказана</button></div></div>}
 {s.phase==='repair'&&<button className="primary" onClick={()=>run({type:'repair',fault:s.guess!})}>{s.guess==='sensorSignal'?'Восстановить учебный сигнальный контакт':'Восстановить учебную общую опору'}</button>}
 {s.phase==='retest'&&<button className="primary" onClick={()=>run({type:'finish'})}>Выдать автомобиль</button>}<button className="hint" onClick={()=>run({type:'hint'})}>Спросить у мастера</button></>;
}
