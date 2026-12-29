import {homeAnchors} from './homeAccess';

// Only the fresh campaign starts at the actual bus stop. Existing saves and
// isolated diagnostic fixtures retain the original workshop spawn.
export type SceneSpawnId='arrival'|'workshop';
type Spawn=Readonly<{x:number;z:number;yaw:number}>;
export function sceneSpawn(id:SceneSpawnId):Spawn{
 if(id==='arrival'){const [x,,z]=homeAnchors.arrival.position;return {x,z,yaw:Math.PI};}
 return {x:-2.8,z:4.4,yaw:-.24};
}
