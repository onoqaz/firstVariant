import MeterPanel from './MeterPanel';
import {SLEEP_BRANCHES,SLEEP_LABELS,FUSE_R,sleepChecks,sleepMissingText,type SleepRecord} from './sleepModel';
import type {GameState,Action} from './model';
export const sleepRecordText=(r:SleepRecord)=>r.kind==='clamp'?'Клещи · '+r.value+' мА':r.kind==='status'?'Статус сети · '+(r.value?'спит':'активна'):'mV · '+SLEEP_LABELS[r.branch!]+': '+r.value.toFixed(3)+' мВ';
export default function SleepOrder({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 const checks=sleepChecks(s.sleep||[],s.repaired);return <><div className="card controls sleep-order"><span className="kicker">М05 · М02 №10 · М25</span><h3>Поиск тока покоя</h3><p>Учебная сеть засыпает по внутреннему времени. Токовые клещи измеряют общий ток без разрыва, а падения на трёх модельных предохранителях показывают ветви. Значения и сопротивления условны.</p>
 <div className="task"><strong>Прошло после пробуждения: {s.sleepMinutes||0} учебных минут</strong><span>{s.isolated?'Источник отключён':'Источник подключён'} · проверяй статус, не гадай по времени.</span></div>
 <div className="task" data-testid="sleep-checklist"><b>{s.repaired?'Контроль после ремонта':'Наблюдения до ремонта'} · {checks.filter(c=>c.record).length}/{checks.length}</b>{checks.map(c=><div className="tiny" key={c.label}>{c.record?'✓ ':'○ '}{c.label}</div>)}<span>{sleepMissingText(s.sleep||[],s.repaired)||'Нужные наблюдения записаны.'}</span></div><button className="secondary" onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить учебное питание':'Отключить учебное питание'}</button>
 {s.phase!=='repair'&&<><div className="control-grid" style={{marginTop:8}}><button onClick={()=>run({type:'sleepWake'})}>Пробудить модель</button><button onClick={()=>run({type:'sleepWait'})}>Подождать 20 учебных минут</button></div>
 <MeterPanel state={s} run={run}/><div className="lab-options"><button onClick={()=>run({type:'sleepRecord',kind:'status'})}>Сканер · записать статус сна</button></div>
 <h3>Падение на учебных F</h3>{SLEEP_BRANCHES.map(branch=><div key={branch} className="tune-line"><b>{SLEEP_LABELS[branch]}</b><small>Сопротивление эталона {FUSE_R[branch].toFixed(3)} Ом. Условный ток (мА) = mV / Ом.</small></div>)}</>}
 <div className="journal"><h3>Записи</h3><ol>{(s.sleep||[]).map((r,i)=><li key={i}><span>{sleepRecordText(r)}</span><small>{r.minutes} мин · {r.afterRepair?'после':'до'} ремонта{r.kind==='fuse'&&r.branch?' · '+Math.round(r.value/FUSE_R[r.branch])+' мА расчётно':''}</small></li>)}</ol></div></div>
 {s.phase==='diagnose'&&<div className="card decision"><h3>Вывод</h3><div className="lab-options"><button onClick={()=>run({type:'diagnose',fault:'sleepLeak'})}>Паразитная нагрузка при спящей сети</button><button onClick={()=>run({type:'diagnose',fault:'awakeModule'})}>Учебный аудиомодуль не засыпает</button></div></div>}
 {s.phase==='repair'&&<div className="card decision"><button className="primary" onClick={()=>run({type:'repair',fault:s.guess!})}>{s.guess==='sleepLeak'?'Устранить учебную нагрузку':'Восстановить штатное засыпание модели'}</button></div>}
 {s.phase==='retest'&&<div className="card decision"><button className="primary" onClick={()=>run({type:'finish'})}>Выдать автомобиль</button></div>}
 <button className="hint" onClick={()=>run({type:'hint'})}>Спросить у мастера</button></>;
}
