import * as T from 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js';
import {CSS3DRenderer,CSS3DObject} from 'https://esm.sh/three@0.180.0/examples/jsm/renderers/CSS3DRenderer.js?bundle';
import {createHermeticon} from '../../arcana/hermeticon.js';
import {createStrandStone} from '../strand/strand-stone.js';
import {createStrandIce} from '../strand/strand-ice.js';
import {createOrbitalCarrier} from './orbital-parts.js';
// Palehorse compositor: CSS3D cinema behind alpha WebGL, transparent depth-writing
// window erases background only. Opaque foreground geometry wins the depth test.
export function createClaudia(){
 const vessel=createHermeticon();vessel.group.add(vessel.content);
 const g=vessel.content,hull=new T.Group();g.add(hull);
 const gold=new T.MeshStandardMaterial({color:0xb99354,metalness:.78,roughness:.29});
 const dark=new T.MeshStandardMaterial({color:0x1b2935,metalness:.6,roughness:.39});
 const light=new T.MeshBasicMaterial({color:0xffc16b});
 const stone=createStrandStone(T),ice=createStrandIce(T,{frost:.33,backlight:.66,bubbles:false});
 const make=(geo,mat,parent,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m};
 const rod=(p,a,b,r=.055,mat=gold)=>{const v=new T.Vector3(...a),w=new T.Vector3(...b),d=w.clone().sub(v),m=make(new T.CylinderGeometry(r,r,d.length(),8),mat,p);m.position.copy(v).add(w).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return m};
 const smooth=x=>{x=T.MathUtils.clamp(x,0,1);return x*x*(3-2*x)};
 // Physical orrery: stone pedestal, concentric bearings, inclined orbit carriers,
 // inherited station components and independently rotating moons.
 const base=make(new T.CylinderGeometry(4.5,5.0,.52,64),stone,g,0,-7.4,0);
 make(new T.CylinderGeometry(3.55,3.55,.22,64),dark,g,0,-7.05,0);
 for(let j=0;j<3;j++){let r=2.15+j*.62;const t=make(new T.TorusGeometry(r,.047,8,96),gold,g,0,-6.9+j*.06,0);t.rotation.x=Math.PI/2}
 make(new T.CylinderGeometry(.27,.40,2.3,24),gold,g,0,-5.8,0);
 const ember=make(new T.SphereGeometry(.32,24,16),light,g,0,-4.35,0);
 const glow=make(new T.SphereGeometry(.78,24,16),new T.MeshBasicMaterial({color:0xffa653,transparent:true,opacity:.15,depthWrite:false,blending:T.AdditiveBlending}),g,0,-4.35,0);
 const tracks=[],stations=[],bodies=[];
 for(let j=0;j<3;j++){
  const orbit=new T.Group();orbit.rotation.set([.13,.60,-.52][j],j*.61,[.06,-.30,.42][j]);hull.add(orbit);
  const r=5.6+j*1.4;
  const tor=make(new T.TorusGeometry(r,.047,8,120),gold,orbit);tor.rotation.x=Math.PI/2;
  const trim=make(new T.TorusGeometry(r,.018,6,120),dark,orbit,0,.12,0);trim.rotation.x=Math.PI/2;
  const pivot=new T.Group();orbit.add(pivot);
  // Borrowed orrery hierarchy: a primary carrier and a distinct local orbital axis.
  const arm=new T.Group();pivot.add(arm);
  rod(arm,[0,-.22,0],[r,-.22,0],.032,dark);
  const bearing=make(new T.CylinderGeometry(.23,.23,.26,16),gold,arm,r,0,0);
  const local=new T.Group();local.position.set(r,0,0);arm.add(local);
  const station=createOrbitalCarrier('claudia.orbit.'+j);station.scale.setScalar(.39);station.rotation.y=Math.PI/2;local.add(station);
  stations.push(station);
  const moonOrbit=new T.Group();local.add(moonOrbit);
  const mr=.85+j*.10,moon=make(new T.IcosahedronGeometry(.32+j*.075,2),j===1?ice:stone,moonOrbit,mr,.18,0);bodies.push(moon);
  const rt=make(new T.TorusGeometry(mr,.014,6,48),gold,local,0,.18,0);rt.rotation.x=Math.PI/2;
  tracks.push({orbit,pivot,arm,local,moonOrbit,r,rate:[.19,-.14,.105][j],phase:j*2.094});
 }
 // A single, real rectangular cinema in world space. Frame and depth window
 // share transforms, including drag and size. Native controls remain inside iframe.
 const frame=new T.Group();frame.position.set(0,.75,-.65);g.add(frame);
 const W=12.2,H=W*9/16,GRIP=W*28/1024,fullH=H+GRIP;
 for(const x of [-W/2-.08,W/2+.08])make(new T.BoxGeometry(.15,fullH+.22,.28),gold,frame,x,0,0);
 for(const y of [-fullH/2-.08,fullH/2+.08])make(new T.BoxGeometry(W+.31,.15,.28),gold,frame,0,y,0);
 make(new T.BoxGeometry(W+.16,fullH+.16,.12),dark,frame,0,0,-.15);
 const depth=make(new T.PlaneGeometry(W,fullH),new T.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0,blending:T.NoBlending,depthWrite:true,depthTest:true,side:T.FrontSide,toneMapped:false}),frame,0,0,.03);
 // Cinema mode temporarily clears foreground artwork without changing the player.
 let watch=false,screen=null,camera=null,cssScene=null,cssRenderer=null,surface=null,drag=null,last=null,scale=1,formNow=.16,ambient=0,watchSaved=null;
 const desired=new T.Vector3(0,.75,-.65),ray=new T.Raycaster(),ndc=new T.Vector2(),plane=new T.Plane(new T.Vector3(0,0,1),.65),hit=new T.Vector3();
 function onPlane(e,out){ndc.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(ndc,camera);return ray.ray.intersectPlane(plane,out)}
 function attach(el,view,handle){
  screen=el;camera=view.camera;cssScene=new T.Scene();cssRenderer=new CSS3DRenderer();
  cssRenderer.setSize(innerWidth,innerHeight);cssRenderer.domElement.style.cssText='position:fixed;inset:0;z-index:1;pointer-events:none';
  document.querySelector('#stage').append(cssRenderer.domElement);
  screen.style.cssText='position:absolute;width:1024px;height:604px;overflow:hidden;background:#070b12;pointer-events:auto;backface-visibility:hidden';
  surface=new CSS3DObject(screen);cssScene.add(surface);
  surface.scale.setScalar(W/1024);
  handle.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();if(!onPlane(e,hit))return;drag={id:e.pointerId,x:hit.x-desired.x,y:hit.y-desired.y};handle.setPointerCapture(e.pointerId)});
  handle.addEventListener('pointermove',e=>{e.stopPropagation();if(!drag||drag.id!==e.pointerId||!onPlane(e,hit))return;desired.set(T.MathUtils.clamp(hit.x-drag.x,-2,2),T.MathUtils.clamp(hit.y-drag.y,-1.2,2.3),-.65)});
  const end=e=>{e.stopPropagation();if(drag?.id===e.pointerId)drag=null};handle.addEventListener('pointerup',end);handle.addEventListener('pointercancel',end);
  // Keep native iframe pointer events out of camera gestures. The grip alone moves the screen.
  screen.addEventListener('pointerdown',e=>e.stopPropagation());screen.addEventListener('wheel',e=>e.stopPropagation());
  addEventListener('resize',()=>cssRenderer.setSize(innerWidth,innerHeight));
  project();
 }
 function project(){
  if(!screen||!camera)return;
  camera.updateMatrixWorld();frame.updateWorldMatrix(true,false);
  const front=camera.position.z>frame.position.z+.15;
  surface.visible=front&&!watch;depth.visible=front&&!watch;
  surface.position.copy(frame.position);surface.position.z+=.03;surface.scale.setScalar(W/1024*frame.scale.x);
  cssRenderer.render(cssScene,camera);
  const v=frame.position.clone().project(camera);
  last={anchor:frame.position.toArray(),projectedCenter:[(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2],worldSize:[W*frame.scale.x,fullH*frame.scale.y],front,watch,scale:frame.scale.x};
 }
 function setWatch(v){
  // Non-occluded watching uses the same iframe in a fixed, full-view CSS3D presentation.
  // No source change or iframe remount; camera orbit presentation is restored on exit.
  watch=!!v;if(watch){screen.style.position='fixed';screen.style.width='1024px';}
 }
 function setScale(v){scale=T.MathUtils.clamp(v,.65,1.20)}
 function reset(){desired.set(0,.75,-.65);scale=1}
 function pose(time,form,remember,dt=1/60){
  ambient+=dt;
  const f=1-Math.exp(-dt*4.5);formNow+=(T.MathUtils.clamp(form,.14,1)-formNow)*f;
  frame.position.lerp(desired,1-Math.exp(-dt*14));frame.scale.lerp(new T.Vector3(scale,scale,scale),1-Math.exp(-dt*12));
  hull.rotation.y=Math.sin(ambient*.045)*.10;
  for(let i=0;i<tracks.length;i++){
   const t=tracks[i],q=smooth((formNow-i*.12)/.7),phase=ambient*t.rate+t.phase;
   // Cosine variation in angular velocity, always continuous at every frame.
   t.pivot.rotation.y=phase+.36*Math.sin(phase*.8);t.moonOrbit.rotation.y=-phase*1.7;
   t.orbit.scale.setScalar(.78+.22*q);stations[i].scale.setScalar(.25+.18*q);
   bodies[i].rotation.y=ambient*(.23+i*.07);
   t.arm.rotation.z=.045*Math.sin(phase);
  }
  glow.scale.setScalar(1+(remember?.8:0)+Math.sin(ambient*3)*.10);glow.material.opacity=remember?.25:.12;
  ember.scale.setScalar(remember?1.6:1);
 }
 // Watch mode deliberately preserves native player visibility via a camera-facing
 // CSS3D pose, not by replacing the video or placing controls over it.
 function afterRender(){
  if(!watch){project();return}
  camera.updateMatrixWorld();surface.visible=true;depth.visible=false;
  const p=new T.Vector3(0,0,-Math.max(13,15/camera.aspect)).applyMatrix4(camera.matrixWorld);
  surface.position.copy(p);surface.quaternion.copy(camera.quaternion);surface.scale.setScalar(W/1024);
  cssRenderer.domElement.style.zIndex='3';cssRenderer.render(cssScene,camera);
 }
 function watchMode(v){watch=!!v;if(!watch){surface.quaternion.identity();cssRenderer.domElement.style.zIndex='1'} }
 return {group:vessel.group,attach,setScale,reset,pose,afterRender,watchMode,inspect:()=>({vessel:vessel.inspect(),stations:stations.length,materials:[stone.name,ice.name],screen:last,form:formNow,ambient,watch,compositor:'CSS3D + transparent depth window'})};
}
