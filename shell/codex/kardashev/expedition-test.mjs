import * as THREE from 'three';
import {createExpedition} from './expedition.mjs';
import assert from 'node:assert/strict';
for(const [kind,count] of [['habitat',25],['yard',17]]){
 const x=createExpedition(THREE);const a=x.compose(kind);
 console.log(kind,JSON.stringify({...a,graph:undefined,links:undefined}));
 assert.equal(a.modules,count);assert.equal(a.connections,count-1);
 assert.ok(a.maxGap<1e-8);assert.ok(a.minFacing>1-1e-8);
 assert.ok(a.triangles>10000);assert.ok(a.rejectedDetails>=0);
 for(const m of x.registry.values())for(const p of m.ports)if(p.occupied)assert.ok(x.links.some(l=>l.id===p.occupied));
 const y=createExpedition(THREE);assert.deepEqual(y.compose(kind),a);y.dispose();x.dispose();
}
const f=createExpedition(THREE);const a=f.add('a','arm'),b=f.add('b','arm'),c=f.add('c','yard');
f.connect(a,'fore',b,'aft');assert.throws(()=>f.connect(a,'fore',c,'aft'));assert.throws(()=>f.connect(b,'fore',c,'aft'));assert.throws(()=>f.connect(b,'fore',a,'aft'));console.log('PASS occupied, incompatible, cycle; deterministic recipes');f.dispose();

{const {createConstruction}=await import('./construction.mjs');const c=createConstruction(THREE,new THREE.Group());const witness=[];for(const time of [0,44,49,55,64,69.99,70,83,150,0,55,70]){c.pose(time);const q=c.inspect();assert.equal(q.attached,time>=70);assert.equal(q.connections,time>=70?3:2);assert.ok(q.maxGap<1e-8);assert.ok(q.minFacing>1-1e-8);assert.equal(c.ship.registry.size,4);witness.push({time,state:q.state,attached:q.attached,cargo:q.cargoPosition,worker:q.workerPosition})}assert.deepEqual(witness[0],witness[9]);assert.deepEqual(witness[3],witness[10]);assert.deepEqual(witness[6],witness[11]);console.log('PASS transfer / rewind / replay',JSON.stringify(witness));

}
