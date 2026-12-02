import {createTissueEcology} from './tissues.mjs';
import {atlasSites} from './atlas-fixture.mjs';
import {PANTRY} from './pantry.mjs';
import {stewardshipPolicy} from './stewardship.mjs';
export function materialTrial(){
 const sites=atlasSites(),n=sites.length,selected=new Set([1,2].flatMap(g=>sites.map((s,i)=>({s,i})).filter(x=>x.s.guild===g).filter((_,i)=>i%2===0).slice(0,18).map(x=>x.i)));
 const results=[];
 for(const layout of ['current','tuber'])for(const scale of [.01,.25])for(const residence of ['immediate','food-delay','durable'])for(const timing of ['reference','shifted'])for(const mode of ['normal','drought','cold','heat']){
 const planted=sites.map((s,i)=>({...s,guild:layout==='tuber'&&selected.has(i)?6:s.guild}));
 const catalog=PANTRY.map((g,i)=>i===1?{...g,accessStart:0,accessEnd:364}:g);
 const demand={food:.0005*scale,fiber:.0003*scale},daily=demand.fiber*n;
 const e=createTissueEcology(planted,{extraGuilds:catalog,harvestPolicy:layout==='tuber'?stewardshipPolicy('perishable-first'):null,demand,materialResidence:{foodDays:residence==='immediate'?0:7,fiberDays:residence==='durable'?730:0}});
 const start=timing==='reference'?810:900,end=start+180,queue=[];
 let requested=0,fulfilled=0,backlog=0,missed=0,foodGaps=0,drainFoodGaps=0,peakError=0,minN=Infinity,peakInUse=0,atHorizon=null,closedDay=null;
 for(let d=0;d<1640;d++){
 if(d===start)e.setMode(mode);if(d===end)e.setMode('normal');
 if(d>=730){
 if(d<1460){queue.push({day:d,left:daily,missed:false});requested+=daily;backlog+=daily;}
 const urgent=queue.some(q=>q.left>1e-12&&d-q.day>=150),open=d%365>=80&&d%365<=300;
 demand.fiber=(open||urgent?Math.min(Math.max(0,backlog),4*daily):0)/n;
 }
 e.step();const x=e.inspect(),f=x.services.food,l=x.services.fiber,m=x.materialCirculation;
 peakError=Math.max(peakError,Math.abs(x.conservationError));
 if(x.harvestViolation||peakError>1e-8||Math.abs(m.error)>1e-8||x.hydrology.peakError>1e-7||Object.values(m.stock).some(v=>v< -1e-10)||e.plots.some(p=>['structure','tissue','nutrient','detritus','water'].some(k=>!Number.isFinite(p[k])||p[k]<-1e-10)))throw Error('material invariant');
 if(d<730)continue;
 if(f.lastHarvest<f.lastDemand-1e-10){if(d<1460)foodGaps++;else drainFoodGaps++;}
 minN=Math.min(minN,...e.plots.map(p=>p.nutrient));peakInUse=Math.max(peakInUse,m.stock.food+m.stock.fiber);
 let supply=l.lastHarvest;
 for(const q of queue){const take=Math.min(q.left,supply);q.left-=take;supply-=take;fulfilled+=take;backlog-=take;if(supply<=0)break;}
 if(supply>1e-10||backlog< -1e-10||Math.abs(requested-fulfilled-backlog)>1e-8)throw Error('obligation conservation');
 for(const q of queue)if(!q.missed&&d-q.day>=180&&q.left>1e-12){q.missed=true;missed+=q.left;}
 while(queue.length&&queue[0].left<=1e-12)queue.shift();
 if(d===1459)atHorizon={backlog,stock:m.stock,fulfilled};
 if(d>=1459&&closedDay===null&&backlog<1e-10)closedDay=d+1;
 }
 const x=e.inspect();
 results.push({layout,scale,residence,timing,mode,requested,fulfilled,backlog,missed,foodGaps,drainFoodGaps,closedDay,atHorizon,minN,peakInUse,finalStock:x.materialCirculation.stock,materialLedger:x.materialCirculation,feasible:foodGaps===0&&drainFoodGaps===0&&missed<1e-10&&backlog<1e-10,peakError,waterError:x.hydrology.peakError});
 }
 return {schema:'sylva-material/v1',sites:n,days:1640,requestEnd:1460,results};
}
