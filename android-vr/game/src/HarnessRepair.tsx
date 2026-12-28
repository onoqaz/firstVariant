import type {KeyboardEvent} from 'react';
import {harnessTone,isHarnessFault,HARNESS_NODES,HARNESS_SEGMENTS,HARNESS_TOOLS,HARNESS_WIRES,newHarness,toneLabel,sectionResultLabel,sectionLabel,type HarnessAction,type HarnessNode,type HarnessSegment,type Joint} from './harnessModel';
import type {Action,GameState} from './model';
const positions:Record<HarnessNode,[number,number]>={F1:[30,52],X1:[94,52],X2:[158,52],X3:[222,52],X4:[286,52],L1:[350,52],N1:[222,108]};
const tools={receiver:'Приёмник',tester:'Проверка секции',cutters:'Бокорезы',stripper:'Стриппер',sleeve:'Манжета',crimper:'Кримпер',pliers:'Пассатижи',heater:'Фен',inspect:'Контроль качества'};
const captions={locate:'Найди повреждённую секцию',confirmed:'Удали только согласованный участок',removed:'Подбери вставку и подготовь оба стыка',prepared:'Надень термоусадку на оба стыка',sleeved:'Обожми обе совместимые гильзы',joined:'Усаживай манжеты контролируемым нагревом',sealed:'Проверь качество обоих стыков',checked:'Восстанови оба разъёма',ready:'Можно подтвердить ремонт'};
export default function HarnessRepair({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 const h=s.harness||newHarness(),send=(action:HarnessAction)=>run({type:'harness',action});
 const sound=(id:HarnessNode)=>{if(!isHarnessFault(s.variant)||!s.isolated||s.lights||s.red||s.black||s.clampWire||h.phase!=='locate'||h.tool!=='receiver'||!h.transmitter||h.ends.length!==2)return;const tone=harnessTone(s.variant,id);if(tone==='silent')return;try{const audio=new AudioContext(),osc=audio.createOscillator(),gain=audio.createGain();gain.gain.value=tone==='weak'?.018:.07;osc.frequency.value=750;osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(audio.currentTime+.16);osc.onended=()=>{void audio.close().catch(()=>{});};void audio.resume().catch(()=>{});}catch{/* Visual record is always available. */}};
 const node=(id:HarnessNode)=>{sound(id);send({type:'node',node:id});},segment=(id:HarnessSegment)=>send({type:'segment',segment:id}),joint=(id:Joint)=>send({type:'joint',joint:id});
 const locked=!s.isolated||!!(s.red||s.black||s.clampWire||s.lights);
 const press=(fn:()=>void)=>({onClick:fn,onKeyDown:(e:KeyboardEvent)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fn();}},tabIndex:0,role:'button' as const});
 const index=['locate','confirmed','removed','prepared','sleeved','joined','sealed','checked','ready'].indexOf(h.phase);
 return <section className="card harness-card" aria-label="Ремонт жгута" data-testid="harness-repair">
  <h3>Жгут правой фары · трассировка и ремонт</h3>
  <p className="tiny">Паспорт этой машины: медная жила класса K1, изоляция H, гильза K1 и клеевые манжеты; ремонт секции согласован, соседние жилы не трогаем. Условия относятся к игровой машине.</p>
  <strong data-testid="harness-stage">{captions[h.phase]}</strong>
  <div className="harness-steps" aria-label="Этапы ремонта">{['Поиск','Участок','Удаление','Зачистка','Манжеты','Обжим','Усадка','Контроль','Сборка'].map((x,i)=><span key={x} className={index>=i?'complete':''}>{index>i?'✓ ':''}{x}</span>)}</div>
  {locked?<p className="harness-warning">Выключи фары, сними щупы и отключи питание цепи. Прибор трассировки подключается только к отдельно изолированной жиле.</p>:<>
  <div className="control-grid">
   {(['F1','L1'] as const).map(n=><button key={n} data-testid={'harness-end-'+n} disabled={h.phase==='locate'?h.ends.includes(n):h.phase!=='checked'||!h.ends.includes(n)} onClick={()=>send({type:h.phase==='checked'?'reconnect':'disconnect',node:n})}>{h.ends.includes(n)?(h.phase==='checked'?'Подключить '+n:n+' отсоединён'):h.phase==='locate'?'Отсоединить '+n:n+' подключён'}</button>)}
   {h.phase==='locate'&&<button className={h.transmitter?'active-control':''} data-testid="harness-transmitter" onClick={()=>send(h.transmitter?{type:'transmitter',connect:false}:{type:'transmitter',connect:true,node:'F1'})}>{h.transmitter?'Снять передатчик':'Подключить передатчик к F1'}</button>}
  </div>
  <p className="tiny">{h.phase==='locate'?'Приёмник: коснись точек на трассе. Слабая наводка на соседней жиле не доказывает её связь. Сними передатчик, выбери проверку секции и два её вывода; тон сам по себе не исключает высокое сопротивление.':h.phase==='confirmed'?'Выбери бокорезы и щёлкни подтверждённый участок на схеме.':h.phase==='removed'?'Выбери вставку по паспорту, затем стриппер и оба стыка на рисунке.':h.phase==='ready'?'Стыки проверены, разъёмы собраны. Подтверди выполненный ремонт; электрический контроль ещё впереди.':'Выбери подходящий инструмент и обработай оба стыка на рисунке.'}</p>
  <div className="harness-tools">{HARNESS_TOOLS.filter(t=>h.phase==='locate'?['receiver','tester'].includes(t):!['receiver','tester'].includes(t)).map(t=><button key={t} data-testid={'harness-tool-'+t} className={h.tool===t?'active-control':''} aria-pressed={h.tool===t} onClick={()=>send({type:'tool',tool:t})}>{tools[t]}</button>)}</div>
  <svg className="harness-route" viewBox="0 0 380 146" aria-label="Трасса жгута, точки и секции">
   <rect x="5" y="10" width="370" height="126" rx="12" fill="#182a30" stroke="#54717b"/>
   {HARNESS_SEGMENTS.map(seg=>{
    const [x1,y1]=positions[seg.a],[x2,y2]=positions[seg.b];const selected=h.selected===seg.id,removed=selected&&index>=2&&index<8;const route=seg.id==='n1'?'M 166 81 Q 200 92 222 108':`M ${x1} ${y1} L ${x2} ${y2}`;
    return <g key={seg.id} data-testid={'harness-segment-'+seg.id} aria-label={seg.label} {...press(()=>segment(seg.id))}>
     <path d={route} stroke="transparent" strokeWidth="21" fill="none"/>
     <path d={route} stroke={selected?(index===8?'#75d5a5':'#e3b861'):seg.id==='n1'?'#79929a':'#8aa7a8'} strokeWidth={selected?9:6} strokeLinecap="round" strokeDasharray={removed?'6 5':seg.id==='n1'?'4 3':undefined} fill="none"/>
     <text x={seg.id==='n1'?267:(x1+x2)/2} y={seg.id==='n1'?110:(y1+y2)/2-10} fill="#c9dce0" fontSize="8" textAnchor="middle">{seg.id==='n1'?'соседняя':seg.id.toUpperCase()}</text>
    </g>;
   })}
   {HARNESS_NODES.map(n=>{const [x,y]=positions[n],tone=h.tones[n];return <g key={n} data-testid={'harness-node-'+n} aria-label={'Точка '+n} {...press(()=>node(n))}><circle cx={x} cy={y} r="13" fill="#263f48" stroke={h.probe===n?'#f0c46d':'#9dbbc1'} strokeWidth="2"/><circle cx={x} cy={y} r="7" fill={tone==='signal'?'#68d9a4':tone==='weak'?'#e3b861':tone==='silent'?'#56707a':'#3e5760'}/><text x={x} y={y+25} textAnchor="middle" fill="#e4eef2" fontSize="10">{n}</text></g>;})}
   <text x="14" y="125" fill="#8ba6b0" fontSize="9">F1 и L1 — разъединяемые концы ветви</text>
  </svg>
  <div className="harness-records"><strong>Журнал трассировки</strong><div>{Object.entries(h.tones).length?Object.entries(h.tones).map(([n,v])=><span key={n} data-testid={'harness-tone-'+n}>{n}: {toneLabel(v!)}</span>):'Приёмник ещё не записал точки.'}</div>
  <strong>Независимая проверка секции</strong><div>{Object.entries(h.sections).length?Object.entries(h.sections).map(([n,v])=><span key={n} data-testid={'harness-reading-'+n}>{sectionLabel(n as HarnessSegment)}: {sectionResultLabel(v!)}</span>):'Нет записей с двух выводов.'}</div></div>
  {h.phase==='locate'&&<><small>Выбран: {h.selected?sectionLabel(h.selected):'не выбран'}</small><button className="primary" onClick={()=>send({type:'confirm'})}>Подтвердить повреждённую секцию</button></>}
  {index>=2&&index<7&&<>
   {h.phase==='removed'&&<div className="control-grid">{HARNESS_WIRES.map(w=><button data-testid={'harness-wire-'+w.id} key={w.id} className={h.wire===w.id?'active-control':''} onClick={()=>send({type:'wire',wire:w.id})}>{w.label}</button>)}</div>}
   <svg className="harness-route harness-splice" viewBox="0 0 380 112" aria-label="Вставка и два места соединения">
    <rect x="5" y="5" width="370" height="102" rx="12" fill="#172a30" stroke="#54717b"/>
    <path d="M20 52 H110 M270 52 H360" stroke="#869a9e" strokeWidth="10"/>
    {h.wire&&<path d="M110 52 H270" stroke="#d18a58" strokeWidth="8" strokeDasharray={index<5?'24 6':undefined}/>}
    {(['left','right'] as const).map((j,i)=>{const x=i?270:110,done=h.worked.includes(j),sleeved=index>=4||(index===3&&done),joined=index>=5||(index===4&&done),sealed=index>=6||(index===5&&done);return <g key={j} data-testid={'harness-joint-'+j} aria-label={i?'Правый стык':'Левый стык'} {...press(()=>joint(j))}><rect x={x-23} y="27" width="46" height="48" rx="7" fill="transparent" stroke={done?'#75d5a5':'#c3ab77'} strokeWidth="2"/>{joined&&!sealed&&<rect x={x-7} y="44" width="14" height="16" fill="#d2b77f"/>}{sleeved&&<rect x={sealed?x-17:i?x+13:x-47} y="41" width="34" height="22" rx="5" fill={sealed?'#386b56':'#45545b'} stroke="#a6c7bb"/>}<text x={x} y="93" textAnchor="middle" fill="#d5e5e8" fontSize="12">{i?'Правый':'Левый'} {done?'✓':''}</text></g>;})}
    <text x="190" y="19" textAnchor="middle" fill="#d9aa82" fontSize="11">{h.wire?'Вставка '+h.wire:'Вставка не выбрана'}</text>
   </svg>
   <div className="control-grid"><button onClick={()=>joint('left')}>Обработать левый стык</button><button onClick={()=>joint('right')}>Обработать правый стык</button></div>
  </>}
  <details><summary>Альтернативное управление точками и секциями</summary><div className="control-grid">{HARNESS_NODES.map(n=><button key={n} onClick={()=>node(n)}>Точка {n}</button>)}{HARNESS_SEGMENTS.map(seg=><button key={seg.id} onClick={()=>segment(seg.id)}>{seg.label}</button>)}</div></details>
  </>}
 </section>;
}
