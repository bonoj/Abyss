import {createEcology,GUILDS} from './ecology.mjs';

// Same site elevations, initial pools and demand. Guild assignment is the only
// treatment variable. Disturbance: year 3 days 80–259 (180 days), then recovery.
export function baseline(){
 const sites=Array.from({length:60},(_,i)=>({elevation:(i%12)/4-.5,guild:Math.floor(i/12)}));
 const treatments=[{id:'mixed-five',assign:(s,i)=>s.guild},{id:'mixed-harvest',assign:(s,i)=>Math.floor(i/12)%3},...GUILDS.map((g,i)=>({id:g.id,assign:()=>i}))];
 const modes=['normal','drought','cold','heat'],start=730+80,end=start+180,total=1460;
 const results=[];
 for(const treatment of treatments)for(const mode of modes){
  const e=createEcology(sites.map((s,i)=>({...s,guild:treatment.assign(s,i)})));
  let previous=e.inspect(),minReserve=Infinity,peakError=0,windowGap=0,yearGap=0,yearDemand=0,recovery=null,streak=0,serviceDays=0;
  const seasons=Array.from({length:4},()=>({days:0,gapDays:0,shortfall:0,demand:0}));
  const demand=.0008*sites.length;
  for(let d=0;d<total;d++){
   if(d===start)e.setMode(mode);if(d===end)e.setMode('normal');
   e.step();const x=e.inspect(),gap=Math.max(0,x.shortfall-previous.shortfall),ok=gap<1e-10;
   peakError=Math.max(peakError,Math.abs(x.conservationError));
   if(d>=730&&d<1095){const s=seasons[Math.min(3,Math.floor((d-730)*4/365))];s.days++;s.gapDays+=!ok?1:0;s.shortfall+=gap;s.demand+=demand;yearGap+=gap;yearDemand+=demand;serviceDays+=ok?1:0;minReserve=Math.min(minReserve,x.pools.biomass/sites.length);}
   if(d>=start&&d<end)windowGap+=gap;
   if(d>=end&&recovery===null){streak=ok?streak+1:0;if(streak===30)recovery=d-end-29;}
   previous=x;
  }
  const r=v=>+v.toFixed(6);
  results.push({treatment:treatment.id,mode,yearService:r(1-yearGap/yearDemand),fullDays:serviceDays,windowService:r(1-windowGap/(demand*(end-start))),minLivingReserve:r(minReserve),recoveryDays:recovery,harvestGuilds:previous.guilds.filter((g,i)=>i<=2&&g.count>0).length,peakError,seasons:seasons.map(s=>({days:s.days,gapDays:s.gapDays,service:r(1-s.shortfall/s.demand)}))});
 }
 if(results.length!==28||results.some(x=>x.peakError>1e-8||!Number.isFinite(x.yearService)||x.yearService<-.000001||x.yearService>1.000001))throw Error('baseline invariants failed');
 return {schema:'sylva-baseline/v1',sites:60,days:total,disturbance:[start+1,end],demandPerDay:.048,results};
}
