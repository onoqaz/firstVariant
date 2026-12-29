import {STORY,STORY_ENDINGS,type StoryEndingUid} from './storyModel';
import {storyProgress,type GameState} from './model';
import {storyNotebook} from './storyScenes';
import {text,type TextUid} from './data/texts';

type Props={state:GameState;onEnding:(choice:StoryEndingUid)=>void;onOrder:(seed:number)=>void};
const t=(uid:string)=>text(uid as TextUid);
export default function StoryPanel({state:s,onEnding,onOrder}:Props){
 const view=storyProgress(s),ending=view.ending&&STORY_ENDINGS[view.ending.choiceUid];
 if(ending)return <section className="career-overview" data-testid="story-complete">
  <span className="kicker">КОНТАКТ · ЭПИЛОГ</span><h2>{t(ending.titleTextUid)}</h2>
  <div className="success"><b>✓ История завершена</b><span>{t(ending.endingTextUid)}</span></div>
  {view.report&&<p className="tiny">Заключительный отчёт: {view.report.caseId} · {view.report.complaint} · {view.report.observations} записей.</p>}
  <p>{t(STORY.completeTextUid)}</p>
  <details data-testid="story-notebook"><summary>{text('text.story.notebook.title')}</summary><p data-testid="story-notebook-line">{text(storyNotebook(view.stage,view.ending))}</p><small>{text('text.story.place.home')}</small></details>
 </section>;
 const goals=[
  {id:'first',title:'Первый клиент',done:view.first,detail:Math.min(view.count,STORY.firstOrders)+'/'+STORY.firstOrders+' заказ'},
  {id:'trust',title:'Доверие мастерской',done:view.trust,detail:Math.min(view.count,STORY.trustOrders)+'/'+STORY.trustOrders+' заказа · '+Math.min(view.systems,STORY.trustSystems)+'/'+STORY.trustSystems+' системы'},
  {id:'ready',title:'Самостоятельная работа',done:view.ready,detail:Math.min(view.count,STORY.readyOrders)+'/'+STORY.readyOrders+' заказов · '+Math.min(view.systems,STORY.readySystems)+'/'+STORY.readySystems+' системы'},
  {id:'final',title:'Заключительный отчёт',done:!!view.report,detail:view.report?view.report.caseId+' · до/после ремонта':'Один сложный заказ с доказательствами до и после ремонта'}
 ];
 const next=goals.find(goal=>!goal.done);
 return <section className="career-overview" data-testid="story-panel" data-stage={view.stage}>
  <span className="kicker">СЮЖЕТ · БЕРЁЗОВКА</span><h2>{t(STORY.titleTextUid)}</h2>
  <p data-testid="story-narrative">{text(view.narrativeTextUid)}</p>
  <details data-testid="story-notebook"><summary>{text('text.story.notebook.title')}</summary><p data-testid="story-notebook-line">{text(storyNotebook(view.stage,view.ending))}</p><small>{text('text.story.place.home')}</small></details>
  <div className="career-milestones">{goals.map(goal=><div key={goal.id} className={'career-milestone '+(goal.done?'unlocked':next?.id===goal.id?'current':'')} data-testid={'story-goal-'+goal.id}>
   <span className="milestone-mark">{goal.done?'✓':next?.id===goal.id?'◎':'○'}</span><div><b>{goal.title}</b><small>{goal.detail}</small></div>
  </div>)}</div>
  <p className="tiny">Для финала не нужно закрывать все карточки: достаточно разных систем и одного сложного доказательного отчёта. Старый подтверждённый прогресс засчитывается.</p>
  {view.trust&&!view.report&&<div className="task" data-testid="story-final-challenge"><b>Самостоятельный заказ</b><span>{t(STORY.finalTextUid)}</span>
   {s.phase==='done'&&view.candidates.slice(0,3).map(order=><button key={order.uid} className="secondary" data-testid={'story-final-order-'+order.uid} onClick={()=>onOrder(order.legacySeed)}>{order.legacyCaseId} · {order.complaint}</button>)}
   {s.phase!=='done'&&<span>Заверши или прими текущую карточку; следующую можно выбрать после выдачи.</span>}
  </div>}
  {view.report&&<p className="tiny" data-testid="story-final-report">В архиве: {view.report.caseId} · {view.report.complaint} · {view.report.observations} записей.</p>}
  {view.stage==='offer'&&<div className="task" data-testid="story-ending-offer"><b>Решение о будущем</b><span>{text('text.story.place.master')}</span>
   {view.canFinish?(Object.keys(STORY_ENDINGS) as StoryEndingUid[]).map(uid=><button key={uid} className="primary" data-testid={'story-end-'+uid} onClick={()=>onEnding(uid)}>{t(STORY_ENDINGS[uid].buttonTextUid)}</button>):<span>Выдай текущий автомобиль, затем обсуди решение с мастером.</span>}
  </div>}
 </section>;
}
