import {createContext,useContext,useId,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
type HudName='meter'|'lamp'|'jumper'|'harness'|'smoke';
type HudState={active:HudName|null;toggle:(name:HudName)=>void;outlet:HTMLDivElement|null};
const HudContext=createContext<HudState|null>(null);
export type {HudName};
export const HudSettingsProvider=HudContext.Provider;
const labels:Record<HudName,string>={meter:'мультиметр',lamp:'контрольная лампа',jumper:'перемычка',harness:'жгут',smoke:'дымогенератор'};
const skins:Record<HudName,string>={meter:'',lamp:'hud-control-lamp',jumper:'hud-jumper',harness:'hud-harness',smoke:'hud-harness'};
/** A compact icon on its own readout, with one shared bounded settings sheet. */
export function HudDisclosure({name,icon,open,onToggle,children}:{name:HudName;icon:string;open:boolean;onToggle:()=>void;children:ReactNode}){
 const id=useId(),outlet=useContext(HudContext)?.outlet;
 return <><button type="button" className="hud-settings-toggle" data-testid={'hud-settings-'+name} aria-label={(open?'Скрыть настройки: ':'Настройки: ')+labels[name]} aria-expanded={open} aria-controls={id} onClick={onToggle}><span aria-hidden="true">{icon}</span></button>{outlet&&createPortal(<div id={id} className={'hud-meter hud-details hud-settings-sheet '+skins[name]} hidden={!open}>{children}</div>,outlet)}</>;
}
export function HudSettings({name,icon,children}:{name:HudName;icon:string;children:ReactNode}){
 const state=useContext(HudContext);
 if(!state)return null;
 return <HudDisclosure name={name} icon={icon} open={state.active===name} onToggle={()=>state.toggle(name)}>{children}</HudDisclosure>;
}
