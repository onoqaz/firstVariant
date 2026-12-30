import {COURSE_MODULES,type CourseModule} from './courseCoverage';
import {ORDER_CATALOG,orderBySeed} from './data/orderCatalog';
import {hintProfileFor} from './hintLadder';

// The same headlamp group is used in the hint ladder. Prefer a module shared
// by sibling faults so the recommendation itself does not reveal the diagnosis.
export function recommendMentorModule(seed:number):CourseModule|undefined{
 const order=orderBySeed(seed);
 if(!order)return COURSE_MODULES[0];
 const related=new Set(ORDER_CATALOG.filter(row=>hintProfileFor(row.fault)===hintProfileFor(order.fault)).map(row=>row.legacyCaseId));
 const level=Number(/^L(\d)/.exec(order.legacyCaseId)?.[1]||1);
 const distance=(m:CourseModule)=>Math.abs((m.level??level+5)-level);
 const shared=(m:CourseModule)=>m.cases.filter(id=>related.has(id)).length;
 const candidates=COURSE_MODULES.filter(m=>m.cases.includes(order.legacyCaseId));
 const compare=(a:CourseModule,b:CourseModule)=>shared(b)-shared(a)||distance(a)-distance(b)||(a.cases.length-shared(a))-(b.cases.length-shared(b))||a.id.localeCompare(b.id);
 return [...candidates].sort(compare)[0]??[...COURSE_MODULES].sort((a,b)=>distance(a)-distance(b)||a.id.localeCompare(b.id))[0];
}
export const mentorRecommendation=(module:CourseModule)=>'Мастер: Сначала загляни в КПК, М'+module.id+' «'+module.name+'». Почитай материал, отметь «Прочитал» и подходи ко мне — разберёмся вместе.';
