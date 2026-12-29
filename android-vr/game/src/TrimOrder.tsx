import {useState} from 'react';
import ScannerConnection from './ScannerConnection';
import {scannerLinked} from './scannerModel';
import MeterPanel from './MeterPanel';
import {OrderEvidence} from './OrderEvidence';
import SmokeTracer from './SmokeTracer';
import type {SmokeSession} from './smokeWorld';
import {trimFixture,trimRecordText,trimNames,TRIM_PIDS,trimMultiplier,type TrimPid,type TrimMode} from './engineEvidenceModel';
import {isMixtureCase,type GameState,type Action} from './model';
import {recordText} from './MixtureOrder';
import type {Point} from './model';
const points:[Point,string,number,number][]=[['trimSource','Источник +',55,47],['trimFeed','Вход нагрузки',209,47],['trimGround','Возврат',209,116]];
export function TrimSupplyDiagram({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 return <svg viewBox="0 0 320 150" className="scope-plot trim-circuit" aria-label="Низковольтная модель цепи подачи, точки мультиметра" role="group">
 <g stroke="#91aca4" fill="none" strokeWidth="2"><path d="M55 47H209V65 M209 102V116H55V74 M55 47V66 M40 66H70 M46 74H64"/><rect x="190" y="65" width="38" height="37" rx="4" fill="#2b4143"/></g>
 <text x="132" y="35" textAnchor="middle" fontSize="11">Питающая ветвь</text><text x="209" y="87" textAnchor="middle" fontSize="10">Р</text>
 {points.map(([point,label,x,y])=><g key={point} data-testid={'trim-node-'+point} aria-label={label} role="button" tabIndex={0} onClick={()=>run({type:'probe',point})} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();run({type:'probe',point});}}}><rect x={x-45} y={y-20} width="90" height="40" rx="5" fill="transparent" stroke={s.red===point?'#f08f83':s.black===point?'#99afc1':'transparent'}/><circle cx={x} cy={y} r="9" fill={s.red===point?'#d16e60':s.black===point?'#87aabb':'#d6c186'}/><text pointerEvents="none" x={x} y={y===47?y-14:y+19} textAnchor="middle" fontSize="11" fill="#d8e6db">{label}</text></g>)}
 <text x="300" y="143" textAnchor="end" fontSize="9" fill="#9eb3ae">Эквивалент нагрузки, не распиновка насоса</text></svg>;
}
export default function TrimOrder({state:s,run,smoke}:{state:GameState;run:(a:Action)=>void;smoke:SmokeSession}){
 const [pid,setPid]=useState<TrimPid>('stft');
 if(!isMixtureCase(s.variant)||!s.trim)return null;
 const {mode,bank,adaptedModes,records}=s.trim,active=s.lights&&!s.isolated,working=s.phase!=='repair',adapted=adaptedModes.includes(mode as 'idle'|'load'),f=trimFixture(s.variant,s.repaired,mode,adapted),linked=scannerLinked(s),valid=active&&linked&&f.closed&&bank==='B1';
 const fmt=(p:TrimPid,value:number)=>p==='stft'||p==='ltft'?(value>0?'+':'')+value+' %':p==='upstream'?value.toFixed(2):value+' у. е.';
 return <><section className="card controls mixture" data-testid="trim-order"><h3>Топливные коррекции · поток данных</h3>
 <p>Однобанковая MAF-модель. B1S1 — управляющая обратная связь, показана λ, а не напряжение. Знак поправки — действие ЭБУ, а не готовое объяснение причины.</p>
 <div className="control-grid"><button className={active?'active-control':''} onClick={()=>run({type:'toggleLights'})}>{s.lights?'Остановить двигатель':'Запустить двигатель'}</button><button onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить питание цепи':'Отключить питание цепи'}</button></div>
 {working&&<>{s.scanner&&<ScannerConnection state={s} run={run}/>}<div className="engine-live" data-testid="trim-scanner"><span className="kicker">СКАНЕР · PID LIVE DATA</span><div className="control-grid">{(['warmup','idle','load'] as TrimMode[]).map(m=><button key={m} aria-pressed={mode===m} className={mode===m?'active-control':''} data-testid={'trim-mode-'+m} onClick={()=>run({type:'trimMode',mode:m})}>{m==='warmup'?'Прогрев / open loop':m==='idle'?'A · ХХ':'B · нагрузка'}</button>)}</div>
 <div className="control-grid">{(['B1','B2'] as const).map(b=><button key={b} aria-pressed={b===bank} className={b===bank?'active-control':''} data-testid={'trim-bank-'+b} onClick={()=>run({type:'trimBank',bank:b})}>{b}</button>)}</div>
 <p data-testid="trim-loop" className={'scope-capture-status'+(valid?' scope-ready':'')}>{!linked?'Связь не активна · подключи адаптер и выбери ЭБУ':!active?(s.scanner?'Связь установлена · двигатель остановлен, коррекции недоступны':'Связь не активна'):bank==='B2'?'B2 — не поддерживается этой моделью':f.closed?'CLOSED LOOP · данные актуальны':'OPEN LOOP · коррекции невалидны для сравнения'}</p>
 <div className="engine-context">{active&&linked?f.rpm+' об/мин · '+f.temp+' °C · нагрузка '+f.load+'%':'—'}</div>
 <div role="group" aria-label="Выбор PID" className="trim-pids">{TRIM_PIDS.map(p=><button key={p} data-testid={'trim-pid-'+p} aria-pressed={pid===p} className={pid===p?'active-control':''} onClick={()=>setPid(p)}><span>{trimNames[p]}</span><strong>{valid?fmt(p,f[p]):'—'}</strong></button>)}</div>
 <button data-testid="trim-capture" className="primary" onClick={()=>run({type:'trimCapture',pid})}>Записать выбранный PID</button>
 <div className="task"><span>Условный коэффициент подачи этой модели: (1 + STFT/100) × (1 + LTFT/100).</span><strong data-testid="trim-factor">{valid?trimMultiplier(f.stft,f.ltft).toFixed(4):'—'}</strong><p>Поправки могут частично компенсировать ошибку, а λ оставаться близкой к цели. Сравни оба режима и независимый тест.</p></div>
 {s.repaired&&valid&&<div className="task"><b>{adapted?'Документированный цикл этой ячейки завершён':'Учтена сохранённая LTFT'}</b><span>После согласованного ремонта в этой модели отдельно подтверждается стабилизация каждой ячейки. Это не сброс адаптации и не универсальная процедура.</span>{!adapted&&<button data-testid="trim-adapt" onClick={()=>run({type:'trimAdapt'})}>Подтвердить завершение цикла модели</button>}</div>}
 </div>
 <section className="scope-secondary"><h4>Независимый тест подачи</h4><p>Нормализованный отчёт другого измерительного поста: запрос и фактическая подача. Это не реальное давление и не подключение к топливу.</p><div className="engine-cell" data-testid="trim-flow"><b>{active&&f.closed?'Запрос '+f.request+' / факт '+f.actual:'Нужно активировать сравнимый режим A или B'}</b><button onClick={()=>run({type:'trimFlow'})}>Записать независимый отчёт подачи</button></div>
 <h4>Питающая ветвь нагрузки</h4><p>В условной цепи 12 В проверь источник, вход нагрузки и падение на питающем участке под выбранным режимом. Не подключайся к топливной системе реальной машины.</p><TrimSupplyDiagram state={s} run={run}/><MeterPanel state={s} run={run}/></section>
 <SmokeTracer key={s.seed+'-'+s.repaired} fault={s.variant} repaired={s.repaired} session={smoke} rows={s.mixture||[]}/></>}
 {!working&&<div className="control-grid"><button onClick={()=>run({type:'clearProbes'})}>Снять щупы</button><button onClick={()=>run({type:'returnTool'})}>Вернуть мультиметр</button></div>}
 <OrderEvidence state={s} testId="mixture-checklist"/>
 <div className="journal"><h3>Записи</h3><ol>{records.map((r,i)=><li key={'trim'+i}><span>{trimRecordText(r)}</span><small>{r.afterRepair?'после':'до'} ремонта</small></li>)}{(s.mixture||[]).map((r,i)=><li key={'old'+i}><span>{recordText(r)}</span><small>{r.afterRepair?'после':'до'} ремонта</small></li>)}</ol></div></section>
 {s.phase==='diagnose'&&<div className="card decision"><h3>Вывод</h3><div className="lab-options"><button onClick={()=>run({type:'diagnose',fault:'intakeLeak'})}>Неучтённый воздух во впуске</button><button onClick={()=>run({type:'diagnose',fault:'fuelSupply'})}>Подтверждена потеря подачи под нагрузкой</button></div></div>}
 {s.phase==='repair'&&<div className="card decision"><p>Устрани только доказанный дефект на модели; профильный ремонт топливной части в реальности.</p><button className="primary" onClick={()=>run({type:'repair',fault:s.guess!})}>{s.guess==='intakeLeak'?'Восстановить подтверждённый участок впуска':'Восстановить доказанную питающую ветвь'}</button></div>}
 {s.phase==='retest'&&<div className="card decision"><button className="primary" onClick={()=>run({type:'finish'})}>Выдать автомобиль</button></div>}
 <button className="hint" aria-describedby={s.phase==='diagnose'||s.phase==='retest'?'mentor-hint-state':undefined} onClick={()=>run({type:'hint'})}>Спросить у мастера</button></>;
}