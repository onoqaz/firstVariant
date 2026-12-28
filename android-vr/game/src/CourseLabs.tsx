import {useReducer,useState} from 'react';
import LabMeter,{LabTerminal,labRecordText} from './LabMeter';
import {labMeterInitial,labMeterReduce,labPair,labCanonical,labValueText,type LabMeterState,type LabReading} from './labMeter';
import WaveLabs from './WaveLabs';
import SchematicPractice from './SchematicPractice';
import {dividerVoltage,pullupVoltage,type PullupMode,type CourseLabId} from './courseCoverage';
const modes:Record<PullupMode,string>={normal:'Нормальная модель',open:'Обрыв',short:'Условное КЗ'};
export default function CourseLabs({completed,onComplete}:{completed:CourseLabId[];onComplete:(id:CourseLabId)=>void}){
 const [tab,setTab]=useState<'divider'|'pullup'|'schemes'|'pwm'|'reverse'>('divider'),[r,setR]=useState(1000),[divReads,setDivReads]=useState<number[]>([]),[mode,setMode]=useState<PullupMode>('normal'),[pullReads,setPullReads]=useState<PullupMode[]>([]),[msg,setMsg]=useState('Лабораторные работы из модуля 02 исходного курса.');
 const [meter,dispatch]=useReducer(labMeterReduce,undefined,labMeterInitial),[records,setRecords]=useState<string[]>([]);
 const open=(t:typeof tab)=>{setTab(t);dispatch({type:'clear'});};
 const nav=<div className="control-grid"><button onClick={()=>open('divider')}>{completed.includes('divider')?'✓ ':''}Делитель NTC</button><button onClick={()=>open('pullup')}>{completed.includes('pullup')?'✓ ':''}Pull-Up ЭБУ</button><button onClick={()=>open('pwm')}>{completed.includes('pwm')?'✓ ':''}ШИМ · среднее/RMS</button><button onClick={()=>open('reverse')}>{completed.includes('reverse')?'✓ ':''}Реверс · реле</button><button onClick={()=>open('schemes')}>Чтение схем · М10–13</button></div>;
 if(tab==='pwm'||tab==='reverse')return <>{nav}<WaveLabs key={tab} kind={tab} completed={completed} onComplete={onComplete}/></>;
 if(tab==='schemes')return <div className="card course-labs"><button className="secondary" onClick={()=>open('divider')}>Вернуться к лабораторным М02</button><SchematicPractice completed={completed} onComplete={onComplete}/></div>;
 const v=tab==='divider'?dividerVoltage(12,1000,r):pullupVoltage(mode);
 const points={source:'1 · источник',mid:'2 · средняя точка',gnd:'3 · общая опора'};
 const prefix=tab==='divider'?'Делитель: ':'Pull-Up: ',context=tab==='divider'?r+' Ом':modes[mode];
 const record=(value:LabReading,s:LabMeterState)=>{
  setRecords(old=>[...new Set([...old,prefix+context+' · '+labRecordText(value,s,points)])]);
  if(!labPair(s,'mid','gnd')){setMsg('Записано '+labValueText(value)+'. Для зачёта сравни среднюю точку относительно общей опоры.');return;}
  const norm=labCanonical(s,'mid',value.value);
  if(tab==='divider')setDivReads(old=>[...new Set([...old,r])]);else setPullReads(old=>[...new Set([...old,mode])]);
  setMsg('Средняя точка относительно общей опоры: '+norm.toFixed(2)+' В · '+context+'.'); 
 };
 return <div className="card course-labs"><span className="kicker">ИСХОДНЫЙ КУРС · МОДУЛЬ 02</span>{nav}<h2>{tab==='divider'?'Лабораторная №5 — делитель':'Лабораторная №6 — подтяжка входа'}</h2>
 <p>{tab==='divider'?'Учебная схема из курса: источник 12 В, верхнее сопротивление 1 кОм, регулируемое нижнее плечо. Сравни напряжение средней точки.':'Учебный вход 5 В и подтяжка 10 кОм. В нормальном условии нижнее сопротивление 2,5 кОм. Сравни три состояния; 5 В на открытом входе не означает исправность датчика.'}</p>
 <svg className="scope-plot lab-wiring" viewBox="0 0 320 152" role="img" aria-label="Условный резистивный делитель"><path d="M35 19H150V33M150 56V76H255M150 99V122H35" stroke="#a4b9b4" strokeWidth="2" fill="none"/><rect x="143" y="33" width="15" height="23" fill="#c4a466"/><rect x="143" y="76" width="15" height="23" fill={tab==='pullup'&&mode==='open'?'#3c4d4a':'#80a9a0'}/><text x="20" y="15">{tab==='divider'?'12 В':'5 В'}</text><text x="168" y="48">{tab==='divider'?'1 кОм':'10 кОм'}</text><text x="168" y="92">{tab==='divider'?r+' Ом':mode==='normal'?'2,5 кОм':mode==='open'?'разрыв':'0 Ом'}</text><text x="224" y="67">Средняя</text><text x="20" y="143">0 В</text>{([['source','1',80,19],['mid','2',255,76],['gnd','3',80,122]] as const).map(([id,label,x,y])=><LabTerminal key={id} {...{id,label,x,y}} state={meter} dispatch={dispatch}/>)}</svg>
 {tab==='divider'?<div className="lab-options">{[0,1000,5000,10000].map(x=><button key={x} className={r===x?'active-control':''} onClick={()=>setR(x)}>{x} Ом</button>)}</div>:<div className="lab-options">{(Object.keys(modes) as PullupMode[]).map(k=><button key={k} className={mode===k?'active-control':''} onClick={()=>setMode(k)}>{modes[k]}</button>)}</div>}
 <LabMeter state={meter} dispatch={dispatch} fixture={{points:{source:tab==='divider'?12:5,mid:v,gnd:0}}} pointLabels={points} modes={['V','off']} onRecord={record} records={records.filter(x=>x.startsWith(prefix))}/>
 <p>Записано {tab==='divider'?divReads.length+'/4':pullReads.length+'/3'} состояния.</p>
 <button className="primary" onClick={()=>{if(tab==='divider'?divReads.length===4:pullReads.length===3){onComplete(tab);setMsg('✓ Лабораторная выполнена. Сравнение сохранено в карточке курса.');}else setMsg('Сначала запиши все предусмотренные состояния.');}}>Завершить лабораторную</button>
 <div className="message" data-testid="course-lab-message">{msg}</div><p className="tiny">Модель рассчитывает потенциалы, прибор измеряет их разность между выбранными точками. Показания не являются универсальными параметрами реальных ЭБУ.</p></div>;
}
