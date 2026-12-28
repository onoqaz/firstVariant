// M37/M42: fictional, read-only pre-purchase files; no real identity, vehicle operation or security changes.
export const PURCHASE_SOURCES=['offer','history','scan','condition','cost'] as const;
export type PurchaseSource=typeof PURCHASE_SOURCES[number];
export const PURCHASE_LABELS:Record<PurchaseSource,string>={offer:'Слова продавца и условия',history:'Независимая история',scan:'Диагностический отчёт',condition:'Условия осмотра',cost:'Смета независимого сервиса'};
export const PURCHASE_DECISIONS=['continue','postpone','refuse'] as const;
export type PurchaseDecision=typeof PURCHASE_DECISIONS[number];
export const DECISION_LABELS:Record<PurchaseDecision,string>={continue:'Продолжить независимую проверку',postpone:'Отложить до уточнения',refuse:'Отказаться от текущей сделки'};
export interface PurchaseQuestion{id:string;prompt:string;sources:PurchaseSource[];options:string[];correct:number;feedback:string}
export interface PurchaseJob{id:string;name:string;customer:string;vehicle:string;description:string;budget:number;offer:number;knownCosts:number[];unknown:boolean;files:Record<PurchaseSource,string>;questions:PurchaseQuestion[];decision:PurchaseDecision;explanation:string;reward:number;cash:number}
const q=(id:string,prompt:string,sources:PurchaseSource[],options:string[],correct:number,feedback:string):PurchaseQuestion=>({id,prompt,sources,options,correct,feedback});
const fmt=(n:number)=>n.toLocaleString('ru-RU')+' ₽';
export const PURCHASE_JOBS:PurchaseJob[]=[
 {id:'P-01',name:'Мили, а не километры',customer:'Валерий',vehicle:'Север 210 · серый седан',description:'Валерий нашёл первую машину для семьи. Просит не просто поискать подозрения, а объяснить, что подтверждено и какой бюджет останется.',budget:690000,offer:620000,knownCosts:[18000,10000,20000],unknown:false,
  files:{offer:'28 декабря. Продавец: 123 000 км, цена 620 000 ₽. Согласен на независимую проверку. Документы и доступ согласованы; никаких платежей в игре.',history:'Выданный учебный отчёт: один идентификатор автомобиля в обеих записях. 6 декабря сервис записал 75 000 mi; 28 декабря объявление — 123 000 km. Полномочия продавца подтверждены в рамках отчёта на дату осмотра; это не гарантия будущего статуса.',scan:'Сохранённый отчёт без изменения автомобиля: текущих кодов в доступной группе нет. Поддерживается 6 мониторов, 6 завершены; ещё 1 монитор не поддерживается. Другие системы не охвачены этим результатом.',condition:'Независимый сервис: холодное состояние согласовано, наблюдение выполнено. В доступном отчёте нет критичных предупреждений; заявленный косметический дефект подтверждён. Осмотр механики и правового статуса остаются отдельными задачами.',cost:'Цена 620 000 ₽; раскрытый ремонт 18 000 ₽; независимый осмотр 10 000 ₽; согласованный резерв 20 000 ₽. Бюджет клиента 690 000 ₽. Это учебные оценки, а не рыночные цены.'},
  questions:[
   q('history','Как сопоставить две записи пробега?',['offer','history'],['75 000 mi = 75 000 km, пробег не менялся','75 000 mi ≈ 120 701 км; записи не противоречат увеличению пробега','123 000 км доказывают сокрытие пробега'],1,'Миля равна 1,609344 км. Сравни 120 700,8 км и более поздние 123 000 км; это не доказательство истинного пробега.'),
   q('readiness','Что означает готовность мониторов?',['scan'],['6/6 поддерживаемых завершены; это не доказательство исправности всех систем','6/7 завершены, один монитор обязательно неисправен','Все системы безопасности подтверждены'],0,'Не поддерживаемый монитор не включают в число ожидаемых. Readiness сообщает о выполнении определённых самопроверок, не о состоянии всех систем.'),
   q('cost','Как трактовать рассчитанную сумму?',['cost','offer'],['Цена объявления — единственный расход','Резерв гарантирует отсутствие будущих затрат','Известная оценка в бюджете, не гарантия будущих расходов'],2,'620 000 + 18 000 + 10 000 + 20 000 = 668 000 ₽, в учебном бюджете остаётся 22 000 ₽. Не обещай отсутствие скрытых расходов.'),
   q('limit','Как сформулировать заключение?',['condition','scan','history'],['Идентификаторы подтверждены, но вся машина гарантированно исправна','Проверенные данные согласованы; оставшиеся кузовные, механические и правовые условия уточняются отдельно','Нужно обвинить продавца за запись в милях'],1,'Отчёт ограничен наблюдаемым охватом и временем. Совпадение данных разрешает продолжить проверку, а не покупать без условий.')
  ],decision:'continue',explanation:'Валерий продолжит независимый осмотр, не переводит задаток. Хронология сопоставима по единицам, поддерживаемые мониторы завершены, известная оценка в бюджете. Неизвестное остаётся неизвестным.',reward:180,cash:1800},
 {id:'P-02',name:'Машина приехала прогретой',customer:'Ирина',vehicle:'Тайга 120 · зелёный седан',description:'Ирина ищет машину на каждый день. Продавец говорит, что двигатель работает хорошо, но нужный холодный режим сегодня недоступен.',budget:650000,offer:580000,knownCosts:[10000,20000],unknown:true,
  files:{offer:'28 декабря. Цена 580 000 ₽, пробег 86 000 км. Продавец согласен на другой независимый визит, объясняет прогрев поездкой до СТО. Утверждает, что ошибок нет.',history:'Учебная независимая запись от 1 декабря: 84 000 км; тот же идентификатор. Есть заказ-наряд недавнего обслуживания батареи. Состояние до обслуживания не описано.',scan:'Доступный отчёт: текущих кодов нет. Поддерживается 6 мониторов, завершены 4. Причина незавершения неизвестна; история батареи допускает добросовестное объяснение. Нет результатов нужного повторного контроля.',condition:'На площадке двигатель уже прогрет. Холодный режим и поведение после стоянки не наблюдались. Продавец не препятствует переносу на другой день. Независимый осмотр пока неполный.',cost:'Цена 580 000 ₽; независимый осмотр 10 000 ₽; резерв 20 000 ₽. Стоимость возможного дефекта в холодном режиме не определена. Бюджет 650 000 ₽.'},
  questions:[
   q('history','Что следует из истории обслуживания батареи?',['history'],['Доказывает мошенничество','Может объяснить незавершённую самопроверку, но причина не доказана','Доказывает отсутствие любых дефектов'],1,'Заказ-наряд даёт альтернативное объяснение, а не подтверждение причины. Нужен повторный контроль.'),
   q('readiness','Как оценить ноль текущих кодов при 4/6?',['scan','history'],['Отчёт неполный: две поддерживаемые проверки ещё не завершены','Машина гарантированно исправна','Два монитора — подтверждённые поломки'],0,'Not ready означает незавершённую самопроверку, не поломку и не готовность всей машины.'),
   q('condition','Что доказал осмотр прогретой машины?',['condition'],['Холодный старт проверен косвенно','Доказано сокрытие дефекта','Холодный режим не наблюдался; согласовать отдельный осмотр'],2,'Положительное наблюдение при одной температуре не переносится на другую. Продавец допускает повторную встречу.'),
   q('cost','Как сообщить известные расходы?',['cost','offer'],['Известная оценка с резервом плюс неизвестная стоимость возможного дефекта','Известная оценка — гарантированный окончательный итог','Если известное в бюджете, проверка лишняя'],0,'580 000 + 10 000 + 20 000 = 610 000 ₽. Стоимость непроверенного дефекта неизвестна; резерв не является сметой.')
  ],decision:'postpone',explanation:'Ирина отложит покупку до независимого наблюдения холодного режима и повторного отчёта. Не утверждаем обман; не даём положительное заключение на неполных данных.',reward:220,cash:2200},
 {id:'P-03',name:'Скидка вместо безопасности',customer:'Михаил',vehicle:'Ладога 240 · бордовый седан',description:'Михаил торопится: предложение дешевле других. Продавец предлагает скидку и просит принять решение сейчас.',budget:650000,offer:430000,knownCosts:[10000],unknown:true,
  files:{offer:'28 декабря. Цена 430 000 ₽, продавец требует немедленный задаток и отказывается допустить профильный сервис к проверке защитных систем. Никаких реальных денег или оплаты.',history:'Учебная история: есть запись ДТП и ремонта кузова. Документ о проверке SRS не представлен. Идентификатор сопоставим. Это не доказывает наличие или отсутствие конкретной детали.',scan:'Независимый read-only отчёт: активное предупреждение SRS, физическая готовность не подтверждена. Другие группы не в состоянии подтвердить безопасность. Не разбирать, не измерять инициаторы, не запускать опасные проверки.',condition:'Профильный осмотр защитной системы не согласован; продавец предлагает решить проблему скидкой. Безопасность движения не подтверждена: не проводить дорожный тест, не выдавать заключение о готовности.',cost:'Цена 430 000 ₽; независимая оценка 10 000 ₽. Состояние и цена восстановления SRS неизвестны. Бюджет 650 000 ₽. Скидка не заменяет проверку.'},
  questions:[
   q('history','Что доказано по записи ремонта?',['history'],['Ремонт кузова записан, проверка защитной системы не подтверждена','Все подушки отсутствуют','Любой ремонт кузова доказывает обман'],0,'Документ подтверждает только конкретный ремонт. Отсутствие отчёта не позволяет заявить наличие либо отсутствие компонентов.'),
   q('safety','Как действовать при активном предупреждении SRS?',['scan','condition'],['Считать, что предупреждение не важно при низкой цене','Не проводить опасные действия и дорожный тест; требуется профильная проверка','Достаточно отсутствия кодов в другой группе'],1,'Физическая готовность не подтверждена. Нельзя компенсировать критичный риск скидкой или отсутствием другого кода.'),
   q('cost','Как учитывать расходы?',['offer','cost'],['Известная часть — полная итоговая стоимость','Бюджет позволяет считать всё безопасным','Стоимость восстановления критичной системы неизвестна сверх известной части'],2,'430 000 + 10 000 = 440 000 ₽ известной части. При неопределённости безопасности денежная выгода не даёт допуска.'),
   q('pressure','Что означает давление продавца?',['offer','condition'],['Можно отказаться от текущих условий без обвинения в мошенничестве','Нужно доказать умысел, иначе нельзя отказаться','Скидка заменяет разрешение на профильный осмотр'],0,'Не требуется устанавливать умысел. Отказ в проверке плюс неподтверждённая безопасность — достаточная причина не продолжать текущую сделку.')
  ],decision:'refuse',explanation:'Михаил не вносит задаток и отказывается от сделки на текущих условиях. Неподтверждённая безопасность и отказ в независимой проверке не компенсируются скидкой. При новых подтверждённых условиях потребуется новый отдельный осмотр.',reward:260,cash:2600}
];
export const PURCHASE_IDS=PURCHASE_JOBS.map(j=>j.id);
export const purchaseKnownCost=(job:PurchaseJob)=>job.offer+job.knownCosts.reduce((a,b)=>a+b,0);
export interface PurchaseReport{job:string;observed:PurchaseSource[];answers:Record<string,number>;decision:PurchaseDecision;knownCost:number;unknown:boolean;budget:number}
export interface PurchaseCareer{index:number;stage:'brief'|'work'|'done';observed:PurchaseSource[];answers:Record<string,number>;amount?:number;reports:PurchaseReport[];message:string}
export type PurchaseAction={type:'accept'}|{type:'observe';source:PurchaseSource}|{type:'amount';value:number}|{type:'answer';id:string;option:number}|{type:'decide';decision:PurchaseDecision}|{type:'next'};
export const purchaseInitial=():PurchaseCareer=>({index:0,stage:'brief',observed:[],answers:{},reports:[],message:'Валерий ждёт независимого осмотра. Сначала согласуй работу.'});
const allSources=(s:PurchaseCareer)=>PURCHASE_SOURCES.every(x=>s.observed.includes(x));
const allAnswers=(s:PurchaseCareer,job:PurchaseJob)=>job.questions.every(q=>s.answers[q.id]===q.correct);
export function purchaseReduce(s:PurchaseCareer,a:PurchaseAction):PurchaseCareer{
 const job=PURCHASE_JOBS[s.index],note=(message:string)=>({...s,message});
 if(a.type==='next'){
  if(s.stage!=='done'||s.index===PURCHASE_JOBS.length-1)return note('Нет следующего доступного заказа.');
  return {...purchaseInitial(),index:s.index+1,reports:s.reports,message:'Новый клиент пришёл на площадку. Согласуй объём.'};
 }
 if(s.stage==='done')return note('Отчёт уже выдан. Повторная награда не начисляется.');
 if(a.type==='accept')return s.stage==='brief'?{...s,stage:'work',message:'Объём согласован. Собери пять независимых групп учебных сведений. Только чтение, никаких изменений автомобиля.'}:note('Осмотр уже согласован.');
 if(s.stage!=='work')return note('Сначала согласуй независимый осмотр с клиентом.');
 if(a.type==='observe'){
  if(!PURCHASE_SOURCES.includes(a.source))return note('Источник не существует.');
  return {...s,observed:[...new Set([...s.observed,a.source])],message:'Записан источник: '+PURCHASE_LABELS[a.source]+'. Открой его содержание и сопоставь с другими.'};
 }
 if(a.type==='amount'){
  if(!s.observed.includes('offer')||!s.observed.includes('cost'))return note('Сначала запиши предложение продавца и независимую смету.');
  if(!Number.isSafeInteger(a.value)||a.value!==purchaseKnownCost(job))return note('Сумма не сходится. Сложи цену, все известные позиции сметы и согласованный резерв; неизвестные расходы не приравнивай к нулю.');
  return {...s,amount:a.value,message:'✓ Известная сумма рассчитана: '+fmt(a.value)+(job.unknown?' плюс неизвестные расходы.':'. Это не гарантия полного будущего бюджета.')};
 }
 if(a.type==='answer'){
  const question=job.questions.find(q=>q.id===a.id);
  if(!question||!Number.isInteger(a.option)||a.option<0||a.option>=question.options.length)return note('Такого варианта нет.');
  if(question.id==='cost'&&s.amount!==purchaseKnownCost(job))return note('Сначала самостоятельно рассчитай известную сумму и проверь расчёт.');
  const missing=question.sources.filter(x=>!s.observed.includes(x));
  if(missing.length)return note('Сначала нужны: '+missing.map(x=>PURCHASE_LABELS[x]).join(', ')+'.');
  if(a.option!==question.correct){const answers={...s.answers};delete answers[question.id];return {...s,answers,message:'Пока неверно. '+question.feedback};}
  return {...s,answers:{...s.answers,[question.id]:a.option},message:'✓ Обоснование записано. '+question.feedback};
 }
 if(!allSources(s))return note('Не хватает источников: '+PURCHASE_SOURCES.filter(x=>!s.observed.includes(x)).map(x=>PURCHASE_LABELS[x]).join(', ')+'.');
 if(s.amount!==purchaseKnownCost(job))return note('Нужен расчёт известной суммы по смете.');
 if(!allAnswers(s,job))return note('Не сформулированы выводы: '+job.questions.filter(q=>s.answers[q.id]!==q.correct).map(q=>q.prompt).join(' '));
 if(a.decision!==job.decision)return note('Решение не соответствует совокупности данных. '+(job.decision==='refuse'?'Нельзя выдавать допуск при неподтверждённой безопасности и отказе в профильной проверке.':job.decision==='postpone'?'Неизвестные условия требуют независимого повторного наблюдения, а не обвинения или покупки.':'Согласованные сведения позволяют продолжить проверку, но не гарантируют покупку.'));
 const report:PurchaseReport={job:job.id,observed:[...s.observed],answers:{...s.answers},decision:a.decision,knownCost:purchaseKnownCost(job),unknown:job.unknown,budget:job.budget};
 return {...s,stage:'done',reports:[...s.reports,report],message:'✓ Отчёт выдан. '+job.explanation+' +'+job.reward+' XP · '+fmt(job.cash)+' игровых.'};
}
export function validPurchase(value:unknown):value is PurchaseCareer{
 if(!value||typeof value!=='object')return false;const s=value as PurchaseCareer;
 const obs=(x:unknown):x is PurchaseSource[]=>Array.isArray(x)&&x.length<=PURCHASE_SOURCES.length&&new Set(x).size===x.length&&x.every(y=>PURCHASE_SOURCES.includes(y));
 const answers=(x:unknown,job:PurchaseJob)=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.entries(x).every(([id,n])=>job.questions.some(q=>q.id===id&&q.correct===n));
 if(!Number.isInteger(s.index)||s.index<0||s.index>=PURCHASE_JOBS.length||!['brief','work','done'].includes(s.stage)||!obs(s.observed)||!answers(s.answers,PURCHASE_JOBS[s.index])||typeof s.message!=='string'||!Array.isArray(s.reports)||s.reports.length!==s.index+(s.stage==='done'?1:0))return false;
 const job=PURCHASE_JOBS[s.index];
 if(s.amount!==undefined&&(s.amount!==purchaseKnownCost(job)||!s.observed.includes('offer')||!s.observed.includes('cost')))return false;
 if(s.answers.cost!==undefined&&s.amount!==purchaseKnownCost(job))return false;
 if(s.stage==='brief'&&(s.observed.length||Object.keys(s.answers).length||s.amount!==undefined))return false;
 if(s.stage==='done'&&(!allSources(s)||!allAnswers(s,job)||s.amount!==purchaseKnownCost(job)))return false;
 if(job.questions.some(q=>s.answers[q.id]!==undefined&&!q.sources.every(x=>s.observed.includes(x))))return false;
 return s.reports.every((r,i)=>{const j=PURCHASE_JOBS[i];return !!r&&r.job===j.id&&obs(r.observed)&&r.observed.length===PURCHASE_SOURCES.length&&answers(r.answers,j)&&j.questions.every(q=>r.answers[q.id]===q.correct)&&r.decision===j.decision&&r.knownCost===purchaseKnownCost(j)&&r.unknown===j.unknown&&r.budget===j.budget;});
}
