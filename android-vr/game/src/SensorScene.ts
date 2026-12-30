import * as T from 'three';
import {sensorPositions,SENSOR_REPAIR_ANCHORS,type SensorPoint} from './sensorWorld';
import {isSensor} from './instrument';
import type {GameState} from './model';
/** Two fictional analog position channels and their service connections.
 * No OEM component identification, pin numbering or extra electrical model. */
export function addSensorScene(scene:T.Scene){
 const group=new T.Group();group.visible=false;scene.add(group);
 type XYZ=[number,number,number];
 const mat=(color:string,metalness=0)=>new T.MeshStandardMaterial({color,roughness:.76,metalness});
 const box=(p:XYZ,size:XYZ,color:string,parent:T.Group=group)=>{const m=new T.Mesh(new T.BoxGeometry(...size),mat(color));m.position.set(...p);parent.add(m);return m;};
 const cylinder=(p:XYZ,r:number,h:number,color:string,metalness=0,parent:T.Group=group)=>{const m=new T.Mesh(new T.CylinderGeometry(r,r,h,12),mat(color,metalness));m.position.set(...p);parent.add(m);return m;};
 const cable=(points:XYZ[],radius:number,color:string)=>{const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));const m=new T.Mesh(new T.TubeGeometry(curve,16,radius,7,false),mat(color));group.add(m);return m;};
 function label(text:string,p:XYZ,w:number,h=.075){
  const c=document.createElement('canvas');c.width=256;c.height=64;const ctx=c.getContext('2d')!;ctx.fillStyle='#233435e8';ctx.fillRect(0,0,256,64);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 23px sans-serif';ctx.fillStyle='#ede1bd';ctx.fillText(text,128,32,248);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const sprite=new T.Sprite(new T.SpriteMaterial({map:t,depthTest:false}));sprite.position.set(...p);sprite.scale.set(w,h,1);group.add(sprite);
 }
 const terminals=(names:readonly SensorPoint[])=>{for(const name of names){const p=sensorPositions[name],color=name.includes('Gnd')?'#a1b6b2':name.includes('Ref')?'#d6be78':'#86b3a0';
  cylinder([p[0],p[1]-.022,p[2]],.041,.045,color,.26);cylinder(p,.018,.010,'#2c3f3d');}};
 const levers:T.Group[]=[];
 // The model uses two position transducers on separate brackets. Small
 // service blocks expose labeled test access without representing bare OEM pins.
 for(const [id,x,z,points] of [
  ['A',-.65,.89,['sensorRefA','sensorGndA','sensorASignal'] as const],
  ['B',.24,1.02,['sensorRefB','sensorGndB','sensorBSignal'] as const]
 ] as const){
  box([x,1.07,z-.09],[.47,.065,.35],'#758381');
  box([x,1.15,z-.09],[.28,.18,.23],'#42595a');
  cylinder([x,1.27,z-.10],.088,.08,'#818e85',.3);
  const lever=new T.Group();lever.position.set(x,1.32,z-.10);group.add(lever);
  box([.071,0,0],[.17,.035,.045],'#bfc5ad',lever);box([.15,0,0],[.05,.055,.07],'#a38b59',lever);levers.push(lever);
  box([x,1.24,z],[.48,.13,.19],'#2d3f40');
  terminals(points);
  label('Датчик '+id,[x,1.55,z-.04],.34);
  label('5 В',[sensorPositions[points[0]][0],1.42,z],.14,.06);
  label('Масса',[sensorPositions[points[1]][0],1.42,z],.18,.06);
  label('Сигнал',[sensorPositions[points[2]][0],1.42,z],.18,.06);
 }
 // Same convention as the ECT low-voltage service adapter, but the three
 // actual nodes here are source and the two independent ECU inputs.
 box([.54,1.32,.68],[.66,.24,.26],'#394f53');
 box([.54,1.45,.68],[.62,.035,.22],'#627775');
 terminals(['sensorRefSource','sensorAInput','sensorBInput']);
 label('Адаптер ЭБУ · A/B',[.54,1.69,.68],.53,.10);
 for(const [name,caption] of [['sensorRefSource','5 В'],['sensorAInput','Вход A'],['sensorBInput','Вход B']] as const){const p=sensorPositions[name];label(caption,[p[0],1.58,p[2]],.19,.065);}
 // The modeled common source branches once, independent signal paths
 // return separately. Wiring geometry does not carry a second truth.
 const junction:[number,number,number]=[...SENSOR_REPAIR_ANCHORS.sharedReference];
 const junctionMesh=box(junction,[.15,.095,.13],'#52676a');
 const referenceFeed=cable([[.30,1.45,.64],[.10,1.31,.55],junction],.022,'#b79b66');
 cable([junction,[-.51,1.22,.58],[-.84,1.27,.76]],.022,'#b79b66');
 cable([junction,[-.02,1.21,.79],[.05,1.25,1.02]],.022,'#b79b66');
 const contact:[number,number,number]=[...SENSOR_REPAIR_ANCHORS.sensorSignal];
 const contactMesh=box(contact,[.12,.08,.10],'#5c6f6e');
 const signalFeed=cable([[-.46,1.29,.89],contact,[-.13,1.21,.49],[.54,1.41,.62]],.020,'#75a391');
 cable([[.43,1.28,.97],[.66,1.21,.96],[.78,1.41,.62]],.020,'#7f9eae');
 cable([[-.65,1.25,.85],[-.43,1.16,.51],[-.08,1.16,.48]],.018,'#616c6b');
 cable([[.24,1.25,.97],[.35,1.16,.91],[.50,1.14,.50]],.018,'#616c6b');
 let previous:GameState|undefined,projection={visible:false,mode:'A'};
 function update(s:GameState){
  if(previous===s)return projection;previous=s;
  group.visible=isSensor(s.variant)&&s.phase!=='intro'&&s.phase!=='done';
  const mode=s.sensorMode||'A';for(const lever of levers)lever.rotation.y=mode==='B'?-.90:.24;
  const opened=s.sensorWork?.disconnected;junctionMesh.visible=referenceFeed.visible=opened!=='reference';contactMesh.visible=signalFeed.visible=opened!=='signalA';
  projection={visible:group.visible,mode};return projection;
 }
 function dispose(){group.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();if(o.material instanceof T.Material)o.material.dispose();}if(o instanceof T.Sprite){o.material.map?.dispose();o.material.dispose();}});}
 return {update,dispose};
}
