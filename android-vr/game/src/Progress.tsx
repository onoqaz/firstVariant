import {COMPAT_JOBS} from './compatCareer';
import {COURSE_MODULES} from './courseCoverage';
import {sensorRecordText} from './SensorOrder';
import {recordText} from './MixtureOrder';
import {signalRecordText} from './SignalOrder';
import {sleepRecordText} from './SleepOrder';
import {chargeRecordText} from './ChargeOrder';
import {bodyRecordText} from './BodyOrder';
import {LAB_IDS,LAB_NAMES} from './advancedModel';
import {useState} from 'react';
import {CASES,FAULTS,POINTS,complaint,compatUnlocked,completedSeeds,type GameState,NPC_IDS,type NpcId} from './model';
const names:Record<NpcId,string>={master:'Игорь Саныч · наставник',reception:'Наташа · приёмка',mechanic:'Дима · механик',client:'Клиенты СТО',shopkeeper:'Сергей · магазин',arkady:'Аркадий · калибровка',tamara:'Тамара · кафе',lena:'Лена · студентка',pavel:'Павел · разборка'};
export function completedCount(s:GameState){return completedSeeds(s).length;}
export const skills=[
 {name:'Напряжение и падение',cases:[0,1],desc:'Сравнение питающей и обратной ветви под нагрузкой.'},
 {name:'Обрыв и предохранитель',cases:[2,3],desc:'Локализация открытого участка без угадывания.'},
 {name:'Система пуска',cases:[4,5,6],desc:'Напряжение источника и силовые соединения.'},
 {name:'Управление реле',cases:[7,8],desc:'Разделение команды и силового контакта.'},
 {name:'Система питания и герметичность',cases:[9,10],desc:'Сканер, виртуальный трассер и нормализованный индекс подачи.'},
 {name:'Анализ формы сигнала и вклада цилиндров',cases:[11,12],desc:'Осциллограф, мотортестер и независимый контроль.'},
 {name:'Ток покоя и состояние сети',cases:[13,14],desc:'Клещи, ожидание сна и локализация ветвей по mV.'},
 {name:'Система зарядки',cases:[15,16],desc:'DC и сравнительная переменная составляющая.'},
 {name:'Кузовные приводы',cases:[17,18],desc:'Напряжение, ток, команда, движение и независимый контроль.'},
 {name:'Датчики и общая опорная цепь',cases:[19,20],desc:'Сканер, общая опора и две независимые сигнальные ветви.'}
];
export default function Progress({state:s,onPractice,onCafe,onCourse,onCompat}:{state:GameState;onPractice:(seed:number)=>void;onCafe:()=>void;onCourse:()=>void;onCompat:()=>void}){
 const [expanded,setExpanded]=useState<number|null>(null);
 const done=completedSeeds(s),complete=done.length,known=new Set(s.knownNPCs||[]);
 if(s.shopKnown)known.add('shopkeeper');if(s.seed>0||s.phase!=='intro')known.add('master');
 return <div className="card progress-book">
  <span className="kicker">КПК · ЛИЧНЫЙ ЖУРНАЛ УЧЕНИКА</span><h2>Мой путь</h2><p>По специальности работу в Берёзовке найти не удалось. Игорь Саныч предложил испытательный срок в СТО. Отладка теперь начинается не в консоли программиста, а на машине.</p>
  <h3>Первая смена · {complete}/{FAULTS.length} заказов</h3>
  <div className="progress-track"><i style={{width:100*complete/FAULTS.length+'%'}}/></div>
  {skills.map(skill=>{const count=skill.cases.filter(k=>done.includes(k)).length;return <div className="skill" key={skill.name}><b>{skill.name}</b><span>{count}/{skill.cases.length}</span><small>{skill.desc}</small><div className="progress-track"><i style={{width:100*count/skill.cases.length+'%'}}/></div></div>})}
  <h3>Специализация · {s.advancedBadges?.length||0}/{LAB_IDS.length}</h3><ul className="known-list">{LAB_IDS.map(id=><li key={id} className={s.advancedBadges?.includes(id)?'known':''}>{s.advancedBadges?.includes(id)?'✓':'○'} {LAB_NAMES[id]}</li>)}</ul>
  <h3>Сюжетная специализация чип-тюнера</h3><p>{s.tuningCareer?.reports.length||0}/2 специальных заказов. {s.advancedBadges?.includes('tuning')&&s.xp>=900?'Допуск открыт: Стенд → Калибровка или Аркадий.':'Допуск после 900 XP и учебной лаборатории.'}</p>
  <h3>Колхозим по уму · {s.compatCareer?.reports.length||0}/{COMPAT_JOBS.length}</h3><p>{compatUnlocked(s)?'Допуск мастер-эксперта открыт. В каталоге сохраняются результаты.' :'Допуск после 20 основных заказов и 2000 XP.'}</p><button className="secondary" onClick={onCompat}>Донорский каталог</button><button className="primary" onClick={onCourse}>Карта исходного курса · {COURSE_MODULES.length} модуля</button>
  <h3>Знакомства · {known.size}/{NPC_IDS.length}</h3><ul className="known-list">{Object.entries(names).map(([id,name])=><li key={id} className={known.has(id as NpcId)?'known':''}>{known.has(id as NpcId)?'✓':'○'} {name}</li>)}</ul>
  <h3>Необязательное дело</h3>{s.cafeQuest?<button className="secondary" onClick={onCafe}>{s.cafeQuest.phase==='done'?'Задача Лены завершена':'Задача Лены · пропадает питание'}</button>:<p>Познакомься с Леной в кафе «У поворота».</p>}
  <h3>Карта доступного района</h3><svg className="district-map" viewBox="0 0 310 140" role="img" aria-label="Карта: СТО, двор, улица, магазин, остановка">
    <path d="M44 30V104H115V74H265" stroke="#b5afa2" strokeWidth="19" fill="none" strokeLinecap="round"/>
    <g fill="#425f61" stroke="#8ba4a0"><rect x="16" y="7" width="57" height="44" rx="4"/><rect x="82" y="83" width="65" height="42" rx="4"/><rect x="219" y="14" width="76" height="43" rx="4"/><rect x="153" y="15" width="60" height="42" rx="4"/></g>
    <g fill="#e0dfcd" fontSize="11" textAnchor="middle"><text x="44" y="31">СТО</text><text x="114" y="107">ДВОР</text><text x="185" y="33">КАФЕ</text><text x="185" y="46">открыто</text><text x="257" y="33">РАДИАТОР</text><text x="218" y="77" fill="#263732">УЛ. МИРА</text></g>
    <circle cx="271" cy="113" r="9" fill="#d2b067"/><text x="270" y="134" fill="#d8d9c7" fontSize="10" textAnchor="middle">ОСТАНОВКА</text>
  </svg>
  <h3>Повторение без потери прогресса</h3>{complete===0?<p>После первого закрытого заказа откроется тренировка.</p>:<div className="practice-list">{done.map(seed=><button key={seed} onClick={()=>onPractice(seed)}>Заказ {seed+1} · {complaint(FAULTS[seed])}</button>)}<button className="primary" onClick={()=>onPractice(done[Math.floor(Math.random()*complete)])}>Случайная тренировка</button></div>}
  <h3>Архив доказанных диагнозов</h3>{s.recoveredIntro&&<p>Четыре вводных заказа восстановлены по подтверждению игрока; измерения этих заказов недоступны.</p>}{(!s.history||!s.history.length)?<p>Здесь сохранятся завершённые заказы и измерения. Для старых сохранений доступен общий прогресс без архива прошлых замеров.</p>:s.history.map((rec,i)=><div key={rec.seed+'-'+i} className="archive-order"><button onClick={()=>setExpanded(expanded===i?null:i)}><span>№{rec.seed+1} · {CASES[rec.fault].name}</span><small>{rec.measurements.length+(rec.mixture?.length||0)+(rec.signal?.length||0)+(rec.sleep?.length||0)+(rec.charge?.length||0)+(rec.body?.length||0)+(rec.sensor?.length||0)} замеров · {rec.hints} подсказок</small></button>{expanded===i&&<ol>{rec.measurements.map((x,j)=><li key={j}><b>{x.value.toFixed(2)} В</b> {POINTS[x.red]} → {POINTS[x.black]} <small>{x.afterRepair?'после':'до'} ремонта · {x.lights?'нагрузка':'покой'}</small></li>)}{rec.mixture?.map((x,j)=><li key={'mix'+j}>{recordText(x)} <small>{x.afterRepair?'после':'до'} ремонта</small></li>)}{rec.signal?.map((x,j)=><li key={'sig'+j}>{signalRecordText(x)} <small>{x.afterRepair?'после':'до'} ремонта</small></li>)}{rec.sleep?.map((x,j)=><li key={'sleep'+j}>{sleepRecordText(x)} <small>{x.minutes} мин · {x.afterRepair?'после':'до'}</small></li>)}{rec.charge?.map((x,j)=><li key={'charge'+j}>{chargeRecordText(x)} <small>{x.afterRepair?'после':'до'}</small></li>)}{rec.body?.map((x,j)=><li key={'body'+j}>{bodyRecordText(x)} <small>{x.afterRepair?'после':'до'} ремонта</small></li>)}{rec.sensor?.map((x,j)=><li key={'sensor'+j}>{sensorRecordText(x)} <small>{x.afterRepair?'после':'до'} ремонта</small></li>)}</ol>}</div>)}
  {complete===FAULTS.length&&<div className="task"><b>Первый этап освоен</b><span>Дальше — управление двигателем, датчики и более сложные цепи. Это игровой прогресс, не реальная профессиональная аттестация.</span></div>}
 </div>;
}
