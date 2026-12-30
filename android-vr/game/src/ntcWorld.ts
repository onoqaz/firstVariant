import layout from './data/ntcScene.json';
import type {GameState} from './model';
import {isNtc} from './ntcModel';
export type NtcPoint=keyof typeof layout.points;
export const NTC_POINTS=['ntcSupply','ntcInput','ntcGround','ntcReturn','ntcPin1','ntcPin2'] as const;
export const isNtcPoint=(id:string):id is NtcPoint=>NTC_POINTS.some(p=>p===id);
function xyz(p:number[]):[number,number,number]{
 if(p.length!==3||!p.every(Number.isFinite))throw Error('Invalid NTC scene position');
 return [p[0],p[1],p[2]];
}
export const ntcPositions:Record<NtcPoint,[number,number,number]>={
 ntcSupply:xyz(layout.points.ntcSupply),ntcInput:xyz(layout.points.ntcInput),ntcGround:xyz(layout.points.ntcGround),
 ntcReturn:xyz(layout.points.ntcReturn),ntcPin1:xyz(layout.points.ntcPin1),ntcPin2:xyz(layout.points.ntcPin2)
};
export const ntcConnectorPosition=(unplugged:boolean)=>xyz(layout.connector[unplugged?'detached':'attached']);
export const ntcWorldActive=(s:GameState)=>isNtc(s.variant)&&(s.phase==='diagnose'||s.phase==='repair'||s.phase==='retest');
export const ntcPointExposed=(s:GameState,id:NtcPoint)=>ntcWorldActive(s)&&s.phase!=='repair'&&((id!=='ntcPin1'&&id!=='ntcPin2')||!!s.ntcUnplugged);
