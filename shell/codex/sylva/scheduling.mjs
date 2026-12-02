import {createTissueEcology} from './tissues.mjs';
import {atlasSites} from './atlas-fixture.mjs';
import {PANTRY} from './pantry.mjs';
import {stewardshipPolicy} from './stewardship.mjs';
// Obligations accrue daily, mature after 180 days, and never disappear.
// Seasonal policy can attempt at most four daily requests' worth per day.
export function schedulingTrial(){
 const sites=atlasSites(),n=sites.length,selected=new Set([1,2].flatMap(g=>sites.map((s,i)=>({s,i})).filter(x=>x.s.guild===g).filter((_,i)=>i%2===0).slice(0,18).map(x=>x.i)));
 const results=[];
 for(const layout of ['current','tuber'])for(const scale of [.01,.05,.1,.25])for(const policy of ['daily','seasonal'])for(const timing of ['reference','shifted'])for(const mode of ['normal','drought','cold','heat']){
 const planted=sites.map((s,i)=>({...s,guild:layout==='tuber'&&selected.has(i)?6:s.guild}));
 const catalog=PANTRY.map((g,i)=>i===1?{...g,accessStart:0,accessEnd:364}:g);
 const demand={food:.0005*scale,fiber:.0003*scale},daily=demand.fiber*n;
 const e=createTissueEcology(planted,{extraGuilds:catalog,harvestPolicy:layout==='tuber'?stewardshipPolicy('perishable-first'):null,demand});
 const start=timing==='reference'?810:900,end=start+180,queue=[];
 let requested=0,fulfilled=0,backlog=0,peakBacklog=0,peakAge=0,missed=0,missedRequests=0,foodGaps=0,foodHarvest=0,foodDemand=0,peakError=0;
 const years=Array.from({length:2},()=>({requested:0,fulfilled:0,foodGaps:0,deadlineMissed:0,endBacklog:0}));
 for(let d=0;d<1460;d++){
 if(d===start)e.setMode(mode);if(d===end)e.setMode('normal');
 if(d>=730){
 const y=years[Math.floor((d-730)/365)],season=d%365;
 queue.push({day:d,left:daily,missed:false});requested+=daily;backlog+=daily;y.requested+=daily;
 const urgent=queue.some(q=>q.left>1e-12&&d-q.day>=150);
 const open=season>=80&&season<=300;
 const attempt=policy==='daily'?daily:(open||urgent?Math.min(backlog,4*daily):0);
 demand.fiber=attempt/n;
 }
 e.step();const x=e.inspect(),f=x.services.food,l=x.services.fiber;
 peakError=Math.max(peakError,Math.abs(x.conservationError));
 if(x.harvestViolation||peakError>1e-8||x.hydrology.peakError>1e-7||e.plots.some(p=>['structure','tissue','nutrient','detritus','water'].some(k=>!Number.isFinite(p[k])||p[k]<-1e-10)))throw Error('schedule ecology invariant');
 if(d<730)continue;
 const y=years[Math.floor((d-730)/365)];
 foodHarvest+=f.lastHarvest;foodDemand+=f.lastDemand;
 if(f.lastHarvest<f.lastDemand-1e-10){foodGaps++;y.foodGaps++;}
 let supply=l.lastHarvest;
 for(const q of queue){const take=Math.min(q.left,supply);q.left-=take;supply-=take;fulfilled+=take;y.fulfilled+=take;backlog-=take;if(supply<=0)break;}
 if(supply>1e-10||backlog< -1e-10||Math.abs(requested-fulfilled-backlog)>1e-8)throw Error('obligation conservation');
 for(const q of queue)if(!q.missed&&d-q.day>=180&&q.left>1e-12){q.missed=true;missed+=q.left;missedRequests++;y.deadlineMissed+=q.left;}
 while(queue.length&&queue[0].left<=1e-12)queue.shift();
 peakBacklog=Math.max(peakBacklog,backlog);peakAge=Math.max(peakAge,queue.length?d-queue[0].day:0);y.endBacklog=backlog;
 }
 const overdue=queue.filter(q=>q.missed).reduce((a,q)=>a+q.left,0);
 results.push({layout,scale,policy,timing,mode,requested,fulfilled,backlog,overdue,peakBacklog,peakAge,missed,missedRequests,foodGaps,foodService:foodHarvest/foodDemand,years,feasible:foodGaps===0&&missed<1e-10&&backlog<1e-10,peakError,waterError:e.inspect().hydrology.peakError});
 }
 return {schema:'sylva-schedule/v1',sites:n,days:1460,deadlineDays:180,results};
}
