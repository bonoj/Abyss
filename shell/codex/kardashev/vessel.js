import * as T from 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js';
import {createConstruction} from './construction.mjs';
import {createStrandStone} from '../strand/strand-stone.js';
import {createStrandIce} from '../strand/strand-ice.js';
// Palehorse compositor: CSS3D cinema behind alpha WebGL, transparent depth-writing
// window erases background only. Opaque foreground geometry wins the depth test.
export function createClaudia(){
 const g=new T.Group();g.name='Claudia construction neighborhood';const construction=createConstruction(T,g);const keel=construction.seed.root;
 const gold=new T.MeshStandardMaterial({color:0xb99354,metalness:.78,roughness:.29});
 const dark=new T.MeshStandardMaterial({color:0x1b2935,metalness:.6,roughness:.39});
 const light=new T.MeshBasicMaterial({color:0xffc16b});
 const stone=createStrandStone(T),ice=createStrandIce(T,{frost:.33,backlight:.66,bubbles:false});
 const make=(geo,mat,parent,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m};
 const rod=(p,a,b,r=.055,mat=gold)=>{const v=new T.Vector3(...a),w=new T.Vector3(...b),d=w.clone().sub(v),m=make(new T.CylinderGeometry(r,r,d.length(),8),mat,p);m.position.copy(v).add(w).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return m};
 const smooth=x=>{x=T.MathUtils.clamp(x,0,1);return x*x*(3-2*x)};
 const ember=make(new T.SphereGeometry(.15,20,12),light,keel,0,1.9,2.7);
 const glow=make(new T.SphereGeometry(.4,20,12),new T.MeshBasicMaterial({color:0xffa653,transparent:true,opacity:.15,depthWrite:false,blending:T.AdditiveBlending}),keel,0,1.9,2.7);
 // Camera-relative illustrative context, independent of physical ship dimensions.
 const context=new T.Group();g.add(context);
 const earth=make(new T.SphereGeometry(1,48,32),new T.MeshStandardMaterial({color:0x2869a9,roughness:.95}),context,-18,-6,-26);
 const landGeo=new T.BufferGeometry(),land=[];for(let i=0;i<1800;i++){const y=1-2*(i+.5)/1800,a=i*2.399963,r=Math.sqrt(1-y*y),x=r*Math.cos(a),z=r*Math.sin(a);if(Math.sin(x*8+z*4)+Math.cos(y*7-x*4)+Math.sin(z*9+y*4)>.75)land.push(x*1.008,y*1.008,z*1.008)}landGeo.setAttribute('position',new T.Float32BufferAttribute(land,3));earth.add(new T.Points(landGeo,new T.PointsMaterial({color:0x83b78c,size:.018})));
 const moon=make(new T.SphereGeometry(1,32,20),stone,context,13,8,-23),sun=make(new T.SphereGeometry(1,40,24),new T.MeshBasicMaterial({color:0xffcb80}),context,17,9,-37);
 const belt=new T.Group();context.add(belt);for(let i=0;i<28;i++){let a=i*2.399963,r=15+i%6*2.3;const m=make(new T.IcosahedronGeometry(.35+(i%5)*.15,1),i%3?stone:ice,belt,Math.cos(a)*r,Math.sin(a)*r*.72,-12-(i%7)*2);m.rotation.set(i*.91,i*.37,i*.57)}
 let stage='earth',installed=0,inbound=0;
 function poseShip(t){
  construction.pose(t);const c=construction.inspect();installed=c.attached?1:0;inbound=['pickup','transit','alignment'].includes(c.state)?1:0;
  const leave=smooth((t-45)/90),solar=smooth((t-85)/38),out=smooth((t-125)/42);
  earth.scale.setScalar(14*(1-leave)+.42);earth.position.set(-18-leave*10,-6,-26-leave*14);earth.rotation.y=t*.035;
  moon.visible=t>=35&&t<135;moon.scale.setScalar(3.1*(1-out)+.3);
  sun.visible=t>=75;sun.scale.setScalar(.5+solar*10-out*7);
  belt.visible=t>=112;belt.rotation.z=t*.013;belt.scale.setScalar(.85+.15*out);
  stage=t<48?'earth':t<100?'cislunar':t<145?'solar':'belt';
 }
 poseShip(0);
 // A single, real rectangular cinema in world space. Frame and depth window
 // share transforms, including drag and size. Native controls remain inside iframe.
 const frame=new T.Group();frame.name='claudia.seed.cinema';frame.position.set(0,1.1,2.85);keel.add(frame);
 const W=5.4,H=W*9/16,GRIP=W*28/1024,fullH=H+GRIP;
 for(const x of [-W/2-.08,W/2+.08])make(new T.BoxGeometry(.15,fullH+.22,.28),gold,frame,x,0,0);
 for(const y of [-fullH/2-.08,fullH/2+.08])make(new T.BoxGeometry(W+.31,.15,.28),gold,frame,0,y,0);
 make(new T.BoxGeometry(W+.16,fullH+.16,.12),dark,frame,0,0,-.15);
 const depth=make(new T.PlaneGeometry(W,fullH),new T.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0,blending:T.NoBlending,depthWrite:true,depthTest:true,side:T.FrontSide,toneMapped:false}),frame,0,0,.03);
 // Cinema mode temporarily clears foreground artwork without changing the player.
 let watch=false,screen=null,camera=null,cssScene=null,cssRenderer=null,surface=null,drag=null,last=null,scale=1,formNow=.16,ambient=0;
 const desired=new T.Vector3(0,1.1,2.85),ray=new T.Raycaster(),ndc=new T.Vector2(),plane=new T.Plane(new T.Vector3(0,0,1),-2.85),hit=new T.Vector3();
 function onPlane(e,out){ndc.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(ndc,camera);return ray.ray.intersectPlane(plane,out)}
 async function attach(el,view,handle){
  const {CSS3DRenderer,CSS3DObject}=await import('https://esm.sh/three@0.180.0/examples/jsm/renderers/CSS3DRenderer.js?bundle');
  screen=el;camera=view.camera;cssScene=new T.Scene();cssRenderer=new CSS3DRenderer();
  cssRenderer.setSize(innerWidth,innerHeight);cssRenderer.domElement.style.cssText='position:fixed;inset:0;z-index:1;pointer-events:none';
  document.querySelector('#stage').append(cssRenderer.domElement);
  screen.style.cssText='position:absolute;left:0;top:0;right:auto;bottom:auto;width:1024px;height:604px;padding:0;border:0;border-radius:0;overflow:hidden;background:#070b12;pointer-events:auto;backface-visibility:hidden;box-shadow:none';
  surface=new CSS3DObject(screen);cssScene.add(surface);
  surface.scale.setScalar(W/1024);
  handle.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();if(watch||!onPlane(e,hit))return;drag={id:e.pointerId,x:hit.x-desired.x,y:hit.y-desired.y};handle.setPointerCapture(e.pointerId)});
  handle.addEventListener('pointermove',e=>{e.stopPropagation();if(!drag||drag.id!==e.pointerId||!onPlane(e,hit))return;desired.set(T.MathUtils.clamp(hit.x-drag.x,-.35,.35),T.MathUtils.clamp(hit.y-drag.y,.75,1.45),2.85)});
  const end=e=>{e.stopPropagation();if(drag?.id===e.pointerId)drag=null};handle.addEventListener('pointerup',end);handle.addEventListener('pointercancel',end);
  // Keep native iframe pointer events out of camera gestures. The grip alone moves the screen.
  screen.addEventListener('pointerdown',e=>e.stopPropagation());screen.addEventListener('wheel',e=>e.stopPropagation());
  addEventListener('resize',()=>cssRenderer.setSize(innerWidth,innerHeight));
  syncSurface();cssRenderer.render(cssScene,camera);
 }
 function syncSurface(){
  if(!screen||!camera||!surface)return;
  if(watch){depth.visible=false;return;}
  camera.updateMatrixWorld();frame.updateWorldMatrix(true,false);
  const origin=frame.getWorldPosition(new T.Vector3()),q=frame.getWorldQuaternion(new T.Quaternion()),normal=new T.Vector3(0,0,1).applyQuaternion(q),front=camera.position.clone().sub(origin).dot(normal)>.15;
  surface.visible=front&&!watch;depth.visible=front&&!watch;
  surface.position.copy(origin).addScaledVector(normal,.03*frame.scale.x);surface.quaternion.copy(q);surface.scale.setScalar(W/1024*frame.scale.x);
  const v=origin.clone().project(camera);
  last={anchor:origin.toArray(),projectedCenter:[(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2],worldSize:[W*frame.scale.x,fullH*frame.scale.y],front,watch,scale:frame.scale.x};
 }
 function setScale(v){scale=T.MathUtils.clamp(v,.65,1.20)}
 function reset(){desired.set(0,1.1,2.85);scale=1}
 let acousticTarget=0,bassTarget=0,acoustic=0,bass=0;
 function setAcoustic(level,low){acousticTarget=T.MathUtils.clamp(level,0,1);bassTarget=T.MathUtils.clamp(low,0,1)}
 function pose(time,form,remember,dt=1/60){
  ambient+=dt;
  const f=1-Math.exp(-dt*4.5);formNow+=(T.MathUtils.clamp(form,.14,1)-formNow)*f;
  frame.position.lerp(desired,1-Math.exp(-dt*14));frame.scale.lerp(new T.Vector3(scale,scale,scale),1-Math.exp(-dt*12));
  poseShip(time);
  acoustic+=(acousticTarget-acoustic)*(1-Math.exp(-dt*10));bass+=(bassTarget-bass)*(1-Math.exp(-dt*8));
  glow.scale.setScalar(1+(remember?.8:0)+Math.sin(ambient*3)*.10+bass*.9);glow.material.opacity=Math.min(.6,(remember?.25:.12)+acoustic*.28);
  ember.scale.setScalar((remember?1.6:1)+bass*.35);
 }
 // Watch mode deliberately preserves native player visibility via a camera-facing
 // CSS3D pose, not by replacing the video or placing controls over it.
 function afterRender(){
  if(!surface||!camera)return;if(!watch){syncSurface();cssRenderer.render(cssScene,camera);return}
  camera.updateMatrixWorld();surface.visible=true;depth.visible=false;
  const p=new T.Vector3(0,0,-Math.max(13,17/camera.aspect)).applyMatrix4(camera.matrixWorld);
  surface.position.copy(p);surface.quaternion.copy(camera.quaternion);surface.scale.setScalar(W/1024);
  cssRenderer.domElement.style.zIndex='3';cssRenderer.render(cssScene,camera);
 }
 function watchMode(v){if(!surface)return;watch=!!v;if(!watch){surface.quaternion.identity();cssRenderer.domElement.style.zIndex='1'} }
 return {group:g,attach,setScale,reset,pose,setAcoustic,beforeRender:syncSurface,afterRender,watchMode,inspect:()=>({vessel:{name:'Claudia E2',shell:false},stations:construction.ship.registry.size,ship:{stage,installed,inbound,modules:[...construction.ship.registry.values()].map(m=>({id:m.id,parent:construction.ship.links.find(l=>l.b===m.id)?.a||null,kind:m.kind,p:m.root.position.toArray(),visible:m.root.visible,attached:m.id===construction.seed.id||construction.ship.links.some(l=>l.b===m.id)})),construction:construction.inspect(),earthRadius:earth.scale.x,sunRadius:sun.visible?sun.scale.x:0},materials:[stone.name,ice.name],screen:last,form:formNow,ambient,watch,compositor:'CSS3D + transparent depth window'})};
}
