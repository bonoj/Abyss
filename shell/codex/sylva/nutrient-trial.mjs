import {createTissueEcology} from './tissues.mjs';
import {atlasSites} from './atlas-fixture.mjs';
import {PANTRY} from './pantry.mjs';
import {stewardshipPolicy} from './stewardship.mjs';
export function nutrientTrial(){
 const sites=atlasSites(),n=sites.length,selected=new Set([1,2].flatMap(g=>sites.map((s,i)=>({s,i})).filter(x=>x.s.guild===g).filter((_,i)=>i%2===0).slice(0,18).map(x=>x.i)));
 const results=[];
 for(const layout of ['current','tuber'])for(const exchange of ['none','abiotic','biotic'])for(const timing of ['reference','shifted'])for(const mode of ['normal','drought','cold','heat']){
 const planted=sites.map((s,i)=>({...s,guild:layout==='tuber'&&selected.has(i)?6:s.guild}));
 const catalog=PANTRY.map((g,i)=>i===1?{...g,accessStart:0,accessEnd:364}:g);
 const e=createTissueEcology(planted,{extraGuilds:catalog,harvestPolicy:layout==='tuber'?stewardshipPolicy('perishable-first'):null,nutrientExchange:exchange==='none'?null:exchange});
 const start=timing==='reference'?810:900,end=start+180;
 let food=0,fiber=0,joint=0,streak=0,longest=0,peak=0,recovery=null,rs=0,distFood=0,minN=Infinity,limitedDays=0;
 for(let d=0;d<1460;d++){
 if(d===start)e.setMode(mode);if(d===end)e.setMode('normal');
 e.step();const x=e.inspect(),f=x.services.food,l=x.services.fiber,ok=f.lastHarvest>=f.lastDemand-1e-10,both=ok&&l.lastHarvest>=l.lastDemand-1e-10;
 peak=Math.max(peak,Math.abs(x.conservationError));
 if(x.harvestViolation||peak>1e-8||x.hydrology.peakError>1e-7||e.plots.some(p=>['structure','tissue','nutrient','detritus','water'].some(k=>!Number.isFinite(p[k])||p[k]<-1e-10)))throw Error('nutrient invariant');
 if(d>=730&&d<1095){food+=f.lastHarvest;fiber+=l.lastHarvest;joint+=both?1:0;streak=ok?0:streak+1;longest=Math.max(longest,streak);const m=Math.min(...e.plots.map(p=>p.nutrient));minN=Math.min(minN,m);if(m<.01)limitedDays++;}
 if(d>=start&&d<end)distFood+=f.lastHarvest;
 if(d>=end&&recovery===null){rs=both?rs+1:0;if(rs===30)recovery=d-end-29;}
 }
 const x=e.inspect(),q=x.nutrientExchange;
 if(q&&Math.abs(q.donated.reduce((a,b)=>a+b,0)-q.received.reduce((a,b)=>a+b,0)-q.exported)>1e-7)throw Error('flux ledger');
 results.push({layout,exchange,timing,mode,food:food/(365*n*.0005),fiber:fiber/(365*n*.0003),joint,longestDeficit:longest,distFood:distFood/(180*n*.0005),minN,limitedDays,recovery,pools:x.pools,exchangeLedger:q??null,peakError:peak,waterError:x.hydrology.peakError});
 }
 return {schema:'sylva-nutrients/v1',sites:n,days:1460,results};
}
