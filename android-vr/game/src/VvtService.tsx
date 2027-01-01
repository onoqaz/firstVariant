import type {Action,GameState,Fault} from './model';
import {VVT_PARTS,vvtProfile,isDualVvtCase,vvtPartLabel,vvtResult,type VvtPart,type VvtAction} from './vvtWork';
import type {ReactNode} from 'react';

// Compact local service only. The actual measured points and instrument
// remain in the world and the schematic is read-only.
export function VvtReference({fault='toyotaVvtCoilOpen'}:{fault?:Fault}={}){
 const profile=vvtProfile(fault);
 if(isDualVvtCase(fault))return <svg viewBox="0 0 320 205" className="harness-route" role="img" aria-label="AVCS: отдельные каналы впуска и выпуска">
  <rect x="8" y="8" width="304" height="189" rx="9" fill="#192d32" stroke="#91aaa3"/>
  <text x="160" y="27" textAnchor="middle" fontSize="12">Цель → команда → масло → фаза</text>
  {profile.channels.map((channel,i)=>{const y=46+i*68;return <g key={channel.id}>
   <text x="18" y={y} fontSize="12">{channel.label}</text>
   {['ЭБУ','OCV','Муфта','CMP'].map((label,j)=><g key={label}><rect x={18+j*73} y={y+7} width="65" height="31" rx="4" fill="#344c4b" stroke="#a7c3bc"/><text x={50+j*73} y={y+27} textAnchor="middle" fontSize="12">{label}</text>{j!==3&&<path d={`M${83+j*73} ${y+22}h8`} stroke="#d8c497" strokeWidth="2"/>}</g>)}
   <path d={`M270 ${y+40}v8H50v-8`} stroke="#8dbeb3" fill="none" strokeDasharray="3 3"/>
  </g>;})}
  <text x="18" y="187" fontSize="10">Условная система · без OEM распиновки</text>
 </svg>;

 return <svg viewBox="0 0 320 220" className="harness-route" role="img" aria-label="Двухпозиционный VVT: электрическая команда и механический отклик">
  <rect x="12" y="20" width="296" height="188" rx="9" fill="#192d32" stroke="#91aaa3"/>
  <rect x="24" y="44" width="72" height="48" rx="6" fill="#344c4b"/><text x="60" y="63" textAnchor="middle">ЭБУ</text><text x="60" y="79" textAnchor="middle" fontSize="10">команда</text>
  <path d="M96 68H138M182 68H238" stroke="#c3b279" strokeWidth="4"/><rect x="138" y="49" width="44" height="38" rx="5" fill="#957a49" stroke="#e1c78a"/><path d="M145 68q5-17 10 0t10 0t10 0" stroke="#4c4738" fill="none" strokeWidth="2"/><text x="160" y="106" textAnchor="middle" fontSize="11">Обмотка</text>
  <rect x="238" y="44" width="58" height="48" rx="6" fill="#536464"/><text x="267" y="64" textAnchor="middle">Питание</text><text x="267" y="80" textAnchor="middle" fontSize="10">цепи</text>
  <path d="M160 110V142H222" stroke="#8dbeb3" strokeWidth="3" strokeDasharray="5 4"/><circle cx="250" cy="154" r="25" fill="#4b625e" stroke="#aabeb0" strokeWidth="2"/><path d="M250 139V154L265 161" fill="none" stroke="#d8c497" strokeWidth="4"/><text x="250" y="192" textAnchor="middle" fontSize="11">Муфта</text>
  <text x="25" y="153" fontSize="11">Клапан направляет масло</text><text x="25" y="174" fontSize="11">Две условные позиции</text><text x="25" y="191" fontSize="10">Без OEM распиновки</text>
 </svg>;
}
export default function VvtService({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 const w=s.vvtWork;if(!w)return null;const dual=isDualVvtCase(s.variant),profile=vvtProfile(s.variant),live=vvtResult(w,!!s.isolated,s.variant);
 const send=(action:VvtAction)=>run({type:'vvtWork',action});
 const node=(part:VvtPart,children:ReactNode)=><g role="button" tabIndex={0} aria-label={'Снять '+vvtPartLabel(s.variant,part).toLowerCase()} data-testid={'vvt-part-'+part} onClick={()=>send({type:'remove',part})} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();send({type:'remove',part});}}}>{children}</g>;
 return <section className="card controls" data-testid="vvt-service">
  <h3>{dual?'Клапан и муфта выпуска · AVCS':'Клапан VVT и муфта'}</h3>{dual&&<p className="tiny">Сухая учебная модель одного ряда цилиндров. Не реальная разборка ГРМ.</p>}{dual&&live.active&&<><p data-testid="avcs-popup-readout">Факт / цель (условно): {live.channels.map(c=>c.label+' '+c.actual+'/'+c.target).join(' · ')}</p><p data-testid="avcs-flow">Независимый архив потока модели: {live.channels.map(c=>c.label+' '+(c.flow?'есть':'нет')).join(' · ')}</p></>}
  <p data-testid="vvt-service-state">{s.isolated?'Питание отключено':'Питание подключено'} · {w.unplugged?'Разъём отделён':'Разъём соединён'}</p>
  <button data-testid="vvt-service-mode" aria-pressed={!!s.isolated} disabled={!!w.removed} onClick={()=>run({type:'servicePower'})}>{s.isolated?'Соединить разъём и подать питание':'Сервисный режим · остановить, снять щупы, отделить разъём'}</button>
  <svg viewBox="0 0 320 152" className="harness-route connector-graphic" aria-label="Сухая модель клапана и фазорегулятора">
    <rect x="8" y="8" width="304" height="136" rx="9" fill="#2b4043" stroke="#9aafaa"/>
    {w.removed==='valve'?<rect x="22" y="35" width="133" height="80" rx="8" fill="#17282a" stroke="#887e5f" strokeDasharray="4 4"/>:node('valve',<><rect x="24" y="50" width="109" height="43" rx="9" fill="#677973" stroke="#ced8c4"/><rect x="30" y="40" width="50" height="13" rx="4" fill="#a58b58"/><rect x="125" y="58" width="25" height="28" rx="5" fill="#92a095"/><text x="90" y="121" textAnchor="middle" fontSize="13">{dual?'Клапан выпуска':'Клапан VVT'}</text><rect x="22" y="31" width="135" height="99" fill="transparent"/></>)}
    {w.removed==='phaser'?<rect x="175" y="35" width="122" height="80" rx="8" fill="#17282a" stroke="#887e5f" strokeDasharray="4 4"/>:node('phaser',<><circle cx="235" cy="72" r="41" fill="#677973" stroke="#d4dbca" strokeWidth="3"/><circle cx="235" cy="72" r="19" fill="#354b4b"/><path d="M235 40V60M205 73H224M235 83V104M246 72H265" stroke="#c9b884" strokeWidth="5"/><text x="235" y="131" textAnchor="middle" fontSize="13">Муфта</text><rect x="178" y="23" width="115" height="111" fill="transparent"/></>)}
  </svg>
  {w.removed&&<div className="control-grid"><button data-testid="vvt-install-new" onClick={()=>send({type:'replace'})}>Установить {VVT_PARTS[w.removed].replacement}</button><button data-testid="vvt-install-old" onClick={()=>send({type:'reinstall'})}>Вернуть прежнюю деталь</button></div>}
  <p className="tiny">Щупы — на физические точки. {dual?'Рабочие точки архива — в HUD.':'Режимы двигателя — в HUD.'} Сухая модель, не заводская инструкция.</p>
  <a href={profile.source} target="_blank" rel="noopener noreferrer">{profile.sourceLabel}</a>
 </section>;
}
