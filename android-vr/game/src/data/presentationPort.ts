/** Narrow presentation projection port. Canonical records and simulation are not mutable through it. */
export interface PresentationPort {
 text(uid:string,canonical:string):string;
 vehicleColor(uid:string,canonical:string):string;
}
