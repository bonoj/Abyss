import {createTissueEcology} from './tissues.mjs';
// Fixed counts; deterministic pair swaps optimize only geometric proxies, never trial outcomes.
export function placeGuilds(sites,kind){
 const a=sites.map(s=>s.guild),n=a.length;
 if(kind==='interleaved')return sites.map(s=>({...s}));
 const lo=Math.min(...sites.map(s=>s.elevation)),hi=Math.max(...sites.map(s=>s.elevation));
 const z=sites.map(s=>(s.elevation-lo)/Math.max(hi-lo,1e-9));
 const target=[.40,.10,.85,.05,.95];
 const edges=[];for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(Math.hypot(sites[i].x-sites[j].x,sites[i].z-sites[j].z)<=1.55)edges.push([i,j]);
 function score(){
 let v=0;
 if(kind!=='adjacency')for(let i=0;i<n;i++)v-=Math.abs(z[i]-target[a[i]])/n;
 if(kind!=='elevation')for(const [i,j] of edges)if((a[i]<3)!==(a[j]<3))v+=1/Math.max(1,edges.length);
 return v;
 }
 let best=score();
 for(let sweep=0;sweep<8;sweep++){
 let changed=false;
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(a[i]!==a[j]){
 [a[i],a[j]]=[a[j],a[i]];const v=score();
 if(v>best+1e-12){best=v;changed=true}else [a[i],a[j]]=[a[j],a[i]];
 }
 if(!changed)break;
 }
 return sites.map((s,i)=>({...s,guild:a[i]}));
}
export function placementTrial(){
 const sites=Array.from({length:60},(_,i)=>({x:i%10,z:Math.floor(i/10),elevation:(i%10)*.22+Math.floor(i/10)*.08,guild:i%5}));
 const results=[];
 for(const layout of ['interleaved','elevation','adjacency','combined']){
 const placed=placeGuilds(sites,layout);
 if([0,1,2,3,4].some(g=>placed.filter(p=>p.guild===g).length!==12))throw Error('count mismatch');
 for(const timing of ['reference','held-out'])for(const mode of ['normal','drought','cold','heat']){
 const e=createTissueEcology(placed), start=timing==='reference'?810:900;
 let food=0,fiber=0,jointDays=0,minStructure=Infinity,peakError=0,waterStart=null,waterEnd=null;
 for(let d=0;d<1460;d++){
 if(d===start)e.setMode(mode);if(d===start+180)e.setMode('normal');
 if(d===730)waterStart=e.inspect().hydrology;
 e.step();const x=e.inspect();peakError=Math.max(peakError,Math.abs(x.conservationError));
 if(x.harvestViolation||peakError>1e-8||x.hydrology.peakError>1e-7||e.plots.some(p=>['structure','tissue','nutrient','detritus','water'].some(k=>!Number.isFinite(p[k])||p[k]<-1e-10)))throw Error('placement invariant');
 if(d>=730&&d<1095){food+=x.services.food.lastHarvest;fiber+=x.services.fiber.lastHarvest;jointDays+=x.services.food.lastHarvest>=x.services.food.lastDemand-1e-10&&x.services.fiber.lastHarvest>=x.services.fiber.lastDemand-1e-10?1:0;minStructure=Math.min(minStructure,...e.plots.map(p=>p.structure));waterEnd=x.hydrology;}
 }
 results.push({layout,timing,mode,food:food/(365*.03),fiber:fiber/(365*.018),jointDays,minStructure,evap:waterEnd.evap-waterStart.evap,outflow:waterEnd.outflow-waterStart.outflow,peakError,waterError:e.inspect().hydrology.peakError,assignment:placed.map(p=>p.guild)});
 }
 }
 return {schema:'sylva-placement/v1',sites:60,days:1460,results};
}
