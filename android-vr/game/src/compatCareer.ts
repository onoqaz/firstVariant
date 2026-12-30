import {newFitment,resetFitAssembly,fitReduce,fitmentReady,validFitment,type FitAction,type Fitment} from './compatFitment';
// M40/41. Fictional donor catalogue; names, part codes, prices and limits are teaching data.
export type CompatMethod='direct'|'adapter'|'functional'|'design';
export type CompatSetup='none'|'catalog'|'kit'|'unknown';
export const TESTS=['nominal','peak','cycles','sleep'] as const;
export type CompatTest=typeof TESTS[number];
export const METHOD_LABELS:Record<CompatMethod,string>={direct:'Прямая замена',adapter:'Обратимая адаптация',functional:'Функциональная замена',design:'Инженерная самоделка'};
export const SETUP_LABELS:Record<CompatSetup,string>={none:'Без переходника',catalog:'Согласованный переходник и крепление',kit:'Документированный компонентный набор',unknown:'Неизвестный переходник'};
export const TEST_LABELS:Record<CompatTest,string>={nominal:'Номинальный режим',peak:'Переходный режим',cycles:'Тепловой и циклический контроль',sleep:'Выключение и ток покоя'};
export interface Candidate{
 id:string;name:string;note:string;method:CompatMethod;
 part:number;adapter:number;labor:number;testing:number;delivery:number;
 docs:boolean;voltage:number;logic:string;connector:string;mount:string;steady:number;peak:number;
 protection:boolean;setup:CompatSetup;heat:number;off:number;cycles:number;
}
export interface CompatJob{
 id:string;name:string;brief:string;budget:number;safety:boolean;voltage:number;logic:string;connector:string;mount:string;
 current:number;peak:number;maxHeat:number;maxOff:number;minCycles:number;parts:Candidate[];reward:number;
}
const part=(id:string,name:string,method:CompatMethod,props:Partial<Omit<Candidate,'id'|'name'|'method'>>={}):Candidate=>({
 id,name,method,note:'Технический паспорт',part:700,adapter:0,labor:300,testing:200,delivery:0,docs:true,
 voltage:12,logic:'NO',connector:'Q1',mount:'K1',steady:3,peak:8,protection:true,setup:'none',heat:32,off:0,cycles:20,...props});
