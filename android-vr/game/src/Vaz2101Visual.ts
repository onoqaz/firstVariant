import * as T from 'three';
import {vehiclePanel} from './VehicleSurface';

// Original period-specific visual dressing. Retains the shared playable
// body envelope, wheel axes and point coordinates; not an OEM CAD model.
export type ClassicVazStyle='vaz-2101'|'vaz-21011'|'vaz-21073';
export function addVazClassicVisual(car:T.Group,lensLeft:T.Material,lensRight:T.Material,style:ClassicVazStyle,serviceDetails=true){
 const g=new T.Group(),square=style==='vaz-21073',updated=style==='vaz-21011';g.name='vehicle-style.'+style;car.add(g);
 const chrome=new T.MeshStandardMaterial({color:'#bfc6bd',roughness:.35,metalness:.65});
 const dark=new T.MeshStandardMaterial({color:'#2b3030',roughness:.83});
 const grille=new T.MeshStandardMaterial({color:'#414644',roughness:.72,metalness:.25});
 const ivory=new T.MeshStandardMaterial({color:'#d0c8ac',roughness:.6});
 const amber=new T.MeshStandardMaterial({color:'#c68237',roughness:.42});
 const red=new T.MeshStandardMaterial({color:'#9b4236',roughness:.48});
 const radiator=new T.MeshStandardMaterial({color:'#5d6259',roughness:.76});
 const paint=(geometry:T.BufferGeometry,m:T.Material,x:number,y:number,z:number)=>{const mesh=new T.Mesh(geometry,m);mesh.position.set(x,y,z);g.add(mesh);return mesh;};
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material)=>paint(vehiclePanel(w,h,d),m,x,y,z);
 const round=(x:number,y:number,z:number,r:number,d:number,m:T.Material,axis:'x'|'y'|'z'='z')=>{
  const mesh=paint(new T.CylinderGeometry(r,r,d,20),m,x,y,z);if(axis==='z')mesh.rotation.x=Math.PI/2;if(axis==='x')mesh.rotation.z=Math.PI/2;return mesh;
 };
 if(square){
  // 21073 wears the 2107-family upright chromed central grille and
  // rectangular headlamp/indicator clusters, unlike the first-series 2101.
  box(0,.70,1.973,1.70,.26,.05,dark);
  box(0,.74,2.004,.72,.32,.032,chrome);
  box(0,.74,2.022,.64,.26,.016,dark);
  for(let i=0;i<6;i++)box(0,.627+i*.046,2.034,.62,.012,.01,chrome);
  for(let i=0;i<5;i++)box(-.25+i*.125,.74,2.028,.012,.25,.008,chrome);
  for(const [x,lens] of [[-.60,lensLeft],[.60,lensRight]] as const){
   box(x,.72,2.012,.49,.245,.04,dark);
   box(x-Math.sign(x)*.045,.72,2.035,.35,.19,.025,lens);
   box(x+Math.sign(x)*.19,.72,2.035,.085,.19,.025,amber);
  }
  box(0,.49,2.025,1.76,.105,.075,chrome);
  box(0,.49,2.064,1.59,.052,.016,dark);
  box(0,.43,2.056,.40,.105,.015,ivory);
 }else{
 // Original chrome horizontal grille with dual single round lamps and
 // separate small amber indicators below, a familiar first-series silhouette.
 box(0,.70,1.973,1.69,.255,.05,chrome);
 box(0,.70,2.002,1.61,.218,.022,dark);
 box(0,.70,2.019,.86,.195,.017,grille);
 for(let i=0;i<5;i++)box(0,.626+i*.037,2.032,.84,.013,.012,chrome);
 for(let i=0;i<8;i++)box(-.35+i*.10,.70,2.024,.010,.166,.009,grille);
 for(const [x,lens] of [[-.61,lensLeft],[.61,lensRight]] as const){
  round(x,.72,2.026,.145,.028,chrome);round(x,.72,2.043,.124,.025,lens);
  box(x,.552,2.020,.19,.055,.025,amber);
 }
 box(0,.49,2.025,1.76,.085,.075,chrome);
 if(updated){box(0,.49,2.061,1.67,.052,.025,dark);for(const x of [-.27,-.09,.09,.27])box(x,.59,2.007,.14,.026,.018,grille);}
 else for(const x of [-.48,.48])box(x,.50,2.058,.085,.13,.032,dark);
 box(0,.43,2.056,.40,.105,.015,ivory);

 }
 // Body sides: a narrow bright belt and conventional steel hubcaps.
 for(const side of [-1,1]){
  box(side*.894,.80,-.02,.012,square ? .032 : .018,2.63,square?dark:chrome);
  for(const z of [-1.23,1.23])round(side*.979,.35,z,square ? .116 : .141,.016,square?ivory:chrome,'x');
  box(side*.887,.70,-1.49,.02,.045,.16,amber);
 }
 box(0,.50,-2.00,1.76,.085,.07,chrome);
 if(updated)box(0,.50,-2.046,1.67,.052,.025,dark);
 for(const x of [-.63,.63]){
  if(square){box(x,.69,-1.992,.39,.19,.036,dark);box(x-Math.sign(x)*.115,.69,-2.015,.13,.145,.018,ivory);box(x+Math.sign(x)*.005,.69,-2.015,.105,.145,.018,amber);box(x+Math.sign(x)*.135,.69,-2.015,.13,.145,.018,red);}
  else{box(x,.69,-1.992,.25,.175,.036,chrome);box(x,.727,-2.015,.21,.077,.018,amber);box(x,.65,-2.015,.21,.067,.018,red);}
 }
 box(0,.67,-2.017,.40,.11,.02,ivory);
 // Shared top air-cleaner styling, with distinct ignition cues. Decorative
 // only: no new diagnostic nodes or assertion of exact OEM placement.
 if(serviceDetails){
 round(-.19,1.30,.77,.21,.105,dark,'y');
 round(-.19,1.36,.77,.058,.018,chrome,'y');
 if(square){
  // Two-coil ignition module, not a distributor or four individual coils.
  box(-.52,1.13,.53,.17,.10,.14,dark);
  for(const x of [-.57,-.47])for(const z of [.49,.57])round(x,1.20,z,.025,.035,radiator,'y');
 }else{round(-.48,1.19,.55,.071,.105,radiator,'y');round(-.58,1.03,.48,.055,.16,dark,'y');}
 }
 g.visible=false;return g;
}
