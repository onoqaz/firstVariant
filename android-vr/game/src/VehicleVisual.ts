import * as T from 'three';
import {BODY_PROFILES,DEFAULT_BODY_PROFILE,type BodyProfile} from './data/vehicleProfiles';
import {addVazClassicVisual,type ClassicVazStyle} from './Vaz2101Visual';
import type {VehicleVisualStyle} from './data/vehicleCatalog';

/**
 * Visual shell of fictional compact workshop cars. Metres; front +Z,
 * right +X, ground Y=0. This module owns rendering only: no order, probe,
 * raycast targets, collision, diagnosis state or OEM pinout.
 */
export const WORKSHOP_CAR_DIMENSIONS = {
 length:4.10, width:2.00, height:1.43, wheelbase:2.46,
 track:1.72, tyreRadius:.34, tyreWidth:.24, archRadius:.40,
} as const;

const paint=(roughness:number)=>new T.MeshStandardMaterial({color:'#54768b',roughness,metalness:.10});
const material=(color:string,roughness=.82)=>new T.MeshStandardMaterial({color,roughness});
type V3=readonly [number,number,number];

function add(parent:T.Object3D,geometry:T.BufferGeometry,mat:T.Material,x=0,y=0,z=0){
 const mesh=new T.Mesh(geometry,mat);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
}
function face(parent:T.Object3D,mat:T.Material,a:V3,b:V3,c:V3,d:V3){
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...d],3));
 geometry.setIndex([0,1,2,0,2,3]);geometry.computeVertexNormals();
 return add(parent,geometry,mat);
}

