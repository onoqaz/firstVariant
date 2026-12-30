// Fictional repairable two-contact X2 (M03/M04): no real vehicle pinout or universal process.
// Two loaded motor-voltage observations alone are not localization. A/B/A is a real
// repeat sequence; the unplugged connector then needs independent two-sided continuity.
import type {DoorPosition,BodyFault} from './bodyModel';
export type DoorTraceSample={position:DoorPosition;voltage:number};
export type Pin='1'|'2';
export type ProbePoint=`${Pin}-${'front'|'rear'}`;
export type ConnectorTool='tester'|'extractor'|'pick'|'stripper'|'crimper'|'pliers'|'inspect';
export type ConnectorStage='closed'|'unplugged'|'localized'|'unlocked'|'extracted'|'prepared'|'crimped'|'inspected'|'inserted'|'retained'|'locked'|'complete';
export type ContactReadings=Partial<Record<`${Pin}-${DoorPosition}`,'OL'|'closed'>>;
export type ConnectorState={stage:ConnectorStage;tool:ConnectorTool;probe:ProbePoint|null;readings:ContactReadings;afterReadings:ContactReadings;chosen:Pin|null;part:'A'|null};
export type GuideWork={open:boolean;removed:boolean;reseated:boolean};
export type GuideAction='open'|'remove'|'reseat'|'close';
export type DoorWork={guide?:GuideWork;before:DoorTraceSample[];after:DoorTraceSample[];connector:ConnectorState};
export type ConnectorAction={type:'unplug'}|{type:'tool';tool:ConnectorTool}|{type:'probe';point:ProbePoint}|{type:'confirm';pin:Pin}|{type:'lock'}|{type:'pin';pin:Pin}|{type:'part';part:'A'|'B'|'C'}|{type:'wire'}|{type:'pull'}|{type:'replug'};
const positions=['A','B','A'] as const;
const pins=['1','2'] as const;
const stages:ConnectorStage[]=['closed','unplugged','localized','unlocked','extracted','prepared','crimped','inspected','inserted','retained','locked','complete'];
const toolIds:ConnectorTool[]=['tester','extractor','pick','stripper','crimper','pliers','inspect'];
export const newDoorWork=():DoorWork=>({before:[],after:[],connector:{stage:'closed',tool:'tester',probe:null,readings:{},afterReadings:{},chosen:null,part:null}});
export const traceReady=(w:DoorWork,after:boolean)=>w[after?'after':'before'].length===3;
export function addDoorTrace(w:DoorWork,position:DoorPosition,voltage:number,after:boolean,fault:BodyFault):DoorWork{
 const key=after?'after':'before',old=w[key];
 if(old.length===3||voltage!==(after||fault==='windowJam'||position==='A'?12.4:0))return w;
 if(position===positions[old.length])return {...w,[key]:[...old,{position,voltage}]};
 return w;
}
export const traceInstruction=(w:DoorWork,after:boolean)=>traceReady(w,after)?'Воспроизводимость A → B → A записана.':'Для повторяемости: положение '+positions[w[after?'after':'before'].length]+', команда приводу и запись напряжения щупами на приводе.';
export const connectorReady=(c:ConnectorState)=>c.stage==='complete';
export const connectorOpen=(c:ConnectorState)=>c.stage!=='closed'&&!connectorReady(c);
export const connectorResolved=(c:ConnectorState)=>connectorReady(c)&&c.chosen==='1';
export function connectorInstruction(c:ConnectorState,free=false):string{
 switch(c.stage){
 case 'closed':return 'Разъедини X2 за корпуса (после отключения питания).';
 case 'unplugged':if(free)return 'Можно проверить контакты тестером или открыть вторичный фиксатор.';return 'Прибором проверь обе стороны каждой клеммы в A и B. Затем выбери контакт, поведение которого воспроизводит дефект.';
 case 'localized':return 'Освободи вторичный фиксатор колодки.';
 case 'unlocked':return 'Подбери экстрактор для серии X2; извлеки выбранную клемму.';
 case 'extracted':return 'Сверь паспорт детали, выбери подходящую клемму и подготовь жилу.';
 case 'prepared':return 'Выбери клещи с матрицей X2 и выполни обжим жилы и опоры изоляции.';
 case 'crimped':return 'Осмотри обжим и уплотнение на модели.';
 case 'inspected':return 'Установи клемму в ту же полость.';
 case 'inserted':return 'Проверь фиксацию лёгким контрольным движением за провод по паспорту X2.';
 case 'retained':if(free)return 'При желании проверь целостность; верни вторичный фиксатор.';return 'Повтори четыре проверки клемм в A/B на X2, затем верни вторичный фиксатор.';
 case 'locked':return 'Соедини корпуса X2 и проверь замок.';
 case 'complete':if(free)return 'X2 собран. Подключи питание и проверь привод при открытой двери.';return 'X2 собран. Подтверди ремонт и повтори проверки под рабочей нагрузкой.';
 }
}
const read=(p:Pin,pos:DoorPosition):'OL'|'closed'=>p==='1'&&pos==='B'?'OL':'closed';
const localized=(c:ConnectorState)=>pins.every(p=>(['A','B'] as const).every(pos=>c.readings[`${p}-${pos}`]===read(p,pos)));
export function connectorReduce(c:ConnectorState,a:ConnectorAction,pos:DoorPosition,free=false):{state:ConnectorState;message:string}{
 const reply=(message:string,state=c)=>({state,message});
 const step=(stage:ConnectorStage,message:string,extra:Partial<ConnectorState>={})=>reply(message,{...c,stage,probe:null,...extra});
 if(a.type==='tool')return reply('Инструмент выбран.',{...c,tool:a.tool,probe:null});
 if(a.type==='unplug'&&c.stage==='closed')return step('unplugged','X2 разъединён. Проверяй отдельные контакты, не подавай питание.');
 if(a.type==='probe'){
  if(!['unplugged','retained'].includes(c.stage)||c.tool!=='tester')return reply('Для проверки контакта выбери тестер на разъединённом X2.');
  if(!c.probe)return reply('Первый вывод подключён. Выбери вторую сторону этой же клеммы.',{...c,probe:a.point});
  if(c.probe===a.point||c.probe[0]!==a.point[0])return reply('Сравни переднюю и заднюю стороны одной клеммы, а не разные контакты.',{...c,probe:null});
  const p=a.point[0] as Pin,after=c.stage==='retained',v=after&&(!free||c.chosen==='1')?'closed':read(p,pos),key=after?'afterReadings':'readings';
  return reply('X2 / '+p+' · '+pos+': '+(v==='OL'?'OL, цепь разомкнута':'цепь замкнута; это ещё не контроль под нагрузкой'),{...c,probe:null,[key]:{...c[key],[`${p}-${pos}`]:v}});
 }
 if(a.type==='confirm'&&c.stage==='unplugged'){
  if(free)return reply('Выбери контакт непосредственно в колодке после открытия фиксатора.');
  if(!localized(c))return reply('Нужны четыре сравнительные записи: обе клеммы, A и B.');
  return a.pin==='1'?step('localized','Локализовано изменение в одной клемме. Соседняя цепь сохраняет целостность.',{chosen:a.pin}):reply('Сравни записи: выбранная клемма не меняет состояния в A/B.');
 }
 if(a.type==='lock'){
  if(c.stage==='localized'||free&&c.stage==='unplugged')return step('unlocked','Вторичный фиксатор освобождён.');
  if(c.stage==='retained')return free||Object.keys(c.afterReadings).length===4?step('locked','Вторичный фиксатор возвращён.'):reply('Сначала повтори четыре записи целостности в A/B.');
  return reply('Фиксатор пока не готов к этой операции.');
 }
 if(a.type==='pin'){
  if(!(free&&c.stage==='unlocked')&&a.pin!==c.chosen)return reply('Это не подтверждённая полость. Сохрани соседнюю клемму.');
  if(c.stage==='unlocked')return c.tool==='extractor'?step('extracted','Клемма извлечена без повреждения колодки.',{chosen:a.pin}):reply('Для серии X2 нужен подходящий экстрактор, а не универсальный острый предмет.');
  if(c.stage==='inspected')return step('inserted','Клемма установлена в исходную полость. Проверь первичную фиксацию.');
 }
 if(a.type==='part'&&c.stage==='extracted'){
  return a.part==='A'?reply('Геометрия, жила и уплотнение совпадают с паспортом X2.',{...c,part:'A'}):reply('Деталь не соответствует паспорту X2.');
 }
 if(a.type==='wire'){
  if(c.stage==='extracted')return c.part==='A'&&c.tool==='stripper'?step('prepared','Жила подготовлена без надреза; уплотнение установлено по паспорту.'):reply('Сначала подходящая клемма, затем инструмент для подготовки жилы.');
  if(c.stage==='prepared')return c.tool==='crimper'?step('crimped','Обжаты жила и опора изоляции подходящей матрицей.'):reply('Пассатижи не заменяют матрицу X2.');
  if(c.stage==='crimped')return c.tool==='inspect'?step('inspected','Геометрия обжима, положение жилы и уплотнение проверены на модели.'):reply('Нужен контроль обжима и уплотнения.');
 }
 if(a.type==='pull'&&c.stage==='inserted')return step('retained','Клемма удерживается первичным фиксатором в пределах паспорта модели.');
 if(a.type==='replug'&&c.stage==='locked')return step('complete','Корпуса состыкованы, замок закрыт.');
 return reply(connectorInstruction(c,free));
}
// The window guide is a separate mechanical component, not a voltage diagnosis.
// Opening/reseating/closing alone does not remove a wedged obstruction.
export const guideResolved=(w:GuideWork)=>!w.open&&w.removed;
export function guideReduce(w:GuideWork|undefined,a:GuideAction):{state:GuideWork|undefined;message:string}{
 if(a==='open'&&!w?.open)return {state:{open:true,removed:w?.removed??false,reseated:w?.reseated??false},message:'Внутренняя панель снята. Осмотри направляющие.'};
 if(!w?.open)return {state:w,message:'Сначала открой внутреннюю панель двери.'};
 if(a==='remove')return {state:{...w,removed:true},message:'Посторонний фрагмент извлечён из направляющей.'};
 if(a==='reseat')return {state:{...w,reseated:true},message:'Верхняя направляющая посажена на место.'};
 if(a==='close')return {state:{...w,open:false},message:'Панель установлена. Подключи питание и проверь стеклоподъёмник.'};
 return {state:w,message:'Осмотри открытые направляющие.'};
}
export function validDoorWork(x:unknown,fault:BodyFault,free=false):x is DoorWork{
 if(!x||typeof x!=='object')return false;
 const w=x as DoorWork,c=w.connector;
 if(w.guide!==undefined&&(fault!=='windowJam'||!w.guide||typeof w.guide.open!=='boolean'||typeof w.guide.removed!=='boolean'||typeof w.guide.reseated!=='boolean'))return false;
 if(!c||!stages.includes(c.stage)||!toolIds.includes(c.tool)||!(c.probe===null||['1-front','1-rear','2-front','2-rear'].includes(c.probe))||!c.readings||typeof c.readings!=='object'||Array.isArray(c.readings)||!c.afterReadings||typeof c.afterReadings!=='object'||Array.isArray(c.afterReadings)||!(c.chosen===null||c.chosen==='1'||free&&c.chosen==='2')||!(c.part===null||c.part==='A'))return false;
 if(![false,true].every(after=>{const t=w[after?'after':'before'];return Array.isArray(t)&&t.length<=3&&t.every((r,i)=>r&&r.position===positions[i]&&r.voltage===(after||fault==='windowJam'||r.position==='A'?12.4:0));}))return false;
 if(!Object.entries(c.readings).every(([k,v])=>['1-A','1-B','2-A','2-B'].includes(k)&&v===read(k[0] as Pin,k[2] as DoorPosition)))return false;
 if(!Object.entries(c.afterReadings).every(([k,v])=>['1-A','1-B','2-A','2-B'].includes(k)&&v===(free&&c.chosen==='2'?read(k[0] as Pin,k[2] as DoorPosition):'closed')))return false;
 const n=stages.indexOf(c.stage);
 return (n===0?Object.keys(c.readings).length===0:true)&&(free?(n>=4?c.chosen!==null:n<2?c.chosen===null:true):(n>=2?c.chosen==='1'&&localized(c):c.chosen===null))&&(n>=5?c.part==='A':n<4?c.part===null:true)&&(n<9?Object.keys(c.afterReadings).length===0:n>=10&&!free?Object.keys(c.afterReadings).length===4:true)&&(c.probe===null||(n===1||n===9)&&c.tool==='tester')&&(fault==='windowJam'?n===0:w.after.length===0||connectorReady(c));
}
