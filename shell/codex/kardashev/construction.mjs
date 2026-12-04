import {createExpedition} from './expedition.mjs';
// One deterministic visible transfer. All cargo is in the same factory registry
// from t=0; no cloned payload at delivery. E2 geometry and ports are authoritative.
export function createConstruction(T,parent){
 const ship=createExpedition(T,{parent}),yard=createExpedition(T,{parent}),worker=createExpedition(T,{parent});
 const seed=ship.add('claudia.seed','octagon');
 ship.add('claudia.neck','arm',seed.id,'radial-4','aft');
 const hab=ship.add('claudia.habitat','workshop','claudia.neck','fore','aft');
 // Actual E2 yard reference composition, with cargo staged near receiving bay.
 yard.compose('yard');yard.root.position.set(-19,-5,-12);yard.root.scale.setScalar(.68);
 const tug=worker.add('tug.core','pod');worker.add('tug.service','service-cap',tug.id,'aft','inward');worker.add('tug.dock','dock-cap',tug.id,'fore','inward');worker.root.scale.setScalar(.32);
 const cargo=ship.add('claudia.cargo','long-arm');
 ship.align(seed,ship.port(seed,'radial-2'),cargo,ship.port(cargo,'aft'));
 const target=cargo.root.position.clone(),targetQ=cargo.root.quaternion.clone(),normal=ship.port(seed,'radial-2').n.clone();
 yard.root.updateMatrixWorld(true);const receiving=yard.registry.get('receiving-bay').root;const staging=receiving.localToWorld(new T.Vector3(0,1.4,0)),stagingQ=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),.3);
 const approach=target.clone().addScaledVector(normal,2.3),parking=staging.clone().add(new T.Vector3(0,4,2));
 const offset=new T.Vector3(0,1.4,0),pickup=staging.clone().add(offset.clone().applyQuaternion(stagingQ));
 const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 const lerp=(a,b,t)=>a.clone().lerp(b,ease(t));
 let attached=false,state='staged',last=0;
 function unlink(){if(!attached)return;const i=ship.links.findIndex(l=>l.b===cargo.id);if(i<0)throw Error('Missing cargo link');const l=ship.links[i];for(const [m,n] of [[seed,l.ap],[cargo,l.bp]]){const p=ship.port(m,n);p.occupied=null;if(p.gate)p.gate.userData.state='closed'}ship.links.splice(i,1);attached=false}
 function pose(t){
  last=t;
  if(t<70)unlink();
  if(t<44){state='staged';cargo.root.position.copy(staging);cargo.root.quaternion.copy(stagingQ);worker.root.position.copy(parking)}
  else if(t<49){state='pickup';cargo.root.position.copy(staging);cargo.root.quaternion.copy(stagingQ);worker.root.position.copy(lerp(parking,pickup,(t-44)/5))}
  else if(t<64){state='transit';const u=ease((t-49)/15);cargo.root.position.copy(staging).lerp(approach,u);cargo.root.position.y+=Math.sin(u*Math.PI)*2.5;cargo.root.quaternion.copy(stagingQ).slerp(targetQ,u);worker.root.position.copy(cargo.root.position).add(offset.clone().applyQuaternion(cargo.root.quaternion))}
  else if(t<70){state='alignment';cargo.root.position.copy(lerp(approach,target,(t-64)/6));cargo.root.quaternion.copy(targetQ);worker.root.position.copy(cargo.root.position).add(offset.clone().applyQuaternion(cargo.root.quaternion))}
  else {if(!attached){ship.connect(seed,'radial-2',cargo,'aft');attached=true}state='attached';worker.root.position.copy(lerp(target.clone().add(offset.clone().applyQuaternion(targetQ)),parking,(t-70)/13))}
  worker.root.quaternion.copy(cargo.root.quaternion);
 }
 function inspect(){const s=ship.inspect();return {state,attached,cargo:cargo.id,carrier:'tug.core',source:'yard.receiving',destination:'claudia.seed.radial-2',cargoPosition:cargo.root.position.toArray(),workerPosition:worker.root.position.toArray(),maxGap:s.maxGap,minFacing:s.minFacing,modules:s.modules,connections:s.connections,yardModules:yard.registry.size,workerModules:worker.registry.size,time:last}}
 pose(0);return {ship,yard,worker,seed,hab,cargo,pose,inspect};
}
