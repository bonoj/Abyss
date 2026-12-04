import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js';
// Extracted source bodies from bonoj/OrbitalConstruction index.html, blob fa8288ab3c680f90053723ca0217d6a67c7aacac.
// Original early station primitives (not the complete E2 catalog).
const M={
 white:new THREE.MeshStandardMaterial({color:0xd9dde0,roughness:.55,metalness:.28}),
 pale:new THREE.MeshStandardMaterial({color:0x89939c,roughness:.55,metalness:.42}),
 greyA:new THREE.MeshStandardMaterial({color:0x4f5961,roughness:.48,metalness:.58}),
 greyB:new THREE.MeshStandardMaterial({color:0x68737b,roughness:.5,metalness:.52}),
 greyC:new THREE.MeshStandardMaterial({color:0x7f8990,roughness:.54,metalness:.46}),
 orange:new THREE.MeshStandardMaterial({color:0xd87417,roughness:.45,metalness:.5}),
 warm:new THREE.MeshStandardMaterial({color:0x75431e,emissive:0xff9138,emissiveIntensity:1.55,roughness:.7}),
 glass:new THREE.MeshPhysicalMaterial({color:0xffb15f,transparent:true,opacity:.3,roughness:.12,transmission:.28,thickness:.05,side:THREE.DoubleSide,depthWrite:false})
};
function sem(id,type,parent){const g=new THREE.Group();g.name=id;g.userData={id,type,parent:parent?.name||null,attachmentNodes:[]};if(parent)parent.add(g);return g}
function box(p,s,x,m=M.white,n=''){const o=new THREE.Mesh(new THREE.BoxGeometry(...s),m);o.position.set(...x);o.name=n;p.add(o);return o}
function beam(p,a,b,r=.05,m=M.orange,n='beam'){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A);const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),8),m);o.position.copy(A).add(B).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());o.name=n;p.add(o);return o}
function node(p,id,x){const o=new THREE.Object3D();o.name=id;o.position.set(...x);o.userData={id,type:'attachment-node'};p.add(o);p.userData.attachmentNodes?.push(id);return o}
function trussBox(p,w,h,d){
 const x=w/2,y=h/2,z=d/2;
 [[-x,-y,-z],[x,-y,-z],[-x,y,-z],[x,y,-z],[-x,-y,z],[x,-y,z],[-x,y,z],[x,y,z]].forEach((q,i)=>{
  if(i<4)beam(p,q,[q[0],q[1],z],.035);
 });
 for(const zz of [-z,z]){beam(p,[-x,-y,zz],[x,-y,zz],.035);beam(p,[-x,y,zz],[x,y,zz],.035);beam(p,[-x,-y,zz],[-x,y,zz],.035);beam(p,[x,-y,zz],[x,y,zz],.035)}
}

function capsuleHull(parent,id,pos,scale){
 const g=sem(id,'pressure-hull',parent); g.position.set(...pos);
 const body=new THREE.Mesh(new THREE.CapsuleGeometry(.62,1.25,8,18),M.white);body.rotation.z=Math.PI/2;body.scale.set(...scale);g.add(body);return g;
}
function collar(parent,pos,axis='x'){
 const m=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.18,16),M.greyB);m.position.set(...pos);if(axis==='x')m.rotation.z=Math.PI/2;else if(axis==='z')m.rotation.x=Math.PI/2;parent.add(m);return m;
}

function ring(parent,pos,axis='x',r=.64,t=.08,mat=M.greyB,name='collar'){
  const o=new THREE.Mesh(new THREE.TorusGeometry(r,t,10,28),mat);o.position.set(...pos);
  if(axis==='x')o.rotation.y=Math.PI/2;
  else if(axis==='y')o.rotation.x=Math.PI/2;
  o.name=name;parent.add(o);return o;
}
function bulkhead(parent,pos,axis='x',r=.57,mat=M.pale,name='bulkhead'){
  const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,.08,28),mat);o.position.set(...pos);
  if(axis==='x')o.rotation.z=Math.PI/2; else if(axis==='z')o.rotation.x=Math.PI/2;
  o.name=name;parent.add(o);return o;
}

export function createOrbitalCarrier(id){
 const g=sem(id,'orbital-station-carrier');
 const frame=sem(id+'.frame','truss',g);trussBox(frame,1.3,1.2,3.1);
 const hab=capsuleHull(g,id+'.habitat',[0,.05,0],[.8,.9,.8]);hab.rotation.y=Math.PI/2;
 for(const z of [-1.15,1.15]){ring(g,[0,0,z],'z',.56,.065,M.greyB);bulkhead(g,[0,0,z],'z',.48);node(g,id+'.port.'+z,[0,0,z]);}
 for(const x of [-1,1]){
  beam(g,[x*.65,0,0],[x*1.7,0,0],.045,M.orange);
  box(g,[1.25,.065,1.8],[x*2.15,0,0],M.greyA,'solar-array-frame');
  const panelMat=new THREE.MeshStandardMaterial({color:0x244f83,metalness:.48,roughness:.31});
  for(let j=0;j<4;j++)for(let k=0;k<6;k++)box(g,[.265,.025,.265],[x*2.15+(j-1.5)*.29,.045,(k-2.5)*.29],panelMat,'solar-cell');
 }
 for(const x of [-.58,.58])for(const z of [-.6,.6])box(g,[.13,.16,.32],[x,.4,z],M.warm,'practical-light');
 return g;
}
