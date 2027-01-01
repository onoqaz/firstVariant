import {DryAssemblyPanel} from './DryAssemblyPanel';
import type {Action,GameState} from './model';
import {FAN,FAN_PARTS,type FanPart,type FanAction} from './fanWork';
export function FanReference(){
 return <svg viewBox="0 0 320 210" className="harness-route" role="img" aria-label="Две скорости вентилятора: J70 и J69">
 <rect x="8" y="8" width="304" height="194" rx="9" fill="#192d32" stroke="#91aaa3"/>
 <text x="160" y="28" textAnchor="middle">Питание · отдельные ветви</text>
 <path d="M80 36V64M240 36V64M80 122V155H160M240 122V155H160V175" fill="none" stroke="#b3cfc5" strokeWidth="3"/>
 <rect x="52" y="42" width="56" height="17" rx="3" fill="#64776f"/><rect x="212" y="42" width="56" height="17" rx="3" fill="#64776f"/>
 <rect x="30" y="67" width="100" height="52" rx="5" fill="#39504f"/><rect x="190" y="67" width="100" height="52" rx="5" fill="#39504f"/>
 <text x="80" y="88" textAnchor="middle">J70</text><text x="80" y="105" textAnchor="middle" fontSize="11">Первая скорость</text><text x="240" y="88" textAnchor="middle">J69</text><text x="240" y="105" textAnchor="middle" fontSize="11">Вторая скорость</text>
 <circle cx="160" cy="155" r="23" fill="#233e42" stroke="#b3cfc5"/><text x="160" y="159" textAnchor="middle" fontSize="11">V7</text><path d="M140 180H180M147 187H173M154 194H166" stroke="#b3cfc5" strokeWidth="2"/>
 </svg>;
}
export default function FanService({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 const w=s.fanWork;if(!w)return null;const send=(action:FanAction)=>run({type:'fanWork',action});
 return <DryAssemblyPanel id="fan" w={w} isolated={!!s.isolated} parts={FAN_PARTS} send={send} onPower={()=>run({type:'servicePower'})} connector="Блок" oldLabel="Вернуть прежнее реле" renderParts={node=>
 <svg viewBox="0 0 320 130" className="harness-route connector-graphic" aria-label="Релейный блок вентилятора">
 <rect x="8" y="8" width="304" height="114" rx="9" fill="#263d40" stroke="#91aaa3"/>
 {(['low','high'] as FanPart[]).map((part,i)=>{const x=40+i*140;return node(part,<><rect x={x} y="30" width="100" height="65" rx="5" fill="#63776e" stroke="#b9cbc1"/><rect x={x+12} y="39" width="76" height="40" rx="4" fill="#334846"/><text x={x+50} y="64" textAnchor="middle">{FAN_PARTS[part].label}</text><text x={x+50} y="111" textAnchor="middle" fontSize="11">{i?'Вторая':'Первая'}</text></>,[x,30,100,65]);})}
 </svg>
 }>
 <p className="tiny">Щупы подключаются в мире. Две скорости задаются на сухом виртуальном стенде в HUD; не распиновка и не реальные пороги.</p>
 <a href={FAN.serviceSource} target="_blank" rel="noopener noreferrer">Chery A15 · электросхема</a>
 </DryAssemblyPanel>;
}
