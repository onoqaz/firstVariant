import {SMOKE_ZONES,type MixtureRecord} from './advancedModel';
import {type GameState,type Action} from './model';
export const recordText=(r:MixtureRecord)=>r.kind==='scan'?'Сканер · '+(r.target==='idle'?'холостой ход':'нагрузка')+' · коррекция +'+r.value+'%':r.kind==='smoke'?'Трассер · '+r.target+' · '+(r.value?'выход виден':'выход не обнаружен'):'Стенд подачи · индекс '+r.value+'/100';
export default function MixtureOrder({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 const rows=s.mixture||[];
 return <><div className="card controls mixture"><h3>Учебная модель двигателя</h3><p>Параметры условны, не нормы реальной машины. Сканер и индекс подачи фиксируются на работающей модели. Герметичность — только при остановленной и изолированной модели.</p>
 <div className="control-grid"><button className={s.lights?'active-control':''} onClick={()=>run({type:'toggleLights'})}>{s.lights?'Остановить учебный двигатель':'Запустить учебный двигатель'}</button><button onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить учебное питание':'Отключить учебное питание'}</button></div>
 {s.phase!=='repair'&&<><h3>Сканер и подача</h3><div className="lab-options"><button onClick={()=>run({type:'scanMixture',regime:'idle'})}>Записать коррекцию на холостом ходу</button><button onClick={()=>run({type:'scanMixture',regime:'load'})}>Записать коррекцию под нагрузкой</button><button onClick={()=>run({type:'fuelMixture'})}>Записать учебный индекс подачи</button></div>
 <h3>Виртуальная проверка герметичности</h3><div className="lab-options">{SMOKE_ZONES.map(z=><button key={z} onClick={()=>run({type:'smokeMixture',zone:z})}>Трассер: {z}</button>)}</div></>}
 {rows.length>0&&<div className="journal"><h3>Записи текущего заказа</h3><ol>{rows.map((r,i)=><li key={i}><span>{recordText(r)}</span><small>{r.afterRepair?'после':'до'} ремонта</small></li>)}</ol></div>}
 </div>
 {s.phase==='diagnose'&&<div className="card decision"><h3>Гипотеза</h3><div className="lab-options"><button onClick={()=>run({type:'diagnose',fault:'intakeLeak'})}>Неучтённый воздух</button><button onClick={()=>run({type:'diagnose',fault:'fuelSupply'})}>Недостаточная учебная подача</button></div></div>}
 {s.phase==='repair'&&<div className="card decision"><h3>Учебный ремонт</h3><button className="primary" onClick={()=>run({type:'repair',fault:s.guess!})}>{s.guess==='intakeLeak'?'Устранить виртуальную негерметичность':'Восстановить условную подачу'}</button></div>}
 {s.phase==='retest'&&<div className="card decision"><button className="primary" onClick={()=>run({type:'finish'})}>Выдать автомобиль</button></div>}
 <button className="hint" onClick={()=>run({type:'hint'})}>Спросить у мастера</button></>;
}
