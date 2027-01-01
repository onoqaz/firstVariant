// Fictional low-voltage branch fixture, not a wiring diagram/pinout for a real car.
// All branch actions are allowed only in the isolated virtual repair state.
export const SHORT_BRANCHES=['front','side','rear'] as const;
export type ShortBranch=typeof SHORT_BRANCHES[number];
export type ShortSheet='power'|'junction'|ShortBranch;
export type ShortSegment='whole'|'up'|'down';
export type ShortProbe='up'|'down'|'ground'|'fuseA'|'fuseB';
type BranchState={source:boolean;load:boolean;split:boolean};
export type ShortRecord={branch:ShortBranch;segment:ShortSegment;value:number|null;after:boolean};
type ShortStage='search'|'selected'|'removed'|'part'|'mounted';
export type ShortWork={
 sheet:ShortSheet;visited:ShortSheet[];fuse:'blown'|'removed'|'new'|'tripped';
 branches:Record<ShortBranch,BranchState>;red:ShortProbe|null;black:ShortProbe|null;next:'red'|'black';
 records:ShortRecord[];target:{branch:ShortBranch;segment:'up'|'down'}|null;stage:ShortStage;
 serviced?:{branch:ShortBranch;segment:'up'|'down'}[];removedFuseGood?:boolean;
};
export const SHORT_LAYOUT:Readonly<Record<ShortBranch,{label:string;sheet:number;source:string;split:string;load:string}>>={
 front:{label:'Передняя ветвь',sheet:3,source:'X2/1',split:'X5',load:'X8/1'},
 side:{label:'Средняя ветвь',sheet:4,source:'X3/1',split:'X6',load:'X9/1'},
 rear:{label:'Задняя ветвь',sheet:5,source:'X4/1',split:'X7',load:'X10/1'}
};
export const SHORT_SHEETS:Readonly<Record<ShortSheet,string>>={power:'1 · Питание и защита',junction:'2 · Разветвление S2',front:'3 · Передняя ветвь',side:'4 · Средняя ветвь',rear:'5 · Задняя ветвь'};
export const SHORT_SECTIONS:Readonly<Record<ShortSegment,string>>={whole:'вся ветвь',up:'до промежуточного разъёма',down:'после промежуточного разъёма'};
const TARGET={branch:'side',segment:'down'} as const;
const PROBES=['up','down','ground','fuseA','fuseB'] as const;
const isFuseProbe=(p:ShortProbe|null)=>p==='fuseA'||p==='fuseB';
const SEGMENTS=['whole','up','down'] as const;
const SHEETS:ShortSheet[]=['power','junction',...SHORT_BRANCHES];
const emptyBranch=():BranchState=>({source:false,load:false,split:false});
export function newShortWork():ShortWork{return {sheet:'power',visited:['power'],fuse:'blown',branches:{front:emptyBranch(),side:emptyBranch(),rear:emptyBranch()},red:null,black:null,next:'red',records:[],target:null,stage:'search'};}
const isBranch=(s:ShortSheet):s is ShortBranch=>SHORT_BRANCHES.includes(s as ShortBranch);
const isOpen=(b:BranchState)=>b.source||b.load||b.split;
export function shortOpen(s:ShortWork){return s.fuse==='removed'||SHORT_BRANCHES.some(b=>isOpen(s.branches[b]))||!!s.red||!!s.black;}
const closed=(s:ShortWork)=>SHORT_BRANCHES.every(b=>!isOpen(s.branches[b]))&&!s.red&&!s.black;
const expected=(branch:ShortBranch,segment:ShortSegment,after:boolean):number|null=>!after&&branch===TARGET.branch&&(segment==='whole'||segment===TARGET.segment) ? .3 : null;
const record=(s:ShortWork,b:ShortBranch,segment:ShortSegment,after:boolean)=>s.records.find(r=>r.branch===b&&r.segment===segment&&r.after===after);
const verified=(s:ShortWork,b:ShortBranch,segment:ShortSegment,after:boolean)=>record(s,b,segment,after)?.value===expected(b,segment,after);
export function shortBeforeReady(s:ShortWork){return SHORT_BRANCHES.every(b=>verified(s,b,'whole',false))&&verified(s,TARGET.branch,'up',false)&&verified(s,TARGET.branch,'down',false);}
export function shortPostReady(s:ShortWork){return SHORT_BRANCHES.every(b=>verified(s,b,'whole',true))&&verified(s,TARGET.branch,'up',true)&&verified(s,TARGET.branch,'down',true);}
const shortServiced=(s:ShortWork)=>s.serviced??(s.stage==='mounted'&&s.target?[s.target]:[]);
export const shortResolved=(s:ShortWork)=>shortServiced(s).some(t=>t.branch===TARGET.branch&&t.segment===TARGET.segment);
export function shortFuseReading(s:ShortWork):0|'OL'|null{return s.sheet==='power'&&s.fuse==='removed'&&isFuseProbe(s.red)&&isFuseProbe(s.black)&&s.red!==s.black?s.removedFuseGood?0:'OL':null;}
export const shortAssembled=(s:ShortWork)=>['new','tripped'].includes(s.fuse)&&closed(s)&&['search','mounted'].includes(s.stage);
export function shortReady(s:ShortWork|undefined,free=false):boolean{return !!s&&shortResolved(s)&&s.fuse==='new'&&closed(s)&&(free||shortBeforeReady(s)&&shortPostReady(s));}
export const shortText=(r:ShortRecord)=>SHORT_LAYOUT[r.branch].label+' · '+SHORT_SECTIONS[r.segment]+' ↔ 31: '+(r.value===null?'OL':r.value.toFixed(2)+' Ω')+(r.after?' · после ремонта':' · до ремонта');
export function shortInstruction(s:ShortWork,free=false){
 if(free){if(s.fuse==='tripped')return 'F1 снова сработал. Причина осталась; отключи питание и продолжай поиск.';if(s.fuse==='new')return 'Проверка под нагрузкой покажет, восстановилась ли цепь.';if(s.fuse==='blown')return 'Осмотри F1 и ветви. Отключи питание перед работой.';if(s.stage==='search')return 'Сними выбранную изолированную секцию, если нужно; измерения и записи по желанию.';if(s.stage!=='mounted')return 'Собери выбранную секцию с паспортной защитой.';return 'Сними щупы, восстанови все разъёмы и штатный F1; проверь свет.';}
 if(!shortBeforeReady(s))return 'Предохранитель разомкнут; это следствие. Проследи питание от листа 1 через S2, разъедини оба конца каждой ветви, измерь ветвь относительно 31. Подозрительную ветвь раздели промежуточным разъёмом и проверь обе секции.';
 if(s.stage==='search')return 'Сравни обе секции доказанной ветви и укажи точный участок.';
 if(s.stage!=='mounted')return 'Замени только согласованный участок, восстанови крепление и защиту проводника.';
 if(!shortPostReady(s))return 'После ремонта повтори обе секции и все три ветви при снятой защите и отключённых нагрузках.';
 if(!closed(s))return 'Сними щупы и соедини все разъёмы; проверь восстановление штатной топологии.';
 if(s.fuse!=='new')return 'Вернись на лист 1 и установи F1 с паспортным номиналом.';
 return 'Причина устранена, штатная защита и разъёмы восстановлены. Перейди к контрольному замеру под нагрузкой.';
}
export type ShortAction=
 |{type:'navigate';sheet:ShortSheet}
 |{type:'fuseRemove'}
 |{type:'connector';side:keyof BranchState}
 |{type:'probe';point:ShortProbe}
 |{type:'clear'}
 |{type:'record'}
 |{type:'select';section:'up'|'down'}
 |{type:'removeSection'}
 |{type:'choosePart';part:'shielded'|'bare'|'wrong'}
 |{type:'mount'}
 |{type:'fuseInstall';part:'specified'|'larger'};

