import * as T from 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js';
import {createHermeticon} from '../../arcana/hermeticon.js';
import {createTerrain} from '../../arcana/terrain.js';
import {createTerrainSurfaceQuery} from '../../arcana/terrain-surface-query.js';
import {GUILDS,smoke} from './ecology.mjs';
import {createTissueEcology} from './tissues.mjs';
import {createRenewalSettlement} from './renewal.mjs';
import {createCausalSettlement} from './causal-settlement.mjs';
import {createConstrainedSettlement} from './constrained-settlement.mjs';
import {PANTRY} from './pantry.mjs';
import {createTransferReplay} from './transfers.mjs';
import {settlementProjection,settlementSite,causalProjection,constrainedProjection} from './preview.mjs';
export function createSylva({settlement=false,causal=false,constrained=false}={}){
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
 const site=settlement?settlementSite(sites,surface,world.visibleEntity):null;
 let replay=null,causalView=null;
 constrained=!!(settlement&&constrained);causal=!!(settlement&&(causal||constrained));
 if(causal&&!site)throw Error('No viable settlement destination');
 const renewal=constrained?createConstrainedSettlement(sites,{layout:'tuber',population:1,lead:90,pattern:'reference',carrierOptions:{destination:{x:site.x,z:site.z},capacity:.004,queueLimit:4,selection:'nearest'}}):causal?createCausalSettlement(sites,{layout:'tuber',population:1,lead:90,pattern:'reference',carrierOptions:{destination:{x:site.x,z:site.z}}}):settlement?createRenewalSettlement(sites,{layout:'tuber',population:1,lead:90,pattern:'reference',onTransfer:e=>replay?.observe(e)}):null;
 const ecology=renewal?renewal.ecology:createTissueEcology(sites,{hydrology:{routing:true,facilitation:true}});
 const guilds=settlement?[...GUILDS,...PANTRY]:GUILDS;
 if(renewal&&site&&!causal)replay=createTransferReplay(ecology.plots,site);
 const modules=[],staging=[];
 let carrier=null,cargo=null;
 if(replay||causal){carrier=new T.Group();carrier.name=constrained?'Carrier — fully constrained fiber':causal?'Carrier — causal fiber transit':'Carrier — observational replay';const body=new T.Mesh(new T.SphereGeometry(.085,10,8),new T.MeshStandardMaterial({color:0xf2e2bd,roughness:.7}));body.position.y=.11;carrier.add(body);cargo=new T.Mesh(new T.BoxGeometry(.095,.08,.095),new T.MeshStandardMaterial({color:0xd5a548,roughness:.9}));cargo.position.set(0,.22,0);carrier.add(cargo);world.content.add(carrier);carrier.visible=false;}
 const sourceMarkers=[];
 if(constrained){for(let i=0;i<4;i++){const m=new T.Mesh(new T.BoxGeometry(.15,.10,.15),new T.MeshStandardMaterial({color:0xd5a548,roughness:.9}));world.content.add(m);m.visible=false;sourceMarkers.push(m);}}
 function renderCarrier(dt){if(causal){const s=renewal.inspect();causalView=constrained?constrainedProjection(s,renewal.transportSnapshot(),site,s.day+accumulator):causalProjection(s,s.day+accumulator);if(constrained){sourceMarkers.forEach((m,i)=>{const batch=causalView.sourceBatches[i];m.visible=!!batch;if(batch){const p=batch.position,y=surface(p.x+.15,p.z);m.position.set(p.x+.15,(y??0)+.07,p.z);const f=Math.cbrt(batch.quantity/.004);m.scale.set(f,f,f);}});if(status){status.textContent=status.textContent.split('\nTRANSPORT ·')[0]+'\nTRANSPORT · '+causalView.phase+' · '+causalView.queued+'/'+causalView.queueLimit+' slots · '+causalView.trips+' delivered trips\nExtracted '+causalView.extracted.toFixed(6)+' · delivered '+causalView.delivered.toFixed(6)+'\nAt source '+causalView.sourceMass.toFixed(6)+' · cargo '+causalView.cargo.toFixed(6)+' · blocked days '+causalView.blockedDays;}}const p=causalView.position??site,y=surface(p.x,p.z);carrier.visible=s.day>=730&&y!==null;carrier.position.set(p.x,(y??0)+.04,p.z);cargo.visible=causalView.cargo>0;return;}if(!replay)return;replay.advance(dt,projection?.day??0);const r=replay.inspect(),p=r.position,y=surface(p.x,p.z);carrier.visible=!!r.current&&y!==null;carrier.position.set(p.x,(y??0)+.04,p.z);cargo.visible=r.current?.phase==='carry';}
 if(site){
  const dwelling=new T.Group();dwelling.name='Experimental settlement: material-driven structures';dwelling.position.set(site.x,site.y,site.z);world.content.add(dwelling);
  const wood=new T.MeshStandardMaterial({color:0xa88050,roughness:.94}),roof=new T.MeshStandardMaterial({color:0x546b3a,roughness:1}),stored=new T.MeshStandardMaterial({color:0xe4bd72,roughness:.85});
  const box=(a,b,c,mat,x,y,z,parent)=>{const m=new T.Mesh(new T.BoxGeometry(a,b,c),mat);m.position.set(x,y,z);parent.add(m);return m};
  for(let i=0;i<6;i++){
   const g=new T.Group();g.position.set((i%3-1)*.20,0,(Math.floor(i/3)-.5)*.23);dwelling.add(g);
   box(.18,.20,.20,wood,0,.10,0,g);const cap=new T.Mesh(new T.ConeGeometry(.151,.12,4),roof);cap.rotation.y=Math.PI/4;cap.position.y=.26;g.add(cap);modules.push(g);
  }
  for(let i=0;i<6;i++){const g=box(.17,.07,.065,stored,-.23+i%3*.18,.04+Math.floor(i/3)*.08,.32,dwelling);staging.push(g);}
 }
 let projection=null,status=null;
 function renderSettlement(){
  if(!renewal)return;
  projection=settlementProjection(renewal.inspect(),ecology.inspect());
  modules.forEach((g,i)=>{const f=Math.max(0,Math.min(1,projection.active*modules.length-i));g.visible=f>1e-8;g.scale.y=Math.max(.001,f)});
  staging.forEach((g,i)=>{const f=Math.max(0,Math.min(1,projection.staged*staging.length-i));g.visible=f>1e-8;g.scale.y=Math.max(.001,f)});
  if(status){const p=projection;status.textContent='SYLVA · EXPERIMENTAL SETTLEMENT | Day '+p.day+' · '+p.phase+' · '+p.climate+'\nBuilt '+Math.round(p.active*100)+'% · staged '+Math.round(p.staged*100)+'% · food '+(p.food===null?'not requested':Math.round(p.food*100)+'%')+' · food gap days '+p.foodGaps+'\nMaintenance late '+p.maintenanceLate.toFixed(4)+' / '+p.maintenanceMatured.toFixed(4)+' · fiber backlog '+p.backlog.toFixed(4)+(constrained?'\nFULLY CONSTRAINED FIBER · food instant · no fiber bypass':causal?'\nCAUSAL FIBER · tagged cohort only; other delivery instant\nReserved '+renewal.inspect().transit.stock.toFixed(6)+' · delivered '+renewal.inspect().transit.delivered.toFixed(6)+' · fulfilled '+Object.values(renewal.inspect().totals).reduce((a,v)=>a+v.fulfilled,0).toFixed(6):replay?'\nCarrier: observational replay, not causal delivery':'');}
 }
 const dummy=new T.Object3D(),batches=[];
 for(let g=0;g<guilds.length;g++){
  const plots=ecology.plots.filter(p=>p.guild===g);if(!plots.length)continue;
  const tree=g<2;
  const geometry=tree?new T.IcosahedronGeometry(.32,1):g===4?new T.SphereGeometry(.24,8,5):new T.ConeGeometry(.16,.55,6);
  const canopy=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({color:guilds[g].color,roughness:.9}),plots.length);
  canopy.frustumCulled=false;world.content.add(canopy);
  let trunks=null;
  if(tree){trunks=new T.InstancedMesh(new T.CylinderGeometry(.035,.065,1,6),new T.MeshStandardMaterial({color:0x66513b,roughness:1}),plots.length);trunks.frustumCulled=false;world.content.add(trunks)}
  let reserves=null;
  if(g===6){reserves=new T.InstancedMesh(new T.SphereGeometry(.10,8,5),new T.MeshStandardMaterial({color:0xe2b86c,roughness:.9}),plots.length);reserves.frustumCulled=false;world.content.add(reserves);}
  batches.push({g,plots,canopy,trunks,reserves});
 }
 function renderState(){
  for(const {g,plots,canopy,trunks,reserves} of batches){
   plots.forEach((p,i)=>{
    const b=Math.max(.04,p.structure),size=Math.sqrt(b),height=g<2?.55+size*.65:g===4?.08:.16+size*.35;
    dummy.rotation.set(0,i*2.399,0);
    dummy.position.set(p.x,p.y+height,p.z);dummy.scale.set(size*(g===4?1.7:1.3),size*(g===4?.35:1.5),size*(g===4?1.7:1.3));dummy.updateMatrix();canopy.setMatrixAt(i,dummy.matrix);
    if(reserves){const r=Math.sqrt(Math.max(0,p.tissue)/.30);dummy.position.set(p.x+.15,p.y+.10,p.z);dummy.scale.set(r,r*.55,r);dummy.updateMatrix();reserves.setMatrixAt(i,dummy.matrix);}
    if(trunks){dummy.position.set(p.x,p.y+height/2,p.z);dummy.scale.set(size,height,size);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix)}
   });
   canopy.instanceMatrix.needsUpdate=true;if(trunks)trunks.instanceMatrix.needsUpdate=true;if(reserves)reserves.instanceMatrix.needsUpdate=true;
  }
 }
 let accumulator=0;renderState();renderSettlement();renderCarrier(0);
 world.update=dt=>{if(document.hidden)return;accumulator+=Math.min(dt,.2)*(constrained&&projection?.day>=790&&projection?.day<1095?6:causal&&projection?.day>=790&&projection?.day<930?6:settlement?48:12);let changed=false;while(accumulator>=1){if(renewal&&projection.day>=4380){accumulator=0;break;}if(renewal){renewal.step();renderSettlement();}else ecology.step();accumulator--;changed=true}if(changed)renderState();renderCarrier(Math.min(dt,.2))};
 world.attachView=()=>{if(!renewal)return;status=document.createElement('div');status.id='sylvaSettlementStatus';Object.assign(status.style,{position:'fixed',left:'12px',top:'calc(70px + env(safe-area-inset-top))',maxWidth:'calc(100% - 24px)',whiteSpace:'pre-line',font:'11px/1.5 ui-monospace,monospace',color:'#e6d8ae',background:'#07121ddd',padding:'7px 10px',border:'1px solid #66543a',borderRadius:'7px',pointerEvents:'none',zIndex:'22'});document.body.append(status);renderSettlement();};world.observationTargets=()=>({terrain:terrain.group});
 world.setClimate=m=>{if(!renewal)ecology.setMode(m);};
 const vessel=world.inspect.bind(world);world.inspect=()=>({name:'Sylva',shell:vessel(),terrain:terrain.inspect(),ecology:ecology.inspect(),smoke:test,...(renewal?{settlement:renewal.inspect(),projection,settlementSite:site,renderedModules:modules.filter(g=>g.visible).length,renderedStaged:staging.filter(g=>g.visible).length,...(replay?{transferReplay:replay.inspect()}: {}),...(causal?{causalCarrier:causalView}: {}),...(constrained?{constrainedCarrier:causalView,renderedSourceBatches:sourceMarkers.filter(m=>m.visible).length}: {})}:{}),limits:['Illustrative guild and tissue proxies; no calibrated yields or population survival; rendered size follows structural reserve',settlement?'Gold spheres represent living edible reserves schematically, not exposed tubers; structures are a scaled material proxy, not calibrated housing. Fixed reference climate sequence; '+(constrained?'fully constrained fiber, food instantaneous; motion schematic.':causal?'tagged fiber causal transit, other transfers instantaneous; motion schematic.':'carrier replays tagged harvest events, not causal transit.'):'Water routing uses dimensionless local graph fluxes; no agents, spatial nutrient exchange or plant reproduction yet']});
 return world;
}
