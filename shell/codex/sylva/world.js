import * as T from 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js';
import {createHermeticon} from '../../arcana/hermeticon.js';
import {createTerrain} from '../../arcana/terrain.js';
import {createTerrainSurfaceQuery} from '../../arcana/terrain-surface-query.js';
import {GUILDS,smoke} from './ecology.mjs';
import {createTissueEcology} from './tissues.mjs';
export function createSylva(){
 const test=smoke(),world=createHermeticon();world.group.name='Sylva';world.group.add(world.content);
 const terrain=createTerrain({topology:'atlas'});world.content.add(terrain.group);
 const surface=createTerrainSurfaceQuery(terrain),sites=[];
 for(let iz=-7;iz<=7;iz++)for(let ix=-7;ix<=7;ix++){
  const x=ix*1.05+.12*Math.sin(iz*13+ix*5),z=iz*1.05+.12*Math.cos(ix*7-iz*3);
  if(Math.hypot(x,z)>8.2)continue;
  const y=surface(x,z);if(y===null||!world.visibleEntity(x,y+.9,z,.7))continue;
  const guild=y>1.2?4:y<-.4?3:((ix+iz*3)%3+3)%3;
  sites.push({x,y,z,elevation:y,guild});
 }
 const ecology=createTissueEcology(sites,{hydrology:{routing:true,facilitation:true}});
 const dummy=new T.Object3D(),batches=[];
 for(let g=0;g<GUILDS.length;g++){
  const plots=ecology.plots.filter(p=>p.guild===g);if(!plots.length)continue;
  const tree=g<2;
  const geometry=tree?new T.IcosahedronGeometry(.32,1):g===4?new T.SphereGeometry(.24,8,5):new T.ConeGeometry(.16,.55,6);
  const canopy=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({color:GUILDS[g].color,roughness:.9}),plots.length);
  canopy.frustumCulled=false;world.content.add(canopy);
  let trunks=null;
  if(tree){trunks=new T.InstancedMesh(new T.CylinderGeometry(.035,.065,1,6),new T.MeshStandardMaterial({color:0x66513b,roughness:1}),plots.length);trunks.frustumCulled=false;world.content.add(trunks)}
  batches.push({g,plots,canopy,trunks});
 }
 function renderState(){
  for(const {g,plots,canopy,trunks} of batches){
   plots.forEach((p,i)=>{
    const b=Math.max(.04,p.structure),size=Math.sqrt(b),height=g<2?.55+size*.65:g===4?.08:.16+size*.35;
    dummy.rotation.set(0,i*2.399,0);
    dummy.position.set(p.x,p.y+height,p.z);dummy.scale.set(size*(g===4?1.7:1.3),size*(g===4?.35:1.5),size*(g===4?1.7:1.3));dummy.updateMatrix();canopy.setMatrixAt(i,dummy.matrix);
    if(trunks){dummy.position.set(p.x,p.y+height/2,p.z);dummy.scale.set(size,height,size);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix)}
   });
   canopy.instanceMatrix.needsUpdate=true;if(trunks)trunks.instanceMatrix.needsUpdate=true;
  }
 }
 let accumulator=0;renderState();
 world.update=dt=>{if(document.hidden)return;accumulator+=Math.min(dt,.2)*12;let changed=false;while(accumulator>=1){ecology.step();accumulator--;changed=true}if(changed)renderState()};
 world.attachView=()=>{};world.observationTargets=()=>({terrain:terrain.group});
 world.setClimate=m=>ecology.setMode(m);
 const vessel=world.inspect.bind(world);world.inspect=()=>({name:'Sylva',shell:vessel(),terrain:terrain.inspect(),ecology:ecology.inspect(),smoke:test,limits:['Illustrative guild and tissue proxies; no calibrated yields or population survival; rendered size follows structural reserve','Water routing uses dimensionless local graph fluxes; no agents, spatial nutrient exchange or plant reproduction yet']});
 return world;
}
