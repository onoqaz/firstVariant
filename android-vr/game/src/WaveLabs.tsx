import {useState} from 'react';
import {PWM_IDS,PWM_PROFILE,pwmMetrics,REVERSE_IDS,reverseFixture,labReady,type PwmId,type ReverseId} from './waveLab';
import type {CourseLabId} from './courseCoverage';
export default function WaveLabs({kind,completed,onComplete}:{kind:'pwm'|'reverse';completed:CourseLabId[];onComplete:(id:CourseLabId)=>void}){
 const [pwm,setPwm]=useState<PwmId>('half'),[rev,setRev]=useState<ReverseId>('00');
 const [pwReads,setPwReads]=useState<PwmId[]>([]),[rReads,setRReads]=useState<ReverseId[]>([]);
 const [answer,setAnswer]=useState(''),[msg,setMsg]=useState('Запиши все режимы, затем объясни различие.');
 const m=pwmMetrics(pwm),r=reverseFixture(rev),isPwm=kind==='pwm';
 const choose=(value:string)=>{setAnswer(value);setMsg('Ответ записан; сравни данные и завершай лабораторную.');};
 const ready=isPwm?labReady(PWM_IDS,pwReads,answer==='rms'):labReady(REVERSE_IDS,rReads,answer==='both');
 const waveform=Array.from({length:3},(_,i)=>{const start=35+90*i,high=112-m.high*6.8,mid=start+90*m.duty;return m.duty===1?`M${start} ${high} H${start+90}`:`M${start} 112 V${high} H${mid} V112 H${start+90}`;}).join(' ');
 return <div className="card course-labs">
 <span className="kicker">М02 · ЛАБОРАТОРНАЯ {isPwm?'№8':'№4'}</span><h2>{isPwm?'ШИМ: среднее и RMS':'Два перекидных реле и реверс'}</h2>
 <p>{isPwm?'Сравни идеальные прямоугольные сигналы. Расчёт средней и действующей величины не определяет ток реального двигателя.':'В идеальной статической модели каждый вывод соединён с 12 В либо 0 В; это не реальные коммутации и не инструкция по подключению мотора.'}</p>
 {isPwm?<><svg className="scope-plot" viewBox="0 0 325 150" role="img" aria-label="Учебная форма сигнала ШИМ"><path d="M35 20V112H310" stroke="#a4b9b4" fill="none"/><path d={waveform} fill="none" stroke="#f0d38a" strokeWidth="2"/><text x="3" y="30">12,4</text><text x="19" y="115">0</text><text x="35" y="134">0</text><text x="125" y="134">5</text><text x="215" y="134">10</text><text x="280" y="134">15 мс</text></svg>
 <div className="lab-options">{PWM_IDS.map(id=><button key={id} className={pwm===id?'active-control':''} onClick={()=>setPwm(id)}>{PWM_PROFILE[id].label}</button>)}</div>
 <div className="task" data-testid="wave-metrics"><b>Среднее {m.average.toFixed(2)} В · RMS {m.rms.toFixed(2)} В</b><span>{m.duty===1?'Постоянный уровень: импульсов нет, 200 Гц только окно сравнения.':`Период ${m.periodMs.toFixed(2)} мс · импульс ${m.highMs.toFixed(2)} мс · ${m.hz} Гц`}</span></div>
 <button className="primary" onClick={()=>{setPwReads([...new Set([...pwReads,pwm])]);setMsg('Записана форма '+m.label);}}>Записать форму и величины</button>
 <ol className="known-list">{pwReads.map(id=>{const f=pwmMetrics(id);return <li key={id}>{f.label}: среднее {f.average.toFixed(2)} В, RMS {f.rms.toFixed(2)} В</li>})}</ol>
 <h3>Одинаковое среднее 6,2 В — что следует?</h3><div className="lab-options"><button className={answer==='same'?'active-control':''} onClick={()=>choose('same')}>Сигналы одинаковы, ток мотора одинаков</button><button className={answer==='rms'?'active-control':''} onClick={()=>choose('rms')}>RMS и форма отличаются; ток мотора не доказан</button></div></>:
 <><svg className="scope-plot" viewBox="0 0 325 150" role="img" aria-label="Условные потенциалы A и B"><path d="M35 22H287M35 125H287" stroke="#a4b9b4" fill="none"/><text x="6" y="19">12 В</text><text x="9" y="140">0 В</text><path d={rev[0]==='1'?'M85 22V72H130':'M85 125V72H130'} stroke="#e8bd73" strokeWidth="3" fill="none"/><path d={rev[1]==='1'?'M242 22V72H195':'M242 125V72H195'} stroke="#8ec6c4" strokeWidth="3" fill="none"/><circle cx="162.5" cy="72" r="31" fill="#334f55" stroke="#a4b9b4"/><text x="155" y="77">M</text><text x="104" y="64">A</text><text x="207" y="64">B</text></svg>
 <div className="lab-options">{REVERSE_IDS.map(id=><button className={rev===id?'active-control':''} key={id} onClick={()=>setRev(id)}>K1={id[0]} · K2={id[1]}</button>)}</div><div className="task" data-testid="reverse-metrics"><b>A {r.a} В · B {r.b} В · A−B {r.delta} В</b><span>{r.relative}</span></div>
 <button className="primary" onClick={()=>{setRReads([...new Set([...rReads,rev])]);setMsg('Записаны оба потенциала '+rev);}}>Записать оба потенциала</button>
 <ol className="known-list">{rReads.map(id=>{const f=reverseFixture(id);return <li key={id}>{id}: A {f.a} В, B {f.b} В, A−B {f.delta} В</li>})}</ol>
 <h3>Почему 00 и 11 — не одно измерение?</h3><div className="lab-options"><button className={answer==='same'?'active-control':''} onClick={()=>choose('same')}>Ноль на моторе доказывает обесточивание</button><button className={answer==='both'?'active-control':''} onClick={()=>choose('both')}>Разность 0 В, но потенциалы различны</button></div></>}
 <button className="primary" onClick={()=>{if(ready){onComplete(kind);setMsg('✓ Доказательство сохранено в КПК.');}else setMsg('Нужны все режимы и верное объяснение.');}}>Завершить сравнение</button>
 <p className="message" data-testid="wave-lab-message">{msg}</p>{completed.includes(kind)&&<p className="success">✓ Лабораторная уже зачтена</p>}<p className="tiny">Вымышленная безопасная модель; никаких реальных подключений и универсальных норм.</p></div>;
}
