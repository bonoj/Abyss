// Extracted OrbitalConstruction Expedition E2, source index.html blob fa8288ab3c680f90053723ca0217d6a67c7aacac.
// Geometry, shader, batching, ports and alignment bodies retained; host ownership removed.
function mulberry32(seed){return function(){let t=seed+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
function hashSeed(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}

export function createExpedition(THREE,{parent=null,detailOn=true,textureOn=true,dirty=()=>{}}={}){
const V=a=>new THREE.Vector3(...a),Q=()=>new THREE.Quaternion(),Z=new THREE.Vector3(0,0,1),Y=new THREE.Vector3(0,1,0),TAU=Math.PI*2;
const registry=new Map(),modules=new Map(),links=[],catalog={},root=new THREE.Group();root.name='expedition-architecture';if(parent)parent.add(root);
function sem(id,type,parent){const g=new THREE.Group();g.name=id;g.userData={id,type,parent:parent?.name||null,attachmentNodes:[]};if(parent)parent.add(g);return g}

function moduleRoot(id,type,parent){
  const root=sem(id,type,parent);
  root.userData.selectableModule=id;
  const pressure=sem(id+'.pressure','pressure-volume',root);
  const structure=sem(id+'.structure','structure',root);
  const detail=sem(id+'.detail','detail',root);
  const attachments=sem(id+'.attachments','attachment-nodes',root);
  root.userData.layers={pressure,structure,detail,attachments};
  modules.set(id,root);
  return root;
}

const stats={rejectedDetails:0,buildMS:0};
const geo={box:new THREE.BoxGeometry(1,1,1),cyl:new THREE.CylinderGeometry(1,1,1,12),oct:new THREE.CylinderGeometry(1,1,1,8),sphere:new THREE.SphereGeometry(1,16,10),ring:new THREE.TorusGeometry(1,.075,6,24)};
const bevelProfile=new THREE.Shape();bevelProfile.moveTo(-.42,-.42);bevelProfile.lineTo(.42,-.42);bevelProfile.lineTo(.42,.42);bevelProfile.lineTo(-.42,.42);bevelProfile.closePath();geo.box.dispose();geo.box=new THREE.ExtrudeGeometry(bevelProfile,{depth:.84,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.08,bevelThickness:.08});geo.box.translate(0,0,-.42);
const base={hull:[0xd1d7d9,.67,.22],frame:[0x657078,.6,.55],dark:[0x26333e,.71,.4],orange:[0xca772b,.56,.4],deck:[0x838c92,.8,.25],glass:[0x244b5e,.18,.5],warm:[0xd6aa64,.6,.1],green:[0x4b7155,.9,0],white:[0xdde3df,.65,.2]};
const styles={hull:0,frame:1,dark:1,orange:1,deck:2,glass:3,warm:3,green:3,white:0};
function material(kind,m){const [color,roughness,metalness]=base[kind],a=new THREE.MeshStandardMaterial({color,roughness,metalness,vertexColors:true});if(kind==='warm'){a.emissive.set(0xffa54e);a.emissiveIntensity=.72}if(kind==='glass'){a.transparent=true;a.opacity=.38;a.depthWrite=false;a.side=THREE.DoubleSide}const u={value:textureOn?1:0};m.surfaces.push(u);
 a.onBeforeCompile=s=>{s.uniforms.factorySurface=u;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 factoryP; varying vec3 factoryN;').replace('#include <begin_vertex>','#include <begin_vertex>\nfactoryP=position; factoryN=normal;');s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 factoryP; varying vec3 factoryN; uniform float factorySurface;
float fhash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
`).replace('#include <color_fragment>',`#include <color_fragment>
vec3 an=abs(normalize(factoryN));vec2 fp=an.y>an.x&&an.y>an.z?factoryP.xz:(an.x>an.z?factoryP.zy:factoryP.xy);
float factoryMask=0.;
${styles[kind]<3?`
vec2 pitch=vec2(${styles[kind]===2?'1.1,1.6':styles[kind]===1?'.7,1.8':'1.3,.85'});vec2 uv=fp/pitch;vec2 cell=floor(uv);vec2 f=fract(uv);vec2 d=min(f,1.-f);vec2 aa=max(fwidth(uv),vec2(.0005));
float seam=1.-smoothstep(.009,.009+max(aa.x,aa.y)*1.5,min(d.x,d.y));
vec2 bolt=abs(d-vec2(.045));float fastener=1.-smoothstep(.012,.012+max(aa.x,aa.y),length(bolt));
float plateTone=(fhash(cell)-.5)*.11;float scuff=pow(max(0.,sin(fp.x*70.+fhash(cell)*30.)),24.)*.025;
factoryMask=clamp(seam*.33+fastener*.45,0.,.55);
diffuseColor.rgb*=1.+factorySurface*(plateTone-factoryMask-scuff);
`:''}
`);};a.customProgramCacheKey=()=>String(styles[kind]);return a;}
function def(id,label,family,spec){catalog[id]={id,label,family,...spec};}
const pp=(name,p,n,kind='pressure',size=kind==='frame'?.42:.48)=>({name,p:V(p),n:V(n),kind,size,occupied:null});
function axialPorts(length,r=.48){return[pp('aft',[0,0,-length/2-.32],[0,0,-1],'pressure',r),pp('fore',[0,0,length/2+.32],[0,0,1],'pressure',r)]}
function mounting(z=0,y=-1){return pp('mount',[0,y,z],[0,-1,0],'frame',.42)}
function framePorts(w,h,d){return[pp('aft',[0,0,-d/2-.18],[0,0,-1],'frame',.42),pp('fore',[0,0,d/2+.18],[0,0,1],'frame',.42),pp('left',[-w/2-.18,0,0],[-1,0,0],'frame',.42),pp('right',[w/2+.18,0,0],[1,0,0],'frame',.42),pp('top',[0,h/2+.18,0],[0,1,0],'frame',.42),pp('bottom',[0,-h/2-.18,0],[0,-1,0],'frame',.42)]}
for(const [id,label,angles,vertical] of [
 ['elbow','Elbow chamber',[0,90],false],['tee','T chamber',[0,90,180],false],['wye','Y chamber',[0,120,240],false],['cross','Orthogonal cross',[0,90,180,270],false],['six-axis','Cross + vertical',[0,90,180,270],true],['radial-six','Radial six',[0,60,120,180,240,300],false],['octagon','Octagonal hub + poles',[0,45,90,135,180,225,270,315],true]
])def(id,label,'junction',{angles,vertical,r:id==='octagon'?2.05:id==='radial-six'?1.65:1.12,h:id==='octagon'?1.65:1.2});
def('arm','Pressure arm','pressure',{r:.62,l:3.4});def('long-arm','Long pressure arm','pressure',{r:.62,l:6});def('adapter','Scale adapter','adapter',{l:1.35});
for(const [id,label,r,l,shape] of [['short-drum','Short habitat drum',1.35,2,'drum'],['long-drum','Long habitat drum',1.3,4.4,'drum'],['pod','Compact pressure pod',.85,1.65,'pod'],['workshop','Industrial workshop',1.55,3.6,'box'],['observation','Observation habitat',1.45,2.8,'window'],['greenhouse','Greenhouse',1.4,3.8,'garden'],['communal','Communal volume',2.2,4,'box'],['utility','Utility pressure volume',1.25,3,'utility']])def(id,label,'habitat',{r,l,shape});
for(const [id,label,w,d,role] of [['yard','Construction yard',6.4,7,'yard'],['cargo-dock','Cargo dock',4.4,5,'cargo'],['service-dock','Service dock',4.4,4.8,'service'],['receiving','Receiving platform',4,4,'receiving'],['crane-platform','Crane platform',4.5,4.5,'crane'],['equipment','Equipment platform',3.5,3.5,'equipment'],['airlock-platform','Airlock platform',3.3,3.7,'airlock']])def(id,label,'platform',{w,d,h:.75,role});
def('truss','Open truss bay','structure',{w:1.4,h:1.4,d:5});def('pylon','Structural pylon','structure',{w:1.3,h:1.3,d:7});def('beam','Load beam','structure',{w:.8,h:.8,d:4});def('service-frame','Service frame','structure',{w:2.6,h:2.6,d:3});def('gantry','Handling gantry','machine',{role:'gantry'});def('crane','Articulated crane','machine',{role:'crane'});def('mast','Instrument mast','machine',{role:'mast'});
for(const [id,label,role] of [['cap','Sealed bulkhead','plain'],['window-cap','Observation endcap','window'],['airlock-cap','Airlock termination','airlock'],['dock-cap','Docking termination','dock'],['service-cap','Service termination','service']])def(id,label,'termination',{role});
function portsFor(s){
 if(s.family==='junction'){const out=s.angles.map((a,i)=>{a*=Math.PI/180;const n=[Math.sin(a),0,Math.cos(a)];return pp('radial-'+i,n.map(v=>v*(s.r+.32)),n)});if(s.vertical)out.push(pp('top',[0,s.h/2+.32,0],[0,1,0]),pp('bottom',[0,-s.h/2-.32,0],[0,-1,0]));out.push(pp('frame',[0,-s.h/2-.3,.7],[0,-1,0],'frame'));return out;}
 if(s.family==='pressure'||s.family==='habitat'){const ports=axialPorts(s.l);if(s.id==='communal')ports[0].size=.8;return[...ports,mounting(0,-(['box','window','garden'].includes(s.shape)?s.r*.775:s.r)-.32)];}
 if(s.family==='adapter')return[pp('aft',[0,0,-s.l/2-.32],[0,0,-1]),pp('fore',[0,0,s.l/2+.32],[0,0,1],'pressure',.8)];
 if(s.family==='termination')return[pp('inward',[0,0,-.32],[0,0,-1])];
 if(s.family==='machine')return[pp('foot',[0,-.18,0],[0,-1,0],'frame')];
 return framePorts(s.w,s.h,s.d);
}
function frameQ(p){const up=Math.abs(p.n.y)>.9?new THREE.Vector3(0,0,-1):Y.clone(),x=new THREE.Vector3().crossVectors(up,p.n).normalize(),y=new THREE.Vector3().crossVectors(p.n,x);return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,p.n))}
function safeDetail(m,p,size,q){
 const axis=size.indexOf(Math.max(...size)),cross=Math.hypot(...size.filter((_,i)=>i!==axis))*.5,steps=Math.max(1,Math.ceil(size[axis]/.1));
 for(let i=0;i<=steps;i++){const v=new THREE.Vector3();v.setComponent(axis,size[axis]*(i/steps-.5));v.applyQuaternion(q).add(p);
 for(const port of m.ports){const delta=v.clone().sub(port.p),ax=delta.dot(port.n),rad=delta.clone().addScaledVector(port.n,-ax).length();if(ax>-.7-cross&&ax<.32+cross&&rad<port.size+.12+cross)return false;}}
 return true;
}
function part(m,layer,shape,mat,pos,size,quat=null,tint=1){const p=V(pos),bound=shape==='cyl'?[size[0]*2,size[1],size[2]*2]:shape==='ring'?[size[0]*2.15,size[1]*2.15,size[2]*.15]:shape==='sphere'?size.map(v=>v*2):size;if(layer==='detail'&&!safeDetail(m,p,bound,quat||Q())){stats.rejectedDetails++;return}const key=layer+'|'+mat;if(!m.batches.has(key))m.batches.set(key,[]);m.batches.get(key).push({shape,p,size,quat:quat||Q(),tint});}
const bpart=(m,layer,mat,p,s,q=null,t=1)=>part(m,layer,'box',mat,p,s,q,t);
function rod(m,layer,mat,a,b,r=.04){const av=V(a),bv=V(b),delta=bv.sub(av),l=delta.length();if(l<.0001)return;part(m,layer,'cyl',mat,av.addScaledVector(delta,.5).toArray(),[r,l,r],Q().setFromUnitVectors(Y,delta.normalize()));}
function ringPart(m,layer,mat,p,n,r){part(m,layer,'ring',mat,p,[r,r,r],Q().setFromUnitVectors(Z,V(n)));}
function cyl(m,layer,mat,p,r,l,axis=[0,0,1]){part(m,layer,'cyl',mat,p,[r,l,r],Q().setFromUnitVectors(Y,V(axis)));}
function truss(m,w,h,d,center=[0,0,0],layer='form'){
 const C=V(center),p=(x,y,z)=>[x+C.x,y+C.y,z+C.z];for(const x of [-w/2,w/2])for(const y of [-h/2,h/2])rod(m,layer,'frame',p(x,y,-d/2),p(x,y,d/2),.065);
 const n=Math.max(1,Math.ceil(d/.9));for(let i=0;i<=n;i++){const z=-d/2+i*d/n;for(const x of [-w/2,w/2])rod(m,layer,'orange',p(x,-h/2,z),p(x,h/2,z),.035);for(const y of [-h/2,h/2])rod(m,layer,'frame',p(-w/2,y,z),p(w/2,y,z),.04);if(i<n){const zz=z+d/n;for(const x of [-w/2,w/2])rod(m,layer,'frame',p(x,-h/2,z),p(x,h/2,zz),.032);for(const y of [-h/2,h/2])rod(m,layer,'frame',p(-w/2,y,z),p(w/2,y,zz),.03);}}
}
function bundle(m,a,b){for(let k=0;k<3;k++){const aa=[...a],bb=[...b];aa[0]+=k*.075;bb[0]+=k*.075;rod(m,'detail',k===0?'orange':'frame',aa,bb,.025)}}
function cabinet(m,p,s=[.55,.5,.35]){bpart(m,'detail','frame',p,s);bpart(m,'detail','hull',[p[0],p[1],p[2]+s[2]/2+.012],[s[0]*.87,s[1]*.84,.035]);for(let i=0;i<4;i++)bpart(m,'detail','dark',[p[0],p[1]-.14+i*.085,p[2]+s[2]/2+.035],[s[0]*.62,.025,.035]);}
function cargo(m,p,w=.8){bpart(m,'form','hull',[p[0],p[1]+w*.42,p[2]],[w,w*.8,w*.85]);for(const x of [-1,1])for(const z of [-1,1])bpart(m,'form','frame',[p[0]+x*w*.44,p[1]+w*.42,p[2]+z*w*.37],[.065,w*.86,.065]);for(const y of [.07,w*.74])bpart(m,'detail','orange',[p[0],p[1]+y,p[2]],[w*1.03,.04,w*.9]);}
function lamp(m,x,y,z){rod(m,'detail','frame',[x,y,z],[x,y+.65,z],.027);bpart(m,'detail','dark',[x,y+.66,z],[.3,.14,.12]);bpart(m,'detail','warm',[x,y+.65,z+.07],[.22,.075,.03]);}
function hullDetail(m,r,l){const random=mulberry32(hashSeed(m.id)),bands=Math.max(2,Math.floor(l/.7));for(let iz=0;iz<bands;iz++){const z=-l*.42+(iz+.5)*l*.84/bands;for(let k=0;k<10;k++){const a=k*TAU/10,n=[Math.sin(a),Math.cos(a),0],p=[n[0]*(r+.025),n[1]*(r+.025),z],q=Q().setFromUnitVectors(Z,V(n));if(k%3===0){bpart(m,'detail','frame',p,[.27,.42,.06],q,.85+random()*.25);for(let j=0;j<3;j++)bpart(m,'detail','dark',[p[0]+n[0]*.04,p[1]+n[1]*.04,z+(j-1)*.095],[.18,.035,.035],q);}else if((k+iz)%4===0)bpart(m,'detail','hull',p,[.38,.5,.04],q,.8+random()*.22);}}
 for(const a of [Math.PI*.2,Math.PI*1.2]){const x=Math.sin(a)*(r+.12),y=Math.cos(a)*(r+.12);bundle(m,[x,y,-l*.39],[x,y,l*.39]);for(let k=0;k<bands;k++)bpart(m,'detail','frame',[x+.075,y,-l*.39+k*l*.78/(bands-1)],[.28,.07,.1]);}
}
function flatDetail(m,w,h,l,glazed){
 const rand=mulberry32(hashSeed(m.id));for(const side of [-1,1]){
 bundle(m,[side*w*.27,h/2+.09,-l*.39],[side*w*.27,h/2+.09,l*.39]);
 for(let j=0;j<Math.max(2,Math.floor(l/.65));j++){const z=-l*.34+j*.65;cabinet(m,[side*w*.27,h/2+.17,z],[.38,.22,.4]);if(!glazed){const q=Q().setFromUnitVectors(Z,new THREE.Vector3(side,0,0));for(const y of [-h*.25,h*.24]){bpart(m,'detail','frame',[side*(w/2+.045),y,z],[.37,.28,.075],q,.8+rand()*.2);for(let k=0;k<3;k++)bpart(m,'detail','dark',[side*(w/2+.09),y+(k-1)*.065,z],[.025,.025,.27]);}}}
 }
}
function glazedBay(m,w,h,l,kind){
 const roomLamp=new THREE.PointLight(0xffcb89,3.2,Math.max(w,l)*1.4,2);roomLamp.position.set(0,h*.15,0);roomLamp.userData={owner:m.id,role:'interior practical'};m.root.add(roomLamp);
 // A real open-sided shell, opaque floor/roof/rear and transparent glazing; shallow interior survives orbit.
 bpart(m,'form','hull',[0,-h/2,0],[w,.18,l]);bpart(m,'form','hull',[0,h/2,0],[w,.18,l]);for(const z of [-l/2,l/2])bpart(m,'form','hull',[0,0,z],[w,h,.16]);
 for(const side of [-1,1]){bpart(m,'form','glass',[side*w/2,0,0],[.025,h*.84,l*.91]);for(let j=0;j<=4;j++)rod(m,'form','frame',[side*(w/2+.025),-h/2,-l/2+j*l/4],[side*(w/2+.025),h/2,-l/2+j*l/4],.055);for(const y of [-h/2,h/2])rod(m,'form','frame',[side*w/2,y,-l/2],[side*w/2,y,l/2],.07);}
 bpart(m,'form','deck',[0,-h/2+.13,0],[w*.9,.06,l*.92]);
 for(let j=0;j<3;j++){const z=(j-1)*l*.26;if(kind==='garden'){bpart(m,'form','dark',[0,-h/2+.3,z],[w*.68,.2,.55]);for(let k=0;k<5;k++)part(m,'form','sphere','green',[(k-2)*w*.12,-h/2+.52,z],[.18,.3,.18]);}else{bpart(m,'form','frame',[w*.13,-h/2+.48,z],[w*.36,.09,.48]);rod(m,'form','frame',[w*.13,-h/2+.14,z],[w*.13,-h/2+.48,z],.045);bpart(m,'form','orange',[-w*.24,-h/2+.28,z],[.42,.28,.4]);}}
 for(const z of [-l*.3,l*.3])bpart(m,'form','warm',[0,h/2-.13,z],[w*.35,.045,.1]);
}
function pressureBody(m,s){const r=s.r,l=s.l;
 if(s.family==='habitat'&&['box','window','garden'].includes(s.shape)){
 if(s.shape==='box'){bpart(m,'form','hull',[0,0,0],[r*1.8,r*1.55,l]);for(const x of [-r*.94,r*.94])for(const y of [-r*.8,r*.8])rod(m,'form','frame',[x,y,-l/2],[x,y,l/2],.08);for(let z=-l*.35;z<l*.4;z+=.8){for(const side of [-1,1]){bpart(m,'form','dark',[side*r*.907,.1,z],[.04,.48,.58]);bpart(m,'form','warm',[side*r*.931,.1,z],[.025,.29,.43]);}}for(const side of [-1,1])for(let z=-l*.3;z<l*.4;z+=.7)cabinet(m,[side*r*.72,-r*.3,z],[.4,.32,.2]);}
 else glazedBay(m,r*1.8,r*1.55,l,s.shape);
 }else{if(s.shape==='pod')part(m,'form','sphere','hull',[0,0,0],[r,r,l/2+.24]);else cyl(m,'form','hull',[0,0,0],r,l);for(const z of [-l/2,l/2]){if(s.shape!=='pod')part(m,'form','sphere','hull',[0,0,z],[r,r,.15]);ringPart(m,'form','frame',[0,0,z],[0,0,1],s.shape==='pod'?.6:r*1.01)}if(s.family==='habitat'&&s.shape!=='utility'){for(const a of [.3,1,2.1,3.7,4.7,5.5]){const n=[Math.sin(a),Math.cos(a),0],q=Q().setFromUnitVectors(Z,V(n));bpart(m,'form','dark',[n[0]*(r+.03),n[1]*(r+.03),0],[.5,.62,.06],q);bpart(m,'form','warm',[n[0]*(r+.065),n[1]*(r+.065),0],[.31,.39,.03],q);}}}
 const rect=['box','window','garden'].includes(s.shape);
 if(rect){const x=r*.9+.07,y=r*.775+.07;for(const z of [-l*.35,l*.35]){for(const side of [-1,1]){rod(m,'form','frame',[-x,side*y,z],[x,side*y,z],.055);rod(m,'form','frame',[side*x,-y,z],[side*x,y,z],.055);}}for(const sx of [-1,1])for(const sy of [-1,1])rod(m,'form','orange',[sx*x,sy*y,-l*.46],[sx*x,sy*y,l*.46],.035);flatDetail(m,r*1.8,r*1.55,l,s.shape!=='box');}
 else{for(const z of [-l*.35,l*.35])ringPart(m,'form','frame',[0,0,z],[0,0,1],r+.06);for(const a of [.8,2.34,3.94,5.5])rod(m,'form','orange',[Math.sin(a)*(r+.16),Math.cos(a)*(r+.16),-l*.42],[Math.sin(a)*(r+.16),Math.cos(a)*(r+.16),l*.42],.035);hullDetail(m,r,l);}
 if(s.family==='habitat'){
 // Ladder, service ledge and repeated mounting shoes are one organized access lane.
 const side=-(rect?r*.9:r)-.16;for(const z of [-l*.25,l*.25]){rod(m,'detail','frame',[side,-r*.7,z],[side,r*.7,z],.025);for(let i=0;i<7;i++)rod(m,'detail','frame',[side,-r*.65+i*r*.21,z-.14],[side,-r*.65+i*r*.21,z+.14],.02);}
 bpart(m,'detail','deck',[side,-r*.72,0],[.42,.055,l*.7]);for(let i=0;i<4;i++){const z=-l*.3+i*l*.2;rod(m,'detail','frame',[-r*.86,-r*.6,z],[side-.18,-r*.72,z],.035);}
 if(s.shape==='utility'||s.shape==='box')for(const side of [-1,1]){for(let i=0;i<9;i++)bpart(m,'detail','frame',[side*(r+.32),-r*.16,-l*.27+i*l*.067],[.42,.62,.055]);}
 }

 if(s.shape==='utility'){for(const side of [-1,1]){cyl(m,'form','frame',[side*(r+.18),0,0],.23,l*.66);for(const z of [-l*.22,l*.22])ringPart(m,'detail','orange',[side*(r+.18),0,z],[0,0,1],.25);}}
}
function junctionBody(m,s){const sides=s.id==='octagon'?8:12;part(m,'form',sides===8?'oct':'cyl','hull',[0,0,0],[s.r/Math.cos(Math.PI/sides),s.h,s.r/Math.cos(Math.PI/sides)],Q().setFromAxisAngle(Y,-Math.PI/sides));for(const y of [-s.h/2,s.h/2])ringPart(m,'form','frame',[0,y,0],[0,1,0],s.r+.04);
 for(let i=0;i<s.angles.length;i++){const a=(s.angles[i]+(360/s.angles.length)/2)*Math.PI/180,x=Math.sin(a)*s.r,z=Math.cos(a)*s.r;rod(m,'form','orange',[x,-s.h/2,z],[x,s.h/2,z],.05);const n=[Math.sin(a),0,Math.cos(a)],q=Q().setFromUnitVectors(Z,V(n));for(const y of [-.23,.23])bpart(m,'detail','frame',[x,y,z],[.24,.18,.1],q);}
 for(const x of [-s.r*.5,s.r*.5]){bundle(m,[x,s.h/2+.09,-s.r*.6],[x,s.h/2+.09,s.r*.6]);cabinet(m,[x,s.h/2+.18,0],[.45,.28,.4]);}
}
function rail(m,a,b){rod(m,'form','frame',a,b,.027);const A=V(a),D=V(b).sub(A),n=Math.ceil(D.length()/.8);for(let i=0;i<=n;i++){const p=A.clone().addScaledVector(D,i/n);rod(m,'form','frame',[p.x,p.y-.55,p.z],p.toArray(),.025)}}
function crane(m,offset=[0,0,0]){const p=(x,y,z)=>[x+offset[0],y+offset[1],z+offset[2]];cyl(m,'form','frame',p(0,.35,0),.48,.7,[0,1,0]);cyl(m,'form','orange',p(0,.75,0),.52,.18,[0,1,0]);bpart(m,'form','hull',p(-.1,1.13,.05),[.75,.65,.75]);bpart(m,'form','glass',p(-.1,1.2,.44),[.52,.34,.025]);
 const a=p(0,1.4,0),b=p(1.1,3.1,-1.9);for(const off of [-.13,.13])rod(m,'form','orange',[a[0]+off,a[1],a[2]],[b[0]+off,b[1],b[2]],.065);for(let i=0;i<9;i++){const t=i/9,u=(i+1)/9;rod(m,'form','orange',[a[0]+(b[0]-a[0])*t-.13,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],[a[0]+(b[0]-a[0])*u+.13,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u],.024);}rod(m,'form','dark',p(-.6,1.5,.7),b,.018);rod(m,'form','frame',b,[b[0],b[1]-1,b[2]],.022);ringPart(m,'form','orange',[b[0],b[1]-1.06,b[2]],[0,0,1],.12);bpart(m,'form','frame',p(-.6,1.2,.9),[.5,.5,.55]);}
function platformBody(m,s){const {w,h,d,role}=s;truss(m,w-.15,h,d-.15,[0,-h*.08,0]);bpart(m,'form','deck',[0,h/2,0],[w,.12,d]);
 // Port corridors interrupt edge rails and planned equipment zones rather than clipping afterward.
 for(const x of [-w/2,w/2])for(const sign of [-1,1])rail(m,[x,h/2+.66,sign*.8],[x,h/2+.66,sign*d/2]);for(const z of [-d/2,d/2])for(const sign of [-1,1])rail(m,[sign*.8,h/2+.66,z],[sign*w/2,h/2+.66,z]);
 for(const x of [-w*.22,w*.22]){rod(m,'form','frame',[x,h/2+.11,-d*.43],[x,h/2+.11,d*.43],.045);for(let j=0;j<5;j++)bpart(m,'detail','orange',[x,h/2+.15,-d*.36+j*d*.18],[.045,.01,.22]);}
 for(let i=0;i<Math.floor(d/.75);i++){const z=-d*.4+i*.75;for(const side of [-1,1]){cabinet(m,[side*(w/2-.18),-.08,z],[.28,.32,.45]);bpart(m,'detail','orange',[side*(w/2-.1),h/2+.075,z],[.09,.012,.35]);}}
 for(const x of [-w/2+.22,w/2-.22]){bundle(m,[x,-h/2+.04,-d*.4],[x,-h/2+.04,d*.4]);lamp(m,x,h/2,-d/2+.22)}
 if(role==='yard'||role==='cargo'){for(const x of [-w*.3,w*.3])for(const z of [-d*.23,d*.25])cargo(m,[x,h/2+.09,z],role==='yard'?.82:1);}
 if(role==='crane')crane(m,[w*.23,h/2+.06,0]);
 if(role==='service'||role==='equipment'){for(let i=0;i<3;i++){const x=(i-1)*w*.25;cyl(m,'form','hull',[x,h/2+.43,-d*.26],.28,.85,[0,1,0]);cabinet(m,[x,h/2+.4,d*.23],[.65,.6,.45]);bundle(m,[x,-h*.15,-d*.2],[x,-h*.15,d*.23]);}}
 if(role==='receiving'){for(const z of [-d*.25,d*.25])for(const x of [-w*.28,w*.28])bpart(m,'form','orange',[x,h/2+.2,z],[.25,.28,.25]);}
 if(role==='airlock'){bpart(m,'form','hull',[0,h/2+.55,-d*.22],[1.4,1.05,1.1]);bpart(m,'form','dark',[0,h/2+.55,-d*.22+.56],[.6,.8,.03]);for(let i=0;i<4;i++)bpart(m,'form','frame',[0,h/2+.05-i*.1,.4+i*.25],[.9,.12,.27]);}
}
function endBody(m,s){cyl(m,'form','hull',[0,0,.18],.67,.4);ringPart(m,'form','frame',[0,0,.34],[0,0,1],.65);
 if(s.role==='window'){cyl(m,'form','dark',[0,0,.395],.49,.05);cyl(m,'form','glass',[0,0,.44],.46,.045);bpart(m,'form','warm',[0,-.24,.427],[.47,.06,.02]);}
 if(s.role==='airlock'){cyl(m,'form','hull',[0,0,.62],.63,.7);ringPart(m,'form','orange',[0,0,.98],[0,0,1],.56);bpart(m,'form','dark',[0,0,1],[.65,.83,.04]);rod(m,'form','frame',[-.43,-.48,.65],[-.43,.48,.65],.028);}
 if(s.role==='dock'){for(const a of [0,TAU/3,TAU*2/3]){const x=Math.sin(a),y=Math.cos(a);rod(m,'form','orange',[x*.5,y*.5,.3],[x*.72,y*.72,1],.065);bpart(m,'form','frame',[x*.72,y*.72,1],[.18,.18,.15]);}ringPart(m,'form','frame',[0,0,.78],[0,0,1],.65);}
 if(s.role==='service'){for(const x of [-.35,.35])cyl(m,'form','frame',[x,0,.6],.2,.65);cabinet(m,[0,0,.5],[.45,.55,.3]);}
 if(s.role==='plain')bpart(m,'detail','orange',[0,0,.401],[.4,.08,.02]);
}
function machineBody(m,s){if(s.role==='crane')crane(m);else if(s.role==='mast'){cyl(m,'form','frame',[0,.08,0],.45,.18,[0,1,0]);rod(m,'form','frame',[0,.1,0],[0,4,0],.095);for(let i=0;i<7;i++){rod(m,'detail','orange',[-.18,.4+i*.45,0],[.18,.4+i*.45,0],.022)}for(const y of [2.6,3.5]){rod(m,'form','frame',[-.7,y,0],[.7,y,0],.04);bpart(m,'form','hull',[.7,y,0],[.32,.22,.4]);}part(m,'form','sphere','hull',[0,4.12,0],[.28,.28,.28]);}else{for(const x of [-1.6,1.6]){rod(m,'form','frame',[x,0,0],[x,2.5,0],.1);rod(m,'form','orange',[0,0,0],[x,.35,0],.08);bpart(m,'form','frame',[x,.1,0],[.5,.2,.9]);}rod(m,'form','frame',[-1.7,2.5,0],[1.7,2.5,0],.15);bpart(m,'form','orange',[.4,2.35,0],[.55,.35,.45]);rod(m,'form','dark',[.4,2.2,0],[.4,1.25,0],.026);ringPart(m,'form','orange',[.4,1.15,0],[0,0,1],.15);}}
function hardware(m,p){const q=frameQ(p),pos=p.p,n=p.n,r=p.size;const at=d=>pos.clone().addScaledVector(n,d).toArray();
 if(p.kind==='pressure'){cyl(m,'form','frame',at(-.18),r+.105,.34,n.toArray());ringPart(m,'form','hull',at(-.11),n.toArray(),r+.065);ringPart(m,'form','orange',at(-.045),n.toArray(),r+.035);
 // Built-in isolation valve is module anatomy, never an anonymous endcap module.
 const g=new THREE.Mesh(new THREE.CylinderGeometry(r*.97,r*.97,.035,24),new THREE.MeshStandardMaterial({color:0x667783,metalness:.45,roughness:.5}));g.quaternion.setFromUnitVectors(Y,n);g.position.copy(pos).addScaledVector(n,-.07);g.userData={selectableModule:m.id,role:'isolation hatch',state:'closed'};m.root.add(g);p.gate=g;
 for(let i=0;i<8;i++){const off=new THREE.Vector3(Math.cos(i*TAU/8)*(r+.08),Math.sin(i*TAU/8)*(r+.08),-.025).applyQuaternion(q).add(pos);part(m,'form','cyl','dark',off.toArray(),[.032,.055,.032],Q().setFromUnitVectors(Y,n));}
 }else{bpart(m,'form','frame',at(-.065),[r*2.2,r*2.2,.13],q);for(const x of [-1,1])for(const y of [-1,1]){const v=new THREE.Vector3(x*r*.75,y*r*.75,-.09).applyQuaternion(q).add(pos);bpart(m,'form','orange',v.toArray(),[.13,.13,.16],q);}rod(m,'form','frame',at(-.1),at(-.38),.17);}
}
function flush(m){dirty();const mat4=new THREE.Matrix4(),normalMatrix=new THREE.Matrix3(),v=new THREE.Vector3(),n=new THREE.Vector3();for(const [key,parts] of m.batches){const [layer,kind]=key.split('|'),positions=[],normals=[],colors=[],uvs=[];for(const p of parts){mat4.compose(p.p,p.quat,V(p.size));normalMatrix.getNormalMatrix(mat4);const g=geo[p.shape],a=g.attributes.position,b=g.attributes.normal,uv=g.attributes.uv,idx=g.index;const count=idx?idx.count:a.count;for(let j=0;j<count;j++){const k=idx?idx.getX(j):j;v.fromBufferAttribute(a,k).applyMatrix4(mat4);n.fromBufferAttribute(b,k).applyNormalMatrix(normalMatrix);positions.push(v.x,v.y,v.z);normals.push(n.x,n.y,n.z);colors.push(p.tint,p.tint,p.tint);uvs.push(uv?uv.getX(k):0,uv?uv.getY(k):0);}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.computeBoundingSphere();const mesh=new THREE.Mesh(g,material(kind,m));mesh.castShadow=kind!=='glass';mesh.receiveShadow=kind!=='glass';mesh.userData={selectableModule:m.id,owner:m.id,layer,region:kind};m.root.userData.layers[layer==='detail'?'detail':(['structure','platform','machine'].includes(m.s.family)||['frame','orange','dark'].includes(kind)?'structure':'pressure')].add(mesh);m.triangles+=positions.length/9;}
 m.batches.clear();m.root.userData.layers.detail.visible=detailOn;
}
function make(id,kind){if(registry.has(id))throw Error('Duplicate module '+id);const s=catalog[kind];if(!s)throw Error('Unknown kind '+kind);const g=moduleRoot(id,kind,root);g.userData.expedition=true;g.userData.layers.frame=g.userData.layers.structure;const m={id,kind,s,root:g,ports:portsFor(s),batches:new Map(),surfaces:[],triangles:0};g.userData.ports=m.ports;registry.set(id,m);
 if(s.family==='pressure'||s.family==='habitat')pressureBody(m,s);else if(s.family==='junction')junctionBody(m,s);else if(s.family==='platform')platformBody(m,s);else if(s.family==='structure'){truss(m,s.w,s.h,s.d);if(kind==='beam')bpart(m,'form','frame',[0,0,0],[.3,.5,s.d]);bundle(m,[-s.w*.3,-s.h*.3,-s.d*.42],[-s.w*.3,-s.h*.3,s.d*.42]);}else if(s.family==='machine')machineBody(m,s);else if(s.family==='termination')endBody(m,s);else if(s.family==='adapter'){cyl(m,'form','hull',[0,0,-.32],.62,.72);cyl(m,'form','hull',[0,0,.34],.9,.72);ringPart(m,'form','frame',[0,0,.1],[0,0,1],.86);}
 for(const p of m.ports)hardware(m,p);flush(m);return m;
}
function port(m,name){const p=m.ports.find(p=>p.name===name);if(!p)throw Error(m.id+' has no port '+name);return p}
function align(a,ap,b,bp,roll=0){dirty();root.updateMatrixWorld(true);const aq=a.root.quaternion.clone().multiply(frameQ(ap)),rq=Q().setFromAxisAngle(Z,roll),flip=Q().setFromAxisAngle(Y,Math.PI);b.root.quaternion.copy(aq.multiply(rq).multiply(flip).multiply(frameQ(bp).invert()));b.root.position.copy(ap.p.clone().applyQuaternion(a.root.quaternion).add(a.root.position)).sub(bp.p.clone().applyQuaternion(b.root.quaternion));b.root.updateMatrixWorld(true);}
function connect(a,an,b,bn,roll=0){
 if(!a||!b||a===b)throw Error('Connection requires two distinct modules');if(links.some(l=>l.b===b.id))throw Error('Detach child before reconnecting');
 const descendants=[],walk=id=>{for(const l of links.filter(l=>l.a===id)){descendants.push(registry.get(l.b));walk(l.b)}};walk(b.id);if(descendants.includes(a))throw Error('Connection would create a cycle');
 const oldPosition=b.root.position.clone(),oldQ=b.root.quaternion.clone();const ap=port(a,an),bp=port(b,bn);if(ap.occupied||bp.occupied)throw Error('Port occupied');if(ap.kind!==bp.kind||Math.abs(ap.size-bp.size)>.001)throw Error('Incompatible interface: '+ap.kind+' '+ap.size+' / '+bp.kind+' '+bp.size);align(a,ap,b,bp,roll);const deltaQ=b.root.quaternion.clone().multiply(oldQ.invert());for(const child of descendants){child.root.position.sub(oldPosition).applyQuaternion(deltaQ).add(b.root.position);child.root.quaternion.premultiply(deltaQ);}const id=a.id+'.'+an+' ↔ '+b.id+'.'+bn;ap.occupied=bp.occupied=id;if(ap.gate){ap.gate.userData.state='coupled / isolated';bp.gate.userData.state='coupled / isolated'}links.push({id,a:a.id,ap:an,b:b.id,bp:bn,roll});return b;}
function add(id,kind,parent=null,ap=null,bp=null,roll=0){const m=make(id,kind);if(parent)connect(registry.get(parent),ap,m,bp||m.ports[0].name,roll);return m}

function armTo(id,parent,portName,kind,roll=0){add(id+'-arm','long-arm',parent,portName,'aft',roll);const spec=catalog[kind],incoming=spec.family==='junction'?'radial-'+spec.angles.reduce((best,a,i)=>Math.abs(a-180)<Math.abs(spec.angles[best]-180)?i:best,0):'aft';return add(id,kind,id+'-arm','fore',incoming)}

function compose(which){if(registry.size)throw Error('Use a fresh factory for each composition');if(!['habitat','yard'].includes(which))throw Error('Unknown composition'); if(which==='habitat'){
 add('commons','octagon');armTo('workshop-east','commons','radial-2','workshop');armTo('garden-west','commons','radial-6','greenhouse');add('scale-neck','adapter','commons','radial-7','aft');add('communal-annex','communal','scale-neck','fore','aft');add('annex-cap','cap','communal-annex','fore','inward');armTo('long-house','commons','radial-0','long-drum');add('long-house-window','window-cap','long-house','fore','inward');add('rise','arm','commons','top','aft');add('sky-room','observation','rise','fore','aft');add('sky-dock','dock-cap','sky-room','fore','inward');armTo('branch','commons','radial-4','tee');armTo('quiet-pod','branch','radial-1','pod');add('pod-cap','cap','quiet-pod','fore','inward');add('terminal','service-cap','branch','radial-0','inward');add('yard-spur','truss','commons','frame','aft');add('small-dock','cargo-dock','yard-spur','fore','aft');add('antenna','mast','small-dock','top','foot');add('garden-end','window-cap','garden-west','fore','inward');add('workshop-airlock','airlock-cap','workshop-east','fore','inward');
 }else if(which==='yard'){
 add('yard-core','yard');add('boom-bay','truss','yard-core','fore','aft');add('receiving-bay','receiving','boom-bay','fore','aft');add('gantry-01','gantry','receiving-bay','top','foot');add('cargo-bay','cargo-dock','yard-core','left','aft');add('service-bay','service-dock','yard-core','right','aft');add('crane-01','crane','yard-core','top','foot');add('tower','pylon','yard-core','bottom','aft');add('tower-node','service-frame','tower','fore','aft');add('tower-mast','mast','tower-node','top','foot');add('workshop','workshop','service-bay','fore','mount');add('airlock','airlock-cap','workshop','aft','inward');add('junction','tee','workshop','fore','radial-2');add('quarters','short-drum','junction','radial-0','aft');add('observation-end','window-cap','quarters','fore','inward');add('utility','utility','junction','radial-1','aft');add('service-end','service-cap','utility','fore','inward');
 }
return inspect()}
function inspect(){let maxGap=0,minFacing=1;for(const l of links){const a=registry.get(l.a),b=registry.get(l.b),ap=port(a,l.ap),bp=port(b,l.bp);const aw=ap.p.clone().applyQuaternion(a.root.quaternion).add(a.root.position),bw=bp.p.clone().applyQuaternion(b.root.quaternion).add(b.root.position);maxGap=Math.max(maxGap,aw.distanceTo(bw));minFacing=Math.min(minFacing,-ap.n.clone().applyQuaternion(a.root.quaternion).dot(bp.n.clone().applyQuaternion(b.root.quaternion)))}return {modules:registry.size,connections:links.length,catalog:Object.keys(catalog).length,maxGap,minFacing,triangles:[...registry.values()].reduce((n,m)=>n+m.triangles,0),rejectedDetails:stats.rejectedDetails,graph:[...registry.values()].map(m=>({id:m.id,kind:m.kind,position:m.root.position.toArray(),quaternion:m.root.quaternion.toArray()})),links:links.map(l=>({...l}))}}
function dispose(){for(const m of registry.values()){m.root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});root.remove(m.root)}registry.clear();modules.clear();links.length=0;for(const g of Object.values(geo))g.dispose();root.removeFromParent()}
return {root,catalog,registry,links,make,add,align,connect,port,compose,inspect,dispose};
}
