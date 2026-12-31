import {careerMessage} from './careerCopy';
import {useState} from 'react';
import {PURCHASE_JOBS,PURCHASE_SOURCES,PURCHASE_LABELS,PURCHASE_DECISIONS,DECISION_LABELS,purchaseInitial,type PurchaseAction,type PurchaseReport,type PurchaseSource} from './purchaseCareer';
import {purchaseUnlocked,type GameState} from './model';
const rub=(value:number)=>value.toLocaleString('ru-RU')+' ₽';
const replies:Record<string,string>={
 'P-01':'Валерий: «Теперь понимаю, почему сравнивать цифры без единиц нельзя. Оставлю деньги на независимый осмотр».',
 'P-02':'Ирина: «Не буду спешить. Договорюсь о холодной проверке — лучше потерять день, чем купить неизвестную проблему».',
 'P-03':'Михаил: «Скидка уже не кажется выгодной. Если защитные системы не проверены, такую сделку не продолжу».'
};
function ReportMemo({report,full=false}:{report:PurchaseReport;full?:boolean}){
 const job=PURCHASE_JOBS.find(j=>j.id===report.job);if(!job)return null;
 return <div className="purchase-memo" data-testid={'purchase-memo-'+report.job+(full?'-current':'-archive')}>
  <p><b>Решение: {DECISION_LABELS[report.decision]}</b></p><p>{job.explanation}</p>
  <p>Известная сумма: <b>{rub(report.knownCost)}</b>{report.unknown?' + неизвестные расходы':''}; из бюджета остаётся {rub(report.budget-report.knownCost)} {report.unknown?'до учёта неизвестного. Это не окончательный запас.':'по известной оценке.'}</p>
  {full&&<div className="task"><b>Реакция клиента</b><span>{replies[report.job]}</span></div>}
  <details><summary>На чём основан вывод ({Object.keys(report.answers).length} доказательства)</summary>{job.questions.filter(q=>report.answers[q.id]!==undefined).map(q=><div className="memo-finding" key={q.id}><b>{q.prompt}</b><span>✓ {q.options[report.answers[q.id]]}</span><p>{q.feedback}</p></div>)}</details>
  <details><summary>Сохранённые источники · {report.observed.length}</summary>{report.observed.map(source=><div className="memo-finding" key={source}><b>{PURCHASE_LABELS[source]}</b><p>{job.files[source]}</p></div>)}</details>
 </div>;
}
export default function PurchasePanel({state:s,onAction,onBack,source}:{state:GameState;onAction?:(a:PurchaseAction)=>void;onBack:()=>void;source?:PurchaseSource}){
 const [amount,setAmount]=useState('');
 const state=s.purchaseCareer||purchaseInitial(),job=PURCHASE_JOBS[state.index],unlocked=purchaseUnlocked(s),done=state.reports.length;
 const act=(a:PurchaseAction)=>onAction?.(a);
 if(source)return <div className="card purchase-panel" data-testid={'purchase-physical-'+source}><h2>{PURCHASE_LABELS[source]}</h2>{unlocked&&state.observed.includes(source)?<p>{job.files[source]}</p>:<p>Сначала согласуй объём осмотра с покупателем у машины.</p>}<button className="secondary" data-testid="purchase-close" onClick={onBack}>Вернуться на площадку</button></div>;
 return <div className="card purchase-panel">
  <span className="kicker">М37 · М42 · ПЛОЩАДКА ОСМОТРА</span><h2>Осмотр перед покупкой</h2>
  <p>Не продажа и не ремонт: твой клиент платит за обоснованное независимое заключение. Все автомобили, документы, показатели и цены вымышлены. Никаких реальных оплат или действий с защитой.</p>
  <div className="task"><b>Заказы осмотра · {done}/{PURCHASE_JOBS.length}</b><div className="progress-track"><i style={{width:100*done/PURCHASE_JOBS.length+'%'}}/></div><span>{unlocked?'Игорь Саныч согласовал работу под наставничеством.':'Допуск после 4 основных заказов и 400 XP; посетить площадку можно раньше.'}</span></div>
  {!unlocked?<p data-testid="purchase-locked">Пока закрыто. Выполни базовые заказы, чтобы научиться различать измерение, вывод и неизвестные условия.</p>:<>
   <div className="purchase-brief"><span className="kicker">{job.id} · {job.vehicle}</span><h3>{job.name}</h3><b>Клиент: {job.customer}</b><p>{job.description}</p><div className="purchase-money"><span>Бюджет клиента <b>{rub(job.budget)}</b></span><span>Цена объявления <b>{rub(job.offer)}</b></span></div></div>
   {!onAction&&state.stage!=='done'&&<p>Обсуди заказ с покупателем на площадке во дворе СТО.</p>}
   {state.stage==='brief'&&onAction&&<button className="primary" onClick={()=>act({type:'accept'})}>Согласовать независимый осмотр</button>}
   {state.stage==='work'&&<>
    <h3>Источники · {state.observed.length}/5</h3>
    <p className="tiny">Продавец у машины, история, сканер и смета на столе. Условия осмотра — у автомобиля.</p>
    {PURCHASE_SOURCES.map(source=><div key={source} className="purchase-source"><b data-testid={'purchase-source-'+source}>{state.observed.includes(source)?'✓ ':'○ '}{PURCHASE_LABELS[source]}</b>{state.observed.includes(source)&&<p>{job.files[source]}</p>}</div>)}
    {onAction&&<><div className="purchase-question"><b>Калькулятор известной суммы</b>{state.observed.includes('offer')&&state.observed.includes('cost')?<><label>Цена + известные расходы + резерв (₽)<input data-testid="purchase-amount" inputMode="numeric" type="number" min="0" step="1" value={state.amount??amount} disabled={state.amount!==undefined} onChange={e=>setAmount(e.target.value)}/></label><button data-testid="purchase-calc" disabled={state.amount!==undefined||!amount.trim()} onClick={()=>act({type:'amount',value:Number(amount)})}>{state.amount!==undefined?'✓ Сумма подтверждена':'Проверить расчёт'}</button></>:<small>Сначала нужны предложение и смета.</small>}</div>
    <h3>Выводы · {Object.keys(state.answers).length}/{job.questions.length}</h3>
    {job.questions.map(question=>{const ready=question.sources.every(x=>state.observed.includes(x))&&(question.id!=='cost'||state.amount!==undefined);return <div className="purchase-question" key={question.id}><b>{state.answers[question.id]!==undefined?'✓ ':''}{question.prompt}</b>{!ready?<small>{question.id==='cost'&&state.amount===undefined?'Сначала рассчитай известную сумму.':'Не хватает: '+question.sources.filter(x=>!state.observed.includes(x)).map(x=>PURCHASE_LABELS[x]).join(', ')}</small>:<div className="lab-options">{question.options.map((option,index)=><button type="button" key={index} data-testid={'purchase-answer-'+question.id+'-'+index} className={state.answers[question.id]===index?'active-control':''} onClick={()=>act({type:'answer',id:question.id,option:index})}>{option}</button>)}</div>}</div>})}
    {state.stage==='work'&&<div className="task"><b>Что посоветуешь клиенту?</b><span>Не требуется обвинять продавца. Проверь источники и сформулируй выводы, затем выбери действие.</span><div className="lab-options">{PURCHASE_DECISIONS.map(decision=><button key={decision} data-testid={'purchase-decision-'+decision} onClick={()=>act({type:'decide',decision})}>{DECISION_LABELS[decision]}</button>)}</div></div>}
    </>}
   </>}
   {state.stage==='done'&&<div className="success"><b>✓ Независимый отчёт выдан</b><ReportMemo report={state.reports[state.index]} full/>{state.index<PURCHASE_JOBS.length-1?onAction&&<button className="primary" onClick={()=>{setAmount('');act({type:'next'});}}>Следующий клиент осмотра</button>:<b data-testid="purchase-career-complete">Три самостоятельных осмотра завершены</b>}</div>}
   <div className="message" role="status" data-testid="purchase-message">{state.stage==='done'?'Отчёт сохранён в КПК.':careerMessage(state.message)}</div>
   <h3>Архив независимых отчётов</h3>{!state.reports.length?<p className="tiny">Отчёт появляется только после доказанного решения.</p>:state.reports.map(r=><div className="archive-order purchase-report" key={r.job}><details><summary>{r.job} · {DECISION_LABELS[r.decision]}</summary><ReportMemo report={r}/></details></div>)}
  </>}
  <button className="secondary" data-testid="purchase-close" onClick={onBack}>{onAction?'Вернуться на площадку':'Вернуться в КПК'}</button>
 </div>;
}
