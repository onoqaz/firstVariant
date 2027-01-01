import {headlampFaultResistance} from './headlampModel';
import {lampFaultFor} from './data/orderCatalog';
// Fictional, approved low-voltage headlamp harness. No actual vehicle pinout,
// stripping dimension, force, temperature or universal cable-tracer threshold.
export const HARNESS_NODES=['F1','X1','X2','X3','X4','L1','N1'] as const;
export type HarnessNode=typeof HARNESS_NODES[number];
export const HARNESS_SEGMENTS=[
 {id:'s0',a:'F1',b:'X1',label:'F1 — X1 · короб'},
 {id:'s1',a:'X1',b:'X2',label:'X1 — X2 · вдоль лонжерона'},
 {id:'s2',a:'X2',b:'X3',label:'X2 — X3 · крепление крыла'},
 {id:'s3',a:'X3',b:'X4',label:'X3 — X4 · низ бампера'},
 {id:'s4',a:'X4',b:'L1',label:'X4 — L1 · вывод фары'},
 {id:'n1',a:'X2',b:'N1',label:'Соседний кабель · отдельная жила'}
] as const;
export type HarnessSegment=typeof HARNESS_SEGMENTS[number]['id'];
export type HarnessFault='wire'|'supply';
export const isHarnessFault=(f:string):f is HarnessFault=>f==='wire'||f==='supply';
export const HARNESS_TOOLS=['receiver','tester','cutters','stripper','sleeve','crimper','pliers','heater','inspect'] as const;
export type HarnessTool=typeof HARNESS_TOOLS[number];
export const HARNESS_TOOL_LABELS:Readonly<Record<HarnessTool,string>>={receiver:'Приёмник',tester:'Проверка секции',cutters:'Бокорезы',stripper:'Стриппер',sleeve:'Манжета',crimper:'Кримпер',pliers:'Пассатижи',heater:'Фен',inspect:'Контроль качества'};
export const HARNESS_PHASES=['locate','confirmed','removed','prepared','sleeved','joined','sealed','checked','ready'] as const;
export type HarnessPhase=typeof HARNESS_PHASES[number];
export const HARNESS_PHASE_LABELS:Readonly<Record<HarnessPhase,string>>={locate:'Найди участок и выбери инструмент',confirmed:'Выбери бокорезы и участок',removed:'Подбери вставку и подготовь оба стыка',prepared:'Надень термоусадку на оба стыка',sleeved:'Обожми обе совместимые гильзы',joined:'Усаживай манжеты контролируемым нагревом',sealed:'Проверь качество обоих стыков',checked:'Восстанови оба разъёма',ready:'Жгут собран — проверь свет'};
export type TraceTone='signal'|'weak'|'silent';
export type SectionResult='intact'|'open'|'resistive';
export type Joint='left'|'right';
export type HarnessState={phase:HarnessPhase;ends:HarnessNode[];transmitter:boolean;tool:HarnessTool;tones:Partial<Record<HarnessNode,TraceTone>>;sections:Partial<Record<HarnessSegment,SectionResult>>;probe:HarnessNode|null;selected:HarnessSegment|null;wire:'A'|'B'|'C'|null;worked:Joint[];held?:boolean;serviced?:HarnessSegment[];lastSection?:HarnessSegment|null};
export type HarnessAction=
 | {type:'disconnect';node:HarnessNode}
 | {type:'transmitter';connect:boolean;node?:HarnessNode}
 | {type:'tool';tool:HarnessTool}
 | {type:'node';node:HarnessNode}
 | {type:'returnTool'}
 | {type:'clearProbe'}
 | {type:'segment';segment:HarnessSegment}
 | {type:'confirm'}
 | {type:'wire';wire:'A'|'B'|'C'}
 | {type:'joint';joint:Joint}
 | {type:'reconnect';node:HarnessNode};
