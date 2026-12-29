import {trimProof} from './engineEvidenceModel';
import {useState} from 'react';
import {COURSE_MODULES} from './courseCoverage';
import {completedSeeds,type GameState} from './model';
import {requireOrder} from './data/orderCatalog';
export default function CoursePanel({state:s,onLab}:{state:GameState;onLab:()=>void}){
 const [level,setLevel]=useState(0),[opened,setOpened]=useState<string|null>('02');
 const done=completedSeeds(s);
 const solved=new Set([...done.filter(i=>!s.recoveredIntro||i>3).map(i=>requireOrder(i).legacyCaseId),...(s.history||[]).map(x=>x.caseId)]);
 const special=new Set([...(s.compatCareer?.reports||[]).map(r=>r.job),...(s.purchaseCareer?.reports||[]).map(r=>r.job)]);
 const trimChecked=new Set((s.history||[]).filter(r=>(r.fault==='intakeLeak'||r.fault==='fuelSupply')&&r.trimRecords&&trimProof(r.trimRecords,r.fault)&&trimProof(r.trimRecords,r.fault,true)).map(r=>r.caseId));
 const evidence=(module:typeof COURSE_MODULES[number])=>module.cases.filter(x=>(module.id==='44'?trimChecked:solved).has(x)).length+module.labs.filter(x=>(s.advancedBadges||[]).some(a=>a===x)).length+module.courseLabs.filter(x=>s.courseBadges?.some(b=>b===x)).length+(module.specializations||[]).filter(x=>special.has(x)).length;
 return <div className="card course-panel"><span className="kicker">КУРС · {COURSE_MODULES.length} МОДУЛЯ</span><h2>Карта обучения</h2><p>Тема считается связанной с игрой, только если есть соответствующее упражнение или заказ. Отдельное доказательство не означает освоение всего модуля.</p><p data-testid="course-coverage-summary">Модулей с личными доказательствами: {COURSE_MODULES.filter(m=>evidence(m)>0).length}/{COURSE_MODULES.length}.</p>
 <p className="tiny" data-testid="course-editorial-summary">Первичная редакторская ревизия: {COURSE_MODULES.filter(m=>m.editorialReviewed).length}/{COURSE_MODULES.length}. Это оценка учебного материала, не профессиональная аттестация.</p><div className="lab-options"><button className="primary" onClick={onLab}>Лабораторные из курса</button></div>
 <div className="lab-mode-grid">{[0,1,2,3,4].map(l=><button key={l} className={level===l?'active-control':''} onClick={()=>setLevel(l)}>{l===0?'Все '+COURSE_MODULES.length:'Уровень '+l}</button>)}</div>
 {COURSE_MODULES.filter(m=>!level||m.level===level).map(module=><div className="archive-order" key={module.id} data-module-id={module.id} data-source-sha={module.sourceSha} data-question-sha={module.questionSha} data-review-status={module.reviewStatus}><button onClick={()=>setOpened(opened===module.id?null:module.id)}><span>М{module.id} · {module.name}</span><small>{evidence(module)?'Доказательств: '+evidence(module):'Пока нет подтверждённой практики'} · {module.level?'уровень '+module.level:'уровень не назначен'}{module.editorialReviewed?' · редактура R01+':''}</small></button>{opened===module.id&&<div className="task"><b>Изучаемые понятия</b><span>{module.concepts}</span><b>Связанные заказы</b><span>{[...module.cases,...(module.specializations||[])].length?[...module.cases,...(module.specializations||[])].join(', '):'Пока не реализованы'}</span><b>Следующая учебная задача</b><span>{module.next}</span><a href={'https://github.com/onoqaz/firstVariant/blob/main/'+encodeURIComponent('курс по автоэлектрике')+'/'+encodeURIComponent(module.file)} target="_blank" rel="noreferrer">Материал курса</a><a href={'https://github.com/onoqaz/firstVariant/blob/main/'+encodeURIComponent('курс по автоэлектрике')+'/'+encodeURIComponent(module.question)} target="_blank" rel="noreferrer">Вопросы для самопроверки</a></div>}</div>)}
 </div>;
}
