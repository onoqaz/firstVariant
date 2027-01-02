import presets from './data/debugVisualPresets.json';

// Only named, authored renderer views. No arbitrary world coordinates,
// target objects, diagnostic state, or player persistence capability.
export const DEBUG_VISUAL_PRESETS=presets;
export type DebugVisualPresetId=keyof typeof DEBUG_VISUAL_PRESETS;
export const isDebugVisualPreset=(value:unknown):value is DebugVisualPresetId=>typeof value==='string'&&Object.hasOwn(DEBUG_VISUAL_PRESETS,value);
export type DebugGeometryBounds=Readonly<{min:readonly number[];max:readonly number[];size:readonly number[]}>;
export type DebugRenderSample=Readonly<{calls:number;triangles:number;submitMs:number}>;
export type DebugVisualSnapshot=Readonly<{
 preset:DebugVisualPresetId;frame:number;position:readonly number[];yaw:number;pitch:number;
 bodyProfile:string;viewport:Readonly<{width:number;height:number;canvasWidth:number;canvasHeight:number}>;
 bounds:Readonly<{overall:DebugGeometryBounds;roof:DebugGeometryBounds;rearCabin:DebugGeometryBounds}>;
 render:Readonly<{normal:DebugRenderSample;withHitProxies:DebugRenderSample}>;
}>;
export interface DebugVisualRenderPort{
 selectPreset(id:DebugVisualPresetId):void;
 snapshot():DebugVisualSnapshot|null;
}
