import {useEffect,useReducer,useState} from 'react';
import {worldLine,type WorldInteract} from './world';
import Bench from './Bench';
import ProtectionBench from './ProtectionBench';
import AdvancedLab from './AdvancedLab';
import TuningCareer from './TuningCareer';
import CafeQuest from './CafeQuest';
import CoursePanel from './CoursePanel';
import CourseLabs from './CourseLabs';
import MixtureOrder,{recordText} from './MixtureOrder';
import SignalOrder,{signalRecordText} from './SignalOrder';
import SleepOrder,{sleepRecordText} from './SleepOrder';
import ChargeOrder,{chargeRecordText} from './ChargeOrder';
import Progress from './Progress';
import Workshop,{type InteractId} from './Workshop';
import {initialState,reduce,loadSave,POINTS,voltage,lampVoltage,complaint,isOpenCase,isStarterCase,isRelayCase,isMixtureCase,isSignalCase,isSleepCase,isChargeCase,starterVoltage,FAULTS,LAMP_PRICE,NPC_IDS,type NpcId,type Point,type Action} from './model';
const SAVE='contact-save-v1';
const phaseText={intro:'Знакомство',diagnose:'Диагностика',repair:'Согласованный ремонт',retest:'Контроль результата',done:'Заказ выдан'};
const init=()=>{try{return loadSave(localStorage.getItem(SAVE))||initialState();}catch{return initialState();}};
export default function App(){
 const [campaign,campaignDispatch]=useReducer(reduce,undefined,init);
 const [training,trainingDispatch]=useReducer(reduce,undefined,()=>initialState());
 const [practice,setPractice]=useState(false);
 const s=practice?training:campaign,dispatch=practice?trainingDispatch:campaignDispatch;
 const [tab,setTab]=useState<'order'|'journal'|'bench'|'inventory'|'progress'|'side'|'course'>('order');
 const [dialog,setDialog]=useState('');
 const [benchMode,setBenchMode]=useState<'voltage'|'protection'|'advanced'|'career'|'courseLabs'>('voltage');
 useEffect(()=>{try{localStorage.setItem(SAVE,JSON.stringify(campaign));}catch{/* browser storage may be blocked */}},[campaign]);
 const startPractice=(seed:number)=>{trainingDispatch({type:'practiceSetup',seed,ownedLamp:!!campaign.ownedLamp,shopKnown:!!campaign.shopKnown});setPractice(true);setDialog('');setTab('order');};
 const exitPractice=()=>{setPractice(false);setDialog('');setTab('order');};
 const run=(a:Action)=>{setDialog('');dispatch(a);};
 const interact=(id:InteractId)=>{
  if(NPC_IDS.includes(id as NpcId))dispatch({type:'meetNpc',npc:id as NpcId});
  if(id==='recordMeter'){run({type:'measure'});return;}
  if(id==='clearMeter'){run({type:'clearProbes'});return;}
  if(id==='repairTarget'){if(s.guess)run({type:'repair',fault:s.guess});return;}
  if(id==='master'){if(s.phase==='intro')run({type:'start',seed:s.seed});else run({type:'hint'});return;}
  if(id==='tool'){run({type:s.tool?'returnTool':'takeTool'});return;}
  if(id==='switch'){run({type:'toggleLights'});return;}
  if(id==='lena'){dispatch({type:'cafeQuest',action:'discover'});setTab('side');const d=worldLine('lena',s);setDialog(d.name+': '+d.line);return;}
  if(id==='arkady'){setTab('bench');setBenchMode('career');const d=worldLine('arkady',s);setDialog(d.name+': '+d.line);return;}
  if(id==='advancedLab'){setTab('bench');setBenchMode('advanced');setDialog('Лаборатория: учебные записи, специальные приборы и вымышленная калибровка.');return;}
  if(id==='bench'){setTab('bench');setBenchMode('voltage');setDialog('Стенд независим от автомобиля. Измени сопротивление и нагрузку.');return;}
  if(id==='notice'){setTab('order');setDialog('Текущий заказ: '+complaint(s.variant)+'. Никаких лишних замен.');return;}
  if(id==='shopkeeper'){dispatch({type:'visitShop'});setTab('inventory');const d=worldLine('shopkeeper',s);setDialog(d.name+': '+d.line);return;}
  if(id in POINTS){run({type:'probe',point:id as Point});return;}
  const dialogue=worldLine(id as WorldInteract,s);setTab('order');setDialog(dialogue.name+': '+dialogue.line);
 };
 const starting=isStarterCase(s.variant),relay=isRelayCase(s.variant),mixture=isMixtureCase(s.variant),signal=isSignalCase(s.variant),sleep=isSleepCase(s.variant),charge=isChargeCase(s.variant);
 const display=s.tool&&s.mode==='V'&&s.red&&s.black?voltage(s,s.red,s.black).toFixed(2):'— —';
 const currentStep=s.phase==='intro'?0:s.phase==='diagnose'?1:s.phase==='repair'?2:s.phase==='retest'?3:4;
 const phaseSteps=['Заказ','Измерения','Ремонт','Контроль','Выдача'];
 return <main className="app">
  <header className="top"><div className="brand"><span className="logo">К<span>+</span></span><div><h1>КОНТАКТ</h1><p>Автоэлектрик · Глава 1 / Первый день</p></div></div><div className="status"><span className="badge"><i/> {practice?'ТРЕНИРОВКА':'СМЕНА 01'}</span><span>{campaign.xp>=700?'Диагност-стажёр':campaign.xp>=400?'Автоэлектрик-ученик':'Ученик'} <strong>{campaign.xp} XP</strong></span><span className="cash">{campaign.cash.toLocaleString('ru-RU')} ₽</span></div></header>
  <div className="game-layout">
   <div className="world"><Workshop state={s} onInteract={interact}/>
    {dialog&&<div className="world-dialog" role="status"><span>{dialog}</span><button aria-label="Закрыть реплику" onClick={()=>setDialog('')}>×</button></div>}
    <div className="world-bottom"><span>Мастерская · Берёзовка</span>{charge?<div className="lights"><span>ЗАРЯДКА · {s.isolated?'ОБЕСТОЧЕНА':s.lights?'РАБОЧИЙ РЕЖИМ':'ПОКОЙ'}</span></div>:sleep?<div className="lights"><span>СЕТЬ · {s.isolated?'ОБЕСТОЧЕНА':(s.sleepMinutes||0)+' мин'}</span></div>:mixture||signal?<div className="lights" aria-label="Учебная модель двигателя"><span>МОТОР <i className={s.lights?'on':''}/></span><span>{s.lights?(s.repaired?'РОВНО':'НЕРОВНО'):'ОСТАНОВЛЕН'}</span></div>:starting?<div className="lights" aria-label="Состояние пуска"><span>УЧЕБНЫЙ ПУСК <i className={s.lights?(starterVoltage(s)<10.8?'dim':'on'):''}/></span><span>{s.lights?(starterVoltage(s)<10.8?'ВЯЛЫЙ':'НОРМА'):'ОСТАНОВЛЕН'}</span></div>:<div className="lights" aria-label="Состояние фар"><span>ЛЕВАЯ <i className={s.lights&&(!relay||s.repaired)?'on':''}/></span><span>ПРАВАЯ <i className={s.lights?(lampVoltage(s)<.1?'':lampVoltage(s)<11?'dim':'on'):''}/></span></div>}<span>Учебная 12 В модель</span></div>
   </div>
   <aside className="console" aria-label="Панель диагностики">
    <div className="phase" data-testid="phase"><span className="kicker">ЗАКАЗ № {String(s.seed+1).padStart(3,'0')}</span><strong>{phaseText[s.phase]}</strong><div className="steps">{phaseSteps.map((p,i)=><span key={p} className={i===currentStep?'active':i<currentStep?'past':''} title={p}>{i+1}<small>{p}</small></span>)}</div></div>
    <div className="tabs"><button className={tab==='order'?'selected':''} onClick={()=>setTab('order')}>Заказ</button><button className={tab==='journal'?'selected':''} onClick={()=>setTab('journal')}>Журнал <b>{s.readings.length+(s.mixture?.length||0)+(s.signal?.length||0)+(s.sleep?.length||0)+(s.charge?.length||0)}</b></button><button className={tab==='bench'?'selected':''} onClick={()=>setTab('bench')}>Стенд</button><button className={tab==='inventory'?'selected':''} onClick={()=>{setTab('inventory');setDialog('');}}>Сумка</button><button className={tab==='progress'?'selected':''} onClick={()=>{setTab('progress');setDialog('');}}>КПК</button></div>
    {tab==='course'?<CoursePanel state={campaign} onLab={()=>{setTab('bench');setBenchMode('courseLabs');}}/>:tab==='side'?<CafeQuest state={s} onAction={action=>run({type:'cafeQuest',action})}/>:tab==='progress'?<Progress state={campaign} onPractice={startPractice} onCafe={()=>{if(!practice)setTab('side');}} onCourse={()=>setTab('course')}/>:tab==='inventory'?<div className="card inventory">
      <span className="kicker">ЛИЧНЫЙ НАБОР · ИГРОВЫЕ РУБЛИ</span><h2>Инструменты и каталог</h2>
      <div className="inventory-row"><span className="item-icon">V⎓</span><div><b>Мультиметр СТО</b><small>Общий инструмент, доступен бесплатно</small></div></div>
      <div className="inventory-row"><span className="item-icon lamp-icon">◉</span><div><b>Контрольная лампа 12 В</b><small data-testid="lamp-owned">{s.ownedLamp?'В твоём наборе':'Не приобретена'}</small></div></div>
      {!s.shopKnown?<p>Каталог пока закрыт. Выйди во двор, пройди через боковую калитку на улицу Мира, зайди в «Радиатор» и поговори с Сергеем.</p>:<><p>Сергей: лампа полезна для отдельной нагрузочной проверки учебной цепи фар. Она не заменяет измерение мультиметром.</p><button className="primary" disabled={!!s.ownedLamp||s.cash<LAMP_PRICE} onClick={()=>run({type:'buyLamp'})}>{s.ownedLamp?'Уже куплена':`Купить контрольную лампу · ${LAMP_PRICE} ₽`}</button>{!s.ownedLamp&&s.cash<LAMP_PRICE&&<p className="tiny">Пока не хватает игровых рублей. Заказы не требуют покупки.</p>}</>}
      <button className="secondary" onClick={()=>setTab('order')}>Вернуться к заказу</button></div>:tab==='bench'?<><div className="lab-mode-grid"><button className={benchMode==='voltage'?'active-control':''} onClick={()=>setBenchMode('voltage')}>Падение напряжения</button><button className={benchMode==='protection'?'active-control':''} onClick={()=>setBenchMode('protection')} >Защита F2</button><button className={benchMode==='advanced'?'selected active-control':''} onClick={()=>setBenchMode('advanced')}>Лаборатория</button><button className={benchMode==='career'?'active-control':''} onClick={()=>setBenchMode('career')}>Калибровка</button><button className={benchMode==='courseLabs'?'active-control':''} onClick={()=>setBenchMode('courseLabs')}>Лабораторные курса</button></div>{benchMode==='voltage'?<Bench/>:benchMode==='protection'?<ProtectionBench/>:benchMode==='career'?<TuningCareer state={s} onAction={action=>run({type:'tuningCareer',action})}/>:benchMode==='courseLabs'?<CourseLabs completed={s.courseBadges||[]} onComplete={lab=>run({type:'completeCourseLab',lab})}/>:<AdvancedLab completed={s.advancedBadges||[]} onComplete={lab=>run({type:'completeLab',lab})}/>}</>:tab==='journal'?<div className="card journal">
     <h2>Записанные измерения</h2>{charge?<ol>{(s.charge||[]).map((r,i)=><li key={i}><span>{chargeRecordText(r)}</span><small>{r.afterRepair?'после':'до'}</small></li>)}</ol>:sleep?<ol>{(s.sleep||[]).map((r,i)=><li key={i}><span>{sleepRecordText(r)}</span><small>{r.minutes} мин · {r.afterRepair?'после':'до'}</small></li>)}</ol>:signal?<ol>{(s.signal||[]).map((r,i)=><li key={i}><span>{signalRecordText(r)}</span><small>{r.afterRepair?'после':'до'} ремонта</small></li>)}</ol>:mixture?<ol>{(s.mixture||[]).map((r,i)=><li key={i}><span>{recordText(r)}</span><small>{r.afterRepair?'после':'до'} ремонта</small></li>)}</ol>:s.readings.length===0?<p>Пока нет записей. Сними показания мультиметра.</p>:<ol>{s.readings.map((m,i)=><li key={i}><strong>{m.value.toFixed(2)} В</strong><span>{POINTS[m.red]} → {POINTS[m.black]}</span><small>{m.lights?'под нагрузкой':'без нагрузки'} · {m.afterRepair?'после':'до'} ремонта</small></li>)}</ol>}
     <button className="secondary" onClick={()=>setTab('order')}>Вернуться к заказу</button>
    </div>:<>
     <div className="card order"><span className="kicker">ИГОРЬ САНЫЧ · МАСТЕР</span>
      {practice&&<div className="task"><b>Тренировка без начисления XP</b><span>Основной заказ и архив защищены. <button className="secondary" onClick={exitPractice}>Выйти из практики</button></span></div>}
      <h2>{s.phase==='intro'?'Добро пожаловать':complaint(s.variant)}</h2>
      <p>{s.phase==='intro'?'«Ну, программист, попробуем отладку с щупами. Клиент ждёт машину. Не гадай — докажи».':charge?'Клиент: «После поездки аккумулятор слабый, причину не знаем».':sleep?'Клиент: «После стоянки аккумулятор опять сел, хотя недавно проверяли».':signal?'Клиент: «Двигатель работает неровно, причину не знаем».':mixture?'Клиент: «Мотор работает неровно, появилось сообщение о бедной смеси».':relay?'Клиент: «Обе фары не работают, выключатель нажимаю».':starting?'Клиент: «Стартер крутит вяло. Причина пока неизвестна».':isOpenCase(s.variant)?'Клиент: «Правая фара совсем не горит, лампу уже проверили».':'Клиент: «Лампочку уже менял, всё равно горит тусклее левой».'}</p>
      {s.phase==='intro'&&<button className="primary" onClick={()=>run({type:'start',seed:s.seed})}>Принять первый заказ</button>}
      {s.phase==='diagnose'&&<div className="task"><strong>Установи причину</strong><span>{charge?'Сравни DC в трёх состояниях, выход источника и пульсации под нагрузкой.':sleep?'Измерь ток до и после ожидания, статус сети и падение на каждой учебной ветви.':signal?'Запиши два канала осциллографа, вклад цилиндров и независимый условный контроль.':mixture?'Сравни два режима сканера, три участка герметичности и учебный индекс подачи.':relay?'Проверь питание силового контакта, выход и управляющий вход катушки при команде.':starting?'Сравни напряжение АКБ без нагрузки и при учебном пуске, затем измерь падение на силовых участках.':'Включи фары. Локализуй потери или разрыв по измерениям.'}</span></div>}
      {s.phase==='repair'&&<div className="task"><strong>Ремонт разрешён</strong><span>{charge?'Останови модель и отключи питание, затем устрани согласованную причину.':sleep?'Отключи учебное питание и устрани подтверждённую причину.':signal?'Останови и изолируй модель. Выполни согласованный виртуальный ремонт или передачу механику.':mixture?'Останови учебный двигатель и отключи питание. Устрани согласованный дефект.':starting?'Останови учебный пуск, сними щупы, отключи учебное питание. Устрани согласованный дефект (зелёная метка в 3D или кнопка).':'Выключи фары, сними щупы, отключи учебное питание. Устрани согласованный дефект.'}</span></div>}
      {s.phase==='retest'&&<div className="task"><strong>Проверь работу</strong><span>{charge?'Повтори штатные записи покоя, холостого и нагрузочного режима.':sleep?'Подключи питание, дождись сна, снова запиши общий ток, статус и три mV.':signal?'После виртуального устранения причины повтори все три сравнительные записи.':mixture?'Повтори герметичность при отключении, затем параметры обоих режимов и индекс подачи на работающей модели.':starting?'Подключи питание, повтори учебный пуск, запиши напряжение между клеммой стартера и массой двигателя.':'Подключи питание, включи фары, измерь напряжение между точками правой фары, запиши результат.'}</span></div>}
      {s.phase==='done'&&<div className="success"><b>✓ Заказ завершён</b><span>Диагноз подтверждён измерением, ремонт проверен.</span>{practice?<button className="primary" onClick={exitPractice}>Вернуться к основной смене</button>:s.seed<FAULTS.length-1?<button className="primary" onClick={()=>{setTab('order');run({type:'nextOrder'});}}>Следующий заказ</button>:<span data-testid="campaign-end">Первые {FAULTS.length} заказов завершены. Новые системы появятся в следующих сборках. Стенд остаётся доступным.</span>}</div>}
     </div>
     {s.phase!=='intro'&&s.phase!=='done'&&(charge?<ChargeOrder state={s} run={run}/>:sleep?<SleepOrder state={s} run={run}/>:signal?<SignalOrder state={s} run={run}/>:mixture?<MixtureOrder state={s} run={run}/>:<>
      <div className="card controls">
       <div className="control-grid"><button className={s.lights?'active-control':''} onClick={()=>run({type:'toggleLights'})}>{starting?(s.lights?'Остановить учебный пуск':'Включить учебный пуск'):(s.lights?'Выключить фары':'Включить фары')}</button><button className={s.tool?'active-control':''} onClick={()=>run({type:s.tool?'returnTool':'takeTool'})}>{s.tool?'Вернуть мультиметр':'Взять мультиметр'}</button></div>
       <div className="meter"><div className="meter-top"><span>МУЛЬТИМЕТР <b>V⎓</b></span><span>{s.tool?'● ВЗЯТ':'○ НА ВЕРСТАКЕ'}</span></div><div className="lcd" data-testid="meter-reading">{display}<small> В</small></div><div className="meter-probes"><span className="red">● {s.red?POINTS[s.red]:'Красный щуп'}</span><span className="black">● {s.black?POINTS[s.black]:'Чёрный щуп'}</span></div></div>
       <button className="secondary" onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить учебное питание':'Отключить учебное питание'}</button>
       <p className="tiny">Выбери точки в 3D или ниже. R — записать, Q — снять щупы. Сейчас: <strong>{s.next==='red'?'красный':'чёрный'} щуп.</strong></p>
       <div className="points"><button data-testid="point-batteryPlus" disabled={!s.tool} onClick={()=>run({type:'probe',point:'batteryPlus'})}>АКБ +</button><button data-testid="point-batteryMinus" disabled={!s.tool} onClick={()=>run({type:'probe',point:'batteryMinus'})}>АКБ −</button>{starting?<><button data-testid="point-starterPlus" disabled={!s.tool} onClick={()=>run({type:'probe',point:'starterPlus'})}>Стартер +</button><button data-testid="point-starterMinus" disabled={!s.tool} onClick={()=>run({type:'probe',point:'starterMinus'})}>Масса ДВС</button></>:<><button data-testid="point-lampPlus" disabled={!s.tool} onClick={()=>run({type:'probe',point:'lampPlus'})}>Фара +</button><button data-testid="point-lampMinus" disabled={!s.tool} onClick={()=>run({type:'probe',point:'lampMinus'})}>Фара −</button><button data-testid="point-fuseIn" disabled={!s.tool} onClick={()=>run({type:'probe',point:'fuseIn'})}>F1 вход</button><button data-testid="point-fuseOut" disabled={!s.tool} onClick={()=>run({type:'probe',point:'fuseOut'})}>F1 выход</button>{relay&&<><button data-testid="point-relayIn" disabled={!s.tool} onClick={()=>run({type:'probe',point:'relayIn'})}>K1 вход</button><button data-testid="point-relayOut" disabled={!s.tool} onClick={()=>run({type:'probe',point:'relayOut'})}>K1 выход</button><button data-testid="point-relayCoil" disabled={!s.tool} onClick={()=>run({type:'probe',point:'relayCoil'})}>K1 катушка</button></>}</>}</div>
       <p className="tiny">{starting?'Учебная модель: АКБ → силовой плюс → эквивалентная нагрузка стартера → масса двигателя. Значения не являются нормами реального автомобиля.':relay?'Учебная схема: АКБ+ → F1 → контакт K1 → обе фары. Катушка получает отдельную команду и соединяет силовые контакты.':'Учебная схема: АКБ+ → F1 → питающий контакт → фара → масса.'}</p>
       <div className="control-grid"><button data-testid="measure" disabled={!s.tool||!s.red||!s.black} className="primary" onClick={()=>run({type:'measure'})}>Записать показание</button><button onClick={()=>run({type:'clearProbes'})}>Снять щупы</button></div>
      </div>
      {s.ownedLamp&&!starting&&s.phase!=='repair'&&<div className="card auxiliary"><h3>Контрольная лампа</h3><p>Отдельный пробный опыт на двух учебных клеммах правой фары. Сними щупы; сама контролька создаёт нагрузку 6 Ом и затем снимается.</p>
       <button className="primary" onClick={()=>run({type:'testLamp'})}>Проверить контрольной лампой</button>
       {s.lastLamp&&<div className="lamp-result" data-testid="lamp-result"><i style={{opacity:Math.max(.15,s.lastLamp.relative/100)}} className={s.lastLamp.condition}/><div><strong>{s.lastLamp.condition==='bright'?'Ярко':s.lastLamp.condition==='dim'?'Тускло':'Не горит'}</strong><small>Последний опыт: {s.lastLamp.relative}% условной мощности · основной свет {s.lastLamp.mainLoad?'вкл.':'выкл.'}</small></div></div>}
      </div>}
      {s.phase==='diagnose'&&<div className="card decision"><h3>Диагноз</h3><div className="control-grid">{relay?<><button onClick={()=>run({type:'diagnose',fault:'relay'})}>Не замыкается контакт K1</button><button onClick={()=>run({type:'diagnose',fault:'relayControl'})}>Нет команды катушки K1</button></>:starting?<><button onClick={()=>run({type:'diagnose',fault:'battery'})}>Недозаряд учебной АКБ</button><button onClick={()=>run({type:'diagnose',fault:'starterSupply'})}>Потери по плюсу стартера</button><button onClick={()=>run({type:'diagnose',fault:'starterGround'})}>Потери по массе двигателя</button></>:<><button onClick={()=>run({type:'diagnose',fault:'ground'})}>Плохая масса</button><button onClick={()=>run({type:'diagnose',fault:'supply'})}>Питающий контакт</button><button onClick={()=>run({type:'diagnose',fault:'fuse'})}>Разрыв в F1</button><button onClick={()=>run({type:'diagnose',fault:'wire'})}>Обрыв после F1</button></>}</div></div>}
      {s.phase==='repair'&&<div className="card decision"><h3>Учебный ремонт</h3>{s.guess==='fuse'&&<p>В этой учебной задаче мастер подтвердил отсутствие перегрузки. В реальности разрыв F1 требует выяснения причины, а не простой замены.</p>}<button className="primary" onClick={()=>run({type:'repair',fault:s.guess!})}>{s.guess==='relay'?'Восстановить контакт учебного реле':s.guess==='relayControl'?'Восстановить командную цепь':s.guess==='battery'?'Нормализовать заряд учебной АКБ':s.guess==='starterSupply'?'Восстановить силовой плюс':s.guess==='starterGround'?'Восстановить массу двигателя':s.guess==='fuse'?'Восстановить цепь F1':s.guess==='wire'?'Восстановить провод':'Восстановить согласованный контакт'}</button></div>}
      {s.phase==='retest'&&<div className="card decision"><button className="primary" onClick={()=>run({type:'finish'})}>Выдать автомобиль</button></div>}
      <button className="hint" onClick={()=>run({type:'hint'})}>Спросить у мастера</button>
     </>)}
    </>}
    <div role="status" className="message" data-testid="message">{dialog||s.message}</div>
    <footer><span>{practice?'Прогресс смены защищён':'Сохранение в браузере'}</span>{practice?<button className="text-button" onClick={exitPractice}>Выйти из тренировки</button>:<button className="text-button" onClick={()=>{if(window.confirm('Начать заново? Текущий локальный прогресс будет сброшен.')){setTab('order');run({type:'reset',seed:0});}}}>Новая игра</button>}</footer>
   </aside>
  </div>
  <div className="bottom-note">WEB FIRST · вертикальный срез 1.9 · учебная симуляция не заменяет заводскую документацию</div>
 </main>
}
