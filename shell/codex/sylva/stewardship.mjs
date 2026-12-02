import {createTissueEcology} from './tissues.mjs';
import {atlasSites} from './atlas-fixture.mjs';
import {PANTRY} from './pantry.mjs';
// Calendar-only floor, fixed before trials. No access to future weather.
export function stewardshipPolicy(kind){
 return (plots,caps,need,season,tissues)=>{
  const amounts=caps.map(()=>0);let remaining=Math.max(0,need);
  const allocate=(indices,limits)=>{
   const total=indices.reduce((a,i)=>a+limits[i],0),take=Math.min(remaining,total);
   if(total>0)for(const i of indices)amounts[i]+=take*limits[i]/total;
   remaining-=take;
  };
  const all=plots.map((_,i)=>i);
  if(kind==='proportional'){allocate(all,caps);return amounts;}
  const perish=all.filter(i=>plots[i].guild!==6),reserve=all.filter(i=>plots[i].guild===6);
  allocate(perish,caps);
  // Hold a declining fraction of capacity from autumn through spring;
  // during summer use only surplus above the rebuilt reserve target.
  const progress=((season-250+365)%365)/365;
  const floor=kind==='seasonal-floor'?.08*(1-progress):0;
  const limits=caps.map((v,i)=>Math.min(v,Math.max(0,plots[i].tissue-floor)));
  allocate(reserve,limits);return amounts;
 };
}
export function stewardshipTrial(){
 const sites=atlasSites(),n=sites.length;
 const selected=new Set([1,2].flatMap(g=>sites.map((s,i)=>({s,i})).filter(x=>x.s.guild===g).filter((_,i)=>i%2===0).slice(0,18).map(x=>x.i)));
 const planted=sites.map((s,i)=>({...s,guild:selected.has(i)?6:s.guild}));
 for(const kind of ['proportional','perishable-first','seasonal-floor']){
  const p=stewardshipPolicy(kind),plots=[{guild:1,tissue:.01},{guild:6,tissue:.03}],caps=[.005,.01];
  if(p(plots,caps,0,300,[]).some(v=>v!==0)||p(plots,caps,1,300,[]).some((v,i)=>v<0||v>caps[i]+1e-12))throw Error('policy edge case');
 }
 const results=[];
 for(const policy of ['proportional','perishable-first','seasonal-floor'])for(const access of ['winter','year-round'])for(const timing of ['reference','shifted'])for(const mode of ['normal','drought','cold','heat']){
 const catalog=PANTRY.map((g,i)=>i===1?{...g,accessStart:access==='winter'?250:0,accessEnd:access==='winter'?85:364}:g);
 const e=createTissueEcology(planted,{extraGuilds:catalog,harvestPolicy:stewardshipPolicy(policy)}),start=timing==='reference'?810:900,end=start+180;
 let food=0,fiber=0,joint=0,streak=0,longest=0,minReserve=Infinity,maxReserve=0,peak=0,distFood=0,recovery=null,rs=0,shedStart=0,shedEnd=0,unusedEnd=0;
 const seasonal=Array.from({length:4},()=>({food:0,days:0}));
 for(let d=0;d<1460;d++){
 if(d===start)e.setMode(mode);if(d===end)e.setMode('normal');
 if(d===730)shedStart=e.inspect().foodShed;
 e.step();const x=e.inspect(),f=x.services.food,l=x.services.fiber,ok=f.lastHarvest>=f.lastDemand-1e-10,both=ok&&l.lastHarvest>=l.lastDemand-1e-10;
 peak=Math.max(peak,Math.abs(x.conservationError));
 if(x.harvestViolation||peak>1e-8||x.hydrology.peakError>1e-7||e.plots.some(p=>['structure','tissue','nutrient','detritus','water'].some(k=>!Number.isFinite(p[k])||p[k]<-1e-10)))throw Error('stewardship invariant');
 if(d>=730&&d<1095){food+=f.lastHarvest;fiber+=l.lastHarvest;joint+=both?1:0;streak=ok?0:streak+1;longest=Math.max(longest,streak);const s=seasonal[Math.floor((d-730)*4/365)];s.food+=f.lastHarvest;s.days++;const stock=e.plots.filter(p=>p.guild===6).reduce((a,p)=>a+p.tissue,0);minReserve=Math.min(minReserve,stock);maxReserve=Math.max(maxReserve,stock);shedEnd=x.foodShed;unusedEnd=stock;}
 if(d>=start&&d<end)distFood+=f.lastHarvest;
 if(d>=end&&recovery===null){rs=both?rs+1:0;if(rs===30)recovery=d-end-29;}
 }
 results.push({policy,access,timing,mode,food:food/(365*n*.0005),fiber:fiber/(365*n*.0003),joint,longestDeficit:longest,worstSeason:Math.min(...seasonal.map(s=>s.food/(s.days*n*.0005))),distFood:distFood/(180*n*.0005),minReserve,maxReserve,unusedEnd,foodShed:shedEnd-shedStart,recovery,peakError:peak,waterError:e.inspect().hydrology.peakError});
 }
 return {schema:'sylva-stewardship/v1',sites:n,days:1460,results};
}
