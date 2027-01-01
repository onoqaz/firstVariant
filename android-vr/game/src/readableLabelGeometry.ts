import * as T from 'three';

// Text is not ordinary double-sided surface paint. A reverse-facing viewer
// must see the same reading direction, so each face has its own UV orientation
// and outward winding. FrontSide culls the other face without z-fighting.
// Return one mesh geometry so existing position, billboard and hit logic works.
export function readableLabelGeometry(width:number,height:number){
 const x=width/2,y=height/2;
 const corners=[-x,-y,0,x,-y,0,-x,y,0,x,y,0];
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute([...corners,...corners],3));
 geometry.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1,1,1,1,0,0,0,1,1,0,1],2));
 geometry.setIndex([0,1,2,2,1,3,4,6,5,6,7,5]);
 geometry.computeVertexNormals();
 return geometry;
}
