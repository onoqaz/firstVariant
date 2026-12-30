import * as T from 'three';

type Footprint=Readonly<{length:number;width:number;wheelbase:number;track:number;tyreWidth:number}>;
type GroundCentre=Readonly<{x:number;z:number}>;

// Original low-cost grounding cue. One 64² RGBA texture, one plane geometry,
// two materials and two draw calls for the broad footprint plus four contact
// spots. No shadow map, light pass, external image, per-frame allocation,
// collision, raycast target or contribution to the vehicle's measured Box3.
function shadowTexture(){
 const size=64,data=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const nx=(x+.5-size/2)/(size/2),ny=(y+.5-size/2)/(size/2);
  const falloff=Math.max(0,1-nx*nx-ny*ny),i=(y*size+x)*4;
  data[i]=255;data[i+1]=255;data[i+2]=255;
  data[i+3]=Math.round(255*falloff*falloff);
 }
 const texture=new T.DataTexture(data,size,size,T.RGBAFormat);
 texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearFilter;
 texture.generateMipmaps=false;texture.needsUpdate=true;return texture;
}

/** Independent ground-plane group. Reuse the canonical chassis dimensions:
 * the visual is not part of the car parent or any physics/interaction object. */
export function addVehicleContactShadows(scene:T.Scene,centre:GroundCentre,footprint:Footprint){
 const root=new T.Group();root.name='vehicle.contact-shadows';root.userData.visualOnly=true;
 root.position.set(centre.x,0,centre.z);scene.add(root);
 const texture=shadowTexture(),plane=new T.PlaneGeometry(1,1);
 const mat=(opacity:number)=>new T.MeshBasicMaterial({
  color:'#172024',map:texture,transparent:true,opacity,depthWrite:false,
 });
 // The bay slab finishes at Y=0; this is above it and below the painted
 // service markings. Slightly different heights prevent coplanar fighting.
 const body=new T.Mesh(plane,mat(.35));body.name='vehicle.shadow-body';
 body.rotation.x=-Math.PI/2;body.position.y=.013;
 body.scale.set(footprint.width*.98,footprint.length*.96,1);root.add(body);
 const contacts=new T.InstancedMesh(plane,mat(.61),4);
 contacts.name='vehicle.shadow-wheel-contacts';
 const pose=new T.Object3D();pose.rotation.x=-Math.PI/2;
 let i=0;
 for(const x of [-footprint.track/2,footprint.track/2])for(const z of [-footprint.wheelbase/2,footprint.wheelbase/2]){
  pose.position.set(x,.015,z);pose.scale.set(footprint.tyreWidth*2.25,.64,1);pose.updateMatrix();
  contacts.setMatrixAt(i++,pose.matrix);
 }
 contacts.instanceMatrix.needsUpdate=true;contacts.computeBoundingBox();contacts.computeBoundingSphere();
 root.add(contacts);
 return root;
}
