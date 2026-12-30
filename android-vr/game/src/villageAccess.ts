import village from './data/scenes/village.json';
import route from './data/scenes/route.json';

// One physical footprint source for rendering and collision. The new square
// joins the existing street, without opening the private house interiors.
const b=village.bounds,m=village.avatarMargin;
// Geometry-only homes sit outside the walkable pocket; using their real
// footprint here keeps later changes to the scene from opening a wall.
const houses=village.houses.map(h=>{
 const [x,z]=h.center,[w,,d]=h.size;
 return [x-w/2-m,x+w/2+m,z-d/2-m,z+d/2+m] as const;
});
const objects=village.features.filter(f=>f.kind==='solid').map(f=>{
 const [x,,z]=f.center,[w,,d]=f.size;
 return [x-w/2-m,x+w/2+m,z-d/2-m,z+d/2+m] as const;
});
const birch=route.tree;
export function villageContains(x:number,z:number){
 return x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ;
}
export function villageCanWalk(x:number,z:number){
 return villageContains(x,z)&&!houses.concat(objects).some(([x1,x2,z1,z2])=>x>=x1&&x<=x2&&z>=z1&&z<=z2)
  &&Math.hypot(x-birch.position[0],z-birch.position[2])>birch.radius+m;
}
