import {playHarnessObservation,harnessWorldTarget,type HarnessWorldId} from './harnessWorld';
import type {KeyboardEvent,ReactNode} from 'react';
import {HARNESS_NODES,HARNESS_SEGMENTS,HARNESS_WIRES,HARNESS_TOOL_LABELS,HARNESS_PHASE_LABELS,HARNESS_PHASES,newHarness,harnessPartners,toneLabel,sectionResultLabel,sectionLabel,type HarnessAction,type HarnessNode,type HarnessSegment,type HarnessState,type Joint} from './harnessModel';
import type {Action,GameState} from './model';
const positions:Record<HarnessNode,[number,number]>={F1:[30,70],X1:[94,70],X2:[158,70],X3:[222,70],X4:[286,70],L1:[350,70],N1:[222,126]};
export function HarnessSummary({state:s}:{state:GameState}){
 const h=s.harness||newHarness();
 return <section className="card" data-testid="harness-summary" aria-label="Состояние жгута"><h3>Жгут правой фары</h3><strong>{HARNESS_PHASE_LABELS[h.phase]}</strong><p className="tiny">Под капотом: инструменты и крупный план жгута. Точки, разъёмы, участок и стыки доступны в мире.</p><p>Точки приёмника: {Object.keys(h.tones).length} · Проверенные секции: {Object.keys(h.sections).length} · Разъёмы отсоединены: {h.ends.length}/2</p><ol>{Object.entries(h.tones).map(([n,v])=><li key={n}>{n}: {toneLabel(v!)}</li>)}{Object.entries(h.sections).map(([id,v])=><li key={id}>{sectionLabel(id as HarnessSegment)}: {sectionResultLabel(v!)}</li>)}</ol></section>;
}
export default function HarnessRepair({state:s,run,feedback}:{state:GameState;run:(a:Action)=>void;feedback:ReactNode}){
 const h=s.harness||newHarness(),send=(action:HarnessAction)=>run({type:'harness',action});
 const node=(id:HarnessNode)=>{playHarnessObservation(s,h,id);send({type:'node',node:id});};
 const locked=!s.isolated||!!(s.red||s.black||s.clampWire||s.lights);
 const index=HARNESS_PHASES.indexOf(h.phase);
 return <section className="card harness-card" aria-label="Ремонт жгута" data-testid="harness-repair">
  <h3>Жгут правой фары · трассировка и ремонт</h3>
  <p className="tiny">Паспорт этой машины: медная жила класса K1, изоляция H, гильза K1 и клеевые манжеты; для замены участка основной ветви; соседние жилы не трогаем. Условия относятся к игровой машине.</p>
  <strong data-testid="harness-stage">{HARNESS_PHASE_LABELS[h.phase]}</strong>
  <div className="harness-steps" aria-label="Этапы ремонта">{['Поиск','Участок','Удаление','Зачистка','Манжеты','Обжим','Усадка','Контроль','Сборка'].map((x,i)=><span key={x} className={index>=i?'complete':''}>{index>i?'✓ ':''}{x}</span>)}</div>
  <div className="control-grid">
   <button data-testid="harness-load" disabled={!!s.isolated} onClick={()=>run({type:'toggleLights'})}>{s.lights?'Выключить фары':'Включить фары'}</button>
   <button data-testid="harness-power" disabled={!!s.lights||!!(s.red||s.black||s.clampWire)} onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить питание цепи':'Отключить питание цепи'}</button>
   {(s.red||s.black||s.clampWire)&&<button data-testid="harness-clear-meter" onClick={()=>run({type:'clearProbes'})}>Снять приборы</button>}
  </div>
  {s.phase==='done'?<div className="success">Заказ выдан.</div>:s.phase==='retest'?<><p>Жгут собран. Включи фары и оцени работу машины. Запись показания не обязательна.</p>{feedback}<div className="control-grid"><button className="primary" data-testid="harness-finish" onClick={()=>run({type:'finish'})}>Выдать автомобиль</button><button data-testid="harness-retry" onClick={()=>run({type:'retryOrder'})}>Начать заявку заново</button></div></>:locked?<><p className="harness-warning">Выключи фары, сними щупы и отключи питание цепи. Прибор трассировки подключается только к отдельно изолированной жиле.</p>{feedback}</>:<>
  <HarnessWorkView h={h} send={send} onNode={node} targetAllowed={id=>harnessWorldTarget(s,id)} feedback={feedback}/>
  </>}
  {(s.phase==='diagnose'||s.phase==='repair')&&<button data-testid="harness-retry" className="secondary" onClick={()=>run({type:'retryOrder'})}>Начать заявку заново</button>}
 </section>;
}

