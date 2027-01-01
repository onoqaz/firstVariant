import type {ReactNode} from 'react';
type Part={label:string;replacement:string};
type LocalAction<P extends string>={type:'remove';part:P}|{type:'replace'|'reinstall'};
type Area=[number,number,number,number];
type RenderPart<P extends string>=(part:P,shape:ReactNode,area:Area)=>ReactNode;
type Props<P extends string>={
 id:string;w:{unplugged:boolean;removed:P|null};isolated:boolean;parts:Record<P,Part>;
 send:(a:LocalAction<P>)=>void;onPower:()=>void;observation?:ReactNode;header?:ReactNode;children?:ReactNode;
 connector?:string;oldLabel?:string;partLabel?:(part:P)=>string;renderParts?:(node:RenderPart<P>)=>ReactNode;
};
/** One local service shell. The domain supplies geometry, parts and read-only
 * observations; the reducer alone authorizes and performs physical actions. */
export function DryAssemblyPanel<P extends string>({id,w,isolated,parts,send,onPower,observation,header,children,connector='Разъём',oldLabel='Вернуть прежнюю деталь',partLabel,renderParts}:Props<P>){
 const available=isolated&&w.unplugged&&!w.removed;
 const label=(p:P)=>partLabel?.(p)??parts[p].label;
 const connected=connector==='Адаптер'?'Адаптер соединён':connector==='Блок'?'Блок подключён':'Разъём соединён';
 const node:RenderPart<P>=(part,shape,[x,y,width,height])=>w.removed===part?<rect key={part} x={x} y={y} width={width} height={height} rx="6" className="dry-part-empty"/>:<g key={part} role="button" tabIndex={0} className="dry-part" data-ready={available} data-testid={id+'-part-'+part} aria-label={'Снять '+label(part)} onClick={()=>send({type:'remove',part})} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();send({type:'remove',part});}}}>
  <title>{available?'Снять '+label(part):w.removed?'Сначала установить снятую деталь':'Сначала обесточить и отделить узел'}</title>
  {shape}<rect x={x} y={y} width={width} height={height} rx="6" className="dry-part-outline"/>
 </g>;
 return <section className="card controls dry-assembly" data-testid={id+'-service'}>
  {header}
  <p data-testid={id+'-service-state'} className="dry-service-state"><span>{isolated?'Питание отключено':'Питание подключено'}</span><span>{w.unplugged?connector+' отделён':connected}</span></p>
  <button data-testid={id+'-service-mode'} aria-pressed={isolated} disabled={!!w.removed} onClick={onPower}>{isolated?'Соединить и подать питание':'Остановить и обесточить'}</button>
  {renderParts?<><p data-testid={id+'-part-guide'} className="dry-part-guide">{w.removed?'Установи снятую деталь':available?'Нажми на деталь, чтобы снять':'Отключи питание для снятия деталей'}</p>{renderParts(node)}</>:<div className="control-grid">{(Object.keys(parts) as P[]).map(part=><button key={part} data-testid={id+'-part-'+part} disabled={!available} onClick={()=>send({type:'remove',part})}>{w.removed===part?'Снято: ':'Снять '}{label(part)}</button>)}</div>}
  {observation!=null&&<p data-testid={id+'-observation'}>{observation}</p>}
  {w.removed&&<div className="control-grid"><button data-testid={id+'-install-new'} onClick={()=>send({type:'replace'})}>Установить {parts[w.removed].replacement}</button><button data-testid={id+'-install-old'} onClick={()=>send({type:'reinstall'})}>{oldLabel}</button></div>}
  {children}
 </section>;
}
