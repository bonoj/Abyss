import {atlasSites} from './atlas-fixture.mjs';
import {createTissueEcology} from './tissues.mjs';
export function understoryTrial(){
 const sites=atlasSites(),n=sites.length,results=[];
 for(const treatment of ['none','disabled','active'])for(const timing of ['reference','shifted'])for(const mode of ['normal','drought','cold','heat']){
 const e=createTissueEcology(sites,{understory:treatment!=='none',hydrology:{routing:true,facilitation:true,understoryRetention:treatment==='active'}}),start=timing==='reference'?810:900,end=start+180;
 let food=0,fiber=0,joint=0,distJoint=0,refuge=0,min=Infinity,peak=0,cover=0,ws,we;
 for(let d=0;d<1460;d++){
 if(d===start){e.setMode(mode);ws=e.inspect().hydrology;}if(d===end)e.setMode('normal');
 e.step();const x=e.inspect(),f=x.services.food,l=x.services.fiber,ok=f.lastHarvest>=f.lastDemand-1e-10&&l.lastHarvest>=l.lastDemand-1e-10;
 peak=Math.max(peak,Math.abs(x.conservationError));
 if(x.harvestViolation||peak>1e-8||x.hydrology.peakError>1e-7||e.plots.some(p=>['structure','tissue','nutrient','detritus','water','understory'].some(k=>!Number.isFinite(p[k]??0)||(p[k]??0)<-1e-10)||p.structure+p.tissue+(p.understory??0)>1+1e-10))throw Error('understory invariant');
 if(d>=730&&d<1095){food+=f.lastHarvest;fiber+=l.lastHarvest;joint+=ok?1:0;}
 if(d>=start&&d<end){const p=e.plots.filter(p=>p.guild<3);distJoint+=ok?1:0;refuge+=p.filter(p=>p.water>=.3).length/p.length/180;cover+=p.reduce((a,b)=>a+(b.understory??0),0)/p.length/180;min=Math.min(min,...p.map(p=>p.structure));}
 if(d===end-1)we=x.hydrology;
 }
 results.push({treatment,timing,mode,food:food/(365*n*.0005),fiber:fiber/(365*n*.0003),joint,distJoint,refuge,cover,minStructure:min,evap:we.evap-ws.evap,outflow:we.outflow-ws.outflow,peakError:peak,waterError:e.inspect().hydrology.peakError});
 }
 return {schema:'sylva-understory/v1',sites:n,days:1460,results};
}
