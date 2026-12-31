import {text} from './data/texts';
import {trimProof} from './engineEvidenceModel';
import {useEffect,useRef,useState} from 'react';
import {COURSE_MODULES,FIRST_READING_MODULES} from './courseCoverage';
import {completedSeeds,type GameState} from './model';
import {requireOrder} from './data/orderCatalog';
import CourseMaterial,{materialUrl} from './CourseMaterial';
const questionUrl=(question:string)=>'https://github.com/onoqaz/firstVariant/blob/main/'+encodeURIComponent('курс по автоэлектрике')+'/'+encodeURIComponent(question);
export default function CoursePanel({state:s,readModules,focusId,onRead,onReturn,onBrowse}:{state:GameState;readModules:readonly string[];focusId:string|null;onRead:(id:string)=>void;onReturn:()=>void;onBrowse:()=>void}){
 const [level,setLevel]=useState(0),[opened,setOpened]=useState<string|null>(focusId||'02'),[reading,setReading]=useState<string|null>(focusId);
 const [firstReading,setFirstReading]=useState(false);
 const panelRef=useRef<HTMLDivElement>(null),previousReading=useRef<string|null>(null);
 const routeRead=FIRST_READING_MODULES.filter(m=>readModules.includes(m.id)).length;
 const showRoute=()=>{setFirstReading(true);setLevel(0);setOpened(null);setReading(null);};
 const showLevel=(l:number)=>{setFirstReading(false);setLevel(l);};
 const navigateMaterial=(id:string)=>{
  if(!COURSE_MODULES.some(m=>m.id===id))return;
  if(firstReading&&!FIRST_READING_MODULES.some(m=>m.id===id))setFirstReading(false);
  setLevel(0);setOpened(id);setReading(id);
 };
 const focused=focusId?COURSE_MODULES.find(m=>m.id===focusId):undefined;
 const reader=reading?COURSE_MODULES.find(m=>m.id===reading):undefined;
 useEffect(()=>{
  if(focused)return;
  const panel=panelRef.current;
  if(reader){const console=panel?.closest('.console');if(console)console.scrollTop=0;panel?.querySelector<HTMLElement>('[data-testid="course-reader-back"]')?.focus({preventScroll:true});}
  else if(previousReading.current){const opener=panel?.querySelector<HTMLElement>('[data-testid="course-read-open-'+previousReading.current+'"]');opener?.scrollIntoView({block:'nearest'});opener?.focus({preventScroll:true});}
  previousReading.current=reader?.id??null;
 },[reader,focused]);
 const done=completedSeeds(s);
 const solved=new Set([...done.filter(i=>!s.recoveredIntro||i>3).map(i=>requireOrder(i).legacyCaseId),...(s.history||[]).map(x=>x.caseId)]);
 const special=new Set([...(s.compatCareer?.reports||[]).map(r=>r.job),...(s.purchaseCareer?.reports||[]).map(r=>r.job)]);
 const trimChecked=new Set((s.history||[]).filter(r=>(r.fault==='intakeLeak'||r.fault==='fuelSupply')&&r.trimRecords&&trimProof(r.trimRecords,r.fault)&&trimProof(r.trimRecords,r.fault,true)).map(r=>r.caseId));
 const evidence=(module:typeof COURSE_MODULES[number])=>module.cases.filter(x=>(module.id==='44'?trimChecked:solved).has(x)).length+module.labs.filter(x=>(s.advancedBadges||[]).some(a=>a===x)).length+module.courseLabs.filter(x=>s.courseBadges?.some(b=>b===x)).length+(module.specializations||[]).filter(x=>special.has(x)).length;
 if(focused)return <div className="card course-panel" data-reader-open="true" ref={panelRef}><span className="kicker">СОВЕТ МАСТЕРА</span><div className="task" data-testid="mentor-course-focus"><b>Мастер направил к М{focused.id} · {focused.name}</b><span>Прочитай материал и отметь его, затем вернись к мастеру в боксе. С заказом можно работать и самостоятельно.</span><button className="secondary" data-testid="mentor-course-browse" onClick={onBrowse}>Открыть карту курса</button><button className="secondary" data-testid="course-return-master" onClick={onReturn}>Не сейчас · вернуться к работе</button></div><CourseMaterial key={focused.id} module={focused} read={readModules.includes(focused.id)} onRead={()=>onRead(focused.id)}/><button className="secondary" data-testid="mentor-course-return-bottom" onClick={onReturn}>Вернуться к мастеру</button></div>;
 if(reader)return <div className="card course-panel" data-reader-open="true" ref={panelRef}><div className="course-reader-toolbar"><button type="button" data-testid="course-reader-back" className="secondary" onClick={()=>setReading(null)}>← К оглавлению</button><small>М{reader.id}</small></div><CourseMaterial key={reader.id} compactTitle module={reader} read={readModules.includes(reader.id)} onRead={()=>onRead(reader.id)} onNavigate={navigateMaterial}/><a href={questionUrl(reader.question)} target="_blank" rel="noreferrer">Вопросы для самопроверки</a></div>;
 return <div className="card course-panel" ref={panelRef}><span className="kicker">КУРС · {COURSE_MODULES.length} МОДУЛЯ</span><h2>Карта обучения</h2><p>Тема считается связанной с игрой, только если есть соответствующее упражнение или заказ. Отдельное доказательство не означает освоение всего модуля.</p><p data-testid="course-coverage-summary">Модулей с личными доказательствами: {COURSE_MODULES.filter(m=>evidence(m)>0).length}/{COURSE_MODULES.length}.</p>
 <p className="tiny" data-testid="course-editorial-summary">Первичная редакторская ревизия: {COURSE_MODULES.filter(m=>m.editorialReviewed).length}/{COURSE_MODULES.length}. Это оценка учебного материала, не профессиональная аттестация.</p><p className="tiny" data-testid="course-lab-location">{text('text.world.bench.direction.course')}</p>
 <button className={firstReading?'active-control':'secondary'} aria-pressed={firstReading} data-testid="course-first-reading" onClick={showRoute}>Первое чтение · {FIRST_READING_MODULES.length} тем</button>
 <p className="tiny" data-testid="course-first-reading-progress">Прочитано в маршруте: {routeRead}/{FIRST_READING_MODULES.length}. Это порядок знакомства с темами, не учебный зачёт.</p>
 <div className="lab-mode-grid">{[0,1,2,3,4].map(l=><button key={l} className={!firstReading&&level===l?'active-control':''} onClick={()=>showLevel(l)}>{l===0?'Все '+COURSE_MODULES.length:'Уровень '+l}</button>)}</div>
 {(firstReading?FIRST_READING_MODULES:COURSE_MODULES.filter(m=>!level||m.level===level)).map(module=><div className="archive-order" key={module.id} data-module-id={module.id} data-source-sha={module.sourceSha} data-question-sha={module.questionSha} data-review-status={module.reviewStatus}><button onClick={()=>{setOpened(opened===module.id?null:module.id);if(opened!==module.id)setReading(null);}}><span>М{module.id} · {module.name}</span><small>{evidence(module)?'Доказательств: '+evidence(module):'Пока нет подтверждённой практики'} · {module.level?'уровень '+module.level:'уровень не назначен'}{module.editorialReviewed?' · редактура R01+':''}{readModules.includes(module.id)?' · прочитан':''}</small></button>{opened===module.id&&<div className="task"><b>Изучаемые понятия</b><span>{module.concepts}</span><b>Связанные заказы</b><span>{[...module.cases,...(module.specializations||[])].length?[...module.cases,...(module.specializations||[])].join(', '):'Пока не реализованы'}</span><b>Следующая учебная задача</b><span>{module.next}</span><button className="secondary" data-testid={'course-read-open-'+module.id} onClick={()=>setReading(module.id)}>Читать материал</button><a href={materialUrl(module)} target="_blank" rel="noreferrer">Материал курса</a><a href={questionUrl(module.question)} target="_blank" rel="noreferrer">Вопросы для самопроверки</a></div>}</div>)}
 </div>;
}
