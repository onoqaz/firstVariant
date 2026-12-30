import {homeAnchors} from './homeAccess';

// Only the fresh campaign starts at the actual bus stop. Existing saves and
// isolated diagnostic fixtures retain the original workshop spawn position.
export type SceneSpawnId='arrival'|'workshop';
type Spawn=Readonly<{x:number;z:number;yaw:number;pitch:number}>;
export function sceneSpawn(id:SceneSpawnId):Spawn{
 if(id==='arrival'){const [x,,z]=homeAnchors.arrival.position;return {x,z,yaw:Math.PI,pitch:0};}
 // Same walkable point and eye height. Aim across the actual car envelope:
 // the previous ~14° yaw missed its right portion on a narrow viewport.
 // A slight downward pitch frames the work area, not the ceiling.
 return {x:-2.8,z:4.4,yaw:-.54,pitch:-.14};
}
