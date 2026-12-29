import {usesHintLadder,hintProgressText,hintLevel} from './hintLadder';
import type {GameState} from './model';
import {careerEvidence,retestCondition} from './orderEvidence';
import {careerMessage} from './careerCopy';

export function OrderEvidence({state:s,testId='order-checklist'}:{state:GameState;testId?:string}){
 if(s.phase!=='diagnose'&&s.phase!=='retest')return null;
 const after=s.phase==='retest',plan=careerEvidence(s,after),count=plan.rows.filter(r=>r.recorded).length,ladder=usesHintLadder(s.variant);
 return <div className="task order-evidence" data-testid={testId}>
  <b>{after?'Контроль после ремонта':plan.alternative?'Варианты проверки до ремонта':'Доказательства до ремонта'} · {count}/{plan.rows.length}{plan.alternative?' записано (не все обязательны)':''}</b>
  {!ladder&&plan.rows.length>6&&count<plan.rows.length&&<span className="tiny">Следующая незаписанная группа: {plan.rows.find(r=>!r.recorded)?.label}</span>}
  <details open={!ladder&&plan.rows.length<=6?true:undefined} data-testid={ladder?'evidence-detail':undefined}><summary>Точки, режимы и записи</summary>
  {plan.rows.map(r=><div className="evidence-row tiny" key={r.id} data-testid={'evidence-'+r.id} data-recorded={r.recorded?'true':'false'}>
   <strong>{r.recorded?'✓':'○'} {r.label}{r.observed?' · '+r.observed:''}</strong>
   {!r.recorded&&<small>{r.conditions}{r.missingPoints?.length?' · ещё '+r.missingPoints.join(', '):''}</small>}
  </div>)}</details>
  {ladder?<span className="tiny" id="mentor-hint-state" data-testid="mentor-hint-state" data-hint-level={hintLevel(s.mentorHint,s.phase)} aria-live="polite">{hintProgressText(s.mentorHint,s.phase)}</span>:<span className="tiny">{plan.alternative?plan.comparison:count===plan.rows.length?'Все требуемые наблюдения записаны. Сравни результат; одинаковые замеры повторять не нужно.':after?'Нужны новые записи после ремонта, не старые измерения.':plan.comparison}</span>}
  {after&&retestCondition(s)&&<span className="tiny">{retestCondition(s)}</span>}
 </div>;
}
export function OrderFeedback({state:s}:{state:GameState}){
 if(s.phase==='intro'||s.phase==='done')return null;
 return <p className="order-feedback tiny" data-testid="order-feedback" aria-live="polite">{careerMessage(s.message)}</p>;
}
