import layout from './data/sleepScene.json';
const xyz=(p:number[]):[number,number,number]=>[p[0],p[1],p[2]];
const positions=<K extends string>(p:Record<K,number[]>)=>Object.fromEntries(Object.entries<number[]>(p).map(([id,v])=>[id,xyz(v)])) as Record<K,[number,number,number]>;
export const SLEEP_SERVICE={...layout.service,position:xyz(layout.service.position)};
export const sleepPositions=positions(layout.points);

export const SIGNAL_SERVICE={...layout.signalService,position:xyz(layout.signalService.position)};
export const MECHANICAL_SERVICE={...layout.mechanicalService,position:xyz(layout.mechanicalService.position)};

export const TIMING_SERVICE={...layout.timingService,position:xyz(layout.timingService.position)};
export const TIMING_REFERENCE_SERVICE={...layout.timingReferenceService,position:MECHANICAL_SERVICE.position};

export const signalPositions=positions(layout.signalPoints);
export const timingPositions=positions(layout.timingPoints);
export const trimPositions=positions(layout.trimPoints);
