import PurchasePanel from './PurchasePanel';
import {purchaseInitial,type PurchaseSource} from './purchaseCareer';
import {purchaseUnlocked} from './model';
import {customerFor} from './orders';
import DonorYard from './DonorYard';
import {DONOR_IDS,donorEligible,donorRecord,type DonorId} from './donorYard';
import {compatUnlocked} from './model';
import CompatCareerPanel from './CompatCareerPanel';
import SensorOrder,{sensorRecordText} from './SensorOrder';
import {useEffect,useReducer,useRef,useState} from 'react';
import {browserCampaign,browserGuardedWrite,sameSnapshot,supportsWriterLock,WRITER_LOCK,PRIMARY_SAVE,BACKUP_SAVE,type LoadResult} from './saveCampaign';
import {worldLine,type WorldInteract} from './world';
import Bench from './Bench';
import ProtectionBench from './ProtectionBench';
import AdvancedLab from './AdvancedLab';
import TuningCareer from './TuningCareer';
import CafeQuest from './CafeQuest';
import CoursePanel from './CoursePanel';
import CourseLabs from './CourseLabs';
import OrderDiagram from './OrderDiagram';
import MixtureOrder,{recordText} from './MixtureOrder';
import SignalOrder,{signalRecordText} from './SignalOrder';
import SleepOrder,{sleepRecordText} from './SleepOrder';
import ChargeOrder,{chargeRecordText} from './ChargeOrder';
import BodyOrder,{bodyRecordText} from './BodyOrder';
import Progress from './Progress';
import {careerOverview} from './progressModel';
import Workshop,{type InteractId} from './Workshop';
import {initialState,reduce,loadSave,availableOrders,completedSeeds,type GameState,POINTS,voltage,lampVoltage,complaint,isOpenCase,isStarterCase,isRelayCase,isMixtureCase,isSignalCase,isSleepCase,isChargeCase,isBodyCase,isSensorCase,starterVoltage,FAULTS,LAMP_PRICE,NPC_IDS,type NpcId,type Point,type Action} from './model';
const phaseText={intro:'Знакомство',diagnose:'Диагностика',repair:'Согласованный ремонт',retest:'Контроль результата',done:'Заказ выдан'};
export default function App(){
 const [boot]=useState(browserCampaign);
 const [campaign,setCampaign]=useState(boot.state);
 const campaignRef=useRef(boot.state),snapshotRef=useRef(boot.snapshot),unsavedRef=useRef(false);
 const blocked=useRef(boot.blocked);
 const initialMode=supportsWriterLock()?'waiting':'guarded';
 const [writerMode,setWriterMode]=useState<'waiting'|'owner'|'guarded'>(initialMode);
 const writerRef=useRef<'waiting'|'owner'|'guarded'>(initialMode);
 const lockRelease=useRef<(()=>void)|null>(null),lockPending=useRef(false),lockGeneration=useRef(0);
 const [conflictCopy,setConflictCopy]=useState<GameState|null>(null);
 const loadedText=(r:LoadResult)=>r.status==='invalid'?'Старое сохранение не читается. Не перезаписываю.':r.status==='unavailable'?'Хранилище недоступно. Скачай резервный файл.':r.status==='recovered'?'Восстановлено из резервной копии.':r.status==='loaded'?'Сохранение загружено.':'Новая карьера: сохранение после первого действия.';
 const [saveStatus,setSaveStatus]=useState(loadedText(boot));
 const [nextChoice,setNextChoice]=useState<number|null>(null);
 const applyLocal=(state:GameState)=>{campaignRef.current=state;setCampaign(state);};
 const applyLoaded=(r:LoadResult)=>{
  snapshotRef.current=r.snapshot;blocked.current=r.blocked;unsavedRef.current=false;applyLocal(r.state);
 };
 const changeWriter=(value:'waiting'|'owner'|'guarded')=>{writerRef.current=value;setWriterMode(value);};
 const acquireWriter=()=>{
  if(!supportsWriterLock()||lockPending.current||writerRef.current==='owner')return;
  lockPending.current=true;const generation=lockGeneration.current;
  void navigator.locks.request(WRITER_LOCK,{ifAvailable:true},lock=>{
   if(generation!==lockGeneration.current)return;
   lockPending.current=false;
   if(!lock){changeWriter('waiting');setSaveStatus('Другая вкладка активна. Здесь только чтение; закрой её и нажми «Активировать вкладку».');return;}
   const current=browserCampaign();
   if(!sameSnapshot(snapshotRef.current,current.snapshot)){
    if(unsavedRef.current)setConflictCopy(campaignRef.current);
    applyLoaded(current);setNextChoice(null);setTab('order');
   }
   changeWriter('owner');setSaveStatus(loadedText(current));
   return new Promise<void>(resolve=>{lockRelease.current=resolve;});
  }).catch(()=>{
   if(generation!==lockGeneration.current)return;
   lockPending.current=false;changeWriter('guarded');setSaveStatus('Блокировка вкладок недоступна. Проверяю обе копии перед записью; лучше играть в одной вкладке.');
  });
 };
 useEffect(()=>{
  if(supportsWriterLock())acquireWriter();
  const onStorage=(event:StorageEvent)=>{
   if(event.key!==PRIMARY_SAVE&&event.key!==BACKUP_SAVE&&event.key!==null)return;
   if(writerRef.current==='waiting')setSaveStatus('Прогресс изменился в активной вкладке. Здесь только чтение; закрой её и активируй эту.');
   else setSaveStatus('Данные изменились в другой вкладке; следующее действие проверит актуальность.');
  };
  window.addEventListener('storage',onStorage);
  return ()=>{window.removeEventListener('storage',onStorage);lockGeneration.current++;lockPending.current=false;lockRelease.current?.();lockRelease.current=null;writerRef.current=supportsWriterLock()?'waiting':'guarded';};
 },[]);
 const persist=(next:GameState,replace=false)=>{
  if(writerRef.current==='waiting'){setSaveStatus('Другая вкладка активна. Действие не выполнено; прогресс защищён. Закрой её и активируй эту.');return false;}
  const state={...next,saveRevision:Math.max(campaignRef.current.saveRevision??0,next.saveRevision??0)+1};
  if(blocked.current&&!replace){applyLocal(state);unsavedRef.current=true;setSaveStatus('Старое сохранение не читается. Не перезаписываю; скачай копию или восстанови прогресс.');return true;}
  const result=browserGuardedWrite(snapshotRef.current,state,replace);
  if(result.status==='conflict'){
   if(unsavedRef.current)setConflictCopy(campaignRef.current);
   if(result.current.status==='loaded'||result.current.status==='recovered'){
    applyLoaded(result.current);setSaveStatus('Прогресс обновлён из другой вкладки. Старое действие не выполнено; повтори его при необходимости.');
   }else {
    setConflictCopy(campaignRef.current);snapshotRef.current=result.current.snapshot;blocked.current=true;setSaveStatus('Копии изменились или удалены в другой вкладке. Не перезаписываю. Скачай текущие данные и явно восстанови сохранение.');
   }
   setNextChoice(null);setTab('order');return false;
  }
  if(result.status==='blocked'){
   blocked.current=true;snapshotRef.current=result.current.snapshot;setSaveStatus('Существующее сохранение не читается. Не перезаписываю.');return false;
  }
  applyLocal(state);
  if(replace)blocked.current=false;
  unsavedRef.current=result.status==='failed';
  if(result.current.snapshot)snapshotRef.current=result.current.snapshot;
  setSaveStatus(result.status==='saved'?'Сохранено · основная и резервная копии':result.status==='partial'?'Сохранено только в одной копии. Скачай резервный файл.':'Не сохранено! Скачай резервный файл до закрытия вкладки.');
  return true;
 };
 const campaignDispatch=(a:Action)=>{
  if(writerRef.current==='waiting'){setSaveStatus('Другая вкладка активна. Действие не выполнено; здесь только чтение.');return;}
  const next=reduce(campaignRef.current,a);
  if(next!==campaignRef.current)persist(next,a.type==='reset'||a.type==='recoverIntro');
 };
 const download=(raw:string,name:string)=>{
  const href=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
  const link=document.createElement('a');link.href=href;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(href),1000);
 };
 const exportSave=()=>{const current=browserCampaign();const state=!unsavedRef.current&&(current.status==='loaded'||current.status==='recovered')?current.state:campaignRef.current;download(JSON.stringify(state,null,2),'contact-progress.json');};
 const exportOld=()=>{try{download(JSON.stringify({primary:localStorage.getItem(PRIMARY_SAVE),backup:localStorage.getItem(BACKUP_SAVE)},null,2),'contact-unreadable-save.json');}catch{setSaveStatus('Старое хранилище недоступно.');}};
 const importSave=async(file:File)=>{
  if(writerRef.current==='waiting'){setSaveStatus('Импорт доступен только в активной вкладке.');return;}
  try{if(file.size>5_000_000)throw Error('size');const state=loadSave(await file.text());if(!state||state.practice)throw Error('invalid');
   if(!window.confirm('Заменить текущую смену этим сохранением?'))return;
   if(persist(state,true)){setPractice(false);setTab('order');setDialog('');}
  }catch{setSaveStatus('Файл не является читаемым сохранением «Контакт». Текущая смена не изменена.');}
 };

 const [training,trainingDispatch]=useReducer(reduce,undefined,()=>initialState());
 const [practice,setPractice]=useState(false);
 const s=practice?training:campaign,dispatch=practice?trainingDispatch:campaignDispatch;
 const career=careerOverview(campaign);
 const available=availableOrders(campaign),chosen=nextChoice!==null&&available.includes(nextChoice)?nextChoice:available[0];
 const [tab,setTab]=useState<'order'|'journal'|'bench'|'inventory'|'progress'|'side'|'course'|'scheme'|'donors'|'purchase'>('order');
 const [donor,setDonor]=useState<DonorId>('donorNew');
 const [dialog,setDialog]=useState('');
 const [benchMode,setBenchMode]=useState<'voltage'|'protection'|'advanced'|'career'|'courseLabs'|'compat'>('voltage');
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
  if(['buyer','seller','purchaseHistory','purchaseScan','purchaseCondition','purchaseCost'].includes(id)){
   setTab('purchase');
   const sources:Partial<Record<InteractId,PurchaseSource>>={seller:'offer',purchaseHistory:'history',purchaseScan:'scan',purchaseCondition:'condition',purchaseCost:'cost'};
   const source=sources[id];
   if(source&&purchaseUnlocked(s)&&s.purchaseCareer?.stage==='work')dispatch({type:'purchaseCareer',action:{type:'observe',source}});
   const d=worldLine(id as WorldInteract,s);setDialog(d.name+': '+d.line);return;
  }
  if(id==='pavel'||DONOR_IDS.includes(id as DonorId)){if(id!=='pavel')setDonor(id as DonorId);setTab('donors');const d=worldLine(id as WorldInteract,s);setDialog(d.name+': '+d.line);return;}
  if(id==='shopkeeper'){dispatch({type:'visitShop'});setTab('inventory');const d=worldLine('shopkeeper',s);setDialog(d.name+': '+d.line);return;}
  if(id in POINTS){run({type:'probe',point:id as Point});return;}
  const dialogue=worldLine(id as WorldInteract,s);setTab('order');setDialog(dialogue.name+': '+dialogue.line);
 };
 const starting=isStarterCase(s.variant),relay=isRelayCase(s.variant),mixture=isMixtureCase(s.variant),signal=isSignalCase(s.variant),sleep=isSleepCase(s.variant),charge=isChargeCase(s.variant),body=isBodyCase(s.variant),sensor=isSensorCase(s.variant);
 const display=s.tool&&s.mode==='V'&&s.red&&s.black?voltage(s,s.red,s.black).toFixed(2):'— —';
 const currentStep=s.phase==='intro'?0:s.phase==='diagnose'?1:s.phase==='repair'?2:s.phase==='retest'?3:4;
 const phaseSteps=['Заказ','Измерения','Ремонт','Контроль','Выдача'];
 return <main className="app">
  <header className="top"><div className="brand"><span className="logo">К<span>+</span></span><div><h1>КОНТАКТ</h1><p>Автоэлектрик · Глава 1 / Ученичество</p></div></div><div className="status"><span className="badge"><i/> {practice?'ТРЕНИРОВКА':'КАРЬЕРА'}</span><span>{career.rank} <strong>{campaign.xp} XP</strong></span><span className="cash">{campaign.cash.toLocaleString('ru-RU')} ₽</span><button type="button" className="career-hud" data-testid="campaign-progress" onClick={()=>{setTab('progress');setDialog('');}} title="Открыть карьерные цели в КПК"><span><b>{career.count}/{career.total} заказов · {career.percent}%</b><small>{career.started}/{career.systems.length} систем попробовано</small></span><span className="career-hud-track" aria-hidden="true"><i style={{width:career.percent+'%'}}/></span><small className="career-hud-goal">{career.next?career.next.title+' · '+career.next.remaining:'Базовый этап завершён'}</small></button><span data-testid="save-writer" data-mode={writerMode} className={'save-health '+(writerMode==='waiting'||/Не сохранено|недоступно|не читается|одной копии|другой вкладки|изменились/.test(saveStatus)?'save-warning':'')} title={saveStatus}>{writerMode==='waiting'?'⚠ Только чтение':/Не сохранено|недоступно|не читается|одной копии|другой вкладки|изменились/.test(saveStatus)?'⚠ Сохранение':/Новая карьера/.test(saveStatus)?'Новая карьера':'✓ Сохранение'}</span></div></header>
  <div className="game-layout">
   <div className="world"><Workshop state={s} onInteract={interact}/>
    {dialog&&<div className="world-dialog" role="status"><span>{dialog}</span><button aria-label="Закрыть реплику" onClick={()=>setDialog('')}>×</button></div>}
    <div className="world-bottom"><span>Мастерская · Берёзовка</span>{tab==='purchase'?<div className="lights"><span>НЕЗАВИСИМЫЙ ОСМОТР · ТОЛЬКО ЧТЕНИЕ</span></div>:sensor?<div className="lights"><span>ДАТЧИКИ · {s.isolated?'ОБЕСТОЧЕНЫ':s.lights?'ИЗМЕРЕНИЕ':'СТОП'}</span></div>:body?<div className="lights"><span>ДВЕРЬ {s.doorPosition||'A'} · {s.lights?'КОМАНДА':'СТОП'}</span></div>:charge?<div className="lights"><span>ЗАРЯДКА · {s.isolated?'ОБЕСТОЧЕНА':s.lights?'РАБОЧИЙ РЕЖИМ':'ПОКОЙ'}</span></div>:sleep?<div className="lights"><span>СЕТЬ · {s.isolated?'ОБЕСТОЧЕНА':(s.sleepMinutes||0)+' мин'}</span></div>:mixture||signal?<div className="lights" aria-label="Учебная модель двигателя"><span>МОТОР <i className={s.lights?'on':''}/></span><span>{s.lights?(s.repaired?'РОВНО':'НЕРОВНО'):'ОСТАНОВЛЕН'}</span></div>:starting?<div className="lights" aria-label="Состояние пуска"><span>УЧЕБНЫЙ ПУСК <i className={s.lights?(starterVoltage(s)<10.8?'dim':'on'):''}/></span><span>{s.lights?(starterVoltage(s)<10.8?'ВЯЛЫЙ':'НОРМА'):'ОСТАНОВЛЕН'}</span></div>:<div className="lights" aria-label="Состояние фар"><span>ЛЕВАЯ <i className={s.lights&&(!relay||s.repaired)?'on':''}/></span><span>ПРАВАЯ <i className={s.lights?(lampVoltage(s)<.1?'':lampVoltage(s)<11?'dim':'on'):''}/></span></div>}<span>Учебная 12 В модель</span></div>
   </div>
   <aside className="console" aria-label="Панель диагностики">
    <div className="phase" data-testid="phase">{tab==='purchase'?<><span className="kicker">ДОПОЛНИТЕЛЬНЫЙ ЗАКАЗ · ОСМОТР</span><strong>{!purchaseUnlocked(s)?'Закрыто':(s.purchaseCareer||purchaseInitial()).stage==='done'?'Отчёт выдан':(s.purchaseCareer||purchaseInitial()).stage==='work'?'Сбор и выводы':'Согласование'}</strong></>:<><span className="kicker">{practice?'ТРЕНИРОВКА':'ТЕКУЩИЙ ЗАКАЗ'} · КАРТОЧКА {String(s.seed+1).padStart(3,'0')}</span><strong>{phaseText[s.phase]}</strong><div className="steps">{phaseSteps.map((p,i)=><span key={p} className={i===currentStep?'active':i<currentStep?'past':''} title={p}>{i+1}<small>{p}</small></span>)}</div></>}</div>
    {writerMode==='waiting'&&<div className="task" data-testid="writer-notice"><b>Эта вкладка только для чтения</b><span>Закрой активную игру в другой вкладке, затем активируй эту. Старый прогресс не перезаписывается.</span><button className="secondary" onClick={acquireWriter}>Активировать вкладку</button></div>}<div className="tabs"><button className={tab==='order'?'selected':''} onClick={()=>setTab('order')}>Заказ</button><button className={tab==='journal'?'selected':''} onClick={()=>setTab('journal')}>Журнал <b>{s.readings.length+(s.mixture?.length||0)+(s.signal?.length||0)+(s.sleep?.length||0)+(s.charge?.length||0)+(s.body?.length||0)+(s.sensor?.length||0)}</b></button><button className={tab==='bench'?'selected':''} onClick={()=>setTab('bench')}>Стенд</button><button className={tab==='inventory'?'selected':''} onClick={()=>{setTab('inventory');setDialog('');}}>Сумка</button><button className={tab==='progress'?'selected':''} onClick={()=>{setTab('progress');setDialog('');}}>КПК</button></div>
    {tab==='purchase'?<PurchasePanel state={s} onAction={action=>run({type:'purchaseCareer',action})} onBack={()=>setTab('order')}/>:tab==='donors'?<DonorYard state={s} selected={donor} onSelect={setDonor} onCatalog={()=>{setTab('bench');setBenchMode('compat');}} onCarry={id=>{if(donorEligible(s.compatCareer,donor,compatUnlocked(s))&&id===donorRecord(donor).candidate){run({type:'compatCareer',action:{type:'select',id}});setTab('bench');setBenchMode('compat');}}}/>:tab==='scheme'?<OrderDiagram state={s} run={run} onBack={()=>setTab('order')}/>:tab==='course'?<CoursePanel state={campaign} onLab={()=>{setTab('bench');setBenchMode('courseLabs');}}/>:tab==='side'?<CafeQuest state={s} onAction={action=>run({type:'cafeQuest',action})}/>:tab==='progress'?<Progress state={campaign} onPractice={startPractice} onCafe={()=>{if(!practice)setTab('side');}} onCourse={()=>setTab('course')} onCompat={()=>{setTab('bench');setBenchMode('compat');}} onPurchase={()=>{setTab('purchase');setDialog('');}}/>:tab==='inventory'?<div className="card inventory">
      <span className="kicker">ЛИЧНЫЙ НАБОР · ИГРОВЫЕ РУБЛИ</span><h2>Инструменты и каталог</h2>
      <div className="inventory-row"><span className="item-icon">V⎓</span><div><b>Мультиметр СТО</b><small>Общий инструмент, доступен бесплатно</small></div></div>
      <div className="inventory-row"><span className="item-icon lamp-icon">◉</span><div><b>Контрольная лампа 12 В</b><small data-testid="lamp-owned">{s.ownedLamp?'В твоём наборе':'Не приобретена'}</small></div></div>
      {!s.shopKnown?<p>Каталог пока закрыт. Выйди во двор, пройди через боковую калитку на улицу Мира, зайди в «Радиатор» и поговори с Сергеем.</p>:<><p>Сергей: лампа полезна для отдельной нагрузочной проверки учебной цепи фар. Она не заменяет измерение мультиметром.</p><button className="primary" disabled={!!s.ownedLamp||s.cash<LAMP_PRICE} onClick={()=>run({type:'buyLamp'})}>{s.ownedLamp?'Уже куплена':`Купить контрольную лампу · ${LAMP_PRICE} ₽`}</button>{!s.ownedLamp&&s.cash<LAMP_PRICE&&<p className="tiny">Пока не хватает игровых рублей. Заказы не требуют покупки.</p>}</>}
      <button className="secondary" onClick={()=>{setTab('bench');setBenchMode('compat');}}>Донорский каталог · Колхозим по уму</button><button className="secondary" onClick={()=>setTab('order')}>Вернуться к заказу</button></div>:tab==='bench'?<><div className="lab-mode-grid"><button className={benchMode==='voltage'?'active-control':''} onClick={()=>setBenchMode('voltage')}>Падение напряжения</button><button className={benchMode==='protection'?'active-control':''} onClick={()=>setBenchMode('protection')} >Защита F2</button><button className={benchMode==='advanced'?'selected active-control':''} onClick={()=>setBenchMode('advanced')}>Лаборатория</button><button className={benchMode==='career'?'active-control':''} onClick={()=>setBenchMode('career')}>Калибровка</button><button className={benchMode==='courseLabs'?'active-control':''} onClick={()=>setBenchMode('courseLabs')}>Лабораторные курса</button><button className={benchMode==='compat'?'active-control':''} onClick={()=>setBenchMode('compat')}>Колхозим по уму</button></div>{benchMode==='voltage'?<Bench/>:benchMode==='protection'?<ProtectionBench/>:benchMode==='career'?<TuningCareer state={s} onAction={action=>run({type:'tuningCareer',action})}/>:benchMode==='compat'?<CompatCareerPanel state={s} onAction={action=>run({type:'compatCareer',action})}/>:benchMode==='courseLabs'?<CourseLabs completed={s.courseBadges||[]} onComplete={lab=>run({type:'completeCourseLab',lab})}/>:<AdvancedLab completed={s.advancedBadges||[]} onComplete={lab=>run({type:'completeLab',lab})}/>}</>:tab==='journal'?<div className="card journal">
     <h2>Записанные измерения</h2>{sensor?<ol>{(s.sensor||[]).map((r,i)=><li key={i}><span>{sensorRecordText(r)}</span><small>{r.afterRepair?'после':'до'}</small></li>)}</ol>:body?<ol>{(s.body||[]).map((r,i)=><li key={i}><span>{bodyRecordText(r)}</span><small>{r.afterRepair?'после':'до'}</small></li>)}</ol>:charge?<ol>{(s.charge||[]).map((r,i)=><li key={i}><span>{chargeRecordText(r)}</span><small>{r.afterRepair?'после':'до'}</small></li>)}</ol>:sleep?<ol>{(s.sleep||[]).map((r,i)=><li key={i}><span>{sleepRecordText(r)}</span><small>{r.minutes} мин · {r.afterRepair?'после':'до'}</small></li>)}</ol>:signal?<ol>{(s.signal||[]).map((r,i)=><li key={i}><span>{signalRecordText(r)}</span><small>{r.afterRepair?'после':'до'} ремонта</small></li>)}</ol>:mixture?<ol>{(s.mixture||[]).map((r,i)=><li key={i}><span>{recordText(r)}</span><small>{r.afterRepair?'после':'до'} ремонта</small></li>)}</ol>:s.readings.length===0?<p>Пока нет записей. Сними показания мультиметра.</p>:<ol>{s.readings.map((m,i)=><li key={i}><strong>{m.value.toFixed(2)} В</strong><span>{POINTS[m.red]} → {POINTS[m.black]}</span><small>{m.lights?'под нагрузкой':'без нагрузки'} · {m.afterRepair?'после':'до'} ремонта</small></li>)}</ol>}
     <button className="secondary" onClick={()=>setTab('order')}>Вернуться к заказу</button>
    </div>:<>
     <div className="card order"><span className="kicker">ИГОРЬ САНЫЧ · МАСТЕР</span>
      {practice&&<div className="task"><b>Тренировка без начисления XP</b><span>Основной заказ и архив защищены. <button className="secondary" onClick={exitPractice}>Выйти из практики</button></span></div>}
      <h2>{s.phase==='intro'?'Добро пожаловать':complaint(s.variant)}</h2><div className="task" data-testid="client-card"><b>{customerFor(s.seed)[0]} · {customerFor(s.seed)[1]}</b><span>«{customerFor(s.seed)[3]}»</span></div>
      <p>{s.phase==='intro'?(completedSeeds(campaign).length?'«Следующая машина в боксе. Сначала поговори с клиентом и выбери приборы».':'«Ну, программист, попробуем отладку с щупами. Клиент ждёт машину. Не гадай — докажи».'):sensor?'Клиент: «Сканер ругается на вход A. Неужели блок управления? Хочу знать до замены».':body?'Клиент: «Стекло работает ненадёжно, не хочу покупать мотор вслепую».':charge?'Клиент: «После поездки аккумулятор слабый, причину не знаем».':sleep?'Клиент: «После стоянки аккумулятор опять сел, хотя недавно проверяли».':signal?'Клиент: «Двигатель работает неровно, причину не знаем».':mixture?'Клиент: «Мотор работает неровно, появилось сообщение о бедной смеси».':relay?'Клиент: «Обе фары не работают, выключатель нажимаю».':starting?'Клиент: «Стартер крутит вяло. Причина пока неизвестна».':isOpenCase(s.variant)?'Клиент: «Правая фара совсем не горит, лампу уже проверили».':'Клиент: «Лампочку уже менял, всё равно горит тусклее левой».'}</p>
      {s.phase==='intro'&&<button className="primary" onClick={()=>run({type:'start',seed:s.seed})}>{completedSeeds(campaign).length?'Принять заказ':'Принять первый заказ'}</button>}
      {s.phase!=='intro'&&s.phase!=='done'&&<button className="secondary" onClick={()=>setTab('scheme')}>Схема текущего заказа</button>}
      {s.phase==='diagnose'&&<div className="task"><strong>Установи причину</strong><span>{sensor?'Сравни источник, обе опоры, массы и сигналы до/после соединений в двух положениях.':body?'Сравни напряжение, ток и движение в двух положениях двери; отдельно проверь направляющую.':charge?'Сравни DC в трёх состояниях, выход источника и пульсации под нагрузкой.':sleep?'Измерь ток до и после ожидания, статус сети и падение на каждой учебной ветви.':signal?'Запиши два канала осциллографа, вклад цилиндров и независимый условный контроль.':mixture?'Сравни два режима сканера, три участка герметичности и учебный индекс подачи.':relay?'Проверь питание силового контакта, выход и управляющий вход катушки при команде.':starting?'Сравни напряжение АКБ без нагрузки и при учебном пуске, затем измерь падение на силовых участках.':'Включи фары. Локализуй потери или разрыв по измерениям.'}</span></div>}
      {s.phase==='repair'&&<div className="task"><strong>Ремонт разрешён</strong><span>{sensor?'Останови учебные датчики и отключи питание. Устрани только подтверждённую причину.':body?'Останови и изолируй учебный привод, затем устрани согласованную причину.':charge?'Останови модель и отключи питание, затем устрани согласованную причину.':sleep?'Отключи учебное питание и устрани подтверждённую причину.':signal?'Останови и изолируй модель. Выполни согласованный виртуальный ремонт или передачу механику.':mixture?'Останови учебный двигатель и отключи питание. Устрани согласованный дефект.':starting?'Останови учебный пуск, сними щупы, отключи учебное питание. Устрани согласованный дефект (зелёная метка в 3D или кнопка).':'Выключи фары, сними щупы, отключи учебное питание. Устрани согласованный дефект.'}</span></div>}
      {s.phase==='retest'&&<div className="task"><strong>Проверь работу</strong><span>{sensor?'Повтори все группы наблюдений в двух положениях; проверь оба входа.':body?'Повтори независимый контроль и электрические наблюдения в обеих позициях.':charge?'Повтори штатные записи покоя, холостого и нагрузочного режима.':sleep?'Подключи питание, дождись сна, снова запиши общий ток, статус и три mV.':signal?'После виртуального устранения причины повтори все три сравнительные записи.':mixture?'Повтори герметичность при отключении, затем параметры обоих режимов и индекс подачи на работающей модели.':starting?'Подключи питание, повтори учебный пуск, запиши напряжение между клеммой стартера и массой двигателя.':'Подключи питание, включи фары, измерь напряжение между точками правой фары, запиши результат.'}</span></div>}
      {s.phase==='done'&&<div className="success"><b>✓ Заказ завершён</b><span>Диагноз подтверждён измерением, ремонт проверен.</span>{practice?<button className="primary" onClick={exitPractice}>Вернуться к основной смене</button>:available.length? <><label className="tiny">Следующий клиент<select aria-label="Выбор следующего заказа" value={chosen} onChange={e=>setNextChoice(Number(e.target.value))}>{available.map(i=><option key={i} value={i}>№{i+1} · {complaint(FAULTS[i])}</option>)}</select></label><button className="primary" onClick={()=>{setTab('order');run({type:'nextOrder',seed:chosen});setNextChoice(null);}}>Следующий заказ</button></>:<span data-testid="campaign-end">Первые {FAULTS.length} заказов завершены. Новые системы появятся в следующих сборках. Стенд остаётся доступным.</span>}</div>}
     </div>
     {s.phase!=='intro'&&s.phase!=='done'&&(sensor?<SensorOrder state={s} run={run}/>:body?<BodyOrder state={s} run={run}/>:charge?<ChargeOrder state={s} run={run}/>:sleep?<SleepOrder state={s} run={run}/>:signal?<SignalOrder state={s} run={run}/>:mixture?<MixtureOrder state={s} run={run}/>:<>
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
    <footer><span data-testid="save-status" role="status">{practice?'Прогресс карьеры защищён · ':''}{saveStatus}</span><button className="text-button" onClick={exportSave}>Скачать сохранение</button>{conflictCopy&&<button className="text-button" onClick={()=>download(JSON.stringify(conflictCopy,null,2),'contact-conflict-copy.json')}>Скачать копию до конфликта</button>}<label className="text-button">Загрузить сохранение<input aria-label="Загрузить сохранение" type="file" disabled={writerMode==='waiting'} accept="application/json,.json" onChange={e=>{const file=e.target.files?.[0];if(file)void importSave(file);e.target.value='';}}/></label>{blocked.current&&<button className="text-button" onClick={exportOld}>Скачать нечитаемую копию</button>}{!practice&&campaign.xp===0&&!completedSeeds(campaign).length&&!campaign.recoveredIntro&&<button data-testid="recover-intro" className="text-button" disabled={writerMode==='waiting'} onClick={()=>{if(window.confirm('Восстановить четыре ранее пройденных заказа фар? 400 XP и 6000 игровых ₽ до учёта покупок. Измерений в архиве не будет.')){run({type:'recoverIntro'});setTab('order');}}}>Восстановить 4 вводных заказа</button>}{practice?<button className="text-button" onClick={exitPractice}>Выйти из тренировки</button>:<button className="text-button" disabled={writerMode==='waiting'} onClick={()=>{if(window.confirm('Начать заново? Текущий локальный прогресс будет сброшен.')){setTab('order');setNextChoice(null);run({type:'reset',seed:0});}}}>Новая игра</button>}</footer>
   </aside>
  </div>
  <div className="bottom-note">WEB FIRST · вертикальный срез 2.6 · учебная симуляция не заменяет заводскую документацию</div>
 </main>
}
