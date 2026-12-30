import * as T from 'three';

// Original period-specific visual dressing. Retains the shared playable
// body envelope, wheel axes and point coordinates; not an OEM CAD model.
export function addVaz2101Visual(car:T.Group,lensLeft:T.Material,lensRight:T.Material){
 const g=new T.Group();g.name='vehicle-style.vaz-2101';car.add(g);
 const chrome=new T.MeshStandardMaterial({color:'#bfc6bd',roughness:.35,metalness:.65});
 const dark=new T.MeshStandardMaterial({color:'#2b3030',roughness:.83});
 const grille=new T.MeshStandardMaterial({color:'#414644',roughness:.72,metalness:.25});
 const ivory=new T.MeshStandardMaterial({color:'#d0c8ac',roughness:.6});
 const amber=new T.MeshStandardMaterial({color:'#c68237',roughness:.42});
 const red=new T.MeshStandardMaterial({color:'#9b4236',roughness:.48});
 const radiator=new T.MeshStandardMaterial({color:'#5d6259',roughness:.76});
 const paint=(geometry:T.BufferGeometry,m:T.Material,x:number,y:number,z:number)=>{const mesh=new T.Mesh(geometry,m);mesh.position.set(x,y,z);g.add(mesh);return mesh;};
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material)=>paint(new T.BoxGeometry(w,h,d),m,x,y,z);
 const round=(x:number,y:number,z:number,r:number,d:number,m:T.Material,axis:'x'|'y'|'z'='z')=>{
  const mesh=paint(new T.CylinderGeometry(r,r,d,20),m,x,y,z);if(axis==='z')mesh.rotation.x=Math.PI/2;if(axis==='x')mesh.rotation.z=Math.PI/2;return mesh;
 };
 // Original chrome horizontal grille with dual single round lamps and
 // separate small amber indicators below, a familiar first-series silhouette.
 box(0,.70,1.973,1.69,.255,.05,chrome);
 box(0,.70,2.002,1.61,.218,.022,dark);
 box(0,.70,2.019,.86,.195,.017,grille);
 for(let i=0;i<8;i++)box(-.35+i*.10,.70,2.030,.021,.166,.012,chrome);
 for(const [x,lens] of [[-.61,lensLeft],[.61,lensRight]] as const){
  round(x,.72,2.026,.145,.028,chrome);round(x,.72,2.043,.124,.025,lens);
  box(x,.552,2.020,.19,.055,.025,amber);
 }
 box(0,.49,2.025,1.76,.085,.075,chrome);
 for(const x of [-.48,.48])box(x,.50,2.058,.085,.13,.032,dark);
 box(0,.43,2.056,.40,.105,.015,ivory);
 // Body sides: a narrow bright belt and conventional steel hubcaps.
 for(const side of [-1,1]){
  box(side*.894,.80,-.02,.012,.018,2.63,chrome);
  for(const z of [-1.23,1.23])round(side*.979,.35,z,.141,.016,chrome,'x');
  box(side*.887,.70,-1.49,.02,.045,.16,amber);
 }
 box(0,.50,-2.00,1.76,.085,.07,chrome);
 for(const x of [-.63,.63]){box(x,.69,-1.992,.25,.175,.036,chrome);box(x,.727,-2.015,.21,.077,.018,amber);box(x,.65,-2.015,.21,.067,.018,red);}
 box(0,.67,-2.017,.40,.11,.02,ivory);
 // Carburetor air cleaner, distributor housing and compact ignition coil cue.
 // Decorative only: no change to diagnostic nodes, model-specific OEM layout.
 round(-.19,1.30,.77,.21,.105,dark,'y');
 round(-.19,1.36,.77,.058,.018,chrome,'y');
 round(-.48,1.19,.55,.071,.105,radiator,'y');
 round(-.58,1.03,.48,.055,.16,dark,'y');
 g.visible=false;return g;
}