export function shortReading(s:ShortWork):{branch:ShortBranch;segment:ShortSegment;value:number|null;after:boolean}|null{
 if(!isBranch(s.sheet)||s.fuse!=='removed'||s.stage==='removed'||s.stage==='part'||!s.red||!s.black||s.red===s.black)return null;
 const branch=s.sheet,ends=s.branches[branch];
 if(!ends.source||!ends.load)return null;
 const pin=s.red==='ground'?s.black:s.black==='ground'?s.red:null;
 if(pin!=='up'&&pin!=='down')return null;
 const segment=ends.split?pin:'whole',after=shortServiced(s).length>0;
 return {branch,segment,value:expected(branch,segment,after&&shortResolved(s)),after};
}
const clear=(s:ShortWork):ShortWork=>({...s,red:null,black:null,next:'red'});
const neighbor=(from:ShortSheet,to:ShortSheet)=>from==='power'?to==='junction':from==='junction'?to==='power'||isBranch(to):to==='junction';
export function reduceShort(s:ShortWork,a:ShortAction,safe:boolean,working:boolean,free=false):{state:ShortWork;message:string}{
 const tell=(message:string,state=s)=>({state,message});
 if(a.type==='navigate'){
  if(!SHEETS.includes(a.sheet)||!free&&!neighbor(s.sheet,a.sheet))return tell('Переходи по указанному переходу листа.');
  if(s.red||s.black)return tell('Сними оба щупа перед переходом к другому разъёму.');
  return tell('Открыт лист '+SHORT_SHEETS[a.sheet],{...s,sheet:a.sheet,visited:[...new Set([...s.visited,a.sheet])]});
 }
 if(!working)return tell('Сначала подтверди разрыв F1 штатными замерами.');
 if(!safe)return tell('Выключи фары, сними основные щупы и отключи питание цепи. Омметр нельзя подключать к запитанной цепи.');
 if(a.type==='clear')return tell('Щупы омметра сняты.',clear(s));
 if(!free&&shortReady(s,false))return tell('Штатная защита и все соединения уже восстановлены. Переходи к контрольному замеру.');
 if(a.type==='fuseRemove'){
  if(s.sheet!=='power'||(free?s.fuse==='removed':s.fuse!=='blown')||s.red||s.black)return tell('Снятие F1 выполняется на листе питания после отключения.');
  return tell('F1 снят, источник изолирован. Теперь раздели ветви и нагрузки.',{...s,fuse:'removed',...(free?{removedFuseGood:s.fuse==='new'}:{})});
 }
 if(a.type==='fuseInstall'){
  if(s.sheet!=='power'||s.fuse!=='removed'||!closed(s)||(free?!['search','mounted'].includes(s.stage):s.stage!=='mounted'||!shortPostReady(s)))return tell(free?'Собери начатую секцию, соедини все разъёмы и сними щупы.':'Устрани причину, запиши контроль обеих секций и ветвей, соедини все разъёмы и сними щупы.');
  if(a.part!=='specified')return tell('Нельзя повышать номинал штатной защиты. Сверь паспорт этой машины.');
  return tell('Установлен F1 по паспорту. Готово к сборке и нагрузочному контролю.',{...s,fuse:'new',removedFuseGood:undefined});
 }
 if(free&&s.sheet==='power'&&a.type==='probe'){
  if(s.fuse!=='removed'||!isFuseProbe(a.point))return tell('Сними F1 и подключи щупы к двум выводам.');
  return tell('Щуп подключён к снятому F1.',{...s,red:s.next==='red'?a.point:s.red,black:s.next==='black'?a.point:s.black,next:s.next==='red'?'black':'red'});
 }
 if(!isBranch(s.sheet))return tell('Выбери нужную ветвь.');
 const b=s.sheet,ends=s.branches[b];
 if(a.type==='connector'){
  if(s.fuse!=='removed'||s.red||s.black)return tell('Сними F1 и оба щупа перед работой с разъёмами.');
  if(a.side==='split'&&(!ends.source||!ends.load))return tell('Сначала отдели ветвь от S2 и её нагрузки.');
  if(a.side!=='split'&&ends.split)return tell('Сначала соедини промежуточный разъём.');
  const open=!ends[a.side];
  return tell(open?'Разъём разъединён.':'Разъём соединён.',{...s,branches:{...s.branches,[b]:{...ends,[a.side]:open}}});
 }
 if(a.type==='probe'){
  if(isFuseProbe(a.point)||s.fuse!=='removed'||!ends.source||!ends.load)return tell('Сначала физически отдели ветвь от источника, соседей и нагрузки, затем измеряй относительно 31.');
  if(s.stage==='removed'||s.stage==='part')return tell('Снятая секция не считается проверкой отремонтированной цепи.');
  const red=s.next==='red'?a.point:s.red,black=s.next==='black'?a.point:s.black;
  return tell('Щуп подключён.',{...s,red,black,next:s.next==='red'?'black':'red'});
 }
 if(a.type==='record'){
  const read=shortReading(s);
  if(!read)return tell('Нужны безопасно разделённая ветвь и два разных щупа: секция и 31.');
  const records=[...s.records.filter(r=>!(r.branch===read.branch&&r.segment===read.segment&&r.after===read.after)),read];
  return tell('Записано: '+shortText(read),{...s,records});
 }
 if(a.type==='select'){
  if((free?!['search','mounted'].includes(s.stage):s.stage!=='search')||s.fuse!=='removed'||!ends.source||!ends.load||!ends.split||s.red||s.black||!free&&!shortBeforeReady(s))return tell(free?'Сними F1, отдели ветвь и раздели секции, затем сними щупы.':'Запиши все три целые ветви, обе секции подозрительной ветви и сними щупы.');
  const r=record(s,b,a.section,false),other=record(s,b,a.section==='up'?'down':'up',false);
  if(!free&&(r?.value!==.3||other?.value!==null||b!==TARGET.branch||a.section!==TARGET.segment))return tell('Наблюдения не подтверждают этот участок. Сравни результаты обеих секций.');
  return tell(free?'Секция снята. Подбери защищённую деталь.':'Согласован конкретный повреждённый участок.',{...s,...(free?{serviced:shortServiced(s)}:{}),target:{branch:b,segment:a.section},stage:free?'removed':'selected'});
 }
 if(!s.target||s.target.branch!==b||!ends.source||!ends.load||!ends.split||s.red||s.black)return tell('Работай только с согласованным изолированным участком; сними щупы.');
 if(a.type==='removeSection'&&s.stage==='selected')return tell('Секция снята. Подбери защищённую деталь из паспорта.',{...s,stage:'removed'});
 if(a.type==='choosePart'&&s.stage==='removed'){
  if(a.part!=='shielded')return tell('Деталь не соответствует этому ремонтному паспорту: нужна та же защищённая секция с креплением.');
  if(free)return tell('Секция установлена и закреплена.',{...s,stage:'mounted',serviced:[...shortServiced(s).filter(t=>t.branch!==s.target!.branch||t.segment!==s.target!.segment),s.target!]});
  return tell('Совместимая защищённая секция выбрана.',{...s,stage:'part'});
 }
 if(a.type==='mount'&&s.stage==='part')return tell('Секция установлена и закреплена в штатной защите. Теперь повтори измерения.',{...s,stage:'mounted',...(free?{serviced:[...shortServiced(s).filter(t=>t.branch!==s.target!.branch||t.segment!==s.target!.segment),s.target!]}:{})});
 return tell('Сначала выполни предыдущую операцию.');
}
export function validShortWork(x:unknown,free=false):x is ShortWork{
 if(!x||typeof x!=='object')return false;
 const s=x as ShortWork;
 if(!SHEETS.includes(s.sheet)||!Array.isArray(s.visited)||!s.visited.includes(s.sheet)||!s.visited.includes('power')||s.visited.length>5||new Set(s.visited).size!==s.visited.length||s.visited.some(p=>!SHEETS.includes(p))||!(free?['blown','removed','new','tripped']:['blown','removed','new']).includes(s.fuse)||!['search','selected','removed','part','mounted'].includes(s.stage)||!['red','black'].includes(s.next))return false;
 if(!s.branches||Object.keys(s.branches).length!==3||SHORT_BRANCHES.some(b=>!s.branches[b]||!['source','load','split'].every(k=>typeof s.branches[b][k as keyof BranchState]==='boolean')||(s.branches[b].split&&(!s.branches[b].source||!s.branches[b].load))))return false;
 if([s.red,s.black].some(p=>p!==null&&!PROBES.includes(p))||(s.red||s.black)&&(s.fuse!=='removed'||(isBranch(s.sheet)?[s.red,s.black].some(isFuseProbe)||!s.branches[s.sheet].source||!s.branches[s.sheet].load:!free||s.sheet!=='power'||[s.red,s.black].some(p=>p!==null&&!isFuseProbe(p)))))return false;
 if(s.removedFuseGood!==undefined&&(!free||s.fuse!=='removed'||typeof s.removedFuseGood!=='boolean'))return false;
 if(s.serviced!==undefined&&(!free||!Array.isArray(s.serviced)||s.serviced.length>6||new Set(s.serviced.map(t=>t&&t.branch+':'+t.segment)).size!==s.serviced.length||s.serviced.some(t=>!t||!SHORT_BRANCHES.includes(t.branch)||!['up','down'].includes(t.segment))))return false;
 if(!Array.isArray(s.records)||s.records.length>18||new Set(s.records.map(r=>r&&[r.branch,r.segment,r.after].join(':'))).size!==s.records.length||s.records.some(r=>!r||!SHORT_BRANCHES.includes(r.branch)||!SEGMENTS.includes(r.segment)||typeof r.after!=='boolean'||(free?(r.value!==null&&r.value!==expected(r.branch,r.segment,false)):r.value!==expected(r.branch,r.segment,r.after&&shortResolved(s))||r.after&&s.stage!=='mounted')))return false;
 if(s.stage==='search'?s.target!==null:!s.target||!SHORT_BRANCHES.includes(s.target.branch)||!['up','down'].includes(s.target.segment)||!free&&(s.target.branch!==TARGET.branch||s.target.segment!==TARGET.segment||!shortBeforeReady(s)))return false;
 if(s.fuse==='blown'&&(s.records.length||s.stage!=='search'||!closed(s)))return false;
 if(s.fuse==='new'&&!(free?shortAssembled(s):shortReady(s)))return false;
 if(s.fuse==='tripped'&&(!free||!shortAssembled(s)||shortResolved(s)))return false;
 return true;
}
