// Same declarative part tray for physical adaptations; domains own labels and actions.
export function AssemblyPartsTray<G extends string>({parts,selected,label,prefix,choose}:{parts:Record<G,readonly {id:string;label:string;price:number}[]>;selected:Partial<Record<G,string>>;label:(group:G)=>string|undefined;prefix:string;choose:(group:G,id:string)=>void}){
 return <div className="task"><b>Комплект и смета</b>{(Object.keys(parts) as G[]).map(group=><fieldset key={group}><legend>{label(group)}</legend><div className="control-grid">{parts[group].map(part=><button key={part.id} data-testid={prefix+'-part-'+part.id} aria-pressed={selected[group]===part.id} onClick={()=>choose(group,part.id)}>{part.label} · {part.price} ₽</button>)}</div></fieldset>)}</div>;
}
