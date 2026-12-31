import layout from './data/sleepScene.json';
const xyz=(p:number[]):[number,number,number]=>[p[0],p[1],p[2]];
export const SLEEP_SERVICE={...layout.service,position:xyz(layout.service.position)};
export const sleepPositions=Object.fromEntries(Object.entries(layout.points).map(([id,p])=>[id,xyz(p)])) as Record<keyof typeof layout.points,[number,number,number]>;

export const SIGNAL_SERVICE={...layout.signalService,position:SLEEP_SERVICE.position};
export const MECHANICAL_SERVICE={...layout.mechanicalService,position:xyz(layout.mechanicalService.position)};

export const TIMING_SERVICE={...layout.timingService,position:SLEEP_SERVICE.position};
export const TIMING_REFERENCE_SERVICE={...layout.timingReferenceService,position:MECHANICAL_SERVICE.position};
