import {atlasSites} from './atlas-fixture.mjs';
import {createTissueEcology} from './tissues.mjs';
// Rank by potential upstream contributing area, then low relative elevation.
// This is a geometric proxy, not actual inundation.
export function wetlandSites(sites,budget){
 const n=sites.length,flow=new Float64Array(n).fill(1),order=Array.from({length:n},(_,i)=>i).sort((i,j)=>sites[j].elevation-sites[i].elevation||i-j);
 const neighbors=sites.map((p,i)=>sites.map((q,j)=>j!==i&&Math.hypot(p.x-q.x,p.z-q.z)<=1.55?j:-1).filter(j=>j>=0));
 for(const i of order){const down=neighbors[i].filter(j=>sites[j].elevation<sites[i].elevation-1e-6),w=down.reduce((a,j)=>a+sites[i].elevation-sites[j].elevation,0);for(const j of down)flow[j]+=flow[i]*(sites[i].elevation-sites[j].elevation)/w;}
 const candidates=order.filter(i=>sites[i].guild<3).sort((i,j)=>flow[j]-flow[i]||sites[i].elevation-sites[j].elevation||i-j);
 const chosen=new Set(candidates.slice(0,budget));
 return sites.map((s,i)=>({...s,guild:chosen.has(i)?3:s.guild,wetlandCandidate:chosen.has(i)}));
}
export function wetlandTrial(){
 const sites=atlasSites(),n=sites.length,results=[];
 // Control: identical sedge allocation and biomass, but only newly planted sedge
 // retention disabled via hydrology option. Existing moss remains functional.
 for(const budget of [0,6,12,24]){
 const planted=wetlandSites(sites,budget);
 for(const retention of budget?[false,true]:[true])for(const timing of ['reference','shifted'])for(const mode of ['normal','drought','cold','heat']){
 const start=timing==='reference'?810:900,end=start+180;
 const e=createTissueEcology(planted,{hydrology:{routing:true,facilitation:true,sedgeRetention:retention}});
 let yearFood=0,yearFiber=0,joint=0,distJoint=0,distFood=0,distFiber=0,refuge=0,wetMoisture=0,wetDays=0,minStructure=Infinity,streak=0,recovery=null,peakError=0,ws,we;
 for(let d=0;d<1460;d++){
 if(d===start){e.setMode(mode);ws=e.inspect().hydrology;}if(d===end)e.setMode('normal');
 e.step();const x=e.inspect(),f=x.services.food,l=x.services.fiber,ok=f.lastHarvest>=f.lastDemand-1e-10&&l.lastHarvest>=l.lastDemand-1e-10;
 peakError=Math.max(peakError,Math.abs(x.conservationError));
 if(x.harvestViolation||peakError>1e-8||x.hydrology.peakError>1e-7||e.plots.some(p=>['structure','tissue','nutrient','detritus','water'].some(k=>!Number.isFinite(p[k])||p[k]<-1e-10)))throw Error('wetland invariant');
 if(d>=730&&d<1095){yearFood+=f.lastHarvest;yearFiber+=l.lastHarvest;joint+=ok?1:0;}
 if(d>=start&&d<end){distFood+=f.lastHarvest;distFiber+=l.lastHarvest;distJoint+=ok?1:0;const p=e.plots.filter(p=>p.guild<3),w=e.plots.filter(p=>p.guild===3);refuge+=p.filter(p=>p.water>=.3).length/p.length/180;if(w.length){wetMoisture+=w.reduce((a,p)=>a+p.water,0)/w.length/180;wetDays+=w.filter(p=>p.water>=.9).length/w.length/180;}minStructure=Math.min(minStructure,...e.plots.map(p=>p.structure));}
 if(d===end-1)we=x.hydrology;
 if(d>=end&&recovery===null){streak=ok?streak+1:0;if(streak===30)recovery=d-end-29;}
 }
 results.push({budget,retention,timing,mode,counts:[0,1,2,3,4].map(g=>planted.filter(p=>p.guild===g).length),yearFood:yearFood/(365*n*.0005),yearFiber:yearFiber/(365*n*.0003),joint,distJoint,distFood:distFood/(180*n*.0005),distFiber:distFiber/(180*n*.0003),refuge,wetMoisture:budget?wetMoisture:null,wetDays:budget?wetDays:null,minStructure,recovery,evap:we.evap-ws.evap,outflow:we.outflow-ws.outflow,peakError,waterError:e.inspect().hydrology.peakError});
 }
 }
 return {schema:'sylva-wetland/v1',sites:n,days:1460,results};
}
