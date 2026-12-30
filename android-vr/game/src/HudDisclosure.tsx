import {useId,useState,type ReactNode} from 'react';
/** Instrument settings are disclosure only, never equipment ownership. */
export function HudDisclosure({name,icon,open,onToggle,children}:{name:string;icon:string;open:boolean;onToggle:()=>void;children:ReactNode}){
 const id=useId();const labels:Record<string,string>={meter:'мультиметр',lamp:'контрольная лампа',jumper:'перемычка',harness:'жгут',smoke:'дымогенератор'};
 return <><button type="button" className="hud-settings-toggle" data-testid={'hud-settings-'+name} aria-label={(open?'Скрыть настройки: ':'Настройки: ')+(labels[name]??name)} aria-expanded={open} aria-controls={id} onClick={onToggle}><span aria-hidden="true">{icon}</span></button><div id={id} className="hud-details" hidden={!open}>{children}</div></>;
}
export function HudSettings({name,icon,children}:{name:string;icon:string;children:ReactNode}){
 const [open,setOpen]=useState(false);
 return <HudDisclosure name={name} icon={icon} open={open} onToggle={()=>setOpen(v=>!v)}>{children}</HudDisclosure>;
}
