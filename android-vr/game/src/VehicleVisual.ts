import * as T from 'three';
import {vehiclePanel,tyreGeometry,curvedGlassGeometry} from './VehicleSurface';
import visualStyles from './data/vehicleVisualStyles.json';
import {BODY_PROFILES,DEFAULT_BODY_PROFILE,type BodyProfile} from './data/vehicleProfiles';
import {addVazClassicVisual} from './Vaz2101Visual';
import {modelFor,transmissionKind,type VehicleModelUid,type VehicleVisualStyle,type TransmissionKind} from './data/vehicleCatalog';

/**
 * Visual shell of fictional compact workshop cars. Metres; front +Z,
 * right +X, ground Y=0. This module owns rendering only: no order, probe,
 * raycast targets, collision, diagnosis state or OEM pinout.
 */
export const WORKSHOP_CAR_DIMENSIONS = {
 length:4.10, width:2.00, height:1.43, wheelbase:2.46,
 track:1.72, tyreRadius:.34, tyreWidth:.24, archRadius:.40,
} as const;

const paint=(roughness:number)=>new T.MeshStandardMaterial({color:'#54768b',roughness,metalness:.19});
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

export function addWorkshopVehicleShell(car:T.Group,serviceDetails=true){
 // Same canonical paint colour on all parts; older low-poly panels vary in
 // finish, not arbitrary case-dependent grime or diagnostic clues.
 const bodyMaterial=paint(.58),roofMaterial=paint(.66),hoodMaterial=paint(.52);
 const trim=material('#293638'),rubber=material('#20272a'),steel=material('#9aa4a3',.56);
 const moulding=material('#35423f',.88),sidewall=material('#343c3c',.94);
 const glass=new T.MeshStandardMaterial({color:'#4c666e',roughness:.37,side:T.DoubleSide,transparent:true,opacity:.48,depthWrite:false});
 const frame=new T.MeshStandardMaterial({color:'#344c54',side:T.DoubleSide,roughness:.8});
 const cabinTrim=new T.MeshStandardMaterial({color:'#263236',side:T.DoubleSide});
 const rearLamp=material('#9e4d3e',.56),reverseLamp=material('#bdbb9f',.52);
 const upholstery=material('#555b53',.94),seam=material('#777e70',.96),dashboard=material('#343b37',.88),dialFace=material('#202b2c',.62),dialRing=material('#a6aaa0',.50);
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,mat:T.Material,parent:T.Object3D=car)=>add(parent,vehiclePanel(w,h,d),mat,x,y,z);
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
 const shell=new T.ExtrudeGeometry(side,{depth:1.68,bevelEnabled:true,bevelThickness:.045,bevelSize:.025,bevelSegments:2,curveSegments:12,steps:1});
 // Side coordinates (z,y,thickness) -> world (x,y,z).
 shell.rotateY(-Math.PI/2);shell.translate(.84,0,0);
 const bodyPaint=add(car,shell,bodyMaterial);
 const baseShell=Float32Array.from(shell.attributes.position.array);
 const styleSurface={classic:{taper:.025,shoulder:.012,roughness:.55},rounded:{taper:.065,shoulder:.035,roughness:.40},utility:{taper:.040,shoulder:.021,roughness:.47}} as const;
 const updateBodySurface=(style:VehicleVisualStyle)=>{
  const spec=styleSurface[visualStyles[style].surface as keyof typeof styleSurface],p=shell.attributes.position;
  for(let i=0;i<p.count;i++){const x=baseShell[i*3],y=baseShell[i*3+1],z=baseShell[i*3+2];
   // Taper only the very ends and the shoulder of the existing side envelope.
   // Wheel arches, sill, door division and all gameplay coordinates stay fixed.
   const end=Math.max(0,(Math.abs(z)-1.57)/.45),upper=Math.max(0,(y-.79)/.10);
   p.setXYZ(i,x*(1-spec.taper*Math.min(1,end*end)-spec.shoulder*Math.min(1,upper)),y,z);
  }
  p.needsUpdate=true;shell.computeVertexNormals();shell.computeBoundingBox();shell.computeBoundingSphere();
  bodyMaterial.roughness=spec.roughness;roofMaterial.roughness=spec.roughness;hoodMaterial.roughness=spec.roughness;
 };
 
 box(0,.31,0,1.18,.10,2.75,trim);
 const cabinStart=car.children.length;
 // A low trapezoidal cabin, sloped screens, separate front/rear side glass and pillars.
 const roofPaint=box(0,1.395,-.59,1.23,.07,1.10,roofMaterial);
 box(0,.89,-.54,1.31,.07,1.67,trim);
 // Visible low-poly cabin, inside the same envelope: seats, steering, dashboard
 // and gear lever. No new interactions or claims about OEM interior trim.
 for(const x of [-.34,.34]){
  box(x,.96,-.20,.43,.15,.40,upholstery);
  const back=box(x,1.12,-.42,.42,.31,.10,upholstery);back.rotation.x=-.12;
  box(x,1.30,-.455,.25,.11,.095,upholstery);
  for(const dx of [-.125,.125])box(x+dx,1.045,-.20,.013,.012,.31,seam);
  box(x,1.14,-.365,.29,.013,.012,seam);
 }
 box(0,.96,-.93,1.03,.15,.38,upholstery);
 box(0,1.10,-1.10,1.02,.27,.11,upholstery);
 for(const x of [-.18,.18])box(x,1.04,-.93,.015,.012,.31,seam);
 box(0,1.02,.27,1.22,.09,.20,dashboard);
 box(-.34,1.09,.19,.40,.12,.13,dashboard);
 for(const x of [-.425,-.255]){
  const ring=add(car,new T.CylinderGeometry(.057,.057,.014,16),dialRing,x,1.095,.115);ring.rotation.x=Math.PI/2;
  const dial=add(car,new T.CylinderGeometry(.048,.048,.014,16),dialFace,x,1.095,.102);dial.rotation.x=Math.PI/2;
  box(x+.008,1.10,.092,.009,.031,.008,seam).rotation.z=-.55;
 }
 const wheel=add(car,new T.TorusGeometry(.133,.016,8,24),rubber,-.34,1.13,.015);wheel.rotation.x=-.28;
 box(-.34,1.13,.019,.23,.025,.025,dashboard);
 box(-.34,1.075,.036,.024,.12,.022,dashboard);
 box(-.34,1.13,.035,.065,.052,.045,dashboard);
 box(-.34,1.095,.10,.04,.04,.15,dashboard);
 const shifter=add(car,new T.CylinderGeometry(.013,.017,.18,10),steel,0,1.015,-.19);shifter.rotation.z=.14;
 const shiftKnob=add(car,new T.SphereGeometry(.037,10,7),rubber,-.012,1.108,-.19);
 const autoSelector=new T.Group();car.add(autoSelector);autoSelector.visible=false;
 box(0,.955,-.19,.16,.035,.29,trim,autoSelector);box(-.015,.976,-.19,.033,.012,.22,steel,autoSelector);box(.035,.978,-.19,.022,.01,.19,rubber,autoSelector);box(-.016,1.035,-.23,.043,.115,.046,steel,autoSelector);box(-.016,1.094,-.23,.095,.07,.06,dashboard,autoSelector);
 for(const sign of [-1,1]){
  box(sign*.686,.925,-.11,.044,.075,.68,cabinTrim);
  box(sign*.674,.956,-.17,.026,.032,.22,dashboard);
 }
 add(car,curvedGlassGeometry([-.665,.92,.34],[.665,.92,.34],[.585,1.36,-.05],[-.585,1.36,-.05],.038),glass);
 for(const sign of [-1,1]){
  const a:V3=[sign*.665,.92,.34],b:V3=[sign*.735,.92,.34],c:V3=[sign*.615,1.36,-.05],d:V3=[sign*.585,1.36,-.05];
  if(sign>0)face(car,bodyMaterial,a,b,c,d);else face(car,bodyMaterial,b,a,d,c);
 }
 const sidePoint=(sign:number,z:number,y:number):V3=>[sign*(.738-.125*(y-.89)/.49),y,z];
 const sideQuad=(sign:number,mat:T.Material,za:number,zb:number,ztb:number,zta:number,lo=.91,hi=1.35,parent:T.Object3D=car)=>
  face(parent,mat,sidePoint(sign,za,lo),sidePoint(sign,zb,lo),sidePoint(sign,ztb,hi),sidePoint(sign,zta,hi));
 const sedanDoor=new T.Group();car.add(sedanDoor);
 for(const sign of [-1,1]){
  sideQuad(sign,frame,.37,.28,-.12,-.04);
  sideQuad(sign,frame,-.49,-.60,-.63,-.53);
  if(sign>0)sideQuad(sign,glass,.27,-.49,-.53,-.12);
  // Physical door divisions/handles; no marker IDs or selectable hit areas are moved.
  box(sign*.89,.61,.39,.014,.38,.015,trim);box(sign*.89,.61,-.55,.014,.38,.015,trim,sedanDoor);
  box(sign*.89,.78,-1.34,.014,.13,.016,trim);
  // Restrained protective side moulding, inside the pre-existing vehicle envelope.
  box(sign*.887,.52,0,.014,.045,1.47,moulding);
  box(sign*.89,.77,-.36,.028,.038,.145,steel,sedanDoor);
  box(sign*.89,.77,-1.00,.028,.038,.145,steel,sedanDoor);
  box(sign*.90,1.00,.17,.20,.115,.155,trim);
  box(sign*.93,1.00,.084,.13,.080,.020,steel);
 }
 // Change only the rear cabin/roof by stable profile. The front door and
 // its moving glass, engine bay, all wheels, bumper and lamps never move.
 // Rebuild the small rear group once per actual change; dispose old geometry
 // (materials are shared with the permanent structure, never disposed here).
 const coupeDoor=new T.Group();car.add(coupeDoor);coupeDoor.visible=false;
 for(const sign of [-1,1]){box(sign*.89,.61,-.94,.014,.38,.015,trim,coupeDoor);box(sign*.89,.77,-.78,.028,.038,.145,steel,coupeDoor);}
 const rearCabin=new T.Group(),rearDeck=new T.Group();car.add(rearCabin,rearDeck);
 let activeProfile:BodyProfile|undefined;
 function setBodyProfile(id:BodyProfile){
  if(activeProfile===id)return;
  activeProfile=id;
  for(const group of [rearCabin,rearDeck])for(const part of group.children.slice()){
   group.remove(part);if(part instanceof T.Mesh)part.geometry.dispose();
  }
  const profile=BODY_PROFILES[id],frontRoofZ=-.04;
  rearCabin.name='vehicle-cabin-rear.'+id;coupeDoor.visible=id==='coupe';sedanDoor.visible=!coupeDoor.visible;
  roofPaint.position.z=(frontRoofZ+profile.roofRearZ)/2;
  roofPaint.scale.z=(frontRoofZ-profile.roofRearZ)/1.10;
  const lo=profile.rearWindowLowerZ,hi=profile.rearWindowUpperZ;
  add(rearCabin,curvedGlassGeometry([.655,.92,lo],[-.655,.92,lo],[-.585,1.36,hi],[.585,1.36,hi],-.025),glass);
  // Painted back pillars join the side window frame and rear screen; full
  // deck/surround fills the formerly transparent gap down to the body shell.
  for(const sign of [-1,1]){
   const a:V3=[sign*.735,.92,lo],b:V3=[sign*.655,.92,lo],c:V3=[sign*.585,1.36,hi],d:V3=[sign*.615,1.36,hi];
   if(sign>0)face(rearCabin,bodyMaterial,a,b,c,d);else face(rearCabin,bodyMaterial,b,a,d,c);
  }
  face(rearDeck,bodyMaterial,[-.735,.92,lo],[.735,.92,lo],[.86,.835,-1.94],[-.86,.835,-1.94]);
  // Body-colour upper side closure on the deck, not a separate floating trim.
  for(const sign of [-1,1]){
   const a:V3=[sign*.735,.92,lo],b:V3=[sign*.86,.835,-1.94],c:V3=[sign*.86,.83,lo],d:V3=[sign*.735,.86,lo];
   if(sign>0)face(rearDeck,bodyMaterial,a,b,c,d);else face(rearDeck,bodyMaterial,b,a,d,c);
  }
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
 // A common cabin group lets taller vehicle profiles preserve all local
 // interior/window transforms and the stable interaction envelope.
 const cabin=new T.Group();cabin.name='vehicle-cabin';for(const child of car.children.slice(cabinStart))cabin.add(child);car.add(cabin);
 const sidewallEdge=new T.TorusGeometry(.267,.009,6,24);
 for(const x of [-WORKSHOP_CAR_DIMENSIONS.track/2,WORKSHOP_CAR_DIMENSIONS.track/2])for(const z of [-WORKSHOP_CAR_DIMENSIONS.wheelbase/2,WORKSHOP_CAR_DIMENSIONS.wheelbase/2]){
  const sign=Math.sign(x),outer=x+sign*.086;
  const tyre=add(car,tyreGeometry(WORKSHOP_CAR_DIMENSIONS.tyreRadius,WORKSHOP_CAR_DIMENSIONS.tyreWidth),rubber,x,.35,z);tyre.rotation.z=Math.PI/2;
  const lip=add(car,new T.TorusGeometry(WORKSHOP_CAR_DIMENSIONS.archRadius,.013,6,28,Math.PI),bodyMaterial,sign*.884,.35,z);lip.rotation.y=Math.PI/2;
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
 // Build the fascia component only on first use. Each visual style is a
 // registry entry; rendering and gameplay share the model's canonical style.
 // Contoured rear pillar lenses follow the real rear screen silhouette instead
 // of floating at a common bumper Z. A single renderer handles all tall lamps.
 const pillarLamp=(parent:T.Group,sign:number,profile:BodyProfile,from:number,to:number)=>{
  const spec=BODY_PROFILES[profile];
  const point=(t:number,out:boolean,delta=0):V3=>[sign*((out ? .745 : .645)+(.615-(out ? .745 : .645))*t),.92+.44*t,spec.rearWindowLowerZ+(spec.rearWindowUpperZ-spec.rearWindowLowerZ)*t-.012-delta];
  const quad=(mat:T.Material,t0:number,t1:number,delta=0)=>{
   const a=point(t0,true,delta),b=point(t0,false,delta),c=point(t1,false,delta),d=point(t1,true,delta);
   if(sign>0)face(parent,mat,a,b,c,d);else face(parent,mat,b,a,d,c);
  };
  quad(bodyMaterial,Math.max(0,from-.04),Math.min(1,to+.04));
  quad(rearLamp,from,to,.015);quad(reverseLamp,from+(to-from)*.17,from+(to-from)*.33,.021);
 };
 const factories:Record<VehicleVisualStyle,()=>T.Group>={
  generic:()=>genericTrim,
  'vaz-2101':()=>addVazClassicVisual(car,left.material,right.material,'vaz-2101',serviceDetails),
  'vaz-21011':()=>addVazClassicVisual(car,left.material,right.material,'vaz-21011',serviceDetails),
  'vaz-21073':()=>addVazClassicVisual(car,left.material,right.material,'vaz-21073',serviceDetails),
  'passat-b3':()=>{const passatTrim=new T.Group();passatTrim.name='passat-b3-fascia';car.add(passatTrim);
 box(0,.49,1.976,1.79,.165,.14,trim,passatTrim);
 box(0,.685,1.972,.74,.25,.067,bodyMaterial,passatTrim);
 const inlet=add(passatTrim,new T.CylinderGeometry(.074,.074,.021,24),rubber,0,.70,2.02);inlet.rotation.x=Math.PI/2;
 add(passatTrim,new T.TorusGeometry(.078,.008,8,24),steel,0,.70,2.034);
 for(const [sign,lamp] of [[-1,left],[1,right]] as const){
  box(sign*.62,.705,1.98,.49,.235,.055,trim,passatTrim);
  box(sign*.57,.705,2.016,.38,.185,.034,lamp.material,passatTrim);
  box(sign*.825,.705,1.998,.105,.18,.062,material('#a47849',.48),passatTrim);
  box(sign*.62,.675,-2.018,.50,.184,.064,rearLamp,passatTrim);
  box(sign*.73,.68,-2.056,.16,.082,.015,material('#a47849',.48),passatTrim);
  box(sign*.49,.68,-2.056,.16,.082,.015,reverseLamp,passatTrim);
 }
 box(0,.48,-1.988,1.79,.17,.13,trim,passatTrim);
 box(0,.69,-2.015,.65,.18,.045,bodyMaterial,passatTrim);
 box(0,.65,-2.044,.32,.105,.015,reverseLamp,passatTrim);
  return passatTrim;
  },
  'mercedes-w201':()=>{const w201Trim=new T.Group();w201Trim.name='mercedes-w201-fascia';car.add(w201Trim);
 box(0,.49,1.976,1.79,.145,.14,trim,w201Trim);
 box(0,.70,1.972,.57,.32,.08,steel,w201Trim);
 box(0,.70,2.02,.50,.266,.023,rubber,w201Trim);
 for(let i=0;i<6;i++)box(0,.59+i*.044,2.038,.49,.013,.014,steel,w201Trim);
 box(0,.70,2.05,.024,.268,.016,steel,w201Trim);
 for(const [sign,lamp] of [[-1,left],[1,right]] as const){
  box(sign*.58,.705,1.981,.53,.255,.060,trim,w201Trim);
  box(sign*.535,.705,2.014,.40,.215,.036,lamp.material,w201Trim);
  box(sign*.79,.705,2.015,.10,.215,.039,material('#bd8046',.43),w201Trim);
  box(sign*.89,.54,-.03,.022,.055,1.72,moulding,w201Trim);
  box(sign*.63,.675,-2.013,.53,.198,.063,rearLamp,w201Trim);
  box(sign*.79,.68,-2.053,.13,.164,.016,material('#b47943',.48),w201Trim);
  box(sign*.48,.67,-2.052,.14,.075,.016,reverseLamp,w201Trim);
 }
 box(0,.49,-1.99,1.79,.145,.135,trim,w201Trim);
 box(0,.66,-2.025,.34,.105,.018,reverseLamp,w201Trim);
  return w201Trim;
  },
  'octavia-a4':()=>{const octaviaTrim=new T.Group();octaviaTrim.name='octavia-a4-fascia';car.add(octaviaTrim);
 box(0,.46,1.981,1.78,.19,.13,bodyMaterial,octaviaTrim);
 box(0,.454,2.047,.77,.093,.022,rubber,octaviaTrim);
 box(0,.705,1.974,.61,.255,.064,steel,octaviaTrim);
 box(0,.705,2.014,.55,.21,.025,rubber,octaviaTrim);
 for(let i=0;i<9;i++)box(-.235+i*.059,.705,2.034,.018,.18,.015,steel,octaviaTrim);
 for(const [sign,lamp] of [[-1,left],[1,right]] as const){
  box(sign*.61,.706,1.975,.54,.23,.058,trim,octaviaTrim);
  const lens=box(sign*.60,.706,2.010,.48,.184,.036,lamp.material,octaviaTrim);lens.rotation.z=sign*.055;
  box(sign*.80,.709,2.031,.075,.135,.015,reverseLamp,octaviaTrim);
  box(sign*.65,.45,2.048,.21,.083,.023,rubber,octaviaTrim);
  box(sign*.85,.52,-.03,.045,.07,1.58,moulding,octaviaTrim);
  box(sign*.63,.69,-2.005,.45,.25,.053,rearLamp,octaviaTrim);
  box(sign*.63,.70,-2.038,.42,.079,.014,reverseLamp,octaviaTrim);
 }
 box(0,.49,-1.986,1.79,.18,.12,bodyMaterial,octaviaTrim);
 box(0,.66,-2.028,.39,.12,.016,reverseLamp,octaviaTrim);
  return octaviaTrim;
  },
  'vaz-2111':()=>{const vaz2111Trim=new T.Group();vaz2111Trim.name='vaz-2111-wagon-fascia';car.add(vaz2111Trim);
 box(0,.46,1.982,1.78,.20,.14,bodyMaterial,vaz2111Trim);
 box(0,.47,2.060,.80,.082,.021,rubber,vaz2111Trim);
 box(0,.69,1.987,.53,.16,.064,bodyMaterial,vaz2111Trim);
 box(0,.705,2.022,.40,.10,.02,rubber,vaz2111Trim);
 box(0,.705,2.035,.035,.10,.018,steel,vaz2111Trim);
 for(const [sign,lamp] of [[-1,left],[1,right]] as const){
  box(sign*.58,.715,1.984,.57,.195,.06,trim,vaz2111Trim);
  const lens=box(sign*.55,.715,2.020,.47,.15,.033,lamp.material,vaz2111Trim);lens.rotation.z=sign*.036;
  box(sign*.815,.715,2.018,.085,.15,.032,material('#ad7845',.45),vaz2111Trim);
  box(sign*.89,.55,-.20,.020,.057,2.20,moulding,vaz2111Trim);
  box(sign*.645,.72,-2.006,.39,.32,.055,rearLamp,vaz2111Trim);
  box(sign*.645,.76,-2.040,.36,.078,.018,reverseLamp,vaz2111Trim);
  box(sign*.645,.62,-2.040,.36,.064,.018,material('#ac7844',.45),vaz2111Trim);
 }
 box(0,.47,-2.006,1.78,.18,.12,bodyMaterial,vaz2111Trim);
 box(0,.65,-2.022,.43,.105,.022,reverseLamp,vaz2111Trim);
 for(const x of [-.53,.53])box(x,1.392,-.79,.046,.075,1.49,trim,vaz2111Trim);
  return vaz2111Trim;
  },
  'nissan-b14':()=>{const nissanTrim=new T.Group();nissanTrim.name='nissan-b14-fascia';car.add(nissanTrim);
 box(0,.465,1.985,1.79,.20,.14,bodyMaterial,nissanTrim);
 box(0,.455,2.061,.90,.086,.018,rubber,nissanTrim);
 box(0,.685,1.994,.57,.145,.065,trim,nissanTrim);
 box(0,.685,2.035,.51,.091,.019,rubber,nissanTrim);
 for(let i=0;i<2;i++)box(0,.662+i*.045,2.047,.48,.012,.014,steel,nissanTrim);
 box(0,.69,2.052,.071,.060,.014,steel,nissanTrim);
 for(const [sign,lamp] of [[-1,left],[1,right]] as const){
  box(sign*.60,.71,1.98,.55,.19,.065,trim,nissanTrim);
  const lens=box(sign*.57,.71,2.018,.43,.145,.031,lamp.material,nissanTrim);lens.rotation.z=sign*.055;
  box(sign*.80,.71,2.009,.112,.15,.038,material('#bd8746',.45),nissanTrim);
  box(sign*.87,.52,-.08,.031,.046,1.55,moulding,nissanTrim);
  box(sign*.61,.70,-2.009,.51,.22,.06,rearLamp,nissanTrim);
  box(sign*.61,.75,-2.044,.48,.066,.019,material('#a87948',.42),nissanTrim);
  box(sign*.43,.675,-2.043,.13,.085,.019,reverseLamp,nissanTrim);
 }
 box(0,.49,-1.989,1.79,.18,.13,bodyMaterial,nissanTrim);
 box(0,.67,-2.03,.36,.10,.019,reverseLamp,nissanTrim);
  return nissanTrim;
  },
  'toyota-ae111':()=>{const toyotaTrim=new T.Group();toyotaTrim.name='toyota-ae111-coupe-fascia';car.add(toyotaTrim);
 box(0,.48,1.99,1.77,.22,.14,bodyMaterial,toyotaTrim);
 box(0,.50,2.061,1.17,.105,.027,trim,toyotaTrim);
 box(0,.71,1.991,.52,.09,.035,trim,toyotaTrim);
 box(0,.712,2.023,.06,.056,.015,steel,toyotaTrim);
 for(const [sign,lamp] of [[-1,left],[1,right]] as const){
  const lens=box(sign*.58,.72,2.012,.48,.115,.047,lamp.material,toyotaTrim);lens.rotation.z=sign*.10;
  box(sign*.80,.68,2.014,.13,.069,.034,material('#b98b47',.45),toyotaTrim);
  box(sign*.61,.68,-2.014,.47,.145,.055,rearLamp,toyotaTrim);
  box(sign*.60,.696,-2.043,.40,.048,.018,material('#b78c5d',.42),toyotaTrim);
  box(sign*.43,.643,-2.040,.12,.045,.018,reverseLamp,toyotaTrim);
 }
 box(0,.48,-1.99,1.78,.19,.14,bodyMaterial,toyotaTrim);
 box(0,.94,-1.77,1.32,.044,.14,bodyMaterial,toyotaTrim);
 for(const x of [-.44,.44])box(x,.87,-1.77,.075,.11,.11,trim,toyotaTrim);
  return toyotaTrim;
  },
  'mitsubishi-cs5w':()=>{const cediaTrim=new T.Group();cediaTrim.name='mitsubishi-cs5w-wagon-fascia';car.add(cediaTrim);
 box(0,.49,1.99,1.77,.21,.14,bodyMaterial,cediaTrim);
 box(0,.47,2.065,1.16,.10,.025,trim,cediaTrim);
 box(0,.70,2.001,.57,.12,.045,trim,cediaTrim);
 for(const y of [.67,.72,.76])box(0,y,2.029,.46,.014,.016,steel,cediaTrim);
 for(const [sign,lamp] of [[-1,left],[1,right]] as const){
  const lens=box(sign*.59,.73,2.012,.48,.155,.05,lamp.material,cediaTrim);lens.rotation.z=sign*.14;
  box(sign*.79,.69,2.035,.12,.085,.025,material('#bc944a',.4),cediaTrim);
  box(sign*.61,.48,2.064,.21,.061,.021,trim,cediaTrim);
  box(sign*.73,.90,-2.024,.18,.37,.053,rearLamp,cediaTrim);
  box(sign*.73,.84,-2.053,.15,.095,.017,reverseLamp,cediaTrim);
 }
 box(0,.49,-2.00,1.77,.19,.13,bodyMaterial,cediaTrim);
 box(0,.69,-2.044,.43,.095,.023,trim,cediaTrim);
  return cediaTrim;
  },
  'geely-ck':()=>{const geelyTrim=new T.Group();geelyTrim.name='geely-ck-sedan-fascia';car.add(geelyTrim);
 box(0,.46,1.99,1.76,.22,.15,bodyMaterial,geelyTrim);
 box(0,.48,2.07,.96,.105,.025,trim,geelyTrim);
 box(0,.70,2.00,.68,.18,.05,trim,geelyTrim);
 for(const y of [.64,.70,.76])box(0,y,2.03,.57,.017,.02,steel,geelyTrim);
 box(0,.74,2.052,.081,.065,.022,steel,geelyTrim);
 for(const [sign,lamp] of [[-1,left],[1,right]] as const){
  const lens=box(sign*.61,.75,2.015,.48,.22,.045,lamp.material,geelyTrim);lens.rotation.z=sign*.22;
  box(sign*.80,.69,2.03,.10,.10,.025,material('#b58a48',.45),geelyTrim);
  box(sign*.67,.47,2.065,.19,.09,.025,rubber,geelyTrim);
  box(sign*.74,.76,-2.016,.29,.30,.055,rearLamp,geelyTrim);
  box(sign*.74,.70,-2.05,.25,.068,.018,reverseLamp,geelyTrim);
 }
 box(0,.48,-2.00,1.77,.19,.13,bodyMaterial,geelyTrim);
 box(0,.70,-2.045,.44,.09,.025,trim,geelyTrim);
  return geelyTrim;
  },
  'chery-a15':()=>{const cheryTrim=new T.Group();cheryTrim.name='chery-a15-liftback-fascia';car.add(cheryTrim);
 box(0,.48,2.01,1.78,.24,.13,bodyMaterial,cheryTrim);
 box(0,.70,2.035,.77,.17,.04,trim,cheryTrim);
 for(const y of [.66,.71,.76])box(0,y,2.065,.70,.019,.02,steel,cheryTrim);
 box(0,.73,2.08,.085,.06,.025,steel,cheryTrim);
 box(0,.45,2.085,.94,.095,.025,trim,cheryTrim);
 for(const [sign,lamp] of [[-1,left],[1,right]] as const){
  const lens=box(sign*.62,.74,2.05,.47,.18,.048,lamp.material,cheryTrim);lens.rotation.z=sign*.14;
  box(sign*.83,.71,2.06,.085,.12,.025,material('#b58a48',.45),cheryTrim);
  box(sign*.72,.73,-2.04,.30,.25,.05,rearLamp,cheryTrim);
  box(sign*.72,.70,-2.073,.26,.050,.02,reverseLamp,cheryTrim);
 }
 box(0,.48,-2.00,1.77,.20,.13,bodyMaterial,cheryTrim);
  return cheryTrim;
  },
  'hover-h3':()=>{const hoverTrim=new T.Group();hoverTrim.name='hover-h3-suv-fascia';car.add(hoverTrim);
 box(0,.49,2.01,1.79,.25,.13,trim,hoverTrim);
 box(0,.76,2.04,.80,.28,.055,trim,hoverTrim);
 for(const y of [.66,.73,.80,.87])box(0,y,2.08,.73,.030,.024,steel,hoverTrim);
 box(0,.78,2.11,.105,.065,.022,steel,hoverTrim);
 for(const [sign,lamp] of [[-1,left],[1,right]] as const){
  const lens=box(sign*.64,.77,2.025,.47,.28,.045,lamp.material,hoverTrim);lens.rotation.z=sign*.11;
  box(sign*.77,.52,2.074,.16,.10,.032,material('#b9b598',.55),hoverTrim);
  box(sign*.884,.40,0,.055,.10,1.50,moulding,hoverTrim);
  box(sign*.76,.91,-1.99,.22,.42,.06,rearLamp,hoverTrim);box(sign*.76,.87,-2.039,.18,.07,.025,reverseLamp,hoverTrim);
  box(sign*.49,1.73,-.91,.06,.055,1.22,trim,hoverTrim);
  for(const z of [-1.42,-.40])box(sign*.49,1.68,z,.075,.12,.10,trim,hoverTrim);
 }
 box(0,.49,-2.01,1.78,.23,.10,trim,hoverTrim);
 box(0,.78,-2.015,.56,.12,.035,bodyMaterial,hoverTrim);
  return hoverTrim;
  },
  'mercedes-w210':()=>{const w210Trim=new T.Group();w210Trim.name='mercedes-w210-four-eyes';car.add(w210Trim);
 box(0,.48,2.01,1.78,.22,.14,bodyMaterial,w210Trim);
 box(0,.69,2.035,.53,.25,.045,trim,w210Trim);
 for(const y of [.60,.65,.70,.75,.80])box(0,y,2.065,.45,.014,.020,steel,w210Trim);
 box(0,.82,2.07,.08,.022,.021,steel,w210Trim);
 box(0,.43,2.093,.75,.075,.026,trim,w210Trim);
 for(const [sign,lamp] of [[-1,left],[1,right]] as const){
  for(const [x,r] of [[.46,.155],[.70,.195]] as const){
   const frame=add(w210Trim,new T.SphereGeometry(r,20,12),trim,sign*x,.72,2.026);frame.scale.set(1,.71,.20);
   const lens=add(w210Trim,new T.SphereGeometry(r*.89,20,12),lamp.material,sign*x,.72,2.052);lens.scale.set(1,.71,.16);
  }
  box(sign*.80,.52,2.07,.106,.053,.026,material('#a9925d',.45),w210Trim);
  box(sign*.71,.70,-2.015,.36,.22,.055,rearLamp,w210Trim);box(sign*.71,.66,-2.049,.31,.050,.023,reverseLamp,w210Trim);
 }
 box(0,.49,-2.00,1.77,.19,.14,bodyMaterial,w210Trim);
 box(0,.70,-2.04,.51,.07,.025,steel,w210Trim);
  return w210Trim;
  },
  'passat-b6':()=>{const b6Trim=new T.Group();b6Trim.name='passat-b6-shield-grille';car.add(b6Trim);
 box(0,.47,2.01,1.77,.23,.15,bodyMaterial,b6Trim);
 box(0,.65,2.069,.69,.43,.05,steel,b6Trim);
 const grilleShape=new T.Shape();grilleShape.moveTo(-.33,.19);grilleShape.lineTo(.33,.19);grilleShape.lineTo(.24,-.20);grilleShape.lineTo(-.24,-.20);grilleShape.closePath();
 add(b6Trim,new T.ShapeGeometry(grilleShape),trim,0,.66,2.10);
 for(const y of [.52,.58,.64,.70,.76,.82])box(0,y,2.114,y<.59?.48:.60,.016,.018,steel,b6Trim);
 box(0,.42,2.098,.74,.072,.024,trim,b6Trim);
 for(const [sign,lamp] of [[-1,left],[1,right]] as const){
  const head=add(b6Trim,new T.SphereGeometry(.20,20,10),lamp.material,sign*.63,.74,2.05);head.scale.set(1.3,.52,.19);
  box(sign*.75,.57,2.067,.21,.05,.035,steel,b6Trim);
  box(sign*.72,.73,-2.015,.33,.23,.045,rearLamp,b6Trim);
  for(const x of [.64,.78]){const lens=add(b6Trim,new T.SphereGeometry(.08,16,10),reverseLamp,sign*x,.73,-2.045);lens.scale.set(1,1,.18);}
 }
 box(0,.50,-2.01,1.78,.22,.12,bodyMaterial,b6Trim);
 box(0,.69,-2.04,.56,.075,.025,steel,b6Trim);
  return b6Trim;
  },
  'prius-nhw20':()=>{const priusTrim=new T.Group();priusTrim.name='prius-nhw20-wedge';car.add(priusTrim);
 box(0,.48,2.01,1.77,.23,.14,bodyMaterial,priusTrim);
 box(0,.49,2.086,1.03,.10,.025,trim,priusTrim);
 box(0,.72,2.073,.44,.06,.028,trim,priusTrim);
 for(const [sign,lamp] of [[-1,left],[1,right]] as const){
  const head=add(priusTrim,new T.ShapeGeometry(new T.Shape().moveTo(-.24,-.075).lineTo(.22,-.075).lineTo(.16,.17).lineTo(-.24,.04).closePath()),lamp.material,sign*.60,.73,2.063);
  head.scale.x=sign;
  pillarLamp(priusTrim,sign,'liftback',0,.70);
 }
 box(0,.51,-2.01,1.77,.18,.13,bodyMaterial,priusTrim);
 box(0,.94,-1.92,1.34,.07,.20,trim,priusTrim);
  return priusTrim;
  },
  'honda-fit-gd1':()=>{const fitTrim=new T.Group();fitTrim.name='honda-fit-gd1-hatch';car.add(fitTrim);
 box(0,.50,2.01,1.76,.25,.14,bodyMaterial,fitTrim);
 box(0,.74,2.071,.61,.13,.03,trim,fitTrim);
 box(0,.49,2.092,.83,.11,.025,trim,fitTrim);
 box(0,.83,2.07,.08,.04,.025,steel,fitTrim);
 for(const [sign,lamp] of [[-1,left],[1,right]] as const){
  const head=add(fitTrim,new T.ShapeGeometry(new T.Shape().moveTo(-.24,-.10).lineTo(.22,-.075).lineTo(.20,.14).lineTo(-.24,.095).closePath()),lamp.material,sign*.60,.76,2.063);head.scale.x=sign;
  pillarLamp(fitTrim,sign,'hatchback',0,.85);
 }
 box(0,.52,-2.01,1.76,.22,.13,bodyMaterial,fitTrim);
  return fitTrim;
  },
  'subaru-forester-shj':()=>{const foresterTrim=new T.Group();foresterTrim.name='subaru-forester-shj-fascia';car.add(foresterTrim);
 box(0,.49,2.01,1.78,.23,.14,trim,foresterTrim);
 box(0,.77,2.052,.72,.22,.05,steel,foresterTrim);
 box(0,.77,2.086,.64,.16,.025,trim,foresterTrim);
 for(const y of [.72,.77,.82])box(0,y,2.108,.54,.015,.024,steel,foresterTrim);
 const badge=add(foresterTrim,new T.SphereGeometry(.064,14,8),material('#58758b'),0,.77,2.128);badge.scale.set(1.3,.72,.2);
 box(0,.48,2.086,.84,.10,.035,trim,foresterTrim);
 for(const [sign,lamp] of [[-1,left],[1,right]] as const){
  const head=add(foresterTrim,new T.ShapeGeometry(new T.Shape().moveTo(-.22,-.07).lineTo(.22,-.07).lineTo(.20,.12).lineTo(-.22,.075).closePath()),lamp.material,sign*.62,.79,2.06);head.scale.x=sign;
  box(sign*.76,.57,2.082,.13,.10,.027,steel,foresterTrim);
  box(sign*.89,.41,0,.05,.11,1.58,moulding,foresterTrim);
  box(sign*.74,.91,-1.98,.23,.30,.05,rearLamp,foresterTrim);box(sign*.74,.89,-2.021,.18,.07,.025,reverseLamp,foresterTrim);
  box(sign*.50,1.62,-.95,.05,.045,1.13,trim,foresterTrim);
  for(const z of [-1.40,-.50])box(sign*.50,1.58,z,.07,.075,.10,trim,foresterTrim);
 }
 box(0,.49,-2.01,1.78,.20,.11,trim,foresterTrim);box(0,.82,-2.013,.57,.09,.03,bodyMaterial,foresterTrim);
  return foresterTrim;
  },
  'nissan-qashqai-j10':()=>{const qashqaiTrim=new T.Group();qashqaiTrim.name='nissan-qashqai-j10-fascia';car.add(qashqaiTrim);
 box(0,.48,2.01,1.77,.26,.15,trim,qashqaiTrim);box(0,.73,2.075,.78,.14,.035,trim,qashqaiTrim);
 for(const sign of [-1,1]){
  const grille=box(sign*.21,.76,2.104,.34,.027,.035,steel,qashqaiTrim);grille.rotation.z=sign*.13;
  const lower=box(sign*.43,.52,2.106,.31,.09,.035,trim,qashqaiTrim);lower.rotation.z=-sign*.07;
  box(sign*.77,.50,2.105,.13,.10,.025,steel,qashqaiTrim);
  box(sign*.88,.40,0,.06,.13,1.75,moulding,qashqaiTrim);
  box(sign*.74,.91,-1.98,.20,.32,.06,rearLamp,qashqaiTrim);box(sign*.74,.97,-2.02,.15,.09,.025,reverseLamp,qashqaiTrim);
 }
 const qBadge=add(qashqaiTrim,new T.SphereGeometry(.052,14,10),steel,0,.75,2.14);qBadge.scale.set(1,.8,.24);
 for(const [sign,lamp] of [[-1,left],[1,right]] as const){
  const head=add(qashqaiTrim,new T.ShapeGeometry(new T.Shape().moveTo(-.25,-.05).lineTo(.24,-.08).lineTo(.17,.12).lineTo(-.18,.16).closePath()),lamp.material,sign*.62,.79,2.07);head.scale.x=sign;
 }
 box(0,.49,-2.01,1.77,.22,.14,trim,qashqaiTrim);box(0,.83,-2.025,.53,.07,.025,bodyMaterial,qashqaiTrim);
  return qashqaiTrim;
  },
  'ford-focus-ii':()=>{const focusTrim=new T.Group();focusTrim.name='ford-focus-ii-fascia';car.add(focusTrim);
 box(0,.50,2.04,1.74,.25,.13,bodyMaterial,focusTrim);
 const intake=add(focusTrim,new T.ShapeGeometry(new T.Shape().moveTo(-.48,.09).lineTo(.48,.09).lineTo(.35,-.10).lineTo(-.35,-.10).closePath()),trim,0,.50,2.12);
 box(0,.75,2.09,.69,.10,.045,trim,focusTrim);box(0,.80,2.119,.52,.035,.025,steel,focusTrim);
 const focusBadge=add(focusTrim,new T.SphereGeometry(.056,14,10),steel,0,.78,2.14);focusBadge.scale.set(1,.64,.25);
 for(const [sign,lamp] of [[-1,left],[1,right]] as const){
  const head=add(focusTrim,new T.ShapeGeometry(new T.Shape().moveTo(-.24,-.06).lineTo(.24,-.09).lineTo(.21,.20).lineTo(-.14,.07).closePath()),lamp.material,sign*.61,.81,2.075);head.scale.x=sign;
  box(sign*.74,.48,2.115,.15,.09,.025,trim,focusTrim);
  pillarLamp(focusTrim,sign,'hatchback',.12,.97);
  box(sign*.88,.45,0,.045,.10,1.62,moulding,focusTrim);
 }
 box(0,.49,-2.04,1.74,.22,.13,bodyMaterial,focusTrim);box(0,.82,-2.10,.46,.10,.025,trim,focusTrim);
  return focusTrim;
  },
 };
 const facades=new Map<VehicleVisualStyle,T.Group>([['generic',genericTrim]]);
 let active=genericTrim;
 
 const setVisualStyle=(style:VehicleVisualStyle)=>{
  let next=facades.get(style);
  if(!next){next=factories[style]();facades.set(style,next);}
  active.visible=false;next.visible=true;active=next;
  const raise=visualStyles[style].cabinRaise;cabin.scale.y=1+raise;cabin.position.y=-.89*raise;updateBodySurface(style);
 };
 // Open hood, hinged near the cowl. Tapered plan, separate underside reinforcements.
 const hoodPlan=new T.Shape();
 hoodPlan.moveTo(-.83,-.74);hoodPlan.lineTo(.83,-.74);hoodPlan.lineTo(.77,.70);
 hoodPlan.lineTo(.69,.78);hoodPlan.lineTo(-.69,.78);hoodPlan.lineTo(-.77,.70);hoodPlan.closePath();
 const hoodGeometry=new T.ExtrudeGeometry(hoodPlan,{depth:.045,bevelEnabled:true,bevelThickness:.013,bevelSize:.012,bevelSegments:2,steps:1});
 hoodGeometry.rotateX(Math.PI/2);hoodGeometry.translate(0,.0225,0);
 const hood=add(car,hoodGeometry,hoodMaterial,0,1.36,.65);hood.rotation.x=-.82;
 for(const x of [-.49,.49])box(x,-.045,0,.045,.032,1.24,trim,hood);
 box(0,-.044,-.54,1.18,.03,.04,trim,hood);
 const setTransmissionKind=(kind:TransmissionKind)=>{autoSelector.visible=kind!=='manual';shifter.visible=shiftKnob.visible=!autoSelector.visible;};
 return {bodyPaint,roofPaint,hood,left,right,doorWindow,setBodyProfile,rearCabin,setVisualStyle,setTransmissionKind};
}

/** The parked entity uses the same canonical render components as the bay. */
export function addParkedVehicleShell(car:T.Group,uid:VehicleModelUid,color:string){
 const visual=addWorkshopVehicleShell(car,false);
 const setModel=(modelUid:VehicleModelUid)=>{
  const model=modelFor(modelUid);visual.setBodyProfile(model.bodyProfile);visual.setVisualStyle(model.visualStyle);visual.setTransmissionKind(transmissionKind(modelUid));
 };
 setModel(uid);
 (visual.bodyPaint.material as T.MeshStandardMaterial).color.set(color);(visual.hood.material as T.MeshStandardMaterial).color.set(color);(visual.roofPaint.material as T.MeshStandardMaterial).color.set(color);
 visual.hood.rotation.x=0;visual.hood.position.set(0,.91,1.08);
 const setLights=(left:number,right:number)=>{
  for(const [lens,level] of [[visual.left,left],[visual.right,right]] as const){const m=lens.material as T.MeshStandardMaterial;m.emissive.set('#ffe4a0');m.emissiveIntensity=Math.min(1,level)*1.8;}
 };
 return {setModel,setLights};
}

/** Static, stylised under-bonnet structure; live terminals and repair parts
 * remain owned by Workshop and retain their original world coordinates. */
export function addEngineBayVisual(car:T.Group,body:T.Material){
 const g=new T.Group();g.name='vehicle-engine-bay';car.add(g);
 const steel=material('#65716f',.64),aluminium=material('#a0aaa3',.53),dark=material('#2b3435'),rubber=material('#263033'),tray=material('#3b4848'),radiator=material('#536365',.74),battery=material('#39484a'),lid=material('#56615b'),brass=material('#b69769',.55),red=material('#b84d40');
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material)=>add(g,vehiclePanel(w,h,d),m,x,y,z);
 const round=(x:number,y:number,z:number,r:number,h:number,m:T.Material,axis:'y'|'z'='y')=>{const mesh=add(g,new T.CylinderGeometry(r,r,h,14),m,x,y,z);if(axis==='z')mesh.rotation.x=Math.PI/2;return mesh;};
 // Recessed tray and narrow painted fender lips instead of a raised slab.
 box(0,.872,1.03,1.50,.052,1.50,tray);
 for(const x of [-.805,.805]){
  box(x,.884,1.14,.117,.072,1.40,body);
  box(x*.90,.93,1.14,.058,.065,1.31,steel);
 }
 box(0,.931,.37,1.42,.10,.12,body);
 // Radiator crossmember and inset core; leave the original lamp terminals exposed.
 box(0,.906,1.79,1.36,.105,.11,body);
 box(0,.99,1.70,.62,.23,.12,dark);
 box(0,1.012,1.77,.52,.16,.018,radiator);
 for(let i=0;i<8;i++)box(-.23+i*.065,1.012,1.783,.012,.145,.012,steel);
 round(-.19,1.127,1.70,.042,.026,brass);
 // The longitudinal generic engine and a distinct transverse RP model
 // are render-only groups; all service anchors remain unchanged.
 const genericCore=new T.Group(),rpCore=new T.Group(),keCore=new T.Group(),bfqCore=new T.Group(),vazCore=new T.Group(),nissanCore=new T.Group(),toyotaCore=new T.Group(),cediaCore=new T.Group(),geelyCore=new T.Group();g.add(genericCore,rpCore,keCore,bfqCore,vazCore,nissanCore,toyotaCore,cediaCore,geelyCore);geelyCore.name='mr479qa-mpi-throttle-bypass';geelyCore.visible=false;cediaCore.name='4g93-gdi-dohc-16v';cediaCore.visible=false;toyotaCore.name='4age-blacktop-20v-itb';toyotaCore.visible=false;nissanCore.name='ga16de-eccs-optical-distributor';nissanCore.visible=false;vazCore.name='vaz-2111-mpi-ckp';vazCore.visible=false;bfqCore.name='bfq-mpi-simos';bfqCore.visible=false;rpCore.visible=false;keCore.visible=false;keCore.name='m102-ke-jetronic';
 const coreBox=(parent:T.Group,x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material)=>add(parent,vehiclePanel(w,h,d),m,x,y,z);
 const coreRound=(parent:T.Group,x:number,y:number,z:number,r:number,h:number,m:T.Material)=>add(parent,new T.CylinderGeometry(r,r,h,18),m,x,y,z);
 coreBox(genericCore,-.22,.984,.88,.59,.19,.72,steel);
 coreBox(genericCore,-.22,1.10,.88,.53,.105,.70,aluminium);
 coreBox(genericCore,-.22,1.193,.93,.34,.102,.64,steel);
 for(let i=0;i<5;i++)coreBox(genericCore,-.22,1.251,.68+i*.121,.30,.018,.024,aluminium);
 coreRound(genericCore,-.34,1.265,1.18,.047,.025,dark);
 coreBox(rpCore,-.14,.984,.90,.76,.19,.43,steel);
 coreBox(rpCore,-.14,1.10,.90,.74,.105,.39,aluminium);
 coreBox(rpCore,-.14,1.193,.86,.69,.10,.25,steel);
 for(let i=0;i<5;i++)coreBox(rpCore,-.42+i*.13,1.251,.86,.025,.018,.23,aluminium);
 coreRound(rpCore,.12,1.265,.86,.043,.02,dark);
 // A single central injector/throttle body below its intake duct,
 // not a four-injector rail. Explicitly an illustrative placement.
 coreBox(rpCore,-.12,1.18,1.20,.20,.16,.20,aluminium);
 coreRound(rpCore,-.12,1.29,1.20,.066,.07,dark);
 coreBox(rpCore,-.12,1.34,1.20,.058,.07,.07,brass);
 coreBox(rpCore,-.035,1.33,1.20,.09,.04,.06,rubber);
 coreBox(rpCore,-.45,1.22,1.42,.30,.12,.21,dark);
 const duct=new T.CatmullRomCurve3([new T.Vector3(-.35,1.28,1.42),new T.Vector3(-.20,1.33,1.36),new T.Vector3(-.12,1.36,1.20)]);
 add(rpCore,new T.TubeGeometry(duct,12,.042,10,false),rubber);
 coreRound(rpCore,-.57,1.18,.85,.055,.10,dark);
 
 // M102: longitudinal engine, narrow valve cover, mechanical fuel
 // distributor and four separate rigid delivery lines, not an MPI rail.
 coreBox(keCore,-.12,.988,.92,.51,.20,.78,steel);
 coreBox(keCore,-.12,1.105,.92,.46,.105,.75,aluminium);
 coreBox(keCore,-.10,1.205,.94,.28,.125,.71,dark);
 for(let i=0;i<3;i++)coreBox(keCore,-.10,1.279,.72+i*.216,.255,.018,.026,aluminium);
 coreRound(keCore,-.13,1.284,1.17,.047,.024,dark);
 coreRound(keCore,-.42,1.20,1.12,.106,.115,aluminium);
 coreRound(keCore,-.42,1.27,1.12,.075,.036,steel);
 coreBox(keCore,-.53,1.21,1.12,.085,.064,.099,dark);
 coreBox(keCore,-.59,1.215,1.12,.052,.047,.065,rubber);
 // Four distinguishable branches from the dosing head to the intake ports.
 for(let i=0;i<4;i++){
  const z=.66+i*.16;
  const x=-.42+(i%2===0?-.040:.040),startZ=1.12+(i<2?-.037:.037);
  coreRound(keCore,x,1.309,startZ,.016,.028,brass);
  const curve=new T.CatmullRomCurve3([new T.Vector3(x,1.326,startZ),new T.Vector3(-.31,1.35+i*.015,startZ),new T.Vector3(.10,1.34+i*.015,z),new T.Vector3(.17,1.16,z)]);
  add(keCore,new T.TubeGeometry(curve,14,.009,6,false),steel);
  coreRound(keCore,.17,1.14,z,.026,.068,brass);
 }
 coreBox(keCore,.24,1.07,.91,.16,.075,.74,aluminium);
 coreRound(keCore,-.08,1.15,1.36,.062,.09,material('#8a4d3f',.7));
 for(let i=0;i<4;i++){
  const z=.67+i*.16;
  const curve=new T.CatmullRomCurve3([new T.Vector3(-.08+i*.015,1.205,1.36),new T.Vector3(-.02,1.31,1.25),new T.Vector3(-.04,1.30,z)]);
  add(keCore,new T.TubeGeometry(curve,12,.012,6,false),rubber);
 }
 // BFQ transverse inline-four, four electric injectors with common rail,
 // black intake runners and separate ignition module. Shared bay envelope.
 coreBox(bfqCore,-.08,.985,.92,.76,.20,.44,steel);
 coreBox(bfqCore,-.08,1.11,.92,.72,.10,.40,aluminium);
 coreBox(bfqCore,-.08,1.21,.85,.65,.105,.28,dark);
 coreBox(bfqCore,-.08,1.23,1.18,.66,.05,.075,aluminium);
 for(let i=0;i<4;i++){
  const x=-.33+i*.17;
  coreBox(bfqCore,x,1.18,1.18,.038,.075,.05,brass);
  coreBox(bfqCore,x,1.23,1.23,.05,.035,.042,rubber);
  const curve=new T.CatmullRomCurve3([new T.Vector3(x,1.18,1.26),new T.Vector3(x,1.32,1.38),new T.Vector3(x,1.13,1.49)]);
  add(bfqCore,new T.TubeGeometry(curve,12,.043,9,false),dark);
 }
 coreBox(bfqCore,-.08,1.10,1.48,.69,.13,.18,dark);
 coreBox(bfqCore,.32,1.15,1.43,.16,.14,.16,aluminium);
 coreBox(bfqCore,-.40,1.23,.73,.18,.10,.14,dark);
 for(let i=0;i<4;i++){
  const x=-.33+i*.17,curve=new T.CatmullRomCurve3([new T.Vector3(-.40+i*.027,1.29,.73),new T.Vector3(x,1.33,.76),new T.Vector3(x,1.27,.90)]);
  add(bfqCore,new T.TubeGeometry(curve,10,.011,6,false),rubber);
 }
 // Thermostat housing is a distinct visual part with a connector, not an OEM placement.
 coreRound(bfqCore,-.49,1.18,1.36,.075,.11,aluminium);
 coreBox(bfqCore,-.49,1.26,1.36,.085,.055,.07,rubber);
 // 2111 transverse 8-valve: narrow metal valve cover, distinct inlet
 // manifold and fuel rail, four wires to paired-module ignition.
 coreBox(vazCore,-.08,.986,.93,.74,.21,.43,steel);
 coreBox(vazCore,-.08,1.11,.93,.71,.105,.38,aluminium);
 coreBox(vazCore,-.08,1.22,.91,.66,.115,.20,steel);
 coreRound(vazCore,-.29,1.296,.91,.042,.024,dark);
 coreBox(vazCore,-.10,1.20,1.20,.66,.055,.062,aluminium);
 for(let i=0;i<4;i++){
  const x=-.35+i*.17;
  coreRound(vazCore,x,1.19,1.22,.019,.085,brass);
  coreBox(vazCore,x,1.23,1.24,.046,.033,.041,rubber);
  const runner=new T.CatmullRomCurve3([new T.Vector3(x,1.16,1.28),new T.Vector3(x,1.30,1.38),new T.Vector3(x,1.15,1.47)]);
  add(vazCore,new T.TubeGeometry(runner,12,.039,8,false),aluminium);
  const lead=new T.CatmullRomCurve3([new T.Vector3(-.41+i*.03,1.30,.70),new T.Vector3(x,1.34,.76),new T.Vector3(x,1.27,.95)]);
  add(vazCore,new T.TubeGeometry(lead,12,.010,6,false),rubber);
 }
 coreBox(vazCore,-.38,1.25,.70,.20,.10,.14,dark);
 coreBox(vazCore,-.08,1.105,1.46,.66,.12,.15,aluminium);
 // Crank sensor near the toothed pulley, visible service connector above;
 // conceptual geometry, no exact OEM dimensions or pinout.
 const pulley=coreRound(vazCore,.35,1.035,1.15,.12,.045,dark);pulley.rotation.z=Math.PI/2;
 for(let i=0;i<58;i++){const a=i*Math.PI/30;const tooth=coreBox(vazCore,.35,1.035+Math.sin(a)*.125,1.15+Math.cos(a)*.125,.048,.011,.010,steel);tooth.rotation.x=-a;}
 coreBox(vazCore,.36,1.085,1.30,.055,.065,.085,aluminium);
 const wire=new T.CatmullRomCurve3([new T.Vector3(.36,1.12,1.31),new T.Vector3(.34,1.24,1.35),new T.Vector3(.31,1.31,1.40)]);
 add(vazCore,new T.TubeGeometry(wire,10,.013,6,false),rubber);
 coreBox(vazCore,.31,1.31,1.40,.095,.043,.065,dark);
 // GA16DE transverse DOHC, separate intake manifold and rail, optical
 // distributor with four leads and the transaxle diagnostic sensor. Schematic placement.
 coreBox(nissanCore,-.03,.99,.89,.75,.24,.43,steel);
 coreBox(nissanCore,-.03,1.14,.90,.70,.13,.40,aluminium);
 coreBox(nissanCore,-.03,1.245,.90,.64,.12,.33,dark);
 for(let i=0;i<5;i++)coreBox(nissanCore,-.28+i*.13,1.314,.90,.021,.015,.28,steel);
 coreRound(nissanCore,.15,1.333,.85,.045,.022,dark);
 coreBox(nissanCore,-.04,1.18,1.20,.68,.056,.07,aluminium);
 for(let i=0;i<4;i++){
  const x=-.30+i*.17;
  coreRound(nissanCore,x,1.15,1.20,.019,.085,brass);
  const runner=new T.CatmullRomCurve3([new T.Vector3(x,1.17,1.25),new T.Vector3(x,1.32,1.34),new T.Vector3(x,1.16,1.47)]);
  add(nissanCore,new T.TubeGeometry(runner,10,.04,9,false),aluminium);
  const lead=new T.CatmullRomCurve3([new T.Vector3(.43,1.25,.80+i*.025),new T.Vector3(x,1.35,.76),new T.Vector3(x,1.31,.94)]);
  add(nissanCore,new T.TubeGeometry(lead,12,.011,6,false),rubber);
 }
 coreBox(nissanCore,-.03,1.105,1.50,.66,.13,.15,aluminium);
 coreRound(nissanCore,.43,1.19,.83,.094,.115,dark);
 coreRound(nissanCore,.43,1.26,.83,.071,.032,steel);
 coreBox(nissanCore,-.47,.98,1.18,.22,.20,.36,steel);
 coreRound(nissanCore,-.38,1.17,1.34,.045,.07,dark);
 coreBox(nissanCore,-.38,1.26,1.34,.085,.047,.065,rubber);
 const diagnosticWire=new T.CatmullRomCurve3([new T.Vector3(-.38,1.28,1.34),new T.Vector3(-.45,1.24,1.17),new T.Vector3(-.48,1.25,.58)]);
 add(nissanCore,new T.TubeGeometry(diagnosticWire,12,.012,6,false),rubber);
 // Stylized transverse 4A-GE 20V Blacktop: dark cam cover,
 // four individual throttle bodies, shared intake plenum, external ignition.
 coreBox(toyotaCore,-.03,.99,.89,.78,.24,.45,steel);
 coreBox(toyotaCore,-.03,1.13,.90,.72,.15,.43,aluminium);
 coreBox(toyotaCore,-.03,1.255,.87,.68,.14,.35,dark);
 for(let i=0;i<7;i++)coreBox(toyotaCore,-.30+i*.094,1.33,.88,.021,.012,.29,steel);
 for(let i=0;i<4;i++){
  const x=-.29+i*.17;
  coreBox(toyotaCore,x,1.17,1.15,.135,.115,.19,aluminium);
  const throat=coreRound(toyotaCore,x,1.19,1.28,.052,.075,steel);throat.rotation.x=Math.PI/2;
  const runner=new T.CatmullRomCurve3([new T.Vector3(x,1.18,1.30),new T.Vector3(x,1.24,1.36),new T.Vector3(x,1.19,1.44)]);
  add(toyotaCore,new T.TubeGeometry(runner,8,.041,9,false),aluminium);
  coreRound(toyotaCore,x,1.33,.85,.025,.028,dark);
 }
 coreBox(toyotaCore,-.03,1.18,1.49,.70,.17,.16,dark);
 coreBox(toyotaCore,-.03,1.25,1.22,.64,.027,.032,brass);
 coreRound(toyotaCore,.42,1.21,.82,.092,.083,dark);
 coreBox(toyotaCore,.47,1.13,.65,.14,.09,.14,dark);
 const valve=coreRound(toyotaCore,-.37,1.30,1.56,.05,.15,aluminium);valve.rotation.z=Math.PI/2;
 coreBox(toyotaCore,-.37,1.36,1.47,.10,.045,.07,dark);
 // 4G93 GDI: four coils, transverse engine, separate mechanical high stage.
 coreBox(cediaCore,-.03,.99,.88,.77,.24,.45,steel);
 coreBox(cediaCore,-.03,1.14,.88,.72,.16,.41,aluminium);
 coreBox(cediaCore,-.03,1.25,.88,.69,.12,.36,dark);
 for(let i=0;i<4;i++){const x=-.27+i*.17;coreBox(cediaCore,x,1.33,.88,.105,.055,.105,steel);coreBox(cediaCore,x,1.365,.84,.074,.031,.055,dark);}
 coreBox(cediaCore,-.02,1.16,1.24,.66,.15,.18,dark);
 for(let i=0;i<4;i++){const x=-.27+i*.17;const runner=new T.CatmullRomCurve3([new T.Vector3(x,1.20,1.16),new T.Vector3(x,1.23,1.32),new T.Vector3(x,1.15,1.41)]);add(cediaCore,new T.TubeGeometry(runner,8,.038,9,false),rubber);}
 coreRound(cediaCore,.38,1.20,.82,.082,.12,aluminium);
 coreBox(cediaCore,.38,1.265,.75,.13,.065,.11,steel);
 coreBox(cediaCore,-.63,1.21,1.24,.29,.09,.13,dark);
 coreBox(cediaCore,.10,1.27,.76,.21,.12,.10,steel);
 // MR479QA transverse DOHC MPI: rail, separate throttle and stepper bypass.
 coreBox(geelyCore,-.05,1.00,.88,.78,.25,.46,steel);
 coreBox(geelyCore,-.05,1.175,.88,.72,.16,.44,aluminium);
 coreBox(geelyCore,-.05,1.275,.88,.69,.085,.38,dark);
 coreBox(geelyCore,-.05,1.22,1.20,.70,.11,.17,aluminium);
 for(let i=0;i<4;i++){const x=-.32+i*.18;coreRound(geelyCore,x,1.245,1.18,.031,.10,dark);const runner=new T.CatmullRomCurve3([new T.Vector3(x,1.21,1.16),new T.Vector3(x,1.20,1.38),new T.Vector3(x,1.09,1.43)]);add(geelyCore,new T.TubeGeometry(runner,9,.035,9,false),rubber);}
 coreRound(geelyCore,-.37,1.35,.72,.095,.15,aluminium);
 coreBox(geelyCore,-.37,1.43,.72,.19,.10,.13,dark);
 coreBox(geelyCore,-.38,1.22,.87,.92,.12,.12,dark);
 for(const x of [-.65,-.39,-.13,.13])coreBox(geelyCore,x,1.245,.87,.05,.06,.06,brass);
 // SQR480ED transverse single-cam MPI. The fan fixture is rendered by Workshop.
 const cheryCore=new T.Group();cheryCore.name='sqr480ed-sohc-mpi';g.add(cheryCore);cheryCore.visible=false;
 coreBox(cheryCore,-.10,.99,.91,.75,.20,.46,steel);
 coreBox(cheryCore,-.10,1.15,.91,.70,.14,.42,aluminium);
 coreBox(cheryCore,-.10,1.26,.91,.65,.085,.25,dark);
 coreRound(cheryCore,.12,1.32,.92,.05,.025,brass);
 coreBox(cheryCore,-.10,1.22,1.22,.71,.095,.15,aluminium);
 for(let i=0;i<4;i++){const x=-.38+i*.18;coreRound(cheryCore,x,1.26,1.18,.03,.085,dark);const runner=new T.CatmullRomCurve3([new T.Vector3(x,1.21,1.17),new T.Vector3(x,1.15,1.35),new T.Vector3(x,1.08,1.40)]);add(cheryCore,new T.TubeGeometry(runner,9,.029,7,false),rubber);}
 coreBox(cheryCore,.37,1.22,.79,.15,.11,.19,dark);
 // 4G63S4M longitudinal SOHC MPI, intake on one side.
 const hoverCore=new T.Group();hoverCore.name='hover-4g63s4m-longitudinal-mpi';g.add(hoverCore);hoverCore.visible=false;
 coreBox(hoverCore,-.13,.99,.92,.49,.25,.73,steel);
 coreBox(hoverCore,-.13,1.16,.92,.44,.14,.70,aluminium);
 coreBox(hoverCore,-.13,1.26,.92,.33,.09,.64,dark);
 coreRound(hoverCore,-.20,1.32,1.14,.046,.026,brass);
 coreBox(hoverCore,.27,1.14,.92,.19,.12,.70,aluminium);
 for(let i=0;i<4;i++){const z=.66+i*.17;coreRound(hoverCore,.15,1.25,z,.029,.09,dark);const tube=new T.CatmullRomCurve3([new T.Vector3(.02,1.19,z),new T.Vector3(.17,1.23,z),new T.Vector3(.29,1.13,z)]);add(hoverCore,new T.TubeGeometry(tube,9,.03,7,false),rubber);}
 coreBox(hoverCore,-.43,1.09,.91,.16,.13,.52,dark);
 // M112 V6: two cylinder banks, centrally located intake, separate dual-ignition packs.
 const w210Core=new T.Group();w210Core.name='m112-v6-dual-ignition';g.add(w210Core);w210Core.visible=false;
 coreBox(w210Core,0,.99,.90,.43,.23,.66,steel);
 for(const sign of [-1,1]){
  const bank=coreBox(w210Core,sign*.24,1.14,.92,.25,.18,.67,aluminium);bank.rotation.z=-sign*.29;
  const cover=coreBox(w210Core,sign*.28,1.27,.92,.18,.10,.65,dark);cover.rotation.z=-sign*.29;
  for(const z of [.68,.90,1.12]){
   coreBox(w210Core,sign*.38,1.22,z,.11,.075,.12,dark);
   for(const dz of [-.037,.037]){const lead=new T.CatmullRomCurve3([new T.Vector3(sign*.37,1.24,z+dz),new T.Vector3(sign*.30,1.29,z+dz),new T.Vector3(sign*.24,1.22,z+dz)]);add(w210Core,new T.TubeGeometry(lead,7,.012,6,false),rubber);}
  }
 }
 coreBox(w210Core,0,1.28,.92,.29,.15,.59,aluminium);
 for(const z of [.70,.83,.96,1.09])coreBox(w210Core,0,1.37,z,.26,.02,.035,dark);
 coreRound(w210Core,.08,1.405,1.12,.044,.028,brass);
 // CBAB: transverse diesel block and cover, charge-air pipe and common
 // rail represented as closed, non-interactive geometry, no spark coils.
 const b6Core=new T.Group();b6Core.name='cbab-common-rail-diesel';g.add(b6Core);b6Core.visible=false;
 coreBox(b6Core,0,1.00,.95,.72,.26,.53,steel);
 coreBox(b6Core,-.02,1.20,.93,.76,.17,.50,dark);
 coreBox(b6Core,-.02,1.31,.93,.66,.08,.43,lid);
 for(const x of [-.24,-.08,.08,.24])coreBox(b6Core,x,1.36,.93,.045,.018,.36,aluminium);
 coreBox(b6Core,0,1.18,.60,.70,.07,.07,aluminium);
 for(const x of [-.24,-.08,.08,.24])coreBox(b6Core,x,1.19,.68,.045,.055,.16,steel);
 const chargeAir=new T.CatmullRomCurve3([new T.Vector3(-.39,1.16,1.05),new T.Vector3(-.45,1.12,1.43),new T.Vector3(-.22,1.08,1.57),new T.Vector3(.05,1.08,1.57)]);
 add(b6Core,new T.TubeGeometry(chargeAir,12,.056,9,false),rubber);
 coreRound(b6Core,.22,1.36,.79,.046,.026,brass);
 // NHW20 engine and sealed inverter enclosure; no exposed HV terminals.
 const priusCore=new T.Group();priusCore.name='1nz-fxe-sealed-inverter';g.add(priusCore);priusCore.visible=false;
 coreBox(priusCore,-.31,1.00,.91,.63,.23,.52,steel);
 coreBox(priusCore,-.31,1.19,.91,.62,.15,.49,aluminium);
 coreBox(priusCore,-.31,1.28,.91,.58,.055,.43,lid);
 for(const x of [-.52,-.38,-.24,-.10])coreBox(priusCore,x,1.32,.90,.045,.025,.27,dark);
 coreBox(priusCore,.34,1.10,1.02,.55,.27,.59,aluminium);
 coreBox(priusCore,.34,1.26,1.02,.57,.045,.61,lid);
 for(const z of [.80,.91,1.02,1.13,1.24])coreBox(priusCore,.34,1.28,z,.42,.018,.045,steel);
 // L13A i-DSI: two visible rows of sealed ignition modules, no HV access.
 const fitCore=new T.Group();fitCore.name='l13a-idsi-dual-row';g.add(fitCore);fitCore.visible=false;
 coreBox(fitCore,-.15,1.00,.92,.81,.23,.55,steel);
 coreBox(fitCore,-.15,1.19,.92,.76,.14,.51,aluminium);
 coreBox(fitCore,-.15,1.28,.92,.72,.035,.46,lid);
 for(const x of [-.42,-.24,-.06,.12])for(const z of [.78,1.06])coreBox(fitCore,x,1.32,z,.10,.07,.09,dark);
 coreBox(fitCore,-.15,1.15,1.27,.63,.15,.16,dark);
 for(const x of [-.42,-.24,-.06,.12])coreRound(fitCore,x,1.21,1.27,.045,.08,steel);
 // FB20's opposed cylinders, low central block, two distinct flat heads
 // and closed cam covers. The yellow teaching adapter is not an OEM connector.
 const foresterCore=new T.Group();foresterCore.name='fb20-flat-four-avcs';g.add(foresterCore);foresterCore.visible=false;
 coreBox(foresterCore,0,.95,.96,.40,.30,.69,steel);
 for(const sign of [-1,1]){
  coreBox(foresterCore,sign*.36,1.00,.97,.32,.20,.60,aluminium);
  coreBox(foresterCore,sign*.43,1.10,.97,.22,.11,.57,dark);
  for(const z of [.78,1.12])coreBox(foresterCore,sign*.52,1.10,z,.10,.07,.12,steel);
  for(const x of [.32,.45])coreRound(foresterCore,sign*x,1.15,.69,.047,.035,brass);
 }
 coreBox(foresterCore,0,1.21,.97,.42,.10,.52,lid);
 for(const sign of [-1,1])for(const z of [.79,1.08]){
  const runner=new T.CatmullRomCurve3([new T.Vector3(sign*.15,1.25,z),new T.Vector3(sign*.31,1.23,z),new T.Vector3(sign*.40,1.15,z)]);
  add(foresterCore,new T.TubeGeometry(runner,9,.038,8,false),dark);
 }
 coreRound(foresterCore,.05,1.31,1.27,.06,.07,steel);
 coreBox(foresterCore,-.37,1.22,.67,.52,.09,.31,lid);
 // MR20DE transverse petrol layout: four individual coils, intake
 // runners and the closed CVT case beside the block. Stylised, not OEM positions.
 const focusCore=new T.Group();focusCore.name='hwda-sigma-wasted-spark';g.add(focusCore);focusCore.visible=false;
 coreBox(focusCore,-.14,.99,.94,.70,.24,.50,steel);coreBox(focusCore,-.14,1.15,.94,.65,.12,.44,aluminium);
 coreBox(focusCore,-.14,1.24,.91,.62,.065,.36,dark);
 coreBox(focusCore,-.47,1.24,.72,.17,.10,.14,dark);
 for(const [i,x] of [-.36,-.20,-.04,.12].entries()){
  const wire=new T.CatmullRomCurve3([new T.Vector3(-.47+i*.030,1.30,.74),new T.Vector3(x,1.34,.85),new T.Vector3(x,1.27,.94)]);
  add(focusCore,new T.TubeGeometry(wire,12,.012,6,false),dark);
  const runner=new T.CatmullRomCurve3([new T.Vector3(x,1.16,1.14),new T.Vector3(x,1.21,1.25),new T.Vector3(x,1.11,1.39)]);
  add(focusCore,new T.TubeGeometry(runner,8,.034,8,false),dark);
 }
 coreBox(focusCore,.33,.99,.91,.29,.24,.39,aluminium);
 for(const z of [.78,.88,.98,1.08])coreBox(focusCore,.44,1.10,z,.035,.07,.026,steel);
 const qashqaiCore=new T.Group();qashqaiCore.name='mr20de-mpi-cop-cvt';g.add(qashqaiCore);qashqaiCore.visible=false;
 coreBox(qashqaiCore,-.16,.99,.94,.68,.22,.48,steel);
 coreBox(qashqaiCore,-.16,1.15,.94,.64,.12,.46,aluminium);
 coreBox(qashqaiCore,-.16,1.245,.94,.60,.055,.39,dark);
 for(const x of [-.39,-.24,-.09,.06]){
  coreBox(qashqaiCore,x,1.28,.91,.08,.045,.09,steel);
  const runner=new T.CatmullRomCurve3([new T.Vector3(x,1.16,1.16),new T.Vector3(x,1.25,1.25),new T.Vector3(x,1.14,1.38)]);
  add(qashqaiCore,new T.TubeGeometry(runner,8,.037,8,false),dark);
 }
 coreBox(qashqaiCore,.34,.99,.91,.31,.24,.40,aluminium);
 for(const z of [.78,.88,.98,1.08])coreBox(qashqaiCore,.46,1.1,z,.035,.07,.026,steel);
 // A shaped, non-interactive hose is visibly a hose rather than a cube.
 const hose=new T.CatmullRomCurve3([new T.Vector3(-.47,1.13,1.29),new T.Vector3(-.50,1.10,1.47),new T.Vector3(-.35,1.045,1.65),new T.Vector3(-.22,1.045,1.68)]);
 add(g,new T.TubeGeometry(hose,12,.032,6,false),rubber);
 // Battery remains at the established two selectable terminal locations.
 const batteryStart=g.children.length;
 box(.58,.998,1.17,.38,.235,.42,battery);
 box(.58,1.13,1.17,.405,.043,.435,lid);
 box(.58,1.158,1.17,.045,.022,.39,steel);
 for(const z of [1.02,1.17,1.32])box(.58,1.059,z,.391,.026,.026,lid);
 round(.68,1.183,1.30,.055,.058,red);
 round(.48,1.183,1.08,.055,.058,steel);
 round(.68,1.221,1.30,.026,.035,brass);
 round(.48,1.221,1.08,.026,.035,steel);
 const batteryParts=g.children.slice(batteryStart);
 // Fuse housing with a lid lip; no claim of OEM cavity numbering.
 box(-.63,1.02,1.27,.32,.17,.32,dark);
 box(-.63,1.116,1.27,.34,.035,.34,lid);
 box(-.63,1.144,1.27,.23,.019,.10,brass);
 return (style:VehicleVisualStyle)=>{const rp=style==='passat-b3',ke=style==='mercedes-w201',bfq=style==='octavia-a4',vaz=style==='vaz-2111',nissan=style==='nissan-b14',toyota=style==='toyota-ae111',cedia=style==='mitsubishi-cs5w',geely=style==='geely-ck',chery=style==='chery-a15',hover=style==='hover-h3',w210=style==='mercedes-w210';const forester=style==='subaru-forester-shj',qashqai=style==='nissan-qashqai-j10';const focus=style==='ford-focus-ii';focusCore.visible=focus;foresterCore.visible=forester;qashqaiCore.visible=qashqai;const fit=style==='honda-fit-gd1',prius=style==='prius-nhw20',b6=style==='passat-b6';fitCore.visible=fit;priusCore.visible=prius;for(const part of batteryParts)part.visible=!prius;b6Core.visible=b6;w210Core.visible=w210;hoverCore.visible=hover;cheryCore.visible=chery;genericCore.visible=!focus&&!qashqai&&!forester&&!fit&&!prius&&!b6&&!w210&&!hover&&!chery&&!rp&&!ke&&!bfq&&!vaz&&!nissan&&!toyota&&!cedia&&!geely;rpCore.visible=rp;keCore.visible=ke;bfqCore.visible=bfq;vazCore.visible=vaz;nissanCore.visible=nissan;toyotaCore.visible=toyota;cediaCore.visible=cedia;geelyCore.visible=geely;};
}
