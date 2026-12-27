import {useState} from 'react';
import {benchReadings,type BenchFault} from './benchModel';
const choices:Record<BenchFault,string>={good:'Исправный',resistance:'Потери',open:'Обрыв'};
export default function Bench(){
 const [mode,setMode]=useState<BenchFault>('good');
 const [loaded,setLoaded]=useState(false);
 const r=benchReadings(mode,loaded);
 return <div className="card bench">
  <span className="kicker">САМОСТОЯТЕЛЬНАЯ ТРЕНИРОВКА · 12 В</span>
  <h2>Падение напряжения</h2><p>Сравни исправную цепь, переходное сопротивление 6 Ом и разрыв. Нагрузка 6 Ом подключается отдельным выключателем. Это независимый учебный стенд, не автомобиль.</p>
  <div className="bench-mode">{(Object.keys(choices) as BenchFault[]).map(k=><button key={k} className={k===mode?'active-control':''} onClick={()=>setMode(k)}>{choices[k]}</button>)}</div>
  <button className="primary" onClick={()=>setLoaded(!loaded)}>{loaded?'Отключить нагрузку':'Подключить нагрузку'}</button>
  <svg className="bench-diagram" viewBox="0 0 310 140" role="img" aria-label="Схема источника, контакта, выключателя и нагрузки">
    <path d="M30 40H100 M30 40V70 M30 90V120H280V92 M280 70V40H205 M150 40H185"/>
    <line x1="12" y1="70" x2="48" y2="70"/><line x1="20" y1="90" x2="40" y2="90"/>
    {mode==='open'?<><circle cx="100" cy="40" r="3" fill="#cf8267"/><circle cx="150" cy="40" r="3" fill="#cf8267"/><line x1="100" y1="40" x2="143" y2="23"/></>:<rect x="100" y="32" width="50" height="16" rx="2" fill={mode==='resistance'?'#ab754b':'#567777'} stroke="#b8c9bc"/>}
    <line x1="185" y1="40" x2="205" y2={loaded?40:23}/>
    <circle cx="280" cy="81" r="12" fill={r.loadPower>0?'#e2b96a':'#3c4848'} stroke="#bac7b8"/>
    <text x="8" y="20">12 В</text><text x="89" y="64">Контакт</text><text x="177" y="64">Нагрузка</text><text x="240" y="105">6 Ом</text>
  </svg>
  <div className="bench-display"><div><small>Источник</small><strong>{r.source.toFixed(2)} В</strong></div><div><small>Падение на контакте</small><strong data-testid="bench-drop">{r.contact.toFixed(2)} В</strong></div><div><small>Узел после контакта</small><strong data-testid="bench-out">{r.output.toFixed(2)} В</strong></div><div><small>Ток цепи</small><strong data-testid="bench-current">{r.current.toFixed(2)} А</strong></div><div><small>Мощность нагрузки</small><strong>{r.loadPower.toFixed(2)} Вт</strong></div></div>
  <p>{mode==='open'?'Ток равен нулю. В модели узел после обрыва имеет нулевой потенциал через условную подтяжку; реальный плавающий узел требует проверки схемы.':loaded?'Под нагрузкой сопротивление создаёт падение напряжения. Измерь именно между двумя концами контакта.':'Без нагрузки ток равен нулю, поэтому даже плохой контакт показывает полное напряжение на выходе.'}</p>
  <p className="tiny">Модель линейная: сопротивление лампы условно постоянно; реальная нить меняет сопротивление с температурой.</p>
 </div>;
}
