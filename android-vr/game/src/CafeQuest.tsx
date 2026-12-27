import {cafeInitial,type CafeAction} from './cafeQuest';
import type {GameState} from './model';
const labels={source:'Источник',inspect:'Внешний осмотр',rest:'Нагрузка A',move:'Нагрузка B'};
export default function CafeQuest({state,onAction}:{state:GameState;onAction:(a:CafeAction)=>void}){
 const s=state.cafeQuest||cafeInitial();
 return <div className="card cafe-quest"><span className="kicker">ЛЕНА · КАФЕ «У ПОВОРОТА»</span><h2>Пропадает питание</h2><p>Небольшая необязательная задача после знакомства. Вымышленный 5-вольтовый стенд, не ремонт реального зарядного устройства.</p>
 {s.phase==='offered'&&<button className="primary" onClick={()=>onAction('accept')}>Помочь Лене</button>}
 {(s.phase==='diagnose'||s.phase==='retest')&&<div className="lab-options"><button onClick={()=>onAction('inspect')}>Осмотреть учебный кабель</button><button onClick={()=>onAction('source')}>Измерить учебный источник</button><button onClick={()=>onAction('rest')}>Показание нагрузки, положение A</button><button onClick={()=>onAction('move')}>Показание нагрузки, положение B</button></div>}
 {s.phase==='diagnose'&&<button className="primary" onClick={()=>onAction('conclude')}>Обосновать дефект кабеля</button>}
 {s.phase==='repair'&&<button className="primary" onClick={()=>onAction('repair')}>Условно заменить учебный кабель</button>}
 {s.phase==='retest'&&<button className="primary" onClick={()=>onAction('finish')}>Закрыть задачу Лены</button>}
 {s.phase==='done'&&<div className="success" data-testid="cafe-complete"><b>✓ Задача закрыта</b><span>Не обязательная для сюжетной кампании.</span></div>}
 <div className="message" data-testid="cafe-message">{s.message}</div>
 <div className="journal"><h3>Записи</h3><ol>{s.records.map((r,i)=><li key={i}><span>{labels[r.kind]} · {r.value===null?'осмотр':r.value.toFixed(2)+' В'}</span><small>{r.afterRepair?'после':'до'} замены</small></li>)}</ol></div>
 </div>;
}