export function HarnessWorkView({h,send,onNode:node,targetAllowed,feedback,free=false,held=true}:{h:HarnessState;send:(a:HarnessAction)=>void;onNode:(n:HarnessNode)=>void;targetAllowed:(id:HarnessWorldId)=>boolean;feedback?:ReactNode;free?:boolean;held?:boolean}){
 const segment=(id:HarnessSegment)=>send({type:'segment',segment:id}),joint=(id:Joint)=>send({type:'joint',joint:id});
 const press=(fn:()=>void)=>({onClick:fn,onKeyDown:(e:KeyboardEvent)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fn();}},tabIndex:0,role:'button' as const});
 const index=HARNESS_PHASES.indexOf(h.phase),chosen=h.selected&&h.selected!=='n1'?h.selected:null,checking=h.phase==='locate'&&h.tool==='tester'&&!h.transmitter,partners=checking&&h.probe?harnessPartners(h.probe):[];
 const locating=h.phase==='locate'||h.phase==='confirmed';
 const freeHint=h.phase==='ready'?'Подключи питание и проверь свет.':h.phase==='checked'?'Подключи оба разъёма.':!held?'Возьми инструмент в сумке.':h.phase==='locate'?h.ends.length!==2?'Отсоедини оба конца ветви.':h.tool==='receiver'?(h.transmitter?'Веди приёмник по точкам. Тон не доказывает малое сопротивление.':'Подключи передатчик к изолированной жиле.'):h.tool==='tester'?(h.transmitter?'Сними передатчик.':'Коснись двух соседних выводов секции.'):'Сними передатчик и щупы. Коснись участка между точками.':null;
 return <>
  {(!free||locating||h.phase==='checked')&&<div className="control-grid">
   {(['F1','L1'] as const).map(n=><button key={n} data-testid={'harness-end-'+n} disabled={h.phase==='locate'?h.ends.includes(n)&&(!free||h.transmitter||!!h.probe):h.phase!=='checked'||!h.ends.includes(n)} onClick={()=>send({type:h.phase==='checked'||free&&h.ends.includes(n)?'reconnect':'disconnect',node:n})}>{h.ends.includes(n)?(h.phase==='checked'||free?'Подключить '+n:n+' отсоединён'):h.phase==='locate'?'Отсоединить '+n:n+' подключён'}</button>)}
   {h.phase==='locate'&&<button className={h.transmitter?'active-control':''} data-testid="harness-transmitter" onClick={()=>send(h.transmitter?{type:'transmitter',connect:false}:{type:'transmitter',connect:true,node:'F1'})}>{h.transmitter?'Снять передатчик':'Подключить передатчик к F1'}</button>}
  </div>}
  {free?(freeHint&&<p className="tiny">{freeHint}</p>):<p className="tiny">{h.phase==='locate'&&h.tool==='cutters'?'Бокорезы: коснись участка основной ветви между двумя точками. Для разрезания отсоедини оба разъёма, сними передатчик и щупы. ':h.phase==='locate'?'Приёмник: коснись точек на трассе или вернись к машине, чтобы подойти к открытому жгуту под капотом и проверить точки в мире. Слабая наводка на соседней жиле не доказывает её связь. Сними передатчик, выбери проверку секции и два её вывода; тон сам по себе не исключает высокое сопротивление. Измерения необязательны: когда выберешь участок, возьми бокорезы и коснись его.':h.phase==='confirmed'?'Выбери бокорезы и коснись участка на рисунке или под капотом.':h.phase==='removed'?'Выбери вставку по паспорту, затем стриппер и оба стыка на крупном плане или в мире.':h.phase==='ready'?'Стыки проверены, разъёмы собраны. Проверь свет.':'Выбери подходящий инструмент и коснись обоих стыков на рисунке.'}</p>}
  {(!free||held&&h.phase!=='ready')&&<p className="tiny">Инструмент: {held?HARNESS_TOOL_LABELS[h.tool]:'не взят'}{!free&&'. Выбор в сумке.'}</p>}
  {held&&checking&&<div className="harness-probe-status" data-testid="harness-probe-status">
   <b>Первый вывод: <span data-testid="harness-first-probe">{h.probe||'не выбран'}</span></b>
   {h.probe?<><span>Допустимые соседние выводы: <strong data-testid="harness-partners">{partners.length?partners.join(', '):'нет'}</strong>. Это только схема соединений.</span><div className="harness-probe-actions"><button data-testid="harness-clear-probe" onClick={()=>send({type:'clearProbe'})}>Снять первый щуп</button></div></>:<span>Коснись первого вывода на жгуте. После двух выводов запись появится в журнале.</span>}
  </div>}
  {feedback}
  {(!free||locating)&&<><svg className="harness-route" viewBox="0 0 380 178" aria-label="Трасса жгута, точки и секции">
   <rect x="5" y="5" width="370" height="168" rx="12" fill="#182a30" stroke="#54717b"/>
   {HARNESS_SEGMENTS.map(seg=>{
    const [x1,y1]=positions[seg.a],[x2,y2]=positions[seg.b];const selected=h.selected===seg.id,removed=selected&&index>=2&&index<8,active=targetAllowed(`harness-segment-${seg.id}`);const route=seg.id==='n1'?'M 166 99 Q 200 110 222 126':`M ${x1} ${y1} L ${x2} ${y2}`;
    const labelX=seg.id==='n1'?268:(x1+x2)/2,labelY=seg.id==='n1'?129:31;
    return <g key={seg.id}>
     <path d={route} stroke={selected?(index===8?'#75d5a5':'#e3b861'):seg.id==='n1'?'#79929a':'#8aa7a8'} strokeWidth={selected?9:6} strokeLinecap="round" strokeDasharray={removed?'6 5':seg.id==='n1'?'4 3':undefined} fill="none" pointerEvents="none"/>
     <g data-testid={'harness-segment-'+seg.id} aria-label={seg.label} {...(active?press(()=>segment(seg.id)):{role:'img' as const})} aria-pressed={active?selected:undefined}>
      {active&&<path data-wire-hit="true" d={route} fill="none" stroke="transparent" strokeWidth="44" strokeLinecap="round" vectorEffect="non-scaling-stroke" pointerEvents="stroke"/>}
      <rect x={labelX-(seg.id==='n1'?22:24)} y={seg.id==='n1'?112:8} width={seg.id==='n1'?44:48} height={seg.id==='n1'?32:38} rx="4" fill="transparent" stroke={selected?'#e3b861':'transparent'} pointerEvents={active?'all':'none'}/>
      <text x={labelX} y={labelY} fill="#c9dce0" fontSize="9" textAnchor="middle">{seg.id==='n1'?'отд. жила':seg.id.toUpperCase()}</text>
     </g>
    </g>;
   })}
   {HARNESS_NODES.map(n=>{const [x,y]=positions[n],tone=h.tones[n],first=checking&&h.probe===n,partner=partners.includes(n),active=targetAllowed(`harness-node-${n}`);return <g key={n} data-testid={'harness-node-'+n} data-probe-role={first?'first':partner?'partner':'none'} aria-label={n==='N1'?'N1 · отдельная жила, не секция основной ветви':'Точка '+n} aria-pressed={active&&checking?first:undefined} {...(active?press(()=>node(n)):{role:'img' as const})} pointerEvents={active?'all':'none'}><circle cx={x} cy={y} r="27" fill="transparent"/><circle cx={x} cy={y} r="15" fill="#263f48" stroke={first?'#f0c46d':partner?'#80d7b4':'#9dbbc1'} strokeDasharray={partner?'4 2':undefined} strokeWidth={first||partner?3:2}/><circle cx={x} cy={y} r="7" fill={tone==='signal'?'#68d9a4':tone==='weak'?'#e3b861':tone==='silent'?'#56707a':'#3e5760'}/><text x={x} y={y+25} textAnchor="middle" fill="#e4eef2" fontSize="10">{n}</text></g>;})}
   <text x="14" y="155" fill="#8ba6b0" fontSize="9">F1 и L1 — разъединяемые концы ветви</text><text x="14" y="168" fill="#d9b77d" fontSize="9">N1 — отдельная жила, не секция основной ветви</text>
  </svg>
  <div className="harness-records"><strong>Журнал трассировки</strong><div>{Object.entries(h.tones).length?Object.entries(h.tones).map(([n,v])=><span key={n} data-testid={'harness-tone-'+n}>{n}: {toneLabel(v!)}</span>):'Приёмник ещё не записал точки.'}</div>
  <strong>Независимая проверка секции</strong><div>{Object.entries(h.sections).length?Object.entries(h.sections).map(([n,v])=><span key={n} data-testid={'harness-reading-'+n}>{sectionLabel(n as HarnessSegment)}: {sectionResultLabel(v!)}</span>):'Нет записей с двух выводов.'}</div></div></>}
  {!free&&h.phase==='locate'&&<div className="task" data-testid="harness-selection">
   <b>Участок основной ветви</b><span>Коснись жилы между выводами с бокорезами в руках. Измерения и записи помогают, но не требуют отдельного подтверждения.</span>
   <strong data-testid="harness-selected">Выбран: {chosen?sectionLabel(chosen):'не выбран'}</strong>
   <span>N1 — отдельная жила. Для разрезания выбери бокорезы и коснись участка основной ветви.</span>
  </div>}
  {free&&!locating&&chosen&&h.phase!=='ready'&&<b className="tiny" data-testid="harness-active-section">{sectionLabel(chosen)}</b>}
  {index>=2&&index<7&&<>
   {h.phase==='removed'&&<div className="control-grid">{HARNESS_WIRES.map(w=><button data-testid={'harness-wire-'+w.id} key={w.id} className={h.wire===w.id?'active-control':''} onClick={()=>send({type:'wire',wire:w.id})}>{w.label}</button>)}</div>}
   <svg className="harness-route harness-splice" viewBox="0 0 380 112" aria-label="Вставка и два места соединения">
    <rect x="5" y="5" width="370" height="102" rx="12" fill="#172a30" stroke="#54717b"/>
    <path d="M20 52 H110 M270 52 H360" stroke="#869a9e" strokeWidth="10"/>
    {h.wire&&<path d="M110 52 H270" stroke="#d18a58" strokeWidth="8" strokeDasharray={index<5?'24 6':undefined}/>}
    {(['left','right'] as const).map((j,i)=>{const x=i?270:110,done=h.worked.includes(j),sleeved=index>=4||(index===3&&done),joined=index>=5||(index===4&&done),sealed=index>=6||(index===5&&done);return <g key={j} data-testid={'harness-joint-'+j} aria-label={i?'Правый стык':'Левый стык'} {...(!free||targetAllowed(`harness-joint-${j}`)?press(()=>joint(j)):{role:'img' as const})}><rect x={x-30} y="22" width="60" height="60" rx="7" fill="transparent" stroke={done?'#75d5a5':'#c3ab77'} strokeWidth="2"/>{joined&&!sealed&&<rect x={x-7} y="44" width="14" height="16" fill="#d2b77f"/>}{sleeved&&<rect x={sealed?x-17:i?x+13:x-47} y="41" width="34" height="22" rx="5" fill={sealed?'#386b56':'#45545b'} stroke="#a6c7bb"/>}<text x={x} y="93" textAnchor="middle" fill="#d5e5e8" fontSize="12">{i?'Правый':'Левый'} {done?'✓':''}</text></g>;})}
    <text x="190" y="19" textAnchor="middle" fill="#d9aa82" fontSize="11">{h.wire?'Вставка '+h.wire:'Вставка не выбрана'}</text>
   </svg>
  </>}
 </>;
}
