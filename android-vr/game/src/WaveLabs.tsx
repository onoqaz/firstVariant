import {useReducer,useState} from 'react';
import LabMeter,{LabTerminal,labRecordText} from './LabMeter';
import {labMeterInitial,labMeterReduce,labPair,labCanonical,labValueText,type LabMeterState,type LabReading} from './labMeter';
import {PWM_IDS,PWM_PROFILE,pwmMetrics,REVERSE_IDS,reverseFixture,labReady,type PwmId,type ReverseId} from './waveLab';
import type {CourseLabId} from './courseCoverage';
export default function WaveLabs({kind,completed,onComplete}:{kind:'pwm'|'reverse';completed:CourseLabId[];onComplete:(id:CourseLabId)=>void}){
 const [pwm,setPwm]=useState<PwmId>('half'),[rev,setRev]=useState<ReverseId>('00');
 const [pwReads,setPwReads]=useState<PwmId[]>([]),[rReads,setRReads]=useState<Partial<Record<ReverseId,Partial<Record<'a'|'b'|'delta',number>>>>>({});
 const [meter,dispatch]=useReducer(labMeterReduce,undefined,labMeterInitial),[records,setRecords]=useState<string[]>([]);
 const [answer,setAnswer]=useState(''),[msg,setMsg]=useState('Запиши все режимы, затем объясни различие.');
 const m=pwmMetrics(pwm),r=reverseFixture(rev),isPwm=kind==='pwm';
 const choose=(value:string)=>{setAnswer(value);setMsg('Ответ записан; сравни данные и завершай лабораторную.');};
 const completedStates=REVERSE_IDS.filter(id=>['a','b','delta'].every(k=>rReads[id]?.[k as 'a'|'b'|'delta']!==undefined));
 const ready=isPwm?labReady(PWM_IDS,pwReads,answer==='rms'):labReady(REVERSE_IDS,completedStates,answer==='both');
 const points={source:'1 · источник',a:'A · вывод мотора',b:'B · вывод мотора',gnd:'2 · общая опора'};
 const recordReverse=(value:LabReading,s:LabMeterState)=>{
  setRecords(old=>[...new Set([...old,'K1='+rev[0]+' K2='+rev[1]+' · '+labRecordText(value,s,points)])]);
  const field=labPair(s,'a','gnd')?'a':labPair(s,'b','gnd')?'b':labPair(s,'a','b')?'delta':null;
  if(!field){setMsg('Записано '+labValueText(value)+'. Для зачёта нужны A−0, B−0 и A−B.');return;}
  const norm=labCanonical(s,field==='b'?'b':'a',value.value);
  setRReads(old=>({...old,[rev]:{...old[rev],[field]:norm}}));
  setMsg('Подтверждено '+(field==='a'?'A−0':field==='b'?'B−0':'A−B')+' · '+norm.toFixed(2)+' В.');
 };
 const shown=(key:'a'|'b'|'delta')=>rReads[rev]?.[key]===undefined?'—':String(rReads[rev]![key]);
 const waveform=Array.from({length:3},(_,i)=>{const start=35+90*i,high=112-m.high*6.8,mid=start+90*m.duty;return m.duty===1?`M${start} ${high} H${start+90}`:`M${start} 112 V${high} H${mid} V112 H${start+90}`;}).join(' ');
 return <div className="card course-labs">
 <span className="kicker">М02 · ЛАБОРАТОРНАЯ {isPwm?'№8':'№4'}</span><h2>{isPwm?'ШИМ: среднее и RMS':'Два перекидных реле и реверс'}</h2>
 <p>{isPwm?'Расчётное упражнение: сравни заданные идеальные прямоугольные сигналы, а не измерение щупами. Расчёт средней и действующей величины не определяет ток реального двигателя.':'В идеальной статической модели каждый вывод соединён с 12 В либо 0 В; это не реальные коммутации и не инструкция по подключению мотора.'}</p>
 {isPwm?<><svg className="scope-plot" viewBox="0 0 325 150" role="img" aria-label="Учебная форма сигнала ШИМ"><path d="M35 20V112H310" stroke="#a4b9b4" fill="none"/><path d={waveform} fill="none" stroke="#f0d38a" strokeWidth="2"/><text x="3" y="30">12,4</text><text x="19" y="115">0</text><text x="35" y="134">0</text><text x="125" y="134">5</text><text x="215" y="134">10</text><text x="280" y="134">15 мс</text></svg>
 <div className="lab-options">{PWM_IDS.map(id=><button key={id} className={pwm===id?'active-control':''} onClick={()=>setPwm(id)}>{PWM_PROFILE[id].label}</button>)}</div>
 <div className="task" data-testid="wave-metrics"><b>Среднее {m.average.toFixed(2)} В · RMS {m.rms.toFixed(2)} В</b><span>{m.duty===1?'Постоянный уровень: импульсов нет, 200 Гц только окно сравнения.':`Период ${m.periodMs.toFixed(2)} мс · импульс ${m.highMs.toFixed(2)} мс · ${m.hz} Гц`}</span></div>
 <button className="primary" onClick={()=>{setPwReads([...new Set([...pwReads,pwm])]);setMsg('Записана форма '+m.label);}}>Записать форму и величины</button>
 <ol className="known-list">{pwReads.map(id=>{const f=pwmMetrics(id);return <li key={id}>{f.label}: среднее {f.average.toFixed(2)} В, RMS {f.rms.toFixed(2)} В</li>})}</ol>
 <h3>Одинаковое среднее 6,2 В — что следует?</h3><div className="lab-options"><button className={answer==='same'?'active-control':''} onClick={()=>choose('same')}>Сигналы одинаковы, ток мотора одинаков</button><button className={answer==='rms'?'active-control':''} onClick={()=>choose('rms')}>RMS и форма отличаются; ток мотора не доказан</button></div></>:
 <><svg className="scope-plot lab-wiring" viewBox="0 0 325 150" role="img" aria-label="Условные потенциалы A и B"><path d="M35 22H287M35 125H287" stroke="#a4b9b4" fill="none"/><text x="6" y="19">12 В</text><text x="9" y="140">0 В</text><path d={rev[0]==='1'?'M85 22V72H130':'M85 125V72H130'} stroke="#e8bd73" strokeWidth="3" fill="none"/><path d={rev[1]==='1'?'M242 22V72H195':'M242 125V72H195'} stroke="#8ec6c4" strokeWidth="3" fill="none"/><circle cx="162.5" cy="72" r="31" fill="#334f55" stroke="#a4b9b4"/><text x="155" y="77">M</text>{([['source','1',50,22],['a','A',114,72],['b','B',211,72],['gnd','2',50,125]] as const).map(([id,label,x,y])=><LabTerminal key={id} {...{id,label,x,y}} state={meter} dispatch={dispatch}/>)}</svg>
 <div className="lab-options">{REVERSE_IDS.map(id=><button className={rev===id?'active-control':''} key={id} onClick={()=>setRev(id)}>K1={id[0]} · K2={id[1]}</button>)}</div><LabMeter state={meter} dispatch={dispatch} fixture={{points:{source:12,a:r.a,b:r.b,gnd:0}}} pointLabels={points} modes={['V','off']} onRecord={recordReverse} records={records}/>
 <div className="task" data-testid="reverse-metrics"><b>A {shown('a')} В · B {shown('b')} В · A−B {shown('delta')} В</b><span>Записано полных режимов {completedStates.length}/4. Каждый потенциал и разность измерь отдельной парой щупов.</span></div>
 <ol className="known-list">{completedStates.map(id=><li key={id}>{id}: A {rReads[id]?.a} В, B {rReads[id]?.b} В, A−B {rReads[id]?.delta} В</li>)}</ol>
 <h3>Почему 00 и 11 — не одно измерение?</h3><div className="lab-options"><button className={answer==='same'?'active-control':''} onClick={()=>choose('same')}>Ноль на моторе доказывает обесточивание</button><button className={answer==='both'?'active-control':''} onClick={()=>choose('both')}>Разность 0 В, но потенциалы различны</button></div></>}
 <button className="primary" onClick={()=>{if(ready){onComplete(kind);setMsg('✓ Доказательство сохранено в КПК.');}else setMsg('Нужны все режимы и верное объяснение.');}}>Завершить сравнение</button>
 <p className="message" data-testid="wave-lab-message">{msg}</p>{completed.includes(kind)&&<p className="success">✓ Лабораторная уже зачтена</p>}<p className="tiny">Вымышленная безопасная модель; никаких реальных подключений и универсальных норм.</p></div>;
}
