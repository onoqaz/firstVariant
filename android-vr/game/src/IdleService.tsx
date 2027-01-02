import {DryAssemblyPanel} from './DryAssemblyPanel';
import type {Action,GameState,Fault} from './model';
import {idleProfile,isCvtCase,idleResult,type IdleAction} from './idleWork';
export function IdleReference({fault}:{fault:Fault}){
 if(isCvtCase(fault))return <svg viewBox="0 0 320 190" className="harness-route" role="img" aria-label="CVT RE0F10A: четыре обмотки и общая точка">
 <rect x="8" y="8" width="304" height="174" rx="9" fill="#192d32" stroke="#91aaa3"/>
 <text x="160" y="28" textAnchor="middle" fontSize="12">Учебная цепь шагового привода</text>
 <path d="M55 134H265M160 134V151" stroke="#b3cfc5" strokeWidth="3" fill="none"/>
 {['A','B','C','D'].map((l,i)=>{const x=55+70*i;return <g key={l}><text x={x} y="51" fontSize="13" textAnchor="middle">{l}</text><circle cx={x} cy="61" r="5" fill="#d8c497"/><path d={`M${x} 66V85M${x} 110V134`} stroke="#b3cfc5" strokeWidth="2"/><rect x={x-20} y="85" width="40" height="25" rx="4" fill="#52665f" stroke="#a7c3bc"/><text x={x} y="102" textAnchor="middle" fontSize="11">Ω</text><circle cx={x} cy="134" r="4" fill="#b3cfc5"/></g>;})}
 <circle cx="160" cy="156" r="5" fill="#d8c497"/><text x="160" y="173" textAnchor="middle" fontSize="11">N · общий вывод модели</text>
 </svg>;

 return <svg viewBox="0 0 320 220" className="harness-route" role="img" aria-label="РХХ: обходной канал воздуха и две обмотки">
  <rect x="12" y="12" width="296" height="196" rx="9" fill="#192d32" stroke="#91aaa3"/>
  <path d="M30 106H290M56 106V46H264V106" stroke="#8dbeb3" strokeWidth="15" fill="none"/><path d="M147 88L173 124" stroke="#d8c497" strokeWidth="8"/>
  <text x="160" y="144" textAnchor="middle">Дроссель</text><text x="160" y="27" textAnchor="middle" fontSize="11">Обход воздуха</text>
  <rect x="136" y="35" width="48" height="23" rx="5" fill="#957a49" stroke="#e1c78a"/><text x="160" y="65" textAnchor="middle" fontSize="10">РХХ</text>
  <path d="M45 174H75q5-18 10 0t10 0t10 0H135M185 174H215q5-18 10 0t10 0t10 0H275" stroke="#d8c497" strokeWidth="3" fill="none"/>
  <text x="90" y="194" fontSize="11" textAnchor="middle">Обмотка A</text><text x="230" y="194" fontSize="11" textAnchor="middle">Обмотка B</text>
 </svg>;
}
export default function IdleService({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 const w=s.idleWork;if(!w)return null;const send=(action:IdleAction)=>run({type:'idleWork',action});
 const p=idleProfile(s.variant),cvt=isCvtCase(s.variant),r=idleResult(w,!!s.isolated,s.variant);
 return <DryAssemblyPanel id="idle" w={w} isolated={!!s.isolated} parts={p.parts} send={send} onPower={()=>run({type:'servicePower'})} header={<h3>{cvt?'Шаговый привод · архив CVT':'Дроссель и обход воздуха'}</h3>} observation={cvt&&r.active?<span data-testid="cvt-popup-observation">Команда {r.commandSteps} (усл.) · факт {r.actualRatio.toFixed(2)} · цель {r.targetRatio.toFixed(2)}</span>:!cvt&&r.active?<span data-testid="idle-popup-observation">{w.mode==='idle'?'Педаль отпущена':'Педаль нажата'} · {r.running?'мотор работает':'мотор заглох'} · проход воздуха {r.air} (усл.)</span>:null} renderParts={node=>cvt?<svg viewBox="0 0 320 156" className="harness-route connector-graphic" aria-label="Сухой макет привода и датчика CVT"><rect x="8" y="8" width="304" height="140" rx="9" fill="#2b4043" stroke="#9aafaa"/><path d="M30 90H290" stroke="#91aaa3" strokeWidth="5"/><rect x={r.actualRatio&&r.actualRatio<1?164:126} y="82" width="34" height="16" rx="4" fill="#cdb782"/>{node('actuator',<><rect x="24" y="31" width="104" height="45" rx="8" fill="#65776e" stroke="#d4dbca"/>{[40,62,84,106].map(x=><rect key={x} x={x} y="40" width="12" height="19" rx="3" fill="#bdab79"/>)}<text x="76" y="119" textAnchor="middle">Шаговый привод</text></>,[20,24,112,104])}{node('tps',<><rect x="220" y="31" width="76" height="45" rx="8" fill="#65776e" stroke="#d4dbca"/><circle cx="258" cy="54" r="13" fill="#334846" stroke="#bdab79"/><text x="258" y="119" textAnchor="middle">Датчик частоты</text></>,[211,24,92,104])}</svg>:
 <svg viewBox="0 0 320 156" className="harness-route connector-graphic" aria-label="Сухой дроссельный узел">
    <rect x="8" y="8" width="304" height="140" rx="9" fill="#2b4043" stroke="#9aafaa"/>
    <circle cx="160" cy="77" r="43" fill="#617573" stroke="#b7c8c0" strokeWidth="4"/><path d="M128 96L192 58" stroke="#d8c497" strokeWidth={w.mode==='throttle'?5:15}/>
    {node('actuator',<><rect x="25" y="43" width="72" height="48" rx="11" fill="#677973" stroke="#ced8c4"/><path d={'M97 65H'+(r.requested&&r.running?105:122)} stroke="#dfc98c" strokeWidth="9"/><rect x="37" y="32" width="40" height="13" rx="3" fill="#a58b58"/><text x="65" y="126" textAnchor="middle" fontSize="13">РХХ</text></>,[20,28,99,105])}
    {node('tps',<><rect x="225" y="42" width="63" height="57" rx="14" fill="#677973" stroke="#ced8c4"/><circle cx="257" cy="70" r="17" fill="#3e5555"/><path d="M246 70H268" stroke="#d8c497" strokeWidth="5"/><text x="255" y="126" textAnchor="middle" fontSize="13">ДПДЗ</text></>,[219,30,80,103])}
  </svg>
 }>
 <p className="tiny">{cvt?'Отдели разъём: на макете открываются пять подписанных выводов. Для измерения выбери Ω. Два архивных режима в HUD.':'V — питание и масса драйвера на подключённой модели. Ω — обесточь и отдели разъём, затем подключи A1–A2 и B1–B2 под капотом. Импульсная команда не равна постоянному напряжению. Сухая модель, не заводская распиновка.'}</p>
  <a href={p.source} target="_blank" rel="noopener noreferrer">{p.sourceLabel}</a>
 </DryAssemblyPanel>;
}
