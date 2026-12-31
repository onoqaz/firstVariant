import {chargeFixture,chargeRepairPart,type ChargeFault} from './chargeModel';
import {withMember,uniqueSubset} from './assemblyKit';
import type {GameState} from './model';
// Simplified serviceable virtual alternator. No OEM disassembly or real pinout.
export const CHARGE_PARTS={regulator:{label:'Регулятор напряжения',short:'Регулятор',color:'#a57b42'},rectifier:{label:'Выпрямительный блок',short:'Выпрямитель',color:'#677d77'}} as const;
export type ChargePart=keyof typeof CHARGE_PARTS;
const parts=Object.keys(CHARGE_PARTS) as ChargePart[];
export type ChargeWork={open:boolean;removed:ChargePart|null;serviced:ChargePart[]};
export type ChargeWorkAction={type:'open'|'inspect'|'replace'|'reinstall'|'close'}|{type:'remove';part:ChargePart};
export const chargeWorkInitial=(fault:ChargeFault,repaired=false):ChargeWork=>({open:false,removed:null,serviced:repaired?[chargeRepairPart(fault)]:[]});
export const chargeWorkResolved=(w:ChargeWork,fault:ChargeFault)=>!w.open&&!w.removed&&w.serviced.includes(chargeRepairPart(fault));
export function chargeWorkReduce(w:ChargeWork,a:ChargeWorkAction,safe:boolean,labels?:{opened:string;closed:string}){
 const reply=(message:string,state=w)=>({state,message});
 if(!safe)return reply('Останови двигатель, сними щупы и отключи питание цепи.');
 if(a.type==='open')return w.open?reply('Узел уже открыт.'):reply(labels?.opened??'Задняя часть генератора открыта.',{...w,open:true});
 if(!w.open)return reply('Сначала открой узел.');
 if(a.type==='remove'){
  if(!parts.includes(a.part)||w.removed)return reply('Сначала установи снятую деталь.');
  return reply(CHARGE_PARTS[a.part].label+' снят с виртуального узла.',{...w,removed:a.part});
 }
 if(a.type==='close')return w.removed?reply('Установи снятую деталь перед сборкой.'):reply(labels?.closed??'Генератор собран. Проверь работу под нагрузкой.',{...w,open:false});
 if(!w.removed)return reply('Выбери и сними деталь.');
 if(a.type==='inspect')return reply('По внешнему виду электрический дефект не всегда различим.');
 if(a.type==='replace')return reply('Совместимая исправная деталь установлена.',{...w,serviced:withMember(w.serviced,w.removed),removed:null});
 return reply('Прежняя деталь установлена обратно.',{...w,removed:null});
}
export const validChargeWork=(w:ChargeWork)=>!!w&&typeof w.open==='boolean'&&(w.removed===null||w.open&&parts.includes(w.removed))&&uniqueSubset(w.serviced,parts);
export function chargeStatus(s:Pick<GameState,'variant'|'repaired'|'isolated'|'lights'|'chargeMode'>):'off'|'weak'|'normal'{
 if(s.isolated||!s.lights||!s.chargeMode||s.chargeMode==='off')return 'off';
 const actual=chargeFixture(s.variant as ChargeFault,s.repaired,s.chargeMode),healthy=chargeFixture(s.variant as ChargeFault,true,s.chargeMode);
 return actual.battery===healthy.battery&&actual.generator===healthy.generator&&actual.ripple===healthy.ripple?'normal':'weak';
}
export const CHARGE_STATUS_TEXT={off:'Двигатель остановлен',weak:'Зарядка не восстановлена',normal:'Зарядка в норме'} as const;
