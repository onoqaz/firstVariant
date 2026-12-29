import * as T from 'three';
import {smokeActive,smokeSafe,smokePlume,smokePosition,SMOKE_TARGETS,SMOKE_LABELS,type SmokeWorldId} from './smokeWorld';
import type {GameState} from './model';
import type {TracerState} from './tracerPuzzle';
type Register=(mesh:T.Object3D,id:SmokeWorldId,label:string)=>void;
export function addSmokeScene(scene:T.Scene,camera:T.Camera,register:Register){
 const group=new T.Group();scene.add(group);group.visible=false;
 const material=(color:string)=>new T.MeshStandardMaterial({color,roughness:.78});
 const box=(pos:T.Vector3,size:[number,number,number],color:string)=>{const m=new T.Mesh(new T.BoxGeometry(...size),material(color));m.position.copy(pos);group.add(m);return m;};
 const p=(id:typeof SMOKE_TARGETS[number])=>new T.Vector3(...smokePosition(id));
 const tube=(points:T.Vector3[],radius:number,color:string)=>{const m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),16,radius,7,false),material(color));group.add(m);return m;};
 // The virtual pressure-free model sits on a small portable service tray
 // at the front of the open engine bay; it is not a real car port map.
 box(new T.Vector3(0,.91,1.67),[1.78,.08,.55],'#48575a');
 for(const x of [-.76,.76])box(new T.Vector3(x,.44,1.67),[.07,.87,.09],'#435058');
 box(new T.Vector3(-.87,1.13,1.71),[.32,.38,.34],'#8c7146');
 box(new T.Vector3(-.87,1.26,1.89),[.22,.10,.02],'#283b3c');
 const lamp=new T.Mesh(new T.SphereGeometry(.035,8,6),new T.MeshStandardMaterial({color:'#635e48'}));lamp.position.set(-.98,1.32,1.89);group.add(lamp);
 tube([p('port'),p('filter').clone().add(new T.Vector3(-.06,.05,0)),p('joint'),p('cap')],.06,'#687c7b');
 tube([p('joint'),p('vacuum').clone().add(new T.Vector3(-.07,.09,0)),p('vacuum')],.045,'#748d82');
 box(p('filter'),[.26,.22,.23],'#536b61');
 for(let i=0;i<4;i++)box(p('filter').clone().add(new T.Vector3(-.09+i*.06,0,.126)),[.025,.19,.018],'#8b9b88');
 for(const x of [-.055,.055])box(p('joint').clone().add(new T.Vector3(x,0,0)),[.06,.13,.13],'#a38b5b');
 box(p('wrong'),[.14,.085,.065],'#6b5353');
 const hose=tube([new T.Vector3(-.80,1.10,1.89),new T.Vector3(-.68,1.02,1.97),new T.Vector3(-.52,1.32,1.92),p('port')],.023,'#b0b397');
 const cap=box(p('cap').clone().add(new T.Vector3(0,.04,0)),[.11,.045,.11],'#d8bd83');
 const labels:T.Sprite[]=[];
 for(const id of SMOKE_TARGETS){
  const hit=new T.Mesh(new T.SphereGeometry(.095,9,7),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));hit.position.copy(p(id));group.add(hit);register(hit,'smoke-'+id as SmokeWorldId,SMOKE_LABELS[id]);
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=64;const ctx=canvas.getContext('2d')!;ctx.fillStyle='#223337e8';ctx.fillRect(0,0,256,64);ctx.fillStyle='#f0e2bf';ctx.font='bold 22px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(SMOKE_LABELS[id],128,32,248);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;const label=new T.Sprite(new T.SpriteMaterial({map:tex,depthTest:false}));label.position.copy(p(id)).add(new T.Vector3(0,.11,0));label.scale.set(.38,.095,1);group.add(label);labels.push(label);
 }
 const plume=new T.Group();group.add(plume);
 for(let i=0;i<6;i++){const m=new T.Mesh(new T.SphereGeometry(.033+i*.014,9,7),new T.MeshStandardMaterial({color:'#e1e8dd',transparent:true,opacity:.55-i*.055,depthWrite:false}));m.position.set((i%2?1:-1)*i*.011,.06+i*.047,-i*.012);plume.add(m);}
 const lens=new T.Mesh(new T.TorusGeometry(.105,.008,6,24),new T.MeshBasicMaterial({color:'#f1d898'}));group.add(lens);
 let lastGame:GameState|undefined,lastTracer:TracerState|undefined,last={hose:false,cap:false,plume:false};
 function update(s:GameState,t:TracerState){
  if(lastGame!==s||lastTracer!==t){
   lastGame=s;lastTracer=t;
   group.visible=smokeActive(s);const safe=smokeSafe(s);
   hose.visible=safe&&t.hose;cap.visible=safe&&t.sealed;lamp.material.color.set(safe&&t.running?'#83e3a3':'#635e48');
   const observed=t.observed==='впускной стык'?'joint':t.observed==='вакуумная ветвь'?'vacuum':t.observed==='корпус фильтра'?'filter':null;
   lens.visible=safe&&t.running&&!!observed;plume.visible=!!smokePlume(s,t);
   if(observed){lens.position.copy(p(observed)).add(new T.Vector3(0,0,.09));plume.position.copy(p(observed));}
   last={hose:group.visible&&hose.visible,cap:group.visible&&cap.visible,plume:group.visible&&plume.visible};
  }
  if(lens.visible)lens.quaternion.copy(camera.quaternion);
  return last;
 }
 function dispose(){group.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();if(o.material instanceof T.Material)o.material.dispose();}if(o instanceof T.Sprite){o.material.map?.dispose();o.material.dispose();}});}
 return {update,dispose};
}
