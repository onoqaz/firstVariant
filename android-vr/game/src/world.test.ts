undefined
it('cafe doorway and sidewalk form a walkable route',()=>{
 for(let z=7.5;z<12;z+=.1)expect(canWalk(13.7,z)).toBe(true);
 expect(canWalk(11,10.5)).toBe(false);expect(zone(11.8,13.7)).toContain('Кафе');
});