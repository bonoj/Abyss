import {createTissueEcology} from './tissues.mjs';
import {atlasSites} from './atlas-fixture.mjs';
import {PANTRY} from './pantry.mjs';
// Factorial ablation; reserve is living tissue, never an external store.
export function reserveTrial(){
 const sites=atlasSites(),n=sites.length;
 const selected=new Set([1,2].flatMap(g=>sites.map((s,i)=>({s,i})).filter(x=>x.s.guild===g).filter((_,i)=>i%2===0).slice(0,18).map(x=>x.i)));
 const planted=sites.map((s,i)=>({...s,guild:selected.has(i)?6:s.guild}));
 const results=[];
 for(const decay of [.0015,.009])for(const access of ['winter','year-round'])for(const propaguleCap of [0,.04])for(const timing of ['reference','shifted'])for(const mode of ['normal','drought','cold','heat']){
 const catalog=PANTRY.map((g,i)=>i===1?{...g,decay,propaguleCap,accessStart:access==='winter'?250:0,accessEnd:access==='winter'?85:364}:g);
 const e=createTissueEcology(planted,{extraGuilds:catalog}),start=timing==='reference'?810:900,end=start+180;
 const seasonal=Array.from({length:4},()=>({food:0,days:0}));
 let food=0,fiber=0,joint=0,streak=0,longest=0,minReserve=Infinity,minStructure=Infinity,peak=0,recovery=null,recoveryStreak=0,distFood=0,distJoint=0;
 for(let d=0;d<1460;d++){
 if(d===start)e.setMode(mode);if(d===end)e.setMode('normal');
 e.step();const x=e.inspect(),f=x.services.food,l=x.services.fiber,ok=f.lastHarvest>=f.lastDemand-1e-10,both=ok&&l.lastHarvest>=l.lastDemand-1e-10;
 peak=Math.max(peak,Math.abs(x.conservationError));
 if(x.harvestViolation||peak>1e-8||x.hydrology.peakError>1e-7||e.plots.some(p=>['structure','tissue','nutrient','detritus','water','propagule'].some(k=>!Number.isFinite(p[k]??0)||(p[k]??0)<-1e-10)||p.structure+p.tissue+(p.propagule??0)>1+1e-10))throw Error('reserve invariant');
 if(d>=730&&d<1095){food+=f.lastHarvest;fiber+=l.lastHarvest;joint+=both?1:0;streak=ok?0:streak+1;longest=Math.max(longest,streak);const s=seasonal[Math.floor((d-730)*4/365)];s.food+=f.lastHarvest;s.days++;}
 if(d>=start&&d<end){distFood+=f.lastHarvest;distJoint+=both?1:0;const ps=e.plots.filter(p=>p.guild===6);minReserve=Math.min(minReserve,...ps.map(p=>p.propagule??0));minStructure=Math.min(minStructure,...ps.map(p=>p.structure));}
 if(d>=end&&recovery===null){recoveryStreak=both?recoveryStreak+1:0;if(recoveryStreak===30)recovery=d-end-29;}
 }
 const x=e.inspect();results.push({decay,access,propaguleCap,timing,mode,food:food/(365*n*.0005),fiber:fiber/(365*n*.0003),joint,longestDeficit:longest,worstSeason:Math.min(...seasonal.map(s=>s.food/(s.days*n*.0005))),distFood:distFood/(180*n*.0005),distJoint,minReserve,minStructure,finalReserve:x.pools.propagule??0,recovery,peakError:peak,waterError:x.hydrology.peakError});
 }
 return {schema:'sylva-reserve/v1',sites:n,days:1460,results};
}
