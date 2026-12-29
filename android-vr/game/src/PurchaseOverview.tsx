import type {KeyboardEvent} from 'react';
import {PURCHASE_LABELS,type PurchaseJob,type PurchaseSource} from './purchaseCareer';
import './PurchaseOverview.css';
const spots:[PurchaseSource,string,number,number,string][]=[
 ['offer','Продавец',49,75,'Р'],
 ['condition','Автомобиль',162,106,'О'],
 ['history','Папка',247,59,'И'],
 ['scan','Отчёт сканера',285,89,'Д'],
 ['cost','Смета',246,121,'С']
];
export default function PurchaseOverview({job,observed,onObserve}:{job:PurchaseJob;observed:PurchaseSource[];onObserve:(source:PurchaseSource)=>void}){
 const paint=job.id==='P-02'?'#648578':job.id==='P-03'?'#884e5c':'#80999b';
 const key=(e:KeyboardEvent,f:()=>void)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();f();}};
 return <section className="purchase-overview" data-testid="purchase-overview"><header><b>Площадка осмотра</b><span>Получено {observed.length}/5</span></header>
 <svg viewBox="0 0 340 170" role="group" aria-label="Площадка с автомобилем, продавцом и независимыми документами">
 <rect x="2" y="2" width="336" height="166" rx="7" fill="#28393d" stroke="#617874"/><path d="M17 42L72 15H312L330 143H14Z" fill="#3a494b" stroke="#758682"/>
 <path d="M76 31L53 139M211 31L209 143" stroke="#a79767" strokeWidth="2" strokeDasharray="7 5"/>
 <g><ellipse cx="164" cy="132" rx="61" ry="10" fill="#1d2c30"/><path d="M96 101L111 78L131 43H184L213 81L226 106V130H95Z" fill={paint} stroke="#c1d0c2" strokeWidth="2"/><path d="M118 77L138 49H179L201 77Z" fill="#29434a" stroke="#9badac"/><path d="M100 103H222M107 86H215" stroke="#bcc5b1"/><rect x="105" y="110" width="26" height="9" rx="3" fill="#ddcba3"/><rect x="194" y="110" width="26" height="9" rx="3" fill="#ddcba3"/><path d="M99 123H223" stroke="#24353d" strokeWidth="8"/><rect x="150" y="125" width="28" height="8" rx="1" fill="#e2dfc5"/></g>
 <g><circle cx="49" cy="43" r="10" fill="#bb9470"/><path d="M37 57H61L67 91H31Z" fill="#6e7459" stroke="#a5a98b"/><path d="M41 90V109m17-19v19" stroke="#25383e" strokeWidth="8"/></g>
 <g><rect x="228" y="34" width="88" height="104" rx="4" fill="#6c6050" stroke="#b2a78c"/><rect x="234" y="45" width="31" height="25" rx="2" fill="#d8c8a4" stroke="#efe1bf"/><path d="M239 50H259M239 56H259M239 62H251" stroke="#7f7767"/><rect x="272" y="77" width="30" height="25" rx="3" fill="#334f53" stroke="#899c8e"/><rect x="277" y="82" width="20" height="11" rx="2" fill="#b1c8af"/><rect x="233" y="110" width="30" height="25" rx="2" fill="#e0d8b7" stroke="#f2e8cc"/><path d="M238 116H257M238 122H257M238 128H251" stroke="#7f7767"/></g>
 {spots.map(([id,label,x,y,icon])=><g key={id} data-testid={'purchase-map-'+id} role="button" tabIndex={0} aria-label={PURCHASE_LABELS[id]} onClick={()=>onObserve(id)} onKeyDown={e=>key(e,()=>onObserve(id))}>
  <rect x={x-20} y={y-21} width="40" height="42" rx="6" fill="transparent"/>
  <circle cx={x} cy={y} r="12" fill={observed.includes(id)?'#3f6c58':'#394f54'} stroke={observed.includes(id)?'#9dc9a7':'#d7bf85'} strokeWidth="2"/>
  <text x={x} y={y+4} textAnchor="middle" fill="#e8e3d0" fontSize="11" fontWeight="bold">{observed.includes(id)?'✓':icon}</text>
  <text x={id==='scan'?x-6:x} y={id==='scan'?y+19:id==='cost'?y+25:y+20} textAnchor="middle" fill="#e4e6d7" fontSize="9">{label}</text>
 </g>)}
 </svg><p>Коснись объекта, чтобы открыть тот же независимый источник. Отмечен факт получения, а не оценка добросовестности продавца.</p></section>;
}
