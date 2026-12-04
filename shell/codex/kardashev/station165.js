import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js';
// Original V1.65 preserved exterior proxy bodies, OrbitalConstruction blob fa8288ab3c680f90053723ca0217d6a67c7aacac.
// Local material adapter; no station UI or interior runtime imported.
const proxyWhite=new THREE.MeshStandardMaterial({color:0xd8d9d5,roughness:.72,metalness:.1}),proxyGrey=new THREE.MeshStandardMaterial({color:0x78838b,roughness:.55,metalness:.4}),proxyDark=new THREE.MeshStandardMaterial({color:0x34424b,roughness:.6,metalness:.5}),extFrameMat=new THREE.MeshStandardMaterial({color:0xc37b32,roughness:.46,metalness:.5});
function texture(seed){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');for(let j=0;j<8;j++)for(let i=0;i<8;i++){const v=196+((i*17+j*23+seed*13)%30);x.fillStyle='rgb('+v+','+(v+1)+','+(v+2)+')';x.fillRect(i*32,j*32,31,31)}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
let proxyArmTex,proxyDrumTex;
function surfacePipe(root,a,b,r,mat,name){const d=b.clone().sub(a),m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),8),mat);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());m.name=name;root.add(m);return m}
function proxyPipe(root,a,b,r=.035,mat=extFrameMat,name='frame'){
  return surfacePipe(root,new THREE.Vector3(...a),new THREE.Vector3(...b),r,mat,name);
}
function proxyPanel(root,pos,scale,mat=proxyGrey){
  const m=new THREE.Mesh(new THREE.BoxGeometry(...scale),mat);
  m.position.set(...pos);root.add(m);return m;
}
function proxyArmWest(){
  const g=new THREE.Group();g.name='proxy-habitat-arm-west';
  // Pressure skin: horizontal cylinder, visibly below the room aperture center.
  const skin=new THREE.Mesh(new THREE.CylinderGeometry(.70,.70,5.6,32,1,false),proxyWhite);
  skin.rotation.z=Math.PI/2;g.add(skin);

  // Same procedural surface vocabulary as the station, independently rendered
  // for this situated proxy.
  skin.material=new THREE.MeshStandardMaterial({
    color:0xffffff,map:proxyArmTex,roughness:.72,metalness:.10
  });

  // Canonical orderly detail lanes, intentionally sparse at this viewing distance.
  for(const x of [-2.05,-1.55,-1.05,-.55,.05,.55,1.05,1.55,2.05]){
    if(Math.abs(x)>2.25)continue;
    proxyPanel(g,[x,.70,.02],[.22,.018,.12]);
    proxyPanel(g,[x,-.70,.02],[.22,.018,.12]);
  }
  for(const z of [-.735,-.77,-.805])
    proxyPipe(g,[-2.15,.02,z],[2.15,.02,z],.014,proxyDark,'pipe-bundle');

  // Local orange cage derived around this proxy module.
  const c=.91,h=2.8;
  for(const y of [-c,c])for(const z of [-c,c])proxyPipe(g,[-h,y,z],[h,y,z],.032);
  for(const x of [-h,h]){
    proxyPipe(g,[x,-c,-c],[x,c,-c],.032);proxyPipe(g,[x,c,-c],[x,c,c],.032);
    proxyPipe(g,[x,c,c],[x,-c,c],.032);proxyPipe(g,[x,-c,c],[x,-c,-c],.032);
  }
  return g;
}
function proxyDrumB(){
  const g=new THREE.Group();g.name='proxy-habitat-drum-b';
  const skin=new THREE.Mesh(new THREE.CylinderGeometry(1.28,1.28,1.55,36,1,false),proxyWhite);
  g.add(skin);
  skin.material=new THREE.MeshStandardMaterial({
    color:0xffffff,map:proxyDrumTex,roughness:.72,metalness:.10
  });

  // Heavy structural rims.
  for(const y of [-.78,.78]){
    const r=new THREE.Mesh(new THREE.TorusGeometry(1.31,.085,10,40),proxyDark);
    r.rotation.x=Math.PI/2;r.position.y=y;g.add(r);
  }
  // Repeated vertical panel/vent stations around the visible hull.
  for(let i=0;i<18;i++){
    const a=i*Math.PI*2/18;
    if(Math.sin(a)<-.15)continue;
    for(const y of [-.38,0,.38]){
      const w=.18,h=.11,d=.035;
      const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),proxyGrey);
      m.position.set(Math.cos(a)*1.305,y,Math.sin(a)*1.305);
      m.lookAt(new THREE.Vector3(Math.cos(a)*2.2,y,Math.sin(a)*2.2));
      g.add(m);
    }
  }
  // Orange local cage/rings.
  for(const y of [-.92,.92]){
    const r=new THREE.Mesh(new THREE.TorusGeometry(1.52,.035,8,40),extFrameMat);
    r.rotation.x=Math.PI/2;r.position.y=y;g.add(r);
  }
  for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
    const x=Math.cos(a)*1.52,z=Math.sin(a)*1.52;
    proxyPipe(g,[x,-.92,z],[x,.92,z],.032);
  }
  return g;
}


export function createPressureArm(){proxyArmTex??=texture(1);return proxyArmWest()}
export function createPressureDrum(){proxyDrumTex??=texture(2);return proxyDrumB()}
