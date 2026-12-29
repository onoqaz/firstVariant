import {useEffect,useState,type KeyboardEvent} from 'react';
import {motorInitial,motorMove,motorCanRecord,type MotorAction,type MotorPort,type MotorLead} from './motorPuzzle';
import './MotorTester.css';
const portX:Record<MotorPort,number>={marker:52,contribution:159,aux:267};
const ports:[MotorPort,string][]=[['marker','Метка фазы'],['contribution','Отчёт вклада'],['aux','Резерв']];
const leads:[MotorLead,string,string][]=[['S','Синхр.','#91d8eb'],['C','Вклад','#f0c477']];
export default function MotorTester({active,values,onRecord}:{active:boolean;values:number[];onRecord:()=>void}){
 const [s,set]=useState(motorInitial);
 useEffect(()=>{if(!active)set(prev=>({...prev,captured:false}));},[active]);
 const go=(a:MotorAction)=>set(prev=>motorMove(prev,a,active));
 const press=(e:KeyboardEvent,f:()=>void)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();f();}};
 const ready=motorCanRecord(s,active);
 return <section className="scope-secondary motor-fixture" data-testid="motor-tester"><h4>Мотортестер · сравнительный вклад</h4><p>Два независимых входа модели: фазовая метка и сравнимый отчёт вклада. Индекс около 100 — база данной машины, не давление компрессии.</p>
 <svg className="motor-wires" viewBox="0 0 320 130" role="group" aria-label="Подключение двух каналов мотортестера">
 <rect x="9" y="4" width="302" height="36" rx="6" fill="#34474a" stroke="#6b8181"/>
 {leads.map(([id,label,color],i)=>{const x=i?215:105,port=s[id];return <g key={id}>{port&&<path d={`M${x} 37 C${x} 66 ${portX[port]} 53 ${portX[port]} 85`} stroke={color} strokeWidth="3" strokeDasharray={id==='C'?'6 2':undefined} fill="none"/>}<g role="button" tabIndex={0} aria-label={'Канал '+label} data-testid={'motor-lead-'+id} onClick={()=>go({type:'lead',lead:id})} onKeyDown={e=>press(e,()=>go({type:'lead',lead:id}))}><rect x={x-43} y="8" width="86" height="28" rx="5" stroke={color} strokeWidth={s.lead===id?2.5:1} fill={s.lead===id?'#526061':'#142d32'}/><text x={x} y="26" textAnchor="middle" fontSize="11" fill={color}>{label}</text></g></g>})}
 <path d="M19 98H301V63H19Z" fill="#182d33" stroke="#4c676a"/>
 {ports.map(([id,label])=><g key={id} data-testid={'motor-port-'+id} role="button" tabIndex={0} aria-label={label} onClick={()=>go({type:'port',port:id})} onKeyDown={e=>press(e,()=>go({type:'port',port:id}))}><rect x={portX[id]-43} y="61" width="86" height="61" rx="5" fill="transparent"/><circle cx={portX[id]} cy="85" r="9" fill="#253e45" stroke={s.S===id?'#91d8eb':s.C===id?'#f0c477':'#9ab5ac'} strokeWidth="3"/><text x={portX[id]} y="117" textAnchor="middle" fill="#dce7d8" fontSize="10">{label}</text></g>)}
 </svg>
 <div className="control-grid"><button data-testid="motor-mode-relative" aria-pressed={s.mode==='relative'} className={s.mode==='relative'?'active-control':''} onClick={()=>go({type:'mode',mode:'relative'})}>Относительный вклад</button><button data-testid="motor-mode-pressure" aria-pressed={s.mode==='pressure'} className={s.mode==='pressure'?'active-control':''} onClick={()=>go({type:'mode',mode:'pressure'})}>Давление</button></div>
 <button data-testid="motor-capture" onClick={()=>go({type:'capture'})}>Запустить сравнение</button>
 <p data-testid="motor-message" className="tiny" aria-live="polite">{s.note}</p>
 <svg className="scope-plot motor-display" viewBox="0 0 320 124" role="img" aria-label="Относительный вклад цилиндров, модельный индекс"><line x1="10" x2="310" y1="26" y2="26" strokeDasharray="4 3"/><text x="308" y="18" textAnchor="end">База 100</text>{values.map((val,i)=>{const v=ready?val:0;return <g key={i}><rect x={21+i*76} y={96-v*.7} width="34" height={v*.7} rx="3" fill="#9dc3ad"/><text x={38+i*76} y={ready?Math.max(11,90-v*.7):85} textAnchor="middle">{ready?v:'—'}</text><text x={38+i*76} y="112" textAnchor="middle">Цил. {i+1}</text></g>})}</svg>
 <button disabled={!ready} data-testid="motor-record" onClick={onRecord}>Записать сравнительный вклад</button></section>;
}
