import {atlasSites} from './atlas-fixture.mjs';
import {placeGuilds} from './placement.mjs';
import {createTissueEcology} from './tissues.mjs';
export function transferTrial(){
 const sites=atlasSites(),n=sites.length,results=[];
 const counts=a=>[0,1,2,3,4].map(g=>a.filter(p=>p.guild===g).length);
 const make=()=>({days:0,food:0,fiber:0,jointDays:0,minStructure:Infinity});
 for(const layout of ['current','combined']){
 const assigned=layout==='current'?sites:placeGuilds(sites,'combined');
 if(JSON.stringify(counts(assigned))!==JSON.stringify(counts(sites)))throw Error('counts changed');
 for(const timing of ['reference','shifted'])for(const mode of ['normal','drought','cold','heat']){
 const start=timing==='reference'?810:900,end=start+180,e=createTissueEcology(assigned),year=make(),disturbance=make(),recovery=make();
 let streak=0,recoveryDays=null,peakError=0,waterStart=null,waterEnd=null;
 for(let d=0;d<1460;d++){
 if(d===start)e.setMode(mode);if(d===end)e.setMode('normal');
 if(d===start)waterStart=e.inspect().hydrology;
 e.step();const x=e.inspect(),f=x.services.food,l=x.services.fiber,ok=f.lastHarvest>=f.lastDemand-1e-10&&l.lastHarvest>=l.lastDemand-1e-10;
 peakError=Math.max(peakError,Math.abs(x.conservationError));
 if(x.harvestViolation||peakError>1e-8||x.hydrology.peakError>1e-7||e.plots.some(p=>['structure','tissue','nutrient','detritus','water'].some(k=>!Number.isFinite(p[k])||p[k]<-1e-10)))throw Error('transfer invariant');
 const min=Math.min(...e.plots.map(p=>p.structure));
 for(const [active,m] of [[d>=730&&d<1095,year],[d>=start&&d<end,disturbance],[d>=end&&d<end+180,recovery]])if(active){m.days++;m.food+=f.lastHarvest;m.fiber+=l.lastHarvest;m.jointDays+=ok?1:0;m.minStructure=Math.min(m.minStructure,min);}
 if(d===end-1)waterEnd=x.hydrology;
 if(d>=end&&recoveryDays===null){streak=ok?streak+1:0;if(streak===30)recoveryDays=d-end-29;}
 }
 for(const m of [year,disturbance,recovery]){m.food/=m.days*n*.0005;m.fiber/=m.days*n*.0003;}
 results.push({layout,timing,mode,year,disturbance,recovery,recoveryDays,peakError,waterError:e.inspect().hydrology.peakError,disturbanceEvap:waterEnd.evap-waterStart.evap,disturbanceOutflow:waterEnd.outflow-waterStart.outflow});
 }
 }
 return {schema:'sylva-atlas-transfer/v1',sites:n,counts:counts(sites),results};
}
