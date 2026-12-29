// A small campaign read model. It has no access to persistence, XP mutation,
// Three.js or diagnostic commands. Existing completed orders and archived
// before/after evidence are the source of truth; no second experience counter.
import stories from './data/entities/stories.json';
import endingRows from './data/entities/storyEndings.json';
import {orderBySeed,orderByUid,matchesArchiveOrder,type OrderUid,type SkillUid} from './data/orderCatalog';
import type {TextUid} from './data/texts';
import type {OrderRecord,Phase} from './model';

export const STORY=stories['story.contact'];
export const STORY_ENDINGS=endingRows;
export type StoryEndingUid=keyof typeof endingRows;
export type StoryEnding=Readonly<{choiceUid:StoryEndingUid;caseUid:OrderUid}>;
export type StoryStage='arrival'|'first'|'trust'|'final'|'offer'|'complete';
type StoryReport={caseUid:OrderUid;caseId:string;seed:number;skillUid:SkillUid;complaint:string;observations:number};
export type StoryInput=Readonly<{completed:readonly number[];history:readonly OrderRecord[];available:readonly number[];phase:Phase;ending?:StoryEnding}>;
const finalSkill=(id:SkillUid)=>STORY.finalSkillUids.includes(id);
const validChoice=(id:unknown):id is StoryEndingUid=>typeof id==='string'&&Object.hasOwn(endingRows,id);
// The final challenge must be a real report from a complex system with both
// pre-repair and post-repair records. Legacy UID aliases resolve explicitly.
function finalReport(row:OrderRecord,done:ReadonlySet<number>):StoryReport|undefined{
 if(!done.has(row.seed)||!matchesArchiveOrder(row.seed,row.fault,row.caseId,row.orderUid))return;
 const order=orderBySeed(row.seed);
 if(!order||!finalSkill(order.skillUid))return;
 const records=order.skillUid==='skill.mixture'?(row.trimRecords?.length?row.trimRecords:row.mixture):
  order.skillUid==='skill.signal'?row.signal:
  order.skillUid==='skill.sleep'?row.sleep:
  order.skillUid==='skill.charge'?row.charge:
  order.skillUid==='skill.body'?row.body:
  order.skillUid==='skill.sensor'?row.sensor:
  order.skillUid==='skill.ntc'?row.ntc:
  order.skillUid==='skill.timing'?row.timingRecords:undefined;
 if(!records?.some(r=>r.afterRepair===false)||!records.some(r=>r.afterRepair===true))return;
 return {caseUid:order.uid,caseId:order.legacyCaseId,seed:order.legacySeed,skillUid:order.skillUid,complaint:order.complaint,observations:records.length};
}
export function storyOverview(input:StoryInput){
 const done=new Set(input.completed),skills=new Set<SkillUid>();
 done.forEach(seed=>{const order=orderBySeed(seed);if(order)skills.add(order.skillUid);});
 const count=done.size,systems=skills.size;
 const first=count>=STORY.firstOrders,trust=count>=STORY.trustOrders&&systems>=STORY.trustSystems;
 const ready=count>=STORY.readyOrders&&systems>=STORY.readySystems;
 const reports=[...input.history].reverse().flatMap(row=>{const report=finalReport(row,done);return report?[report]:[];});
 const accepted=input.ending?reports.find(row=>row.caseUid===input.ending?.caseUid):undefined;
 const report=accepted||reports[0];
 const stage:StoryStage=input.ending?'complete':!first?'arrival':!trust?'first':!report?'final':!ready?'trust':'offer';
 const canFinish=!input.ending&&ready&&!!report&&(input.phase==='done'||input.phase==='intro');
 const candidates=input.available.flatMap(seed=>{const order=orderBySeed(seed);return order&&finalSkill(order.skillUid)?[order]:[];});
 const narrativeTextUid=(stage==='arrival'?STORY.arrivalTextUid:stage==='first'?STORY.firstTextUid:stage==='trust'?STORY.trustTextUid:stage==='final'?STORY.readyTextUid:stage==='offer'?STORY.offerTextUid:STORY.completeTextUid) as TextUid;
 return {stage,count,systems,first,trust,ready,report,candidates,canFinish,narrativeTextUid,ending:input.ending};
}
export function chooseStoryEnding(input:StoryInput,choice:unknown):StoryEnding|undefined{
 const view=storyOverview(input);
 return view.canFinish&&view.report&&validChoice(choice)?{choiceUid:choice,caseUid:view.report.caseUid}:undefined;
}
export function validStoryEnding(value:unknown,completed:readonly number[],history:readonly OrderRecord[]):value is StoryEnding{
 if(!value||typeof value!=='object')return false;
 const row=value as Partial<StoryEnding>;
 if(!validChoice(row.choiceUid)||!orderByUid(row.caseUid))return false;
 const done=new Set(completed),view=storyOverview({completed,history,available:[],phase:'done'});
 return view.ready&&history.some(h=>finalReport(h,done)?.caseUid===row.caseUid);
}
