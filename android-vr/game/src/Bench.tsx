import {useReducer,useState} from 'react';
import {benchReadings,benchFixture,type BenchFault} from './benchModel';
import LabMeter,{LabTerminal,labRecordText} from './LabMeter';
import {labMeterInitial,labMeterReduce} from './labMeter';
const choices:Record<BenchFault,string>={good:'Исправный',resistance:'Потери',open:'Обрыв'};
const points={source:'1 · плюс источника',output:'2 · после контакта',load:'3 · плюс нагрузки',gnd:'4 · общий возврат'};
const wires={branch:'Один провод нагрузки',pair:'Оба провода нагрузки'};
export default function Bench(){
 const [mode,setMode]=useState<BenchFault>('good'),[loaded,setLoaded]=useState(false);
 const [meter,dispatch]=useReducer(labMeterReduce,undefined,labMeterInitial);
 const [records,setRecords]=useState<string[]>([]);
 const r=benchReadings(mode,loaded);
 return <div className="card bench">
  <span className="kicker">САМОСТОЯТЕЛЬНАЯ ТРЕНИРОВКА · 12 В</span>
  <h2>Падение напряжения</h2><p>Сравни исправную цепь, переходное сопротивление 6 Ом и разрыв. Нагрузка 6 Ом подключается отдельным выключателем. Показания получаешь прибором на условных клеммах.</p>
  <div className="bench-mode">{(Object.keys(choices) as BenchFault[]).map(k=><button key={k} className={k===mode?'active-control':''} onClick={()=>setMode(k)}>{choices[k]}</button>)}</div>
  <button className="primary" onClick={()=>setLoaded(!loaded)}>{loaded?'Отключить нагрузку':'Подключить нагрузку'}</button>
  <svg className="bench-diagram lab-wiring" viewBox="0 0 310 155" role="img" aria-label="Схема источника, контакта, выключателя и нагрузки">
    <path d="M30 40H100 M30 40V70 M30 90V120H280V92 M280 70V40H205 M150 40H185"/>
    <line x1="12" y1="70" x2="48" y2="70"/><line x1="20" y1="90" x2="40" y2="90"/>
    {mode==='open'?<><circle cx="100" cy="40" r="3" fill="#cf8267"/><circle cx="150" cy="40" r="3" fill="#cf8267"/><line x1="100" y1="40" x2="143" y2="23"/></>:<rect x="100" y="32" width="50" height="16" rx="2" fill={mode==='resistance'?'#ab754b':'#567777'} stroke="#b8c9bc"/>}
    <line x1="185" y1="40" x2="205" y2={loaded?40:23}/>
    <circle cx="280" cy="81" r="12" fill={r.loadPower>0?'#e2b96a':'#3c4848'} stroke="#bac7b8"/>
    <text x="8" y="20">12 В</text><text x="89" y="64">Контакт</text><text x="177" y="64">Выключатель</text><text x="240" y="105">6 Ом</text>
    {([['source','1',65,40],['output','2',165,40],['load','3',250,40],['gnd','4',150,120]] as const).map(([id,label,x,y])=><LabTerminal key={id} {...{id,label,x,y}} state={meter} dispatch={dispatch}/>)}
    <g role="button" aria-label="Охватить один провод" aria-disabled={meter.mode!=='clamp'} tabIndex={meter.mode==='clamp'?0:-1} className="lab-terminal" onClick={()=>dispatch({type:'clamp',wire:'branch'})} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();dispatch({type:'clamp',wire:'branch'})}}}><ellipse cx="280" cy="55" rx="17" ry="7" fill="none" stroke={meter.wire==='branch'?'#f5c16f':'#759a97'} strokeWidth="3"/><text x="227" y="24">◎ провод</text></g>
  </svg>
  <LabMeter state={meter} dispatch={dispatch} fixture={benchFixture(mode,loaded)} pointLabels={points} wireLabels={wires} records={records} onRecord={(value,s)=>setRecords(old=>[...new Set([...old,choices[mode]+' · '+(loaded?'под нагрузкой':'без нагрузки')+' · '+labRecordText(value,s,points,wires)])])}/>
  <p>{mode==='open'?'В модели узел после обрыва имеет нулевой потенциал через условную подтяжку; реальный плавающий узел требует проверки схемы.':loaded?'Измерь между концами контакта, затем на нагрузке и сравни ток.':'Проверь выход без нагрузки и сравни тот же участок после подключения нагрузки.'}</p>
  <p className="tiny">Расчёт: P = U × I, если измерения относятся к одной нагрузке в том же режиме. Модель линейная, реальная нить меняет сопротивление с температурой.</p>
 </div>;
}
