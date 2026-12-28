import {useState} from 'react';
import {PURCHASE_JOBS,PURCHASE_SOURCES,PURCHASE_LABELS,PURCHASE_DECISIONS,DECISION_LABELS,purchaseInitial,purchaseKnownCost,type PurchaseAction} from './purchaseCareer';
import {purchaseUnlocked,type GameState} from './model';
const rub=(value:number)=>value.toLocaleString('ru-RU')+' ₽';
export default function PurchasePanel({state:s,onAction,onBack}:{state:GameState;onAction:(a:PurchaseAction)=>void;onBack:()=>void}){
 const [amount,setAmount]=useState('');
 const state=s.purchaseCareer||purchaseInitial(),job=PURCHASE_JOBS[state.index],unlocked=purchaseUnlocked(s),done=state.reports.length;
 return <div className="card purchase-panel">
  <span className="kicker">М37 · М42 · ПЛОЩАДКА ОСМОТРА</span><h2>Осмотр перед покупкой</h2>
  <p>Не продажа и не ремонт: твой клиент платит за обоснованное независимое заключение. Все автомобили, документы, показатели и цены вымышлены. Никаких реальных оплат или действий с защитой.</p>
  <div className="task"><b>Заказы осмотра · {done}/{PURCHASE_JOBS.length}</b><div className="progress-track"><i style={{width:100*done/PURCHASE_JOBS.length+'%'}}/></div><span>{unlocked?'Игорь Саныч согласовал работу под наставничеством.':'Допуск после 4 основных заказов и 400 XP; посетить площадку можно раньше.'}</span></div>
  {!unlocked?<p data-testid="purchase-locked">Пока закрыто. Выполни базовые заказы, чтобы научиться различать измерение, вывод и неизвестные условия.</p>:<>
   <div className="purchase-brief"><span className="kicker">{job.id} · {job.vehicle}</span><h3>{job.name}</h3><b>Клиент: {job.customer}</b><p>{job.description}</p><div className="purchase-money"><span>Бюджет клиента <b>{rub(job.budget)}</b></span><span>Цена объявления <b>{rub(job.offer)}</b></span></div></div>
   {state.stage==='brief'&&<button className="primary" onClick={()=>onAction({type:'accept'})}>Согласовать независимый осмотр</button>}
   {state.stage!=='brief'&&<>
    <h3>Источники · {state.observed.length}/5</h3>
    <p className="tiny">Продавец у машины, папка истории и сканер у поста, отчёт условий на автомобиле и смета на столике. Можно читать здесь же при управлении без 3D.</p>
    {PURCHASE_SOURCES.map(source=><div key={source} className="purchase-source"><button className={state.observed.includes(source)?'active-control':''} disabled={state.stage==='done'} data-testid={'purchase-source-'+source} onClick={()=>onAction({type:'observe',source})}>{state.observed.includes(source)?'✓ ':'○ '}{PURCHASE_LABELS[source]}</button>{state.observed.includes(source)&&<p>{job.files[source]}</p>}</div>)}
    <div className="purchase-question"><b>Калькулятор известной суммы</b>{state.observed.includes('offer')&&state.observed.includes('cost')?<><label>Цена + известные расходы + резерв (₽)<input data-testid="purchase-amount" inputMode="numeric" type="number" min="0" step="1" value={state.amount??amount} disabled={state.amount!==undefined||state.stage==='done'} onChange={e=>setAmount(e.target.value)}/></label><button data-testid="purchase-calc" disabled={state.amount!==undefined||state.stage==='done'||!amount.trim()} onClick={()=>onAction({type:'amount',value:Number(amount)})}>{state.amount!==undefined?'✓ Сумма подтверждена':'Проверить расчёт'}</button></>:<small>Сначала нужны предложение и смета.</small>}</div>
    <h3>Выводы · {Object.keys(state.answers).length}/{job.questions.length}</h3>
    {job.questions.map(question=>{const ready=question.sources.every(x=>state.observed.includes(x))&&(question.id!=='cost'||state.amount!==undefined);return <div className="purchase-question" key={question.id}><b>{state.answers[question.id]!==undefined?'✓ ':''}{question.prompt}</b>{!ready?<small>{question.id==='cost'&&state.amount===undefined?'Сначала рассчитай известную сумму.':'Не хватает: '+question.sources.filter(x=>!state.observed.includes(x)).map(x=>PURCHASE_LABELS[x]).join(', ')}</small>:<div className="lab-options">{question.options.map((option,index)=><button type="button" key={index} data-testid={'purchase-answer-'+question.id+'-'+index} className={state.answers[question.id]===index?'active-control':''} disabled={state.stage==='done'} onClick={()=>onAction({type:'answer',id:question.id,option:index})}>{option}</button>)}</div>}</div>})}
    {state.stage==='work'&&<div className="task"><b>Что посоветуешь клиенту?</b><span>Не требуется обвинять продавца. Проверь источники и сформулируй выводы, затем выбери действие.</span><div className="lab-options">{PURCHASE_DECISIONS.map(decision=><button key={decision} data-testid={'purchase-decision-'+decision} onClick={()=>onAction({type:'decide',decision})}>{DECISION_LABELS[decision]}</button>)}</div></div>}
    {state.stage==='done'&&<div className="success"><b>✓ Независимый отчёт выдан</b><span>{job.explanation}</span><span>Известная стоимость: {rub(purchaseKnownCost(job))}{job.unknown?' + неизвестные расходы':''}; бюджет {rub(job.budget)}.</span>{state.index<PURCHASE_JOBS.length-1?<button className="primary" onClick={()=>{setAmount('');onAction({type:'next'});}}>Следующий клиент осмотра</button>:<b data-testid="purchase-career-complete">Три самостоятельных осмотра завершены</b>}</div>}
   </>}
   <div className="message" role="status" data-testid="purchase-message">{state.message}</div>
   <h3>Архив независимых отчётов</h3>{!state.reports.length?<p className="tiny">Отчёт появляется только после доказанного решения.</p>:state.reports.map(r=><div className="archive-order purchase-report" key={r.job}><details><summary>{r.job} · {DECISION_LABELS[r.decision]}</summary><p>5 источников · {Object.keys(r.answers).length} выводов. Известная часть {rub(r.knownCost)}{r.unknown?' + неизвестное':''}; бюджет {rub(r.budget)}.</p></details></div>)}
  </>}
  <button className="secondary" onClick={onBack}>Вернуться к основному заказу</button>
 </div>;
}