export function addWorkshopVehicleShell(car:T.Group){
 // Same canonical paint colour on all parts; older low-poly panels vary in
 // finish, not arbitrary case-dependent grime or diagnostic clues.
 const bodyMaterial=paint(.58),roofMaterial=paint(.66),hoodMaterial=paint(.52);
 const trim=material('#293638'),rubber=material('#20272a'),steel=material('#9aa4a3',.56);
 const moulding=material('#35423f',.88),sidewall=material('#343c3c',.94);
 const glass=new T.MeshStandardMaterial({color:'#354d58',roughness:.29,side:T.DoubleSide});
 const frame=new T.MeshStandardMaterial({color:'#344c54',side:T.DoubleSide,roughness:.8});
 const cabinTrim=new T.MeshStandardMaterial({color:'#263236',side:T.DoubleSide});
 const rearLamp=material('#9e4d3e',.56),reverseLamp=material('#bdbb9f',.52);
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,mat:T.Material,parent:T.Object3D=car)=>add(parent,new T.BoxGeometry(w,h,d),mat,x,y,z);
 const cylinder=(x:number,y:number,z:number,r:number,d:number,mat:T.Material)=>{
  const m=add(car,new T.CylinderGeometry(r,r,d,20),mat,x,y,z);m.rotation.z=Math.PI/2;return m;
 };
 // A beveled side silhouette with real wheel-arch cutouts, extruded across the track.
 // The upper engine bay remains exposed: no solid box spanning the open hood.
 const side=new T.Shape();
 side.moveTo(-1.96,.36);side.lineTo(-1.96,.70);side.lineTo(-1.72,.82);
 side.lineTo(-.95,.86);side.lineTo(.40,.87);side.lineTo(1.66,.84);side.lineTo(1.95,.70);
 side.lineTo(1.95,.35);side.lineTo(1.63,.35);
 side.absarc(1.23,.35,WORKSHOP_CAR_DIMENSIONS.archRadius,0,Math.PI,false);
 side.lineTo(-.83,.35);
 side.absarc(-1.23,.35,WORKSHOP_CAR_DIMENSIONS.archRadius,0,Math.PI,false);
 side.lineTo(-1.96,.36);side.closePath();
 const shell=new T.ExtrudeGeometry(side,{depth:1.68,bevelEnabled:true,bevelThickness:.045,bevelSize:.025,bevelSegments:1,curveSegments:8,steps:1});
 // Side coordinates (z,y,thickness) -> world (x,y,z).
 shell.rotateY(-Math.PI/2);shell.translate(.84,0,0);
 const bodyPaint=add(car,shell,bodyMaterial);
 box(0,.31,0,1.18,.10,2.75,trim);
 // A low trapezoidal cabin, sloped screens, separate front/rear side glass and pillars.
 const roofPaint=box(0,1.395,-.59,1.23,.07,1.10,roofMaterial);
 box(0,.89,-.54,1.31,.07,1.67,trim);
 box(-.34,.96,-.22,.42,.15,.40,cabinTrim);box(.34,.96,-.22,.42,.15,.40,cabinTrim);
 box(0,.96,-.93,1.03,.15,.38,cabinTrim);
 box(0,1.02,.27,1.22,.09,.20,cabinTrim);
 face(car,glass,[-.665,.92,.34],[.665,.92,.34],[.585,1.36,-.05],[-.585,1.36,-.05]);
 const sidePoint=(sign:number,z:number,y:number):V3=>[sign*(.738-.125*(y-.89)/.49),y,z];
 const sideQuad=(sign:number,mat:T.Material,za:number,zb:number,ztb:number,zta:number,lo=.91,hi=1.35,parent:T.Object3D=car)=>
  face(parent,mat,sidePoint(sign,za,lo),sidePoint(sign,zb,lo),sidePoint(sign,ztb,hi),sidePoint(sign,zta,hi));
 for(const sign of [-1,1]){
  sideQuad(sign,frame,.37,.28,-.12,-.04);
  sideQuad(sign,frame,-.49,-.60,-.63,-.53);
  if(sign>0)sideQuad(sign,glass,.27,-.49,-.53,-.12);
  // Physical door divisions/handles; no marker IDs or selectable hit areas are moved.
  for(const z of [.39,-.55])box(sign*.89,.61,z,.014,.38,.015,trim);
  box(sign*.89,.78,-1.34,.014,.13,.016,trim);
  // Restrained protective side moulding, inside the pre-existing vehicle envelope.
  box(sign*.887,.52,0,.014,.045,1.47,moulding);
  box(sign*.89,.77,-.36,.028,.038,.145,steel);
  box(sign*.89,.77,-1.00,.028,.038,.145,steel);
  box(sign*.90,1.00,.17,.20,.115,.155,trim);
  box(sign*.93,1.00,.084,.13,.080,.020,steel);
 }
 // Change only the rear cabin/roof by stable profile. The front door and
 // its moving glass, engine bay, all wheels, bumper and lamps never move.
 // Rebuild the small rear group once per actual change; dispose old geometry
 // (materials are shared with the permanent structure, never disposed here).
 const rearCabin=new T.Group();car.add(rearCabin);
 let activeProfile:BodyProfile|undefined;
 function setBodyProfile(id:BodyProfile){
  if(activeProfile===id)return;
  activeProfile=id;
  for(const part of rearCabin.children.slice()){
   rearCabin.remove(part);if(part instanceof T.Mesh)part.geometry.dispose();
  }
  const profile=BODY_PROFILES[id],frontRoofZ=-.04;
  rearCabin.name='vehicle-cabin-rear.'+id;
  roofPaint.position.z=(frontRoofZ+profile.roofRearZ)/2;
  roofPaint.scale.z=(frontRoofZ-profile.roofRearZ)/1.10;
  const lo=profile.rearWindowLowerZ,hi=profile.rearWindowUpperZ;
  face(rearCabin,glass,[.655,.92,lo],[-.655,.92,lo],[-.585,1.36,hi],[.585,1.36,hi]);
  for(const sign of [-1,1]){
   for(const q of profile.rearPillars)sideQuad(sign,frame,q[0],q[1],q[2],q[3],.91,1.35,rearCabin);
   for(const q of profile.rearSideWindows)sideQuad(sign,glass,q[0],q[1],q[2],q[3],.91,1.35,rearCabin);
  }
  // Floor of the extended cargo/liftback cabin: inside the existing shell.
  const cargoEnd=lo+.08,cargoStart=-1.32;
  if(cargoEnd<cargoStart-.02)box(0,.89,(cargoEnd+cargoStart)/2,1.25,.06,cargoStart-cargoEnd,cabinTrim,rearCabin);
 }
 setBodyProfile(DEFAULT_BODY_PROFILE);
 // The left front glass is the actual animated window. Preserve its existing rest Y.
 const glassRestY=1.14,glassRestZ=-.34;
 const glassLocal=(z:number,y:number):V3=>{const a=sidePoint(-1,z,y);return [a[0],a[1]-glassRestY,a[2]-glassRestZ];};
 const doorWindow=face(car,glass,glassLocal(.27,.91),glassLocal(-.49,.91),glassLocal(-.53,1.35),glassLocal(-.12,1.35));
 doorWindow.position.set(0,glassRestY,glassRestZ);
 const sidewallEdge=new T.TorusGeometry(.267,.009,6,24);
 for(const x of [-WORKSHOP_CAR_DIMENSIONS.track/2,WORKSHOP_CAR_DIMENSIONS.track/2])for(const z of [-WORKSHOP_CAR_DIMENSIONS.wheelbase/2,WORKSHOP_CAR_DIMENSIONS.wheelbase/2]){
  const sign=Math.sign(x),outer=x+sign*.086;
  cylinder(x,.35,z,WORKSHOP_CAR_DIMENSIONS.tyreRadius,WORKSHOP_CAR_DIMENSIONS.tyreWidth,rubber);
  // Subtle sidewall band, inset inside the tyre/mirror silhouette.
  const band=add(car,sidewallEdge,sidewall,x+sign*(WORKSHOP_CAR_DIMENSIONS.tyreWidth/2-.002),.35,z);band.rotation.y=Math.PI/2;
  cylinder(outer,.35,z,.222,.020,trim);
  cylinder(outer+sign*.018,.35,z,.202,.018,steel);
  for(let i=0;i<5;i++){
   const a=i*Math.PI*2/5;const spoke=box(outer+sign*.030,.35+Math.sin(a)*.133,z+Math.cos(a)*.133,.010,.026,.115,trim);
   spoke.rotation.x=-a;
  }
  cylinder(outer+sign*.032,.35,z,.070,.020,steel);
 }
 // Bumpers, grille and separate lens materials (the caller still controls emissive lights).
 const genericTrim=new T.Group();car.add(genericTrim);
 box(0,.49,1.975,1.78,.18,.12,trim,genericTrim);
 box(0,.67,1.966,.66,.22,.06,trim,genericTrim);
 for(let i=0;i<6;i++)box(-.275+i*.11,.67,2.00,.035,.17,.018,steel,genericTrim);
 for(const x of [-.61,.61])box(x,.72,1.975,.50,.26,.058,trim,genericTrim);
 const left=box(-.61,.72,1.997,.46,.23,.04,material('#b8b8a3',.38),genericTrim);
 const right=box(.61,.72,1.997,.46,.23,.04,material('#b8b8a3',.38),genericTrim);
 box(0,.43,2.055,.42,.12,.025,reverseLamp,genericTrim);
 box(0,.49,-1.98,1.78,.17,.10,trim,genericTrim);
 for(const x of [-.59,.59]){
  box(x,.69,-1.98,.45,.18,.055,rearLamp,genericTrim);
  box(x-Math.sign(x)*.14,.69,-2.012,.115,.105,.018,reverseLamp,genericTrim);
 }
 box(0,.69,-1.992,.42,.12,.026,reverseLamp,genericTrim);
 const classicTrims=new Map<ClassicVazStyle,T.Group>();
 const setVisualStyle=(style:VehicleVisualStyle)=>{
  genericTrim.visible=style==='generic';
  if(style!=='generic'&&!classicTrims.has(style))classicTrims.set(style,addVazClassicVisual(car,left.material,right.material,style));
  for(const [id,group] of classicTrims)group.visible=id===style;
 };
 // Open hood, hinged near the cowl. Tapered plan, separate underside reinforcements.
 const hoodPlan=new T.Shape();
 hoodPlan.moveTo(-.83,-.74);hoodPlan.lineTo(.83,-.74);hoodPlan.lineTo(.77,.70);
 hoodPlan.lineTo(.69,.78);hoodPlan.lineTo(-.69,.78);hoodPlan.lineTo(-.77,.70);hoodPlan.closePath();
 const hoodGeometry=new T.ExtrudeGeometry(hoodPlan,{depth:.045,bevelEnabled:true,bevelThickness:.013,bevelSize:.012,bevelSegments:1,steps:1});
 hoodGeometry.rotateX(Math.PI/2);hoodGeometry.translate(0,.0225,0);
 const hood=add(car,hoodGeometry,hoodMaterial,0,1.36,.65);hood.rotation.x=-.82;
 for(const x of [-.49,.49])box(x,-.045,0,.045,.032,1.24,trim,hood);
 box(0,-.044,-.54,1.18,.03,.04,trim,hood);
 return {bodyPaint,roofPaint,hood,left,right,doorWindow,setBodyProfile,rearCabin,setVisualStyle};
}
