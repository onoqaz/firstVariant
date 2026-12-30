import type {ReactNode} from 'react';
import {hintProgressText,hintLevel} from './hintLadder';
import type {GameState} from './model';
import {careerEvidence,retestCondition} from './orderEvidence';
import {careerMessage} from './careerCopy';

export function EvidenceDetails({state:s,children}:{state:GameState;children:ReactNode}){
 const active=s.phase==='diagnose'||s.phase==='retest';
 return <><details key={s.phase} data-testid="evidence-detail"><summary>Точки, режимы и записи</summary>{children}</details>{active&&<span className="tiny" id="mentor-hint-state" data-testid="mentor-hint-state" data-hint-level={hintLevel(s.mentorHint,s.phase)} aria-live="polite">{hintProgressText(s.mentorHint,s.phase)}</span>}</>;
}
export function OrderEvidence({state:s,testId='order-checklist'}:{state:GameState;testId?:string}){
 if(s.phase!=='diagnose'&&s.phase!=='retest')return null;
 const after=s.phase==='retest',plan=careerEvidence(s,after),count=plan.rows.filter(r=>r.recorded).length;
 return <div className="task order-evidence" data-testid={testId}>
  <b>{after?'Контроль после ремонта':plan.alternative?'Варианты проверки до ремонта':'Доказательства до ремонта'} · {count}/{plan.rows.length}{plan.alternative?' записано (не все обязательны)':''}</b>
  <EvidenceDetails state={s}>
  {plan.rows.map(r=><div className="evidence-row tiny" key={r.id} data-testid={'evidence-'+r.id} data-recorded={r.recorded?'true':'false'}>
   <strong>{r.recorded?'✓':'○'} {r.label}{r.observed?' · '+r.observed:''}</strong>
   {!r.recorded&&<small>{r.conditions}{r.missingPoints?.length?' · ещё '+r.missingPoints.join(', '):''}</small>}
  </div>)}</EvidenceDetails>
  {after&&retestCondition(s)&&<span className="tiny">{retestCondition(s)}</span>}
 </div>;
}
export function OrderFeedback({state:s,dialog}:{state:GameState;dialog?:string}){
 if(s.phase==='intro'||s.phase==='done')return null;
 return <span data-testid="order-feedback">{careerMessage(dialog||s.message)}</span>;
}

/** The panel informs; a mentor consultation is an interaction with the NPC. */
export function MentorGuidance({state:s}:{state?:GameState}={}){return <><p className="tiny" data-testid="mentor-guidance">Нужен совет? Подойди к мастеру в боксе. Он назовёт материал КПК, а после прочтения поможет выбрать проверку.</p>{s&&<span className="tiny" data-testid="mentor-hint-state" data-hint-level={hintLevel(s.mentorHint,s.phase)} aria-live="polite">{hintProgressText(s.mentorHint,s.phase)}</span>}</>;}
