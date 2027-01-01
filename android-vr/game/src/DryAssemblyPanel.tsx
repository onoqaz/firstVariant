import type {ReactNode} from 'react';
import type {DryAssemblyState,DryAssemblyAction} from './dryAssembly';
type Part={label:string;replacement:string};
/** Shared dry-adapter interaction shell; physics and schematic remain authored per system. */
export function DryAssemblyPanel<P extends string,M extends string>({id,w,isolated,parts,send,onPower,observation,children}:{id:string;w:DryAssemblyState<P,M>;isolated:boolean;parts:Record<P,Part>;send:(a:DryAssemblyAction<P,M>)=>void;onPower:()=>void;observation:ReactNode;children?:ReactNode}){
 return <section className="card controls" data-testid={id+'-service'}>
 <p data-testid={id+'-service-state'}>{isolated?'Питание отключено':'Питание подключено'} · {w.unplugged?'Адаптер отделён':'Адаптер соединён'}</p>
 <button data-testid={id+'-service-mode'} aria-pressed={isolated} disabled={!!w.removed} onClick={onPower}>{isolated?'Соединить и подать питание':'Сервисный режим · обесточить'}</button>
 {children}<div className="control-grid">{(Object.keys(parts) as P[]).map(part=><button key={part} data-testid={id+'-part-'+part} disabled={!isolated||!w.unplugged||!!w.removed} onClick={()=>send({type:'remove',part})}>{w.removed===part?'Снято: ': 'Снять '}{parts[part].label}</button>)}</div>
 <p data-testid={id+'-observation'}>{observation}</p>
 {w.removed&&<div className="control-grid"><button data-testid={id+'-install-new'} onClick={()=>send({type:'replace'})}>Установить {parts[w.removed].replacement}</button><button data-testid={id+'-install-old'} onClick={()=>send({type:'reinstall'})}>Вернуть прежнюю деталь</button></div>}
 </section>;
}
