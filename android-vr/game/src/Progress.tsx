import {shortText,SHORT_LAYOUT,SHORT_SECTIONS} from './shortModel';
import StoryPanel from './StoryPanel';
import type {StoryEndingUid} from './storyModel';
import {createWorldProjection} from './data/worldCatalog';
import {text,type TextUid} from './data/texts';
import type {PresentationPort} from './data/presentationPort';
import {timingRecordText,trimRecordText} from './engineEvidenceModel';
import {ntcRecordText} from './ntcModel';
import {connectorArchive} from './DoorWork';
import {sectionLabel,sectionResultLabel,toneLabel} from './harnessModel';
import {PURCHASE_JOBS} from './purchaseCareer';
import {purchaseUnlocked} from './model';
import {COMPAT_JOBS} from './compatCareer';
import {COURSE_MODULES} from './courseCoverage';
import {sensorRecordText} from './SensorOrder';
import {recordText} from './MixtureOrder';
import {instrumentRecordText} from './MeterPanel';
import {signalRecordText} from './SignalOrder';
import {sleepRecordText} from './SleepOrder';
import {chargeRecordText} from './ChargeOrder';
import {bodyRecordText} from './BodyOrder';
import {LAB_IDS,LAB_NAMES} from './advancedModel';
import {useState,type ReactNode} from 'react';
import {CASES,FAULTS,POINTS,complaint,compatUnlocked,completedSeeds,type GameState,NPC_IDS,type NpcId} from './model';
const npcNames=(presentation?:PresentationPort)=>{const {npcLabel}=createWorldProjection((uid:TextUid)=>text(uid,presentation));return Object.fromEntries(NPC_IDS.map(id=>[id,npcLabel(id,'journal')])) as Record<NpcId,string>;};
export function completedCount(s:GameState){return completedSeeds(s).length;}
export {SKILLS as skills} from './progressModel';
import {careerOverview} from './progressModel';
function BookSection({title,summary,children,initiallyOpen=false}:{title:string;summary?:string;children:ReactNode;initiallyOpen?:boolean}){
 return <details className="book-section" open={initiallyOpen}><summary><b>{title}</b>{summary&&<small>{summary}</small>}</summary><div className="book-section-content">{children}</div></details>;
}
export default function Progress({state:s,onPractice,onReference,onCourse,onPurchase,presentation,storyEnabled,onStoryEnding}:{state:GameState;presentation?:PresentationPort;onPractice:(seed:number)=>void;onReference:()=>void;onCourse:()=>void;onPurchase:()=>void;storyEnabled?:boolean;onStoryEnding?:(choice:StoryEndingUid)=>void}){
 const [expanded,setExpanded]=useState<number|null>(null);
 const overview=careerOverview(s),done=overview.done,complete=overview.count,known=new Set(s.knownNPCs||[]);
 if(s.shopKnown)known.add('shopkeeper');if(s.seed>0||s.phase!=='intro')known.add('master');
 return <div className="card progress-book">
  <h2>Мой путь</h2>
  <div className="book-quick-links"><button className="secondary" onClick={onReference} data-testid="terminal-reference-open">Справочник клемм</button><button className="primary" data-testid="course-map-open" onClick={onCourse}>Карта исходного курса · {COURSE_MODULES.length} модуля</button></div>
  {storyEnabled&&onStoryEnding&&<BookSection title="Сюжет" initiallyOpen><StoryPanel state={s} onEnding={onStoryEnding}/></BookSection>}
  <BookSection title="Карьера" summary={complete+'/'+overview.total+' заказов · '+overview.percent+'%'}><section className="career-overview" data-testid="career-overview">
    <span className="kicker">ГЛАВА 1 · УЧЕНИЧЕСТВО</span><h3>Базовый этап · {complete}/{overview.total} заказов</h3>
    <div className="career-metrics"><div><b>{overview.percent}%</b><small>базовых заказов</small></div><div><b>{overview.started}/{overview.systems.length}</b><small>систем попробовано</small></div><div><b>{overview.completeSystems}/{overview.systems.length}</b><small>систем закрыто</small></div></div>
    <div role="progressbar" aria-label="Базовые заказы" aria-valuemin={0} aria-valuemax={overview.total} aria-valuenow={complete} className="career-segments">{overview.segments.map(seg=><span key={seg.seed} className={seg.done?'complete':''} title={'Карточка '+(seg.seed+1)+(seg.done?' — выполнена':' — ожидает')}/>)}</div>
    <p>Это прогресс доступной главы, не всего курса. Системы «закрыты», когда завершены все их заказы. Времени смены пока нет: можно играть и сохраняться в любом темпе.</p>
    <p className="tiny">Сохранённых доказательных отчётов: {overview.documented}/{complete}. Восстановленные старые задания не создают фиктивных замеров.</p>
    <h3>Карьерные цели</h3><div className="career-milestones">{overview.milestones.map(m=><div key={m.id} className={'career-milestone '+(m.unlocked?'unlocked':overview.next?.id===m.id?'current':'')} data-testid={'goal-'+m.id}><span className="milestone-mark">{m.unlocked?'✓':overview.next?.id===m.id?'◎':'○'}</span><div><b>{m.title}</b><small>{m.requirement}</small><span>{m.remaining}</span></div></div>)}</div>
    {overview.next&&<div className="task"><b>Ближайшая незакрытая цель: {overview.next.title}</b><span>{overview.next.remaining}</span></div>}
  </section>
  <h3>Практические системы</h3>
  {overview.systems.map(skill=><div className="skill" key={skill.name}><b>{skill.name}</b><span>{skill.done}/{skill.total}</span><small>{skill.desc}</small><div className="progress-track"><i style={{width:100*skill.done/skill.total+'%'}}/></div></div>)}
  </BookSection><BookSection title="Специализации" summary={(s.advancedBadges?.length||0)+'/'+LAB_IDS.length+' зачётов'}><h3>Специализация · {s.advancedBadges?.length||0}/{LAB_IDS.length}</h3><ul className="known-list">{LAB_IDS.map(id=><li key={id} className={s.advancedBadges?.includes(id)?'known':''}>{s.advancedBadges?.includes(id)?'✓':'○'} {LAB_NAMES[id]}</li>)}</ul>
  <h3>Сюжетная специализация чип-тюнера</h3><p>{s.tuningCareer?.reports.length||0}/2 специальных заказов. {s.advancedBadges?.includes('tuning')&&s.xp>=900?'Допуск открыт: пост калибровки рядом с Аркадием в боксе.':'Допуск после 900 XP и лабораторного зачёта.'}</p>
  <h3>Колхозим по уму · {s.compatCareer?.reports.length||0}/{COMPAT_JOBS.length}</h3><p>{compatUnlocked(s)?'Допуск мастер-эксперта открыт. Стенд на разборке «Вторая жизнь» у Павла.' :'Допуск после 20 основных заказов и 2000 XP.'}</p>
  <h3>Осмотр перед покупкой · {s.purchaseCareer?.reports.length||0}/{PURCHASE_JOBS.length}</h3><p>{purchaseUnlocked(s)?'Площадка во дворе СТО доступна; рядом с машиной клиент и документы. Независимое заключение, не ремонт.':'Открывается после 4 основных заказов и 400 XP.'}</p><button className="secondary" onClick={onPurchase}>Журнал осмотров · М37/42</button>
  </BookSection><BookSection title="Берёзовка" summary={known.size+'/'+NPC_IDS.length+' знакомств'}><h3>Знакомства · {known.size}/{NPC_IDS.length}</h3><ul className="known-list">{Object.entries(npcNames(presentation)).map(([id,name])=><li key={id} className={known.has(id as NpcId)?'known':''}>{known.has(id as NpcId)?'✓':'○'} {name}</li>)}</ul>
  <h3>Необязательное дело</h3>{s.cafeQuest?<p>{s.cafeQuest.phase==='done'?'Задача Лены завершена':'Задача Лены · адаптер на столике в кафе'}</p>:<p>Познакомься с Леной в кафе «У поворота».</p>}
  <h3>Карта доступного района</h3><svg className="district-map" viewBox="0 0 310 140" role="img" aria-label="Карта: СТО, двор, улица, магазин, остановка">
    <path d="M44 30V104H115V74H265" stroke="#b5afa2" strokeWidth="19" fill="none" strokeLinecap="round"/>
    <g fill="#425f61" stroke="#8ba4a0"><rect x="16" y="7" width="57" height="44" rx="4"/><rect x="82" y="83" width="65" height="42" rx="4"/><rect x="219" y="14" width="76" height="43" rx="4"/><rect x="153" y="15" width="60" height="42" rx="4"/></g>
    <g fill="#e0dfcd" fontSize="11" textAnchor="middle"><text x="44" y="31">СТО</text><text x="114" y="107">ДВОР</text><text x="185" y="33">КАФЕ</text><text x="185" y="46">открыто</text><text x="257" y="33">РАДИАТОР</text><text x="218" y="77" fill="#263732">УЛ. МИРА</text></g>
    <circle cx="85" cy="133" r="5" fill="#dac28e"/><text x="95" y="136" fontSize="9" fill="#d8d9c7">осмотр</text><circle cx="271" cy="113" r="9" fill="#d2b067"/><text x="270" y="134" fill="#d8d9c7" fontSize="10" textAnchor="middle">ОСТАНОВКА</text>
  </svg>
  </BookSection><BookSection title="История заказов и повторение" summary={complete+' завершено'}><h3>Повторение без потери прогресса</h3>{complete===0?<p>После первого закрытого заказа откроется тренировка.</p>:<div className="practice-list">{done.map(seed=><button key={seed} onClick={()=>onPractice(seed)}>Заказ {seed+1} · {complaint(FAULTS[seed],presentation)}</button>)}<button className="primary" onClick={()=>onPractice(done[Math.floor(Math.random()*complete)])}>Случайная тренировка</button></div>}
  <h3>Архив доказанных диагнозов</h3>{s.recoveredIntro&&<p>Четыре вводных заказа восстановлены по подтверждению игрока; измерения этих заказов недоступны.</p>}{(!s.history||!s.history.length)?<p>Здесь сохранятся завершённые заказы и измерения. Для старых сохранений доступен общий прогресс без архива прошлых замеров.</p>:s.history.map((rec,i)=><div key={rec.seed+'-'+i} className="archive-order"><button onClick={()=>setExpanded(expanded===i?null:i)}><span>№{rec.seed+1} · {CASES[rec.fault].name}</span><small>{rec.measurements.length+(rec.mixture?.length||0)+(rec.signal?.length||0)+(rec.sleep?.length||0)+(rec.charge?.length||0)+(rec.body?.length||0)+(rec.sensor?.length||0)+(rec.ntc?.length||0)+(rec.timingRecords?.length||0)+(rec.trimRecords?.length||0)} замеров · {rec.hints} подсказок</small></button>{expanded===i&&<ol>{rec.measurements.map((x,j)=><li key={j}><b>{x.value.toFixed(2)} В</b> {POINTS[x.red]} → {POINTS[x.black]} <small>{x.afterRepair?'после':'до'} ремонта · {x.lights?'нагрузка':'покой'}</small></li>)}{rec.instrumentReadings?.map((x,j)=><li key={'instrument'+j}>{instrumentRecordText(x)} <small>{x.afterRepair?'после':'до'} ремонта</small></li>)}{rec.mixture?.map((x,j)=><li key={'mix'+j}>{recordText(x)} <small>{x.afterRepair?'после':'до'} ремонта</small></li>)}{rec.signal?.map((x,j)=><li key={'sig'+j}>{signalRecordText(x)} <small>{x.afterRepair?'после':'до'} ремонта</small></li>)}{rec.sleep?.map((x,j)=><li key={'sleep'+j}>{sleepRecordText(x)} <small>{x.minutes} мин · {x.afterRepair?'после':'до'}</small></li>)}{rec.charge?.map((x,j)=><li key={'charge'+j}>{chargeRecordText(x)} <small>{x.afterRepair?'после':'до'}</small></li>)}{rec.body?.map((x,j)=><li key={'body'+j}>{bodyRecordText(x)} <small>{x.afterRepair?'после':'до'} ремонта</small></li>)}{rec.sensor?.map((x,j)=><li key={'sensor'+j}>{sensorRecordText(x)} <small>{x.afterRepair?'после':'до'} ремонта</small></li>)}{rec.timingRecords?.map((x,j)=><li key={'timing'+j}>{timingRecordText(x)} <small>{x.afterRepair?'после':'до'} ремонта</small></li>)}{rec.trimRecords?.map((x,j)=><li key={'trim'+j}>{trimRecordText(x)} <small>{x.afterRepair?'после':'до'} ремонта</small></li>)}{rec.ntc?.map((x,j)=><li key={'ntc'+j}>{ntcRecordText(x)} <small>{x.afterRepair?'после':'до'} ремонта</small></li>)}{rec.doorWork&&<li><b>{rec.fault==='doorHarness'?'Разъём X2: клемма, обжим и фиксация':'Повторяемость работы привода'}</b><small>A → B → A до: {rec.doorWork.before.map(r=>r.voltage.toFixed(2)+' В').join(' / ')}</small><small>После: {rec.doorWork.after.map(r=>r.voltage.toFixed(2)+' В').join(' / ')}</small>{rec.fault==='doorHarness'&&connectorArchive(rec.doorWork.connector).map(x=><small key={x}>{x}</small>)}</li>}{rec.shortWork&&<li><b>F1 · причина найдена в {rec.shortWork.target?SHORT_LAYOUT[rec.shortWork.target.branch].label.toLowerCase()+', '+SHORT_SECTIONS[rec.shortWork.target.segment]:'ответвлении'}</b>{rec.shortWork.records.map((r,i)=><small key={i}>{shortText(r)}</small>)}<small>Участок восстановлен, штатная защита установлена, контроль под нагрузкой записан.</small></li>}{rec.harness&&<li><b>Жгут · {sectionLabel(rec.harness.selected!)}</b><small>{Object.entries(rec.harness.tones).map(([n,v])=>n+': '+toneLabel(v!)).join(' · ')}</small><small>{Object.entries(rec.harness.sections).map(([id,v])=>sectionLabel(id as import('./harnessModel').HarnessSegment)+': '+sectionResultLabel(v!)).join(' · ')}</small><small>Два стыка: вставка, обжим, термоусадка, контроль качества, разъёмы.</small></li>}</ol>}</div>)}
  </BookSection>{complete===FAULTS.length&&<div className="task"><b>Первый этап освоен</b><span>Дальше — управление двигателем, датчики и более сложные цепи. Это игровой прогресс, не реальная профессиональная аттестация.</span></div>}
 </div>;
}
