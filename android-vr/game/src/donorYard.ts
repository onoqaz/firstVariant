import {COMPAT_JOBS,compatInitial,type CompatCareer} from './compatCareer';
export type DonorId='donorNew'|'donorUsed'|'donor24'|'donorRevision';
export const DONOR_IDS:DonorId[]=['donorNew','donorUsed','donor24','donorRevision'];
// Individual fictional stock records, deliberately distinct from a catalogue match.
const records={
 donorNew:{job:'K-01',candidate:'S-17',stock:'VZ-014',revision:'B',origin:'Север 210 · складская поставка с товарной карточкой',condition:'Не устанавливался по журналу; состояние и ресурс ещё не доказаны.'},
 donorUsed:{job:'K-01',candidate:'S-17U',stock:'VZ-008',revision:'B',origin:'Север 210 · снят с кузова №2',condition:'История нагрузки неизвестна. Внешний осмотр не подтверждает ресурс.'},
 donor24:{job:'K-01',candidate:'L-24',stock:'VZ-011',revision:'C',origin:'Ладога 240 · кузов №3',condition:'Корпус похож на S-17; читай маркировку напряжения.'},
 donorRevision:{job:'K-02',candidate:'S-28',stock:'VZ-021',revision:'A',origin:'Север 210 · ранняя партия, карточка поставки',condition:'Ранняя ревизия; сравни пределы с заданием, не только разъём.'}
} as const;
export const yardDonorFor=(job:string,candidate:string)=>DONOR_IDS.find(id=>records[id].job===job&&records[id].candidate===candidate);
export function donorRecord(id:DonorId){
 const item=records[id],job=COMPAT_JOBS.find(j=>j.id===item.job)!;
 return {...item,part:job.parts.find(p=>p.id===item.candidate)!};
}
export function donorEligible(career:CompatCareer|undefined,id:DonorId,unlocked:boolean){
 const state=career||compatInitial();
 return unlocked&&state.stage==='work'&&!COMPAT_JOBS[state.index].safety&&COMPAT_JOBS[state.index].id===records[id].job;
}
