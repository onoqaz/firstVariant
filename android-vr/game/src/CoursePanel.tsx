import {useState} from 'react';
import {COURSE_MODULES,COURSE_LAB_LINKS} from './courseCoverage';
import {CASES,FAULTS,type GameState} from './model';
export default function CoursePanel({state:s,onLab}:{state:GameState;onLab:()=>void}){
 const [level,setLevel]=useState(0),[opened,setOpened]=useState<number|null>(2);
 const count=Math.max(0,Math.min(FAULTS.length,s.seed+(s.phase==='done'?1:0)));
 const solved=new Set([...FAULTS.slice(0,count).map(x=>CASES[x].id),...(s.history||[]).map(x=>x.caseId)]);
 const special=new Set((s.compatCareer?.reports||[]).map(r=>r.job));
 const evidence=(module:typeof COURSE_MODULES[number])=>module.cases.filter(x=>solved.has(x)).length+module.labs.filter(x=>(s.advancedBadges||[]).some(a=>a===x)).length+(COURSE_LAB_LINKS[module.id]||[]).filter(x=>s.courseBadges?.includes(x)).length+(module.specializations||[]).filter(x=>special.has(x)).length;
 return <div className="card course-panel"><span className="kicker">КУРС · {COURSE_MODULES.length} МОДУЛЬ</span><h2>Карта обучения</h2><p>Тема считается связанной с игрой, только если есть соответствующее упражнение или заказ. Отдельное доказательство не означает освоение всего модуля.</p><p data-testid="course-coverage-summary">Модулей с личными доказательствами: {COURSE_MODULES.filter(m=>evidence(m)>0).length}/{COURSE_MODULES.length}.</p>
 <div className="lab-options"><button className="primary" onClick={onLab}>Лабораторные из курса</button></div>
 <div className="lab-mode-grid">{[0,1,2,3,4].map(l=><button key={l} className={level===l?'active-control':''} onClick={()=>setLevel(l)}>{l===0?'Все '+COURSE_MODULES.length:'Уровень '+l}</button>)}</div>
 {COURSE_MODULES.filter(m=>!level||m.level===level).map(module=><div className="archive-order" key={module.id}><button onClick={()=>setOpened(opened===module.id?null:module.id)}><span>М{String(module.id).padStart(2,'0')} · {module.name}</span><small>{evidence(module)?'Доказательств: '+evidence(module):'Пока нет подтверждённой практики'} · уровень {module.level}</small></button>{opened===module.id&&<div className="task"><b>Изучаемые понятия</b><span>{module.concepts}</span><b>Связанные заказы</b><span>{[...module.cases,...(module.specializations||[])].length?[...module.cases,...(module.specializations||[])].join(', '):'Пока не реализованы'}</span><b>Следующая учебная задача</b><span>{module.next}</span><a href={'https://github.com/onoqaz/firstVariant/blob/main/'+encodeURIComponent('курс по автоэлектрике')+'/'+encodeURIComponent(module.file)} target="_blank" rel="noreferrer">Материал курса</a><a href={'https://github.com/onoqaz/firstVariant/blob/main/'+encodeURIComponent('курс по автоэлектрике')+'/'+encodeURIComponent(module.question)} target="_blank" rel="noreferrer">Вопросы для самопроверки</a></div>}</div>)}
 </div>;
}
