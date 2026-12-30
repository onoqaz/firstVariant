import specification from './vehicleProfiles.json';

// One authored metre-profile table for the renderer and build-time catalog
// guard. Vehicles refer to the stable key, never to translated display text.
export const BODY_PROFILES=specification.profiles;
export type BodyProfile=keyof typeof BODY_PROFILES;
export const DEFAULT_BODY_PROFILE=specification.default as BodyProfile;
