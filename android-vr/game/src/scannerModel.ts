/** Fictional read-only DLC interface for the M44 vehicle model.
 * No real protocol, vehicle identification, coding or programming. */
export type ScannerBlock='engine'|'body';
export type ScannerState={plugged:boolean;ignition:boolean;block:ScannerBlock|null};
export type ScannerStatus='unplugged'|'no-power'|'ignition-off'|'choose-block'|'unsupported'|'connected';
export const freshScanner=():ScannerState=>({plugged:false,ignition:false,block:null});
export function validScanner(value:unknown):value is ScannerState{
 if(!value||typeof value!=='object')return false;
 const v=value as Partial<ScannerState>;
 return typeof v.plugged==='boolean'&&typeof v.ignition==='boolean'&&(v.block===null||v.block==='engine'||v.block==='body')&&(v.plugged||v.block===null)&&(v.ignition||v.block===null);
}
export type ScannerContext={scanner?:ScannerState;lights:boolean;isolated?:boolean};
export function scannerStatus(s:ScannerContext):ScannerStatus{
 const v=s.scanner;
 // In-progress v1 orders predating this fixture retain their old auto-link.
 if(!v)return 'connected';
 if(!v.plugged)return 'unplugged';
 if(s.isolated)return 'no-power';
 if(!v.ignition&&!s.lights)return 'ignition-off';
 if(!v.block)return 'choose-block';
 return v.block==='engine'?'connected':'unsupported';
}
export const scannerLinked=(s:ScannerContext)=>scannerStatus(s)==='connected';
export const SCANNER_STATUS:Record<ScannerStatus,string>={
 unplugged:'Адаптер не подключён к DLC',
 'no-power':'Питание цепи отключено · связи нет',
 'ignition-off':'Зажигание выключено · связи нет',
 'choose-block':'Адаптер доступен · выбери блок',
 unsupported:'Выбранный блок не отвечает в этой конфигурации',
 connected:'Связь с ЭБУ двигателя установлена'
};
