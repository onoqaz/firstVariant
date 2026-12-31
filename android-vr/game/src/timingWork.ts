import {timingFixture,TIMING_MODES,type TimingFault} from './engineEvidenceModel';
// A virtual input adapter and an independent reference-service report.
// No ignition-angle calibration, real CKP/CMP adjustment or high-voltage operation.
export type TimingWork={removed:boolean;temperatureServiced:boolean;phaseReport:'none'|'completed'|'normal'};
export type TimingWorkAction='remove'|'replace'|'reinstall'|'dispatch';
export const timingWorkInitial=(fault:TimingFault,repaired=false):TimingWork=>({removed:false,temperatureServiced:repaired&&fault==='timingThermal',phaseReport:repaired&&fault==='timingReference'?'completed':'none'});
export const timingWorkResolved=(w:TimingWork,fault:TimingFault)=>!w.removed&&(fault==='timingThermal'?w.temperatureServiced:w.phaseReport==='completed');
export function timingWorkReduce(w:TimingWork,a:TimingWorkAction,fault:TimingFault,safe:boolean){
 const reply=(message:string,state=w)=>({state,message});
 if(!safe)return reply('Останови просмотр архива, сними щупы и отключи питание модели.');
 if(a==='dispatch'){
  if(w.removed)return reply('Установи снятый входной модуль до передачи на профильный пост.');
  const phaseFault=TIMING_MODES.some(mode=>timingFixture(fault,false,mode).phaseOffset!==0);
  return phaseFault?reply('Профильный пост завершил восстановление фазовой опоры. Доступен новый архив.',{...w,phaseReport:'completed'}):reply('Профильный пост: фазовая опора соответствует эталону. Вход температуры не изменён.',{...w,phaseReport:'normal'});
 }
 if(a==='remove')return w.removed?reply('Входной модуль уже снят.'):reply('Модельный вход температуры снят.',{...w,removed:true});
 if(!w.removed)return reply('Сначала сними входной модуль.');
 if(a==='replace')return reply('Исправный модельный вход установлен. Проверь архивы A и B.',{...w,temperatureServiced:true,removed:false});
 return reply('Прежний вход установлен.',{...w,removed:false});
}
export const validTimingWork=(w:TimingWork)=>!!w&&typeof w.removed==='boolean'&&typeof w.temperatureServiced==='boolean'&&['none','completed','normal'].includes(w.phaseReport);
export function timingFunctional(fault:TimingFault,repaired:boolean,active:boolean){
 return active&&repaired&&TIMING_MODES.every(mode=>{const f=timingFixture(fault,repaired,mode);return f.command===f.actual&&f.ecuTemp===f.therm&&f.phaseOffset===0&&!f.limited;});
}
