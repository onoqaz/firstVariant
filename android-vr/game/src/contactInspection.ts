/** Model-specific, non-naturnoe inspection after electrical evidence; no real procedure/torque/chemistry. */
export type ContactFault='ground'|'starterGround';
export const isContactFault=(f:string):f is ContactFault=>f==='ground'||f==='starterGround';
export type ContactArea='face'|'seat';
export type ContactMethod='clean'|'replace'|'refer'|'reseat';
export type ContactStage='inspect'|'selected'|'serviced'|'ready';
export type ContactWork={stage:ContactStage;seen:ContactArea[];method:ContactMethod|null;part:'A'|null;worked:ContactArea[];checked:ContactArea[]};
export type ContactAction={type:'observe';area:ContactArea}|{type:'method';method:ContactMethod}|{type:'part';part:'A'|'B'}|{type:'work';area:ContactArea}|{type:'check';area:ContactArea}|{type:'assemble'};
export const contactInitial=():ContactWork=>({stage:'inspect',seen:[],method:null,part:null,worked:[],checked:[]});
export const contactMethod=(f:ContactFault):ContactMethod=>f==='ground'?'clean':'replace';
export const contactReady=(s?:ContactWork)=>s?.stage==='ready';
export const contactResolved=(s?:ContactWork,f:ContactFault='ground')=>contactReady(s)&&s?.method===contactMethod(f)&&s.worked.length===2&&(f==='ground'||s.part==='A');
export const contactOpen=(s?:ContactWork)=>!!s&&!contactReady(s);
export function contactObservation(f:ContactFault,a:ContactArea){
 return f==='ground'?(a==='face'?'Поверхностная плёнка, металл и геометрия сохранены.':'Поверхностное окисление посадочной площадки, без разрушения.')
 :(a==='face'?'Питтинг и потеря металла, виден след перегрева.':'Посадочная зона осматривается отдельно; клемма утратила геометрию.');
}
const unique=(xs:ContactArea[],a:ContactArea)=>[...new Set([...xs,a])];
export function contactReduce(w:ContactWork,f:ContactFault,a:ContactAction,free=false):{state:ContactWork;message:string}{
 const reply=(message:string,state=w)=>({message,state});
 if(a.type==='observe'&&w.stage==='inspect')return reply(contactObservation(f,a.area),{...w,seen:unique(w.seen,a.area)});
 if(free&&a.type==='assemble'){
  if(w.stage==='ready'||w.stage==='selected'&&w.method==='reseat'||w.stage==='serviced'&&w.method===contactMethod(f))return reply(f==='ground'?'Контакт собран. Включи питание и оцени свет.':'Контакт собран. Подключи питание и проверь пуск.',{...w,stage:'ready'});
  return reply('Закончи выбранную работу, затем собери контакт.');
 }
 if(a.type==='method'){
  if(free){if(w.stage!=='inspect'||(a.method!==contactMethod(f)&&a.method!=='reseat'))return reply('Выбери доступную работу с контактом.');return reply(a.method==='clean'?'Обработай обе контактные поверхности.':a.method==='replace'?'Подбери совместимую клемму и установи её.':f==='ground'?'Можно посадить контакт обратно без очистки. Проверь результат после сборки.':'Можно посадить контакт обратно без восстановления. Проверь результат после сборки.',{...w,method:a.method,stage:'selected'});}
  if(w.stage!=='inspect'||w.seen.length!==2)return reply('Сначала осмотри контактную поверхность и посадочную зону.');
  if(a.method!==contactMethod(f))return reply(a.method==='refer'?'Для данного некритичного модельного поста допустимый вариант есть; сверяй паспорт.':a.method==='clean'?'Питтинг и потеря металла не устраняются очисткой.':'По паспорту модели сохранённая поверхность пригодна к восстановлению; замену не согласовали.');
  return reply(a.method==='clean'?'Мастер согласовал восстановление обеих поверхностей.':'Мастер согласовал замену повреждённой клеммы. Подбери деталь.',{...w,method:a.method,stage:'selected'});
 }
 if(a.type==='part'&&w.stage==='selected'&&w.method==='replace')return a.part==='A'?reply('Паспорт совпадает.',{...w,part:'A'}):reply('Не совпадает класс или геометрия по паспорту модели.');
 if(a.type==='work'){
  if(w.stage!=='selected'||!w.method||w.method==='reseat'||w.method==='replace'&&!w.part)return reply('Выбери согласованный метод и совместимую деталь, если нужна.');
  const worked=unique(w.worked,a.area);
  return reply(worked.length===2?(free?'Обе поверхности обработаны. Собери контакт.':'Работа выполнена. Контроль поверхности и посадки.'):'Одна область обработана; проверь вторую.',{...w,worked,stage:worked.length===2?'serviced':'selected'});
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
 if(!['inspect','selected','serviced','ready'].includes(s.stage)||!all(s.seen)||!all(s.worked)||!all(s.checked)||!(s.part===null||s.part==='A'))return false;
 if(s.stage==='inspect')return s.method===null&&s.part===null&&!s.worked.length&&!s.checked.length;
 if(free){if(!(s.method===contactMethod(f)||s.method==='reseat')||s.method!=='replace'&&s.part!==null)return false;if(s.method==='reseat')return ['selected','ready'].includes(s.stage)&&!s.worked.length&&!s.checked.length;if(s.stage==='selected')return s.worked.length<=1&&!s.checked.length&&(!s.worked.length||s.method!=='replace'||s.part==='A');return s.worked.length===2&&(s.method!=='replace'||s.part==='A')&&(s.stage==='ready'||s.checked.length<=1);}
 if(s.seen.length!==2||s.method!==contactMethod(f)||s.method==='clean'&&s.part!==null)return false;
 if(s.stage==='selected')return s.worked.length<=1&&!s.checked.length&&(!s.worked.length||s.method!=='replace'||s.part==='A');
 return s.worked.length===2&&(s.method!=='replace'||s.part==='A')&&(s.stage==='ready'?s.checked.length===2:s.checked.length<=1);
}