export const newHarness=():HarnessState=>({phase:'locate',ends:[],transmitter:false,tool:'receiver',tones:{},sections:{},probe:null,selected:null,wire:null,worked:[],held:false});
export function defectiveSegment(f:HarnessFault):HarnessSegment;
export function defectiveSegment(f:HarnessFault|null):HarnessSegment|null;
export function defectiveSegment(f:HarnessFault|null):HarnessSegment|null{return f===null?null:f==='wire'?'s2':'s3';}
export const sectionLabel=(id:HarnessSegment)=>HARNESS_SEGMENTS.find(x=>x.id===id)!.label;
export const toneLabel=(x:TraceTone)=>x==='signal'?'Устойчивый тон':x==='weak'?'Слабая наводка':'Тона нет';
export const sectionResultLabel=(x:SectionResult)=>x==='open'?'OL · разрыв':x==='resistive'?'Повышенное сопротивление':'Непрерывность · малое R';
export function sectionDisplay(result:SectionResult){if(result==='open')return 'OL';if(result==='intact')return '0.00 Ω';const profile=lampFaultFor('supply');return profile?headlampFaultResistance(profile).toFixed(2)+' Ω':'Повышенное R';}
export const expectedWire='A';
export const HARNESS_WIRES=[
 {id:'A',label:'А · медь, K1, изоляция H',description:'Совместим с паспортом этой цепи'},
 {id:'B',label:'Б · CCA, K1, изоляция H',description:'Другой материал жилы'},
 {id:'C',label:'В · медь, K0, изоляция H',description:'Другой класс сечения'}
] as const;
export const harnessTone=(f:HarnessFault|null,n:HarnessNode):TraceTone=>n==='N1'?'weak':f==='wire'&&['X3','X4','L1'].includes(n)?'silent':'signal';
export const harnessSection=(f:HarnessFault|null,id:HarnessSegment):SectionResult=>id===defectiveSegment(f)?f==='wire'?'open':'resistive':'intact';
export const harnessReady=(h?:HarnessState)=>h?.phase==='ready'&&!h.transmitter&&h.ends.length===0&&h.selected!==null&&h.selected!=='n1'&&h.wire==='A';
export const harnessServiced=(h:HarnessState):HarnessSegment[]=>h.serviced??(h.phase==='ready'&&h.selected&&h.wire==='A'?[h.selected]:[]);
export const harnessResolved=(h:HarnessState|undefined,f:HarnessFault|null)=>f!==null&&!!h&&harnessReady(h)&&harnessServiced(h).includes(defectiveSegment(f));
const remainingFault=(h:HarnessState,f:HarnessFault|null)=>f&&harnessServiced(h).includes(defectiveSegment(f))?null:f;
const pair=(a:HarnessNode,b:HarnessNode)=>HARNESS_SEGMENTS.find(x=>(x.a===a&&x.b===b)||(x.a===b&&x.b===a));
// Neutral topology only: the separately isolated neighboring conductor is not
// a permitted pair on this branch. No fault/reading is consulted.
export const harnessPartners=(node:HarnessNode):HarnessNode[]=>HARNESS_SEGMENTS.filter(seg=>seg.id!=='n1'&&(seg.a===node||seg.b===node)).map(seg=>seg.a===node?seg.b:seg.a);
const both=(h:HarnessState)=>h.ends.includes('F1')&&h.ends.includes('L1');
export function harnessReduce(h:HarnessState,f:HarnessFault|null,a:HarnessAction,freeInspection=false,freeRepair=false):{state:HarnessState;message:string}{
 const reply=(message:string,state=h)=>({state,message});
 if(freeRepair&&a.type==='returnTool')return reply('Инструмент убран, щуп снят.',{...h,held:false,probe:null,lastSection:null});
 if(freeRepair&&a.type==='tool')return reply('Инструмент в руках.',{...h,tool:a.tool,held:true,probe:a.tool===h.tool?h.probe:null,lastSection:a.tool===h.tool?h.lastSection:null});
 if(freeRepair&&['node','segment','joint'].includes(a.type)&&h.held===false)return reply('Возьми нужный инструмент в сумке.');
 if(a.type==='tool')return a.tool===h.tool?reply(h.probe?'Первый вывод '+h.probe+' сохранён. Выбери соседний вывод или сними щуп.':'Инструмент уже выбран. Примени его к нужной точке.'):reply('Выбран инструмент. Примени его к нужной точке.',{...h,tool:a.tool,probe:null});
 if(a.type==='clearProbe')return h.phase==='locate'&&h.tool==='tester'?reply('Первый щуп снят. Выбери новую пару.',{...h,probe:null,lastSection:null}):reply('Снятие первого щупа доступно при проверке секции.');
 if(a.type==='disconnect'){
  if(freeRepair&&h.phase==='ready'&&['F1','L1'].includes(a.node))return reply('Разъём '+a.node+' отсоединён.',{...h,serviced:harnessServiced(h),phase:'locate',selected:null,wire:null,worked:[],ends:[a.node],probe:null,lastSection:null});
  if(h.phase!=='locate'||!['F1','L1'].includes(a.node))return reply('Разъединять можно два конца указанной ветви до ремонта.');
  return reply('Разъём '+a.node+' отсоединён.',{...h,ends:[...new Set([...h.ends,a.node])]});
 }
 if(a.type==='transmitter'){
  if(!a.connect)return reply('Передатчик снят.',{...h,transmitter:false,probe:null,lastSection:null});
  if(h.phase!=='locate'||!both(h)||a.node!=='F1')return reply('Сначала разъедини оба конца ветви. Передатчик ставится на отмеченный вход F1.');
  return reply('Передатчик подключён к изолированной жиле F1.',{...h,transmitter:true,probe:null,lastSection:null});
 }
 if(a.type==='node'){
  if(h.phase!=='locate'||!both(h))return reply('Для трассировки разъедини концы жгута и закончи работу до разрезания.');
  if(h.tool==='receiver'){
   if(!h.transmitter)return reply('Подключи передатчик, затем веди приёмник по контрольным точкам.');
   const tone=harnessTone(freeRepair?remainingFault(h,f):f,a.node);
   return reply(a.node+': '+toneLabel(tone)+'. Запись добавлена.',{...h,tones:{...h.tones,[a.node]:tone}});
  }
  if(h.tool==='tester'){
   if(h.transmitter)return reply('Сними передатчик перед отдельной проверкой изолированной секции.');
   if(!h.probe)return harnessPartners(a.node).length?reply('Первый вывод '+a.node+'. Выбери второй конец того же участка.',{...h,probe:a.node,lastSection:null}):reply('Эта точка относится к отдельной соседней жиле. Выбери первый вывод основной ветви.');
   const segment=pair(h.probe,a.node);
   if(!segment||segment.id==='n1')return reply('Это не два вывода одной разрешённой секции. Первый вывод '+h.probe+' сохранён; выбери соседний вывод или сними щуп.');
   const reading=harnessSection(freeRepair?remainingFault(h,f):f,segment.id);
   return reply(segment.label+': '+(freeRepair?sectionDisplay(reading):sectionResultLabel(reading))+'.',{...h,probe:null,sections:{...h.sections,[segment.id]:reading},...(freeRepair?{lastSection:segment.id}:{})});
  }
  return reply('Для точек жгута выбери приёмник или прибор проверки секций.');
 }
 if(a.type==='segment'){
  if(a.segment==='n1')return reply('Это отдельная соседняя жила. Работай только с основной ветвью.');
  if(h.phase==='locate'||h.phase==='confirmed'){
   if(h.tool==='cutters'){
    if(!both(h)||h.transmitter||h.probe)return reply('Разъедини оба конца, сними передатчик и щупы перед разрезанием.');
    return reply('Участок '+sectionLabel(a.segment)+' удалён. Подбери вставку по паспорту.',{...h,selected:a.segment,phase:'removed',worked:[],probe:null});
   }
   return reply('Выбран участок '+sectionLabel(a.segment)+'. Выбери бокорезы и коснись участка для удаления.',{...h,selected:a.segment});
  }
  return reply('Работа уже идёт на выбранном участке. Заверши стыки и сборку.');
 }
 if(a.type==='confirm')return reply('Отдельное подтверждение не требуется. Выбери инструмент и работай с участком.');
 if(a.type==='wire'){
  if(h.phase!=='removed')return reply('Сначала выбери и удали участок.');
  if(a.wire!==expectedWire)return reply('Вставка не соответствует паспорту жгута. Сравни материал, класс сечения и изоляцию.');
  return reply('Вставка соответствует паспорту. Подготовь оба стыка инструментом снятия изоляции.',{...h,wire:a.wire});
 }
 if(a.type==='joint'){
  const steps:Partial<Record<HarnessPhase,{tool:HarnessTool;next:HarnessPhase;message:string}>>={
   removed:{tool:'stripper',next:'prepared',message:'Подготовлены все концы и проверены жилы. Надень обе защитные манжеты до соединения.'},
   prepared:{tool:'sleeve',next:'sleeved',message:'Обе клеевые манжеты надеты заранее. Теперь совместимые гильзы и обжим.'},
   sleeved:{tool:'crimper',next:'joined',message:'Оба стыка обжаты подходящим инструментом. Осталось герметизировать.'},
   joined:{tool:'heater',next:'sealed',message:'Обе манжеты закрывают стыки. Проверь качество и прокладку.'},
   sealed:{tool:'inspect',next:'checked',message:'Оба стыка прошли модельную визуальную и контрольную механическую проверку. Восстанови разъёмы.'}
  };
  const step=steps[h.phase];
  if(!step||h.wire!==expectedWire||h.transmitter)return reply('Этот этап пока недоступен. Следуй последовательности работы.');
  if(h.tool!==step.tool)return reply(h.tool==='pliers'?'Пассатижи не обеспечивают предусмотренный обжим гильзы.':'Инструмент не подходит для текущего этапа.');
  if(h.worked.includes(a.joint))return reply('Этот стык уже обработан. Проверь другой.');
  const worked=[...h.worked,a.joint];
  if(freeRepair&&worked.length===2&&h.phase==='joined'&&h.selected)return reply('Оба стыка герметизированы. Состояние видно на жгуте; восстанови разъёмы.',{...h,phase:'checked',worked:[],serviced:[...new Set([...harnessServiced(h),h.selected])]});
  return worked.length===2?reply(step.message,{...h,phase:step.next,worked:[]}):reply('Один стык готов; повтори действие на втором.',{...h,worked});
 }
 if(a.type==='reconnect'){
  if(freeInspection&&h.phase==='locate'&&h.ends.includes(a.node)&&!h.transmitter&&!h.probe){const ends=h.ends.filter(n=>n!==a.node),serviced=harnessServiced(h);return reply('Разъём '+a.node+' подключён.',{...h,ends,...(freeRepair&&!ends.length&&serviced.length?{phase:'ready' as const,selected:serviced[serviced.length-1],wire:'A' as const}: {})});}
  if(freeRepair&&h.phase==='sealed'&&h.selected)h={...h,phase:'checked',worked:[],serviced:[...new Set([...harnessServiced(h),h.selected])]};
  if(h.phase!=='checked'||!h.ends.includes(a.node)||h.transmitter)return reply('Сначала проверь оба стыка и сними приборы.');
  const ends=h.ends.filter(n=>n!==a.node);
  return reply(ends.length?'Один разъём подключён; восстанови второй.':'Жгут собран. Восстанови питание и проверь свет.',{...h,ends,phase:ends.length?'checked':'ready',...(freeRepair&&h.selected?{serviced:[...new Set([...harnessServiced(h),h.selected])]}:{})});
 }
 return reply('Это действие здесь недоступно.');
}
export function validHarness(x:unknown,f:HarnessFault|null):x is HarnessState{
 if(!x||typeof x!=='object')return false;
 const h=x as HarnessState;
 const stage=HARNESS_PHASES.indexOf(h.phase);
 if(stage<0||!HARNESS_TOOLS.includes(h.tool)||typeof h.transmitter!=='boolean'||!Array.isArray(h.ends)||h.ends.length>2||new Set(h.ends).size!==h.ends.length||h.ends.some(n=>n!=='F1'&&n!=='L1')||!Array.isArray(h.worked)||h.worked.length>1||h.worked.some(n=>n!=='left'&&n!=='right')||!h.tones||typeof h.tones!=='object'||!h.sections||typeof h.sections!=='object'||(h.probe!==null&&!HARNESS_NODES.includes(h.probe))||(h.selected!==null&&!HARNESS_SEGMENTS.some(s=>s.id===h.selected))||!(h.wire===null||h.wire==='A'))return false;
 if(h.held!==undefined&&typeof h.held!=='boolean'||h.serviced!==undefined&&(!Array.isArray(h.serviced)||new Set(h.serviced).size!==h.serviced.length||h.serviced.some(id=>id==='n1'||!HARNESS_SEGMENTS.some(seg=>seg.id===id))))return false;
 if(h.lastSection!=null&&(!HARNESS_SEGMENTS.some(seg=>seg.id===h.lastSection&&seg.id!=='n1')||!h.sections[h.lastSection]))return false;
 const currentFault=remainingFault(h,f);
 if(Object.entries(h.tones).some(([n,v])=>!HARNESS_NODES.includes(n as HarnessNode)||v!==harnessTone(f,n as HarnessNode)&&v!==harnessTone(currentFault,n as HarnessNode))||Object.entries(h.sections).some(([id,v])=>!HARNESS_SEGMENTS.some(s=>s.id===id&&s.id!=='n1')||v!==harnessSection(f,id as HarnessSegment)&&v!==harnessSection(currentFault,id as HarnessSegment)))return false;
 if(h.transmitter&&(!both(h)||stage!==0))return false;
 if(stage>=1&&(!h.selected||h.selected==='n1'||h.probe!==null))return false;
 if(stage>=1&&stage<=6&&!both(h))return false;
 if(stage===7&&h.ends.length===0||stage===8&&h.ends.length!==0)return false;
 if(stage>=3&&h.wire!=='A'||stage<2&&h.wire!==null)return false;
 if(h.worked.length&&(stage<2||stage>6||h.wire!=='A'))return false;
 return true;
}
