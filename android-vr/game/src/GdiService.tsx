import type {Action,GameState} from './model';
import {GDI,DPF,GDI_PARTS,type GdiPart,type GdiAction} from './gdiWork';
import type {ReactNode} from 'react';

export function GdiReference(){
 return <svg viewBox="0 0 320 218" className="harness-route" role="img" aria-label="GDI: две ступени подачи топлива">
  <rect x="12" y="12" width="296" height="194" rx="9" fill="#192d32" stroke="#91aaa3"/>
  <text x="25" y="35" fontSize="12">Низковольтная цепь питания</text><path d="M30 50H136V78" stroke="#d8bc79" fill="none" strokeWidth="3"/><circle cx="65" cy="50" r="5" fill="#e1c78a"/><circle cx="107" cy="50" r="5" fill="#e1c78a"/><text x="25" y="65" fontSize="10">до контакта</text><text x="108" y="65" fontSize="10">после</text>
  <rect x="22" y="84" width="46" height="52" rx="6" fill="#344c4b"/><text x="45" y="113" textAnchor="middle" fontSize="12">Бак</text>
  <rect x="92" y="80" width="88" height="60" rx="7" fill="#4b625e"/><text x="136" y="103" textAnchor="middle" fontSize="12">Эл. насос</text><text x="136" y="122" textAnchor="middle" fontSize="11">ступень 1</text>
  <rect x="205" y="80" width="91" height="60" rx="7" fill="#4b625e"/><text x="250" y="103" textAnchor="middle" fontSize="12">Мех. насос</text><text x="250" y="122" textAnchor="middle" fontSize="11">ступень 2</text>
  <path d="M68 110H92M180 110H205M250 140V160H73" fill="none" stroke="#9fc6ba" strokeWidth="4"/>
  <rect x="25" y="163" width="270" height="30" rx="5" fill="#344c4b"/><text x="160" y="181" textAnchor="middle" fontSize="12">Четыре форсунки · непосредственно в цилиндры</text>
 </svg>;
}
export function DpfReference(){
 return <svg viewBox="0 0 320 190" className="harness-route" role="img" aria-label="DPF: две трубки и датчик G450">
  <rect x="8" y="8" width="304" height="174" rx="9" fill="#192d32" stroke="#91aaa3"/>
  <path d="M24 60H296" stroke="#819a97" strokeWidth="18"/><rect x="112" y="34" width="96" height="52" rx="8" fill="#4b625e" stroke="#d3d9c9"/>
  <text x="160" y="64" textAnchor="middle" fontSize="15">DPF</text><path d="M82 60V105H132M238 60V105H188" stroke="#d0b175" fill="none" strokeWidth="3"/>
  <text x="24" y="96" fontSize="10">До DPF</text><text x="240" y="96" fontSize="10">После DPF</text>
  <rect x="123" y="96" width="74" height="44" rx="6" fill="#344f54" stroke="#aaccbf"/><text x="160" y="123" textAnchor="middle" fontSize="13">G450 · Δp</text>
  <path d="M160 140V153" stroke="#8acbc6" strokeWidth="3"/><text x="160" y="169" textAnchor="middle" fontSize="12">Сигнал → EDC17</text>
 </svg>;
}
export default function GdiService({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 const w=s.gdiWork;if(!w)return null;const dpf=w.profile==='dpf';const send=(action:GdiAction)=>run({type:'gdiWork',action});
 const node=(part:GdiPart,children:ReactNode)=><g role="button" tabIndex={0} aria-label={'Снять '+GDI_PARTS[part].label.toLowerCase()} data-testid={'gdi-part-'+part} onClick={()=>send({type:'remove',part})} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();send({type:'remove',part});}}}>{children}</g>;
 return <section className="card controls" data-testid="gdi-service">
  <h3>{dpf?'Датчик и трубки перепада':'Насос подачи и питание'}</h3><p data-testid="gdi-service-state">{s.isolated?'Питание отключено':'Питание подключено'} · {w.unplugged?'Разъём отделён':'Разъём соединён'}</p>
  <button data-testid="gdi-service-mode" aria-pressed={!!s.isolated} disabled={!!w.removed} onClick={()=>run({type:'servicePower'})}>{s.isolated?'Соединить разъём и подать питание':'Сервисный режим · остановить и отделить цепь'}</button>
  <svg viewBox="0 0 320 152" className="harness-route connector-graphic" aria-label={dpf?'Сухая модель G450 и трубок':'Сухая модель контакта и насоса подачи'}>
   <rect x="8" y="8" width="304" height="136" rx="9" fill="#2b4043" stroke="#9aafaa"/>
   {dpf?<>{w.removed==='sensor'?<rect x="22" y="35" width="133" height="80" rx="8" fill="#17282a" stroke="#887e5f" strokeDasharray="4 4"/>:node('sensor',<><rect x="42" y="48" width="98" height="49" rx="8" fill="#65776e" stroke="#a5b8a9"/><path d="M65 97V107M116 97V107" stroke="#d8bc79" strokeWidth="8"/><text x="90" y="78" textAnchor="middle" fontSize="13">G450</text><rect x="22" y="31" width="135" height="99" fill="transparent"/></>)}
   {w.removed==='hose'?<rect x="175" y="35" width="122" height="80" rx="8" fill="#17282a" stroke="#887e5f" strokeDasharray="4 4"/>:node('hose',<><path d="M205 45V83Q205 108 232 108H270M231 45V73Q231 89 249 89H270" fill="none" stroke="#baad89" strokeWidth="7"/><text x="236" y="127" textAnchor="middle" fontSize="12">Две трубки</text><rect x="178" y="23" width="115" height="111" fill="transparent"/></>)}</>:<>{w.removed==='contact'?<rect x="22" y="35" width="133" height="80" rx="8" fill="#17282a" stroke="#887e5f" strokeDasharray="4 4"/>:node('contact',<><rect x="30" y="53" width="115" height="38" rx="6" fill="#65776e"/><rect x="47" y="63" width="81" height="16" rx="3" fill="#b89d62"/><text x="90" y="121" textAnchor="middle" fontSize="13">Контакт питания</text><rect x="22" y="31" width="135" height="99" fill="transparent"/></>)}
   {w.removed==='pump'?<rect x="175" y="35" width="122" height="80" rx="8" fill="#17282a" stroke="#887e5f" strokeDasharray="4 4"/>:node('pump',<><rect x="207" y="38" width="58" height="63" rx="15" fill="#74877b" stroke="#d4dbca"/><rect x="222" y="25" width="28" height="20" rx="4" fill="#ab966a"/><text x="236" y="125" textAnchor="middle" fontSize="13">Насос подачи</text><rect x="178" y="23" width="115" height="111" fill="transparent"/></>)}
   </>}
  </svg>
  {w.removed&&<div className="control-grid"><button data-testid="gdi-install-new" onClick={()=>send({type:'replace'})}>Установить {GDI_PARTS[w.removed].replacement}</button><button data-testid="gdi-install-old" onClick={()=>send({type:'reinstall'})}>Вернуть прежнюю деталь</button></div>}
  <p className="tiny">{dpf?'Щупы — на контрольные точки, дифманометр — на сухом посту. Перепад и напряжения условные. Горячий выпуск не вскрывается.':'Щупы — на точки под капотом. Индикаторы сухого стенда — в мире. Топливные магистрали не вскрываются; это не инструкция по ремонту.'}</p>
  <a href={dpf?DPF.source:GDI.serviceSource} target="_blank" rel="noopener noreferrer">{dpf?'VW · SSP 403':'Архитектура семейства 4G93-GDI'}</a>
 </section>;
}
