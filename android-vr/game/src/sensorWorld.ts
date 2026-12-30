import layout from './data/sensorScene.json';
export type SensorPoint=keyof typeof layout.points;
export const SENSOR_WORLD_POINTS=['sensorRefSource','sensorRefA','sensorRefB','sensorGndA','sensorGndB','sensorASignal','sensorAInput','sensorBSignal','sensorBInput'] as const;
export const isSensorPoint=(id:string):id is SensorPoint=>SENSOR_WORLD_POINTS.some(point=>point===id);
const xyz=(p:number[]):[number,number,number]=>{
 if(p.length!==3||!p.every(Number.isFinite))throw Error('Invalid analog sensor scene coordinate');
 return [p[0],p[1],p[2]];
};
export const sensorPositions:Record<SensorPoint,[number,number,number]>={
 sensorRefSource:xyz(layout.points.sensorRefSource),sensorRefA:xyz(layout.points.sensorRefA),sensorRefB:xyz(layout.points.sensorRefB),
 sensorGndA:xyz(layout.points.sensorGndA),sensorGndB:xyz(layout.points.sensorGndB),
 sensorASignal:xyz(layout.points.sensorASignal),sensorAInput:xyz(layout.points.sensorAInput),sensorBSignal:xyz(layout.points.sensorBSignal),sensorBInput:xyz(layout.points.sensorBInput)
};
export const SENSOR_REPAIR_ANCHORS={sensorSignal:[-.46,1.26,.83] as const,sharedReference:[-.18,1.24,.63] as const};

export const SENSOR_SERVICE={...layout.service,position:xyz(layout.service.position)};
