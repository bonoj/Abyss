import * as T from 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js';
import {createHermeticon} from '../../arcana/hermeticon.js';
// Billboard projection keeps the official iframe upright, readable and unobstructed.
export function createClaudia(){
 const vessel=createHermeticon();vessel.group.add(vessel.content);
 const g=vessel.content, hull=new T.Group();g.add(hull);
 const gold=new T.MeshStandardMaterial({color:0xc9914f,metalness:.78,roughness:.32});
 const dark=new T.MeshStandardMaterial({color:0x17263b,metalness:.62,roughness:.38});
 const blue=new T.MeshBasicMaterial({color:0x72caff});
 const light=new T.MeshBasicMaterial({color:0xffc16b});
 const make=(geo,mat,parent,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m};
 const rings=[],collectors=[];
 for(let j=0;j<3;j++){
  const a=new T.Group();a.rotation.set(j*.61,.24+j*.6,j*.31);hull.add(a);rings.push(a);
  const ring=make(new T.TorusGeometry(6.7+j*.8,.065,8,96),gold,a);ring.rotation.x=Math.PI/2;
  for(let i=0;i<24;i++){
   const t=i*Math.PI*2/24,r=6.7+j*.8;
   const pod=new T.Group();pod.position.set(r*Math.cos(t),0,r*Math.sin(t));pod.rotation.y=-t; a.add(pod);
   make(new T.BoxGeometry(.55,.12,.82),dark,pod);make(new T.BoxGeometry(.43,.05,.69),blue,pod,0,.09,0);
   make(new T.SphereGeometry(.085,8,6),light,pod,0,-.10,.38);collectors.push(pod);
  }
 }
 // The ember survives every epoch. Engines are ornament, not a propulsion model.
 const ember=make(new T.SphereGeometry(.22,20,12),light,g,0,-2.6,1);
 const glow=make(new T.SphereGeometry(.65,24,16),new T.MeshBasicMaterial({color:0xffa653,transparent:true,opacity:.13,depthWrite:false,blending:T.AdditiveBlending}),g,0,-2.6,1);
 for(const x of [-1,1]){
  const nacelle=make(new T.CapsuleGeometry(.32,1.7,5,12),gold,hull,x*3.4,-3.2,0);nacelle.rotation.z=x*.3;
  make(new T.SphereGeometry(.22,16,12),blue,hull,x*3.4,-4.1,0);
 }
 const anchor=new T.Object3D();anchor.position.set(0,.35,0);g.add(anchor);
 const offset=new T.Vector2(),p=new T.Vector3(),center=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3(),a=new T.Vector3();let screen=null,camera=null,renderer=null,scale=1,frame=null,drag=null,last=null;
 function attach(el,view,handle){
  screen=el;camera=view.camera;renderer=view.renderer;
  handle.addEventListener('pointerdown',e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY,ox:offset.x,oy:offset.y};handle.setPointerCapture(e.pointerId);e.preventDefault()});
  handle.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;offset.set(T.MathUtils.clamp(drag.ox+(e.clientX-drag.x)/innerWidth,-.32,.32),T.MathUtils.clamp(drag.oy+(e.clientY-drag.y)/innerHeight,-.30,.30));});
  const end=e=>{if(drag?.id===e.pointerId)drag=null};handle.addEventListener('pointerup',end);handle.addEventListener('pointercancel',end);
  const tick=()=>{project();frame=requestAnimationFrame(tick)};tick();
 }
 function project(){
  if(!screen||!camera)return;
  const w=innerWidth,h=innerHeight;
  camera.updateMatrixWorld();anchor.getWorldPosition(center);
  // Offset in camera plane: a draggable spatial anchor, not a detached popup.
  const depth=Math.max(2,camera.position.distanceTo(center)),height=2*depth*Math.tan(T.MathUtils.degToRad(camera.fov/2));
  right.setFromMatrixColumn(camera.matrixWorld,0);up.setFromMatrixColumn(camera.matrixWorld,1);
  a.copy(center).addScaledVector(right,offset.x*height*camera.aspect).addScaledVector(up,-offset.y*height);
  p.copy(a).project(camera);const cx=(p.x+1)*w/2,cy=(1-p.y)*h/2;
  // Never reduce the video below the minimum supported player dimensions.
  const maxW=Math.min(w-20,780),fit=Math.min(maxW,Math.max(240,h*.94)),width=Math.min(maxW,Math.max(Math.min(maxW,356),fit*scale*Math.max(.65,Math.min(1.4,30/depth))));
  const vh=Math.max(200,width*9/16),total=vh+32;
  const x=T.MathUtils.clamp(cx-width/2,10,Math.max(10,w-width-10)),y=T.MathUtils.clamp(cy-total/2,40,Math.max(40,h-total-68));
  screen.style.width=width+'px';screen.style.left=x+'px';screen.style.top=y+'px';screen.style.setProperty('--film-height',vh+'px');
  last={anchor:a.toArray(),pixel:[x,y],size:[width,vh],cameraDistance:depth,scale};
 }
 function setScale(v){scale=T.MathUtils.clamp(v,.65,1.5)}
 function reset(){offset.set(0,0);scale=1}
 function pose(time,form,remember){
  hull.rotation.y=time*.055;hull.rotation.z=Math.sin(time*.04)*.12;
  rings.forEach((r,i)=>{r.visible=form>.10+i*.19;r.rotation.y=i*.8+time*(.03+i*.015);r.scale.setScalar(.72+form*.28)});
  collectors.forEach((p,i)=>p.visible=i<Math.round(form*collectors.length));
  glow.scale.setScalar((remember?1.8:1)+Math.sin(time*3)*.15);
  glow.material.opacity=remember?.27:.12;ember.scale.setScalar(remember?1.8:1);
 }
 return {group:vessel.group,attach,setScale,reset,pose,inspect:()=>({vessel:vessel.inspect(),collectors:collectors.filter(p=>p.visible).length,screen:last,offset:offset.toArray()})};
}
