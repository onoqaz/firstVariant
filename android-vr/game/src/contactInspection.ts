/** Model-specific, non-naturnoe inspection after electrical evidence; no real procedure/torque/chemistry. */
import profiles from './data/contactProfiles.json';
export type ContactFault=keyof typeof profiles;
export const isContactFault=(f:string):f is ContactFault=>Object.hasOwn(profiles,f);
export const contactProfile=(f:ContactFault)=>profiles[f];
export const contactIsConnector=(f:ContactFault)=>f==='lampSupply'||f==='starterControl'||f==='ignitionSupply';
export type ContactArea='face'|'seat';
export type ContactMethod='clean'|'replace'|'refer'|'reseat';
export type ContactStage='inspect'|'selected'|'serviced'|'ready';
export type ContactWork={stage:ContactStage;seen:ContactArea[];method:ContactMethod|null;part:'A'|null;worked:ContactArea[];checked:ContactArea[];priorResolved?:boolean};
export type ContactAction={type:'observe';area:ContactArea}|{type:'method';method:ContactMethod}|{type:'part';part:'A'|'B'}|{type:'work';area:ContactArea}|{type:'check';area:ContactArea}|{type:'assemble'};
export const contactInitial=(priorResolved=false):ContactWork=>({stage:'inspect',seen:[],method:null,part:null,worked:[],checked:[],...(priorResolved?{priorResolved:true}:{})});
export const contactMethod=(f:ContactFault):ContactMethod=>contactProfile(f).method as 'clean'|'replace';
export const contactReady=(s?:ContactWork)=>s?.stage==='ready';
export const contactResolved=(s?:ContactWork,f:ContactFault='ground')=>contactReady(s)&&!!(s?.priorResolved||s?.method===contactMethod(f)&&s.worked.length===2&&(s.method==='clean'||s.part==='A'));
export const contactOpen=(s?:ContactWork)=>!!s&&!contactReady(s);
export function contactObservation(f:ContactFault,a:ContactArea,damaged=true){
 return damaged?contactProfile(f).observation[a]:'Видимых повреждений и следов перегрева нет. Внешний вид не заменяет проверку под нагрузкой.';
}
const unique=(xs:ContactArea[],a:ContactArea)=>[...new Set([...xs,a])];
export function contactReduce(w:ContactWork,f:ContactFault,a:ContactAction,free=false,damaged=true):{state:ContactWork;message:string}{
 const reply=(message:string,state=w)=>({message,state});
 if(a.type==='observe'&&w.stage==='inspect')return reply(contactObservation(f,a.area,damaged&&!w.priorResolved),{...w,seen:unique(w.seen,a.area)});
 if(free&&a.type==='assemble'){
  if(w.stage==='ready'||w.stage==='selected'&&w.method==='reseat'||w.stage==='serviced'&&w.method===contactMethod(f))return reply(contactProfile(f).load==='light'?'Контакт собран. Включи питание и оцени свет.':'Контакт собран. Подключи питание и проверь пуск.',{...w,stage:'ready'});
  return reply('Закончи выбранную работу, затем собери контакт.');
 }
 if(a.type==='method'){
  if(free){if(w.stage!=='inspect'||(a.method!==contactMethod(f)&&a.method!=='reseat'))return reply('Выбери доступную работу с контактом.');return reply(a.method==='clean'?'Обработай обе контактные поверхности.':a.method==='replace'?contactProfile(f).replacePrompt:contactProfile(f).load==='light'&&contactMethod(f)==='clean'?'Можно посадить контакт обратно без очистки. Проверь результат после сборки.':'Можно посадить контакт обратно без восстановления. Проверь результат после сборки.',{...w,method:a.method,stage:'selected'});}
  if(w.stage!=='inspect'||w.seen.length!==2)return reply('Сначала осмотри контактную поверхность и посадочную зону.');
  if(a.method!==contactMethod(f))return reply(a.method==='refer'?'Для данного некритичного модельного поста допустимый вариант есть; сверяй паспорт.':a.method==='clean'?'Питтинг и потеря металла не устраняются очисткой.':'По паспорту модели сохранённая поверхность пригодна к восстановлению; замену не согласовали.');
  return reply(a.method==='clean'?'Мастер согласовал восстановление обеих поверхностей.':'Мастер согласовал замену повреждённой клеммы. Подбери деталь.',{...w,method:a.method,stage:'selected'});
 }
 if(a.type==='part'&&w.stage==='selected'&&w.method==='replace')return a.part==='A'?reply('Паспорт совпадает.',{...w,part:'A'}):reply('Не совпадает класс или геометрия по паспорту модели.');
 if(a.type==='work'){
  if(w.stage!=='selected'||!w.method||w.method==='reseat'||w.method==='replace'&&!w.part)return reply('Выбери согласованный метод и совместимую деталь, если нужна.');
  if(contactIsConnector(f)&&a.area==='seat'&&!w.worked.includes('face'))return reply('Сначала закрепи клемму, затем посади её в колодку.');
  const worked=unique(w.worked,a.area);
  return reply(worked.length===2?(free?(contactIsConnector(f)?'Клемма закреплена и посажена. Собери разъём.':'Обе поверхности обработаны. Собери контакт.'):'Работа выполнена. Контроль поверхности и посадки.'):'Одна область обработана; проверь вторую.',{...w,worked,stage:worked.length===2?'serviced':'selected'});
 }
 if(!free&&a.type==='check'&&w.stage==='serviced'){
  const checked=unique(w.checked,a.area);
  return reply(checked.length===2?'Внешний контроль завершён. Электрическое подтверждение под нагрузкой ещё впереди.':'Проверь вторую область.',{...w,checked,stage:checked.length===2?'ready':'serviced'});
 }
 return reply('Действие не относится к текущему этапу.');
}
export function validContactWork(w:unknown,f:ContactFault,free=false):w is ContactWork{
 if(!w||typeof w!=='object')return false;
 const s=w as ContactWork,all=(a:unknown):a is ContactArea[]=>Array.isArray(a)&&a.length<=2&&new Set(a).size===a.length&&a.every(x=>x==='face'||x==='seat');
 if(s.priorResolved!==undefined&&(!free||typeof s.priorResolved!=='boolean'))return false;
 if(!['inspect','selected','serviced','ready'].includes(s.stage)||!all(s.seen)||!all(s.worked)||!all(s.checked)||!(s.part===null||s.part==='A'))return false;
 if(s.stage==='inspect')return s.method===null&&s.part===null&&!s.worked.length&&!s.checked.length;
 if(free){if(!(s.method===contactMethod(f)||s.method==='reseat')||s.method!=='replace'&&s.part!==null)return false;if(s.method==='reseat')return ['selected','ready'].includes(s.stage)&&!s.worked.length&&!s.checked.length;if(s.stage==='selected')return s.worked.length<=1&&!s.checked.length&&(!s.worked.length||s.method!=='replace'||s.part==='A');return s.worked.length===2&&(s.method!=='replace'||s.part==='A')&&(s.stage==='ready'||s.checked.length<=1);}
 if(s.seen.length!==2||s.method!==contactMethod(f)||s.method==='clean'&&s.part!==null)return false;
 if(s.stage==='selected')return s.worked.length<=1&&!s.checked.length&&(!s.worked.length||s.method!=='replace'||s.part==='A');
 return s.worked.length===2&&(s.method!=='replace'||s.part==='A')&&(s.stage==='ready'?s.checked.length===2:s.checked.length<=1);
}