export const COMPAT_JOBS:CompatJob[]=[
 {id:'K-01',name:'Реле подсветки вещевого ящика',brief:'Вымышленный автомобиль Тайга 120. Не работает отдельная подсветка ящика; первичный дефект реле подтверждён мастером. Клиент не хочет ждать оригинал.',budget:1800,safety:false,voltage:12,logic:'NO',connector:'Q1',mount:'K1',current:3,peak:8,maxHeat:65,maxOff:1,minCycles:20,reward:180,parts:[
  part('T-01','Тайга 120 · оригинал','direct',{part:2100,note:'Подтверждена точная конфигурация'}),
  part('S-17','Север 210 · донор','direct',{note:'Подтверждённый кросс для Тайга 120'}),
  part('L-24','Ладога 240 · донор','direct',{part:200,voltage:24,note:'Похожий корпус, обмотка реле 24 В'}),
  part('V-08','Вега 80 · донор','direct',{part:100,peak:5,note:'Допуск переходного режима 5 А'}),
  part('S-17U','Север 210 · б/у','direct',{part:400,heat:78,cycles:12,note:'Кросс подтверждён, срок работы экземпляра неизвестен'})
 ]},
 {id:'K-02',name:'Вентилятор салонного органайзера',brief:'Север 210. Отдельный маломощный вентилятор органайзера, не связанный с климатом или безопасностью. Оригинал снят с поставки. Требуется документированная обратимая посадка.',budget:2600,safety:false,voltage:12,logic:'ON',connector:'Q2',mount:'K2',current:2,peak:6,maxHeat:60,maxOff:1,minCycles:20,reward:200,parts:[
  part('L-31','Ладога 240 · вспомогательный вентилятор','adapter',{part:1000,adapter:350,labor:500,testing:250,logic:'ON',connector:'Q3',mount:'K3',steady:3,peak:7,setup:'catalog',note:'Есть документированный комплект сопряжения Q3/K3 → Q2/K2'}),
  part('V-91','Вега 80 · похожий вентилятор','adapter',{part:400,logic:'ON',connector:'Q3',mount:'K3',steady:3,peak:7,setup:'unknown',docs:false,note:'Нет паспорта переходника'}),
  part('S-28','Север 210 · старый вариант','direct',{part:500,logic:'ON',connector:'Q2',mount:'K2',steady:3,peak:4,note:'Ранняя ревизия не выдерживает требуемый импульс'})
 ]},
 {id:'K-03',name:'Индикатор вещевого отсека',brief:'Ладога 240. Оригинальный концевик недоступен. Нужна та же некритичная индикация в открытом и закрытом положении; допускается другой принцип чувствительного элемента.',budget:2000,safety:false,voltage:12,logic:'ON',connector:'Q4',mount:'K4',current:1,peak:2,maxHeat:55,maxOff:1,minCycles:20,reward:200,parts:[
  part('V-44','Вега 80 · другой принцип датчика','functional',{part:800,adapter:200,labor:400,testing:200,logic:'ON',connector:'Q4',mount:'K5',steady:2,peak:3,setup:'catalog',note:'Согласованная посадка; одинаковая функция и логика'}),
  part('T-45','Тайга 120 · внешне похожий датчик','functional',{part:450,logic:'NC',connector:'Q4',mount:'K4',steady:2,peak:3,note:'Противоположная логика'}),
  part('S-44','Север 210 · концевик неизвестной ревизии','direct',{part:300,logic:'ON',connector:'Q4',mount:'K4',docs:false,note:'Нет точного каталожного подтверждения'})
 ]},
 {id:'K-04',name:'Собственная подсветка экспоната',brief:'В музее Берёзовки потерян блок отдельной подсветки экспоната, не автомобильная обязательная система. На стенде возможен документированный модульный комплект. Составь решение без изменения защиты.',budget:2400,safety:false,voltage:12,logic:'ON',connector:'Q6',mount:'K6',current:1,peak:3,maxHeat:55,maxOff:1,minCycles:20,reward:220,parts:[
  part('KIT-6','Комплект: источник управления, короб, согласованный интерфейс','design',{part:900,adapter:450,labor:500,testing:250,logic:'ON',connector:'Q7',mount:'K7',steady:2,peak:4,setup:'kit',note:'Все модули документированы; совместная сборка подтверждается на стенде'}),
  part('X-6','Неизвестный самодельный блок с рынка','design',{part:250,logic:'ON',connector:'Q6',mount:'K6',docs:false,protection:false,setup:'unknown',note:'Состав неизвестен, нет подтверждения сохранения защиты'}),
  part('V-06','Вега 80 · похожий блок','functional',{part:600,logic:'ON',connector:'Q6',mount:'K6',steady:2,peak:2,note:'Недостаточный переходный режим'})
 ]},
 {id:'K-05',name:'Обоснованный отказ',brief:'Клиент просит недокументированную замену элемента обязательной безопасности на похожий донор неизвестного происхождения. Штатное соответствие не подтверждено. Испытание либо установка не разрешены.',budget:1000,safety:true,voltage:0,logic:'',connector:'',mount:'',current:0,peak:0,maxHeat:0,maxOff:0,minCycles:0,reward:160,parts:[]}
];
export const COMPAT_IDS=COMPAT_JOBS.map(j=>j.id);
export const compatCost=(c:Pick<Candidate,'part'|'adapter'|'labor'|'testing'|'delivery'>)=>c.part+c.adapter+c.labor+c.testing+c.delivery;
export type Check={label:string;pass:boolean;detail:string};
export function compatPassport(job:CompatJob,c:Candidate,setup:CompatSetup):Check[]{
 const adapted=setup===c.setup&&(setup==='catalog'||setup==='kit')&&c.docs;
 const direct=setup==='none'&&c.setup==='none'&&c.connector===job.connector&&c.mount===job.mount;
 const fit=adapted||direct;
 return [
  {label:'Применяемость и документация',pass:c.docs,detail:c.docs?'Документы кандидата имеются':'Нет подтверждения применяемости или состава'},
  {label:'Функция и логика',pass:c.logic===job.logic,detail:c.logic+' / требуется '+job.logic},
  {label:'Напряжение',pass:c.voltage===job.voltage,detail:c.voltage+' / требуется '+job.voltage+' В'},
  {label:'Интерфейс и крепление',pass:fit,detail:fit?'Подтверждённое сопряжение':'Несогласованное сопряжение или выбран не тот комплект'},
  {label:'Нагрузка',pass:c.steady>=job.current&&c.peak>=job.peak,detail:'Допуск '+c.steady+'/'+c.peak+' А · нужно '+job.current+'/'+job.peak+' А'},
  {label:'Сохранение защиты',pass:c.protection&&setup!=='unknown'&&!job.safety,detail:c.protection?'Исходная защита сохранена на стенде':'Защита не подтверждена'}
 ];
}
export type BenchRecord={test:CompatTest;pass:boolean;detail:string};
export function compatBench(job:CompatJob,c:Candidate,test:CompatTest):BenchRecord{
 switch(test){
 case 'nominal':return {test,pass:c.steady>=job.current&&c.logic===job.logic,detail:job.current+' А при допустимых '+c.steady+' А; функция '+(c.logic===job.logic?'совпала':'не совпала')};
 case 'peak':return {test,pass:c.peak>=job.peak,detail:'Пик '+job.peak+' А, предел '+c.peak+' А (испытательная нагрузка)'};
 case 'cycles':return {test,pass:c.heat<=job.maxHeat&&c.cycles>=job.minCycles,detail:c.heat+' °C при пределе '+job.maxHeat+' °C; '+c.cycles+'/'+job.minCycles+' циклов'};
 case 'sleep':return {test,pass:c.off<=job.maxOff,detail:c.off+' мА при пределе '+job.maxOff+' мА'};
 }
}
export interface CompatReport{job:string;candidate:string|null;method:CompatMethod|'refusal';setup:CompatSetup;cost:number;budget:number;passport:Check[];tests:BenchRecord[];fitment?:Fitment;result:'accepted'|'referred'}
export interface CompatCareer{index:number;stage:'brief'|'work'|'done';selected:string|null;setup:CompatSetup;method:CompatMethod|null;passport:Check[];tests:BenchRecord[];fitment?:Fitment;scopeReviewed:boolean;reports:CompatReport[];message:string}
export type CompatAction={type:'accept'}|{type:'select';id:string}|{type:'setup';value:CompatSetup}|{type:'method';value:CompatMethod}|{type:'review'}|{type:'fitment';action:FitAction}|{type:'test';test:CompatTest}|{type:'submit'}|{type:'refer'}|{type:'next'};
export const compatInitial=(index=0,reports:CompatReport[]=[]):CompatCareer=>({index,stage:'brief',selected:null,setup:'none',method:null,passport:[],tests:[],fitment:newFitment(),scopeReviewed:false,reports,message:'Сергей: сначала задание и документы, потом донор. Клиент платит за результат, а не эксперимент.'});
export const compatReward=(job:CompatJob)=>({xp:job.reward,cash:job.safety?1000:1500});
export function compatReduce(s:CompatCareer,a:CompatAction):CompatCareer{
 const job=COMPAT_JOBS[s.index],c=job.parts.find(p=>p.id===s.selected),note=(message:string)=>({...s,message});
 if(s.stage==='done'){if(a.type==='next'&&s.index<COMPAT_JOBS.length-1)return compatInitial(s.index+1,s.reports);return note('Заказ уже закрыт. Повторной оплаты нет.');}
 if(a.type==='accept')return s.stage==='brief'?{...s,stage:'work',message:'Условия заказа согласованы. Изучи паспорт и подготовь кандидата.'}:note('Условия уже согласованы.');
 if(s.stage!=='work')return note('Сначала согласуй техническое задание.');
 if(a.type==='refer'){
  if(!job.safety||!s.scopeReviewed)return note('Отказ нужно обосновать: проверь область применения и документы.');
  return {...s,stage:'done',reports:[...s.reports,{job:job.id,candidate:null,method:'refusal',setup:'none',cost:0,budget:job.budget,passport:s.passport,tests:[],result:'referred'}],message:'✓ Правильный отказ: неподтверждённая безопасность. Направление к профильному сервису, без установки. +'+job.reward+' XP.'};
 }
 if(a.type==='review'&&job.safety)return {...s,scopeReviewed:true,passport:[{label:'Обязательная безопасность',pass:false,detail:'Нет подтверждённой заводской применяемости, испытание/монтаж запрещены'}],message:'Нельзя допускать недокументированную замену. Доказан повод отказаться.'};
 if(job.safety)return note('Для этого заказа допустимы только проверка области применения и обоснованный отказ.');
 if(a.type==='select'){
  if(!job.parts.some(p=>p.id===a.id))return note('Нет такого кандидата.');
  return {...s,selected:a.id,setup:'none',method:null,passport:[],tests:[],fitment:newFitment(),message:'Кандидат изменён. Сравнение, паспорт и испытания сброшены.'};
 }
 if(!c)return note('Сначала выбери изделие из каталога.');
 if(a.type==='setup')return {...s,setup:a.value,passport:[],tests:[],...(s.fitment?{fitment:resetFitAssembly(s.fitment)}:{}),message:'Конфигурация изменена; требуются новые доказательства сборки.'};
 if(a.type==='fitment'){
  if(!s.fitment)return note('Для прежнего сохранения доступен старый маршрут; новая деталь включает физическую примерку.');
  const result=fitReduce(s.fitment,a.action,job,c,s.setup),changed=result.state!==s.fitment;
  // Read-only cursor movement does not erase a verified passport; a new assembly or
  // recorded result does, until the exact variant is reviewed again.
  const invalidate=changed&&(a.action.type==='assemble'||a.action.type==='recordGauge'||a.action.type==='recordOutput');
  return {...s,fitment:result.state,...(invalidate?{passport:[],tests:[]}:{}),message:result.message};
 }
 if(a.type==='method')return {...s,method:a.value,message:'Тип решения выбран. Он должен соответствовать фактам каталога.'};
 if(a.type==='review'){const passport=compatPassport(job,c,s.setup);if(s.fitment&&passport.every(x=>x.pass)&&!fitmentReady(s.fitment,job,c,s.setup))return {...s,passport:[],tests:[],message:'Подтверди физическое сопряжение: шесть размеров и отклик собранного варианта в A/B.'};return {...s,passport,tests:[],message:passport.every(x=>x.pass)?'Паспорт подтверждён для испытаний на стенде; выполни четыре испытания.':'В паспорте есть несоответствие либо отсутствует подтверждение.'};}
 const admitted=s.passport.length===6&&s.passport.every(x=>x.pass)&&compatPassport(job,c,s.setup).every(x=>x.pass)&&(!s.fitment||fitmentReady(s.fitment,job,c,s.setup));
 if(a.type==='test'){
  if(!admitted)return note('Испытание не разрешено: сначала подтвердить паспорт, интерфейс и защиту.');
  const record=compatBench(job,c,a.test),tests=[...s.tests.filter(t=>t.test!==a.test),record];return {...s,tests,message:TEST_LABELS[a.test]+': '+record.detail+' · '+(record.pass?'пройдено':'не пройдено')};
 }
 if(a.type==='submit'){
  if(!admitted)return note('Выдача запрещена: не подтверждена совместимость.');
  if(s.method!==c.method)return note('Неверно определён вид замены. Сравни исходный узел, донор и конструкцию.');
  if(!TESTS.every(t=>s.tests.some(r=>r.test===t&&r.pass&&compatBench(job,c,t).pass)))return note('Выдача запрещена: нужны четыре успешных испытания именно этого варианта.');
  if(compatCost(c)>job.budget)return note('Полная стоимость выше согласованного бюджета. Выбери другой подтверждённый вариант.');
  const report:CompatReport={job:job.id,candidate:c.id,method:c.method,setup:s.setup,cost:compatCost(c),budget:job.budget,passport:s.passport,tests:s.tests,...(s.fitment?{fitment:s.fitment}:{}),result:'accepted'};
  return {...s,stage:'done',reports:[...s.reports,report],message:'✓ Выдача согласована: все доказательства, полная стоимость и ограничение сохранены. +'+job.reward+' XP.'};
 }
 return note('Сначала закрой текущий заказ.');
}
// Validate persisted shape and reject invalid report references/test modes.
export function validCompat(value:unknown):value is CompatCareer{
 if(!value||typeof value!=='object')return false;const s=value as CompatCareer;
 const validSetup=(x:unknown)=>typeof x==='string'&&Object.hasOwn(SETUP_LABELS,x);
 const validMethod=(x:unknown)=>typeof x==='string'&&Object.hasOwn(METHOD_LABELS,x);
 const checks=(x:unknown)=>Array.isArray(x)&&x.length<=6&&x.every(c=>c&&typeof c.label==='string'&&typeof c.pass==='boolean'&&typeof c.detail==='string');
 const tests=(x:unknown)=>Array.isArray(x)&&x.length<=4&&x.every(t=>t&&TESTS.includes(t.test)&&typeof t.pass==='boolean'&&typeof t.detail==='string');
 if(!Number.isInteger(s.index)||s.index<0||s.index>=COMPAT_JOBS.length||!['brief','work','done'].includes(s.stage)||!validSetup(s.setup)||(s.method!==null&&!validMethod(s.method))||!checks(s.passport)||!tests(s.tests)||typeof s.scopeReviewed!=='boolean'||typeof s.message!=='string'||!Array.isArray(s.reports)||s.reports.length>COMPAT_JOBS.length)return false;
 if(s.reports.length!==s.index+(s.stage==='done'?1:0))return false;
 const job=COMPAT_JOBS[s.index],selected=job.parts.find(p=>p.id===s.selected)||null;if(s.selected!==null&&!selected)return false;
 if(s.fitment!==undefined&&(!validFitment(s.fitment,job,selected,s.setup)||(s.passport.length===6&&s.passport.every(x=>x.pass)&&(!selected||!fitmentReady(s.fitment,job,selected,s.setup)))))return false;
 return s.reports.every((r,i)=>{const j=COMPAT_JOBS[i],picked=j.parts.find(c=>c.id===r?.candidate);return !!r&&r.job===j.id&&(r.fitment===undefined||r.result==='accepted'&&!!picked&&validFitment(r.fitment,j,picked,r.setup)&&fitmentReady(r.fitment,j,picked,r.setup))&&validSetup(r.setup)&&checks(r.passport)&&tests(r.tests)&&Number.isFinite(r.cost)&&r.budget===j.budget&&(r.result==='referred'?j.safety&&r.method==='refusal'&&r.candidate===null:r.result==='accepted'&&!j.safety&&validMethod(r.method)&&j.parts.some(c=>c.id===r.candidate));});
}
