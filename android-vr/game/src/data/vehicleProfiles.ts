import specification from './vehicleProfiles.json';

// One authored metre-profile table for the renderer and build-time catalog
// guard. Vehicles refer to the stable key, never to translated display text.
export const BODY_PROFILES=specification.profiles;
export type BodyProfile=keyof typeof BODY_PROFILES;
export const DEFAULT_BODY_PROFILE=specification.default as BodyProfile;

// Shared physical anchor for the common under-hood scene, independent of body profile.
export const CHARGE_SERVICE={...specification.serviceAnchors.charge,position:specification.serviceAnchors.charge.position as [number,number,number]};

export const FUSE_SERVICE={...specification.serviceAnchors.fuse,position:specification.serviceAnchors.fuse.position as [number,number,number]};

export const GROUND_SERVICE={...specification.serviceAnchors.ground,position:specification.serviceAnchors.ground.position as [number,number,number],probe:{...specification.serviceAnchors.ground.probe,position:specification.serviceAnchors.ground.probe.position as [number,number,number]}};

export const STARTER_GROUND_SERVICE={...specification.serviceAnchors.starterGround,position:specification.serviceAnchors.starterGround.position as [number,number,number]};
