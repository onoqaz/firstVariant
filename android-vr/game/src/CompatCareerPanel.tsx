import CompatFitmentPanel from './CompatFitmentPanel';
import {gaugeText,fitLogicText} from './compatFitment';
import {careerMessage} from './careerCopy';
import {COMPAT_JOBS,METHOD_LABELS,SETUP_LABELS,TESTS,TEST_LABELS,compatInitial,compatCost,type CompatAction,type CompatMethod,type CompatSetup} from './compatCareer';
import {type GameState,compatUnlocked} from './model';
import {yardDonorFor} from './donorYard';
import {text} from './data/texts';
export default function CompatCareerPanel({state:s,onAction,physical=false}:{state:GameState;onAction:(a:CompatAction)=>void;physical?:boolean}){
 const career=s.compatCareer||compatInitial(),job=COMPAT_JOBS[career.index],part=job.parts.find(x=>x.id===career.selected);
 if(!compatUnlocked(s))return <div className="card"><span className="kicker">М40 · М41 · МАСТЕР-ЭКСПЕРТ</span><h2>Колхозим по уму</h2><p>Сергей: сперва научись доказывать неисправности. Специализация откроется после 20 основных заказов и 2000 XP. В тренировке она не начисляет средства.</p><p data-testid="compat-locked">Доступ пока закрыт</p></div>;
 return <div className="card compat"><span className="kicker">М40 · М41 · {physical?'ВТОРАЯ ЖИЗНЬ':'РАДИАТОР / СТО'}</span><h2>Колхозим по уму</h2><p>Каталог доноров и испытательный стенд для некритичных функций.</p>{s.debugActivity==='compatibility'&&<p data-testid="compat-debug-note">DEBUG: отдельная карточка, без XP и изменения карьеры.</p>}
 <h3>{job.id} · {job.name}</h3><p>{job.brief}</p><div className="task"><b>Бюджет {job.budget} ₽ (игровые)</b><span>{s.debugActivity==='compatibility'?'Отдельная карточка DEBUG.':'Закрыто '+career.reports.length+'/'+COMPAT_JOBS.length+'.'} Экономия только после совместимости.</span></div>
 {career.stage==='brief'&&<button className="primary" onClick={()=>onAction({type:'accept'})}>Согласовать требования клиента</button>}
 {career.stage==='work'&&job.safety&&<div className="lab-options"><button onClick={()=>onAction({type:'review'})}>Проверить допустимость работ</button><button onClick={()=>onAction({type:'refer'})}>Обосновать отказ и направить в сервис</button></div>}
 {career.stage==='work'&&!job.safety&&<>
 <div className="task"><b>Техническое задание стенда</b><span>{job.voltage} В · логика {job.logic} · разъём {job.connector} · крепление {job.mount}</span><span>Номинал / пик: {job.current}/{job.peak} А · предел {job.maxHeat} °C · покой ≤ {job.maxOff} мА · {job.minCycles} циклов. Только заданные условия.</span></div>
 <h3>Донорский каталог</h3><div className="lab-options">{job.parts.map(c=>{
  const selected=part?.id===c.id,details=<><b>{c.id} · {c.name}</b><br/><small>{c.voltage} В · {c.logic} · {c.connector}/{c.mount} · цена {c.part} ₽</small></>;
  return physical&&yardDonorFor(job.id,c.id)?<div className="task" key={c.id} data-testid={'compat-part-'+c.id} data-selected={String(selected)}>{details}<small>{selected?text('text.world.donorJournal.selected'):text('text.world.donorJournal.onYard')}</small></div>:<button key={c.id} data-testid={'compat-part-'+c.id} className={selected?'active-control':''} onClick={()=>onAction({type:'select',id:c.id})}>{details}</button>;
 })}</div>
 {part&&<><div className="task"><b>{part.id} · {part.name}</b><span>{part.note}</span><span>Допуск {part.steady}/{part.peak} А, документы: {part.docs?'есть':'не подтверждены'}. Защита: {part.protection?'свойства заявлены':'не подтверждена'}.</span><span>Цена детали {part.part} + адаптация {part.adapter} + работа {part.labor} + проверки {part.testing} + доставка {part.delivery} = <strong data-testid="compat-total">{compatCost(part)} ₽</strong></span><small>Остаток бюджета: {job.budget-compatCost(part)} ₽. Плата за весь заказ, не только деталь.</small></div>
 <h3>Способ сопряжения</h3><div className="lab-options">{Object.entries(SETUP_LABELS).map(([id,label])=><button key={id} className={career.setup===id?'active-control':''} onClick={()=>onAction({type:'setup',value:id as CompatSetup})}>{label}</button>)}</div>
 {career.fitment&&<CompatFitmentPanel career={career} job={job} candidate={part} onAction={onAction}/>}
 <h3>Тип решения</h3><div className="lab-options">{Object.entries(METHOD_LABELS).map(([id,label])=><button key={id} className={career.method===id?'active-control':''} onClick={()=>onAction({type:'method',value:id as CompatMethod})}>{label}</button>)}</div>
 <button className="primary" onClick={()=>onAction({type:'review'})}>Заполнить паспорт совместимости</button>
 <h3>Испытания на стенде</h3><div className="lab-options">{TESTS.map(test=><button key={test} onClick={()=>onAction({type:'test',test})}>Испытать: {TEST_LABELS[test]}</button>)}</div>
 <ol className="known-list">{career.tests.map(t=><li key={t.test} className={t.pass?'known':''}>{t.pass?'✓':'×'} {TEST_LABELS[t.test]} · {t.detail}</li>)}</ol>
 <button className="primary" onClick={()=>onAction({type:'submit'})}>Сдать обоснованную замену</button></>}
 </>}
 {career.passport.length>0&&<div className="task" data-testid="compat-passport"><b>Паспорт</b>{career.passport.map(c=><span key={c.label}>{c.pass?'✓':'×'} {c.label}: {c.detail}</span>)}</div>}
 <p className="message" data-testid="compat-message" role="status">{careerMessage(career.message)}</p>
 {career.stage==='done'&&<div className="success"><b>✓ Отчёт сохранён</b>{s.debugActivity==='compatibility'?<span data-testid="compat-debug-complete">DEBUG · отчёт завершён, XP не начислен</span>:career.index<COMPAT_JOBS.length-1?<button className="primary" onClick={()=>onAction({type:'next'})}>Следующий заказ совместимости</button>:<span data-testid="compat-career-complete">Специализация завершена</span>}</div>}
 <h3>Каталог доказанных решений</h3>{career.reports.length===0?<p>Пока нет закрытых заказов.</p>:career.reports.map(r=><div className="archive-order" key={r.job}><details><summary>{r.job} · {r.method==='refusal'?'Обоснованный отказ':METHOD_LABELS[r.method]} · {r.candidate||'без установки'} · {r.cost} ₽</summary><p>Бюджет {r.budget} ₽ · {SETUP_LABELS[r.setup]}</p><ol>{r.passport.map(c=><li key={c.label}>{c.pass?'✓':'×'} {c.label}: {c.detail}</li>)}{r.tests.map(t=><li key={t.test}>{t.pass?'✓':'×'} {TEST_LABELS[t.test]}: {t.detail}</li>)}{r.fitment?.gauges.map(g=><li key={g.surface+g.feature}>{gaugeText(g)}</li>)}{r.fitment?.logic.map(r=><li key={r.command}>{fitLogicText(r)}</li>)}</ol></details></div>)}
 </div>;
}
