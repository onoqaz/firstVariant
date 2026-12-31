import {DONOR_IDS,donorEligible,donorRecord,type DonorId} from './donorYard';
import {compatUnlocked,type GameState} from './model';
import {text} from './data/texts';
export default function DonorYard({state,selected,physical,onSelect,onCarry,close}:{state:GameState;selected:DonorId;physical:boolean;onSelect:(id:DonorId)=>void;onCarry:(id:string)=>void;close:()=>void}){
 const record=donorRecord(selected),part=record.part,unlocked=compatUnlocked(state);
 return <div className="card"><span className="kicker">М40 · М41 · ВТОРАЯ ЖИЗНЬ</span><h2>Журнал происхождения</h2>
 <p>Павел: одинаковая модель, одинаковый номер и одинаковая исправность — три разных утверждения. Данные полностью вымышлены.</p>
 {!physical&&<div className="lab-options">{DONOR_IDS.map(id=>{const r=donorRecord(id);return <button key={id} className={id===selected?'active-control':''} onClick={()=>onSelect(id)}>{r.candidate} · {r.stock}</button>;})}</div>}
 <div className="task" data-testid="donor-record"><b>{record.stock} · {part.name}</b><span>Ревизия: {record.revision}. {record.origin}</span><span>{record.condition}</span><span>Маркировка: {part.voltage} В · {part.connector}/{part.mount} · {part.steady}/{part.peak} А</span><span>Паспорт: {part.docs?'есть в каталоге':'не подтверждён'}. {part.note}</span></div>
 <p>Сравни с техническим заданием, затем проверь именно выбранный экземпляр. Возврат хранится отдельно до выяснения причины: повторная продажа без проверки запрещена.</p>
 {physical?<button className="primary" data-testid="donor-carry" disabled={!donorEligible(state.compatCareer,selected,unlocked)} onClick={()=>onCarry(part.id)}>Взять карточку в текущий заказ</button>:<p>{text('text.world.donorJournal.pickPhysical')}</p>}
 <p className="tiny">{!unlocked?'Экспертный допуск пока закрыт. Осмотр доступен без оплаты и XP.':'Карточку можно взять только после согласования задания, которому она соответствует.'}</p>
 <button className="secondary" data-testid="donor-close" onClick={close}>{text('text.world.donorJournal.return')}</button></div>;
}
