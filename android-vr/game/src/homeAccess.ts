import home from './data/scenes/home.json';

// Shared engine-neutral footprints, expanded by the same avatar margin used in
// the existing continuous world. Rendering and walking read one data source.
const b=home.bounds;
export function homeContains(x:number,z:number) {
  return x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ;
}
const colliders=home.entities.filter(e=>e.kind==='wall'||e.kind==='solid').map(e=>{
  const [x,,z]=e.center,[w,,d]=e.size,m=home.avatarMargin;
  return [x-w/2-m,x+w/2+m,z-d/2-m,z+d/2+m] as const;
});
export function homeCanWalk(x:number,z:number) {
  return homeContains(x,z)&&!colliders.some(([x1,x2,z1,z2])=>x>=x1&&x<=x2&&z>=z1&&z<=z2);
}
export const homeAnchors=home.anchors;
