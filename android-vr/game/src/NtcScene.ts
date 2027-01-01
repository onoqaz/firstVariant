import * as T from 'three';
import {ntcPositions,ntcConnectorPosition} from './ntcWorld';
import {isNtc} from './ntcModel';
import type {GameState} from './model';
/** Recognizable fictional coolant housing, sensor and service adapter.
 * Measuring markers and actual proof stay in Workshop/model, not here. */
export function addNtcScene(scene:T.Scene){
 const group=new T.Group();group.visible=false;scene.add(group);
 const material=(color:string,metalness=0)=>new T.MeshStandardMaterial({color,roughness:.72,metalness});
 const box=(p:[number,number,number],size:[number,number,number],color:string)=>{const m=new T.Mesh(new T.BoxGeometry(...size),material(color));m.position.set(...p);group.add(m);return m;};
 const cyl=(p:[number,number,number],r:number,h:number,color:string,sides=12,metalness=0)=>{const m=new T.Mesh(new T.CylinderGeometry(r,r,h,sides),material(color,metalness));m.position.set(...p);group.add(m);return m;};
 const cable=(points:[number,number,number][],radius:number,color:string)=>{const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));const m=new T.Mesh(new T.TubeGeometry(curve,16,radius,7,false),material(color));group.add(m);return m;};
 // Front of the model engine: cast housing, hose, hex-base sensor and contact cap.
 box([-.54,1.06,.78],[.47,.21,.34],'#718080');
 cable([[-.72,1.04,.82],[-.83,1.04,.63],[-.64,1.04,.43],[-.36,1.04,.34]],.063,'#344544');
 const sensorParts=[cyl([-.54,1.18,.78],.105,.10,'#b1a16d',6,.42),cyl([-.54,1.26,.78],.073,.12,'#b28c50',12,.52),box([-.54,1.31,.78],[.24,.085,.14],'#364447')];
 const pins=[ntcPositions.ntcPin1,ntcPositions.ntcPin2].map(p=>box([p[0],p[1]-.018,p[2]],[.035,.065,.036],'#d9c68e'));
 const plug=box([-.54,1.40,.78],[.29,.13,.20],'#343e40');
 const plugLatch=box([-.54,1.46,.85],[.13,.027,.09],'#c2ad70');
 const wireAttached=cable([[-.54,1.40,.70],[-.43,1.38,.58],[-.22,1.29,.73],ntcPositions.ntcReturn],.026,'#435a58');
 const wireDetached=cable([[-.92,1.34,.87],[-.70,1.34,.64],[-.40,1.31,.65],ntcPositions.ntcReturn],.026,'#435a58');
 box([ntcPositions.ntcReturn[0],1.25,ntcPositions.ntcReturn[2]],[.18,.10,.12],'#4a5c53');
 const returnContact=cyl([ntcPositions.ntcReturn[0],1.30,ntcPositions.ntcReturn[2]],.034,.025,'#d0b77c',12,.3);
 // A labeled low-voltage breakout adapter beside the engine; not an OEM cavity map.
 box([.48,1.22,.83],[.70,.19,.23],'#394e52');
 box([.48,1.30,.83],[.65,.035,.20],'#5d7270');
 for(const name of ['ntcSupply','ntcInput','ntcGround'] as const){
  const p=ntcPositions[name];cyl([p[0],p[1]-.02,p[2]],.045,.04,name==='ntcGround'?'#a2b6b2':'#d2b97b',12,.25);
  cyl([p[0],p[1]+.003,p[2]],.018,.009,'#243638');
 }
 cable([[-.18,1.25,.85],[.02,1.14,.66],[.13,1.16,.78]],.023,'#3e5558');
 function label(text:string,pos:[number,number,number],scale:[number,number]){
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=64;const ctx=canvas.getContext('2d')!;
  ctx.fillStyle='#203234e8';ctx.fillRect(0,0,256,64);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 24px sans-serif';ctx.fillStyle='#e6ddbc';ctx.fillText(text,128,32,248);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  const sprite=new T.Sprite(new T.SpriteMaterial({map:texture,depthTest:false}));sprite.position.set(...pos);sprite.scale.set(scale[0],scale[1],1);group.add(sprite);
 }
 label('ECT · X3',[-.54,1.58,.83],[.32,.08]);
 label('Адаптер ЭБУ · ECT',[.48,1.49,.83],[.55,.11]);
 label('5 В',[.22,1.42,.88],[.15,.05]);label('Вход',[.48,1.42,.88],[.18,.05]);label('Масса',[.74,1.42,.88],[.18,.05]);
 label('Масса ECT',[-.18,1.40,.91],[.22,.06]);
 let previous:GameState|undefined,projection={visible:false,connected:false,pins:false};
 function update(s:GameState){
  if(previous===s)return projection;
  previous=s;
  group.visible=isNtc(s.variant)&&s.phase!=='intro'&&s.phase!=='done';
  const unplugged=!!s.ntcUnplugged,p=ntcConnectorPosition(unplugged);
  plug.position.set(p[0],p[1]-.07,p[2]);plugLatch.position.set(p[0],p[1]-.01,p[2]+.07);
  wireAttached.visible=!unplugged;wireDetached.visible=unplugged;const sensorInstalled=s.ntcWork?.removed!=='sensor';for(const part of sensorParts)part.visible=sensorInstalled;returnContact.visible=s.ntcWork?.removed!=='return';for(const pin of pins)pin.visible=unplugged&&sensorInstalled;
  projection={visible:group.visible,connected:group.visible&&!unplugged,pins:group.visible&&unplugged&&pins.every(pin=>pin.visible)};
  return projection;
 }
 function dispose(){group.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();if(o.material instanceof T.Material)o.material.dispose();}if(o instanceof T.Sprite){o.material.map?.dispose();o.material.dispose();}});}
 return {update,dispose};
}
