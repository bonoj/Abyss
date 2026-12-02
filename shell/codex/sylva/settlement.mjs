import {createTissueEcology} from './tissues.mjs';
import {atlasSites} from './atlas-fixture.mjs';
import {PANTRY} from './pantry.mjs';
import {stewardshipPolicy} from './stewardship.mjs';
// Abstract consumer units, not human caloric or housing estimates.
// Commissioning consumes fiber; each delivered portion retires after 730 days,
// generating an equal replacement obligation. Annual maintenance is separate.
export function createSettlement(sites,{layout='tuber',population=1,pattern='reference',phasing='synchronized'}={}){
 const n=sites.length,selected=new Set([1,2].flatMap(g=>sites.map((s,i)=>({s,i})).filter(x=>x.s.guild===g).filter((_,i)=>i%2===0).slice(0,18).map(x=>x.i)));
 const planted=sites.map((s,i)=>({...s,guild:layout==='tuber'&&selected.has(i)?6:s.guild}));
 const catalog=PANTRY.map((g,i)=>i===1?{...g,accessStart:0,accessEnd:364}:g);
 const scale=population*.01,daily=.0003*scale*n,construction=365*daily,maintenance=182.5*daily;
 const demand={food:0,fiber:0};
 const ecology=createTissueEcology(planted,{extraGuilds:catalog,harvestPolicy:layout==='tuber'?stewardshipPolicy('perishable-first'):null,demand,materialResidence:{foodDays:7,fiberDays:730}});
 const queue=[],retirements=new Map(),totals=Object.fromEntries(['construction','maintenance','replacement'].map(k=>[k,{requested:0,fulfilled:0,missed:0,matured:0,onTime:0}]));
 // Five 180-day events over the ten occupied years; held-out pattern changes season and order.
 const events=Array.from({length:5},(_,i)=>({start:730+i*730+(pattern==='reference'?80:170),mode:(pattern==='reference'?['drought','cold','heat','drought','heat']:['heat','drought','cold','heat','drought'])[i]}));
 let day=0,backlog=0,foodGaps=0,foodStreak=0,longestFoodGap=0,foodDemand=0,foodHarvest=0,peakBacklog=0,peakAge=0,peakError=0,minN=Infinity,peakStock=0,activeStructure=0,retired=0,commissioned=0,maintenanceStock=0,maintenanceReturns=new Map(),last=null;
 const years=[];let structureGapDays=0,structureDeficit=0,firstCommissioned=null;
 function request(kind,amount){if(amount<=0)return;const q={kind,day,left:amount,amount,deadline:day+180};queue.push(q);totals[kind].requested+=amount;backlog+=amount;}
 function step(){
 const d=day,occupied=d>=730,season=d%365;
 const event=events.find(e=>d>=e.start&&d<e.start+180);ecology.setMode(event?.mode??'normal');
 if(occupied){
 demand.food=.0005*scale;
 const due=retirements.get(d)??0;if(due){retirements.delete(d);activeStructure-=due;retired+=due;request('replacement',due);}
 const m=maintenanceReturns.get(d)??0;if(m){maintenanceReturns.delete(d);maintenanceStock-=m;}
 const age=d-730;
 if(phasing==='staggered'){
  if(age<365&&[0,91,182,273].includes(age))request('construction',construction/4);
 }else if(d===730)request('construction',construction);
 if(phasing==='synchronized'){if(age%365===0)request('maintenance',maintenance);}
 else if([0,91,182,273].includes(age%365))request('maintenance',maintenance/4);
 const urgent=queue.some(q=>q.left>1e-12&&d-q.day>=150);
 demand.fiber=((season>=80&&season<=300)||urgent?Math.min(Math.max(0,backlog),4*daily):0)/n;
 }
 ecology.step();last=ecology.inspect();const f=last.services.food,l=last.services.fiber,m=last.materialCirculation;
 peakError=Math.max(peakError,Math.abs(last.conservationError));
 if(last.harvestViolation||peakError>1e-8||Math.abs(m.error)>1e-8||last.hydrology.peakError>1e-6||ecology.plots.some(p=>['structure','tissue','nutrient','detritus','water'].some(k=>!Number.isFinite(p[k])||p[k]<-1e-10)))throw Error('settlement ecology invariant');
 if(occupied){
 foodDemand+=f.lastDemand;foodHarvest+=f.lastHarvest;const gap=f.lastHarvest<f.lastDemand-1e-10;
 foodGaps+=gap?1:0;foodStreak=gap?foodStreak+1:0;longestFoodGap=Math.max(longestFoodGap,foodStreak);
 minN=Math.min(minN,...ecology.plots.map(p=>p.nutrient));peakStock=Math.max(peakStock,m.stock.food+m.stock.fiber);
 let supply=l.lastHarvest;
 for(const q of queue){const take=Math.min(q.left,supply);q.left-=take;supply-=take;backlog-=take;totals[q.kind].fulfilled+=take;
 if(q.kind==='maintenance'){maintenanceStock+=take;maintenanceReturns.set(d+730,(maintenanceReturns.get(d+730)??0)+take);}
 else{activeStructure+=take;if(q.kind==='construction')commissioned+=take;retirements.set(d+730,(retirements.get(d+730)??0)+take);}
 if(supply<=0)break;}
 // Keep settled requests until their deadline so matured denominator is complete.
 for(const q of queue)if(q.deadline===d){totals[q.kind].matured+=q.amount;totals[q.kind].missed+=q.left;totals[q.kind].onTime+=q.amount-q.left;}
 for(let i=queue.length-1;i>=0;i--)if(queue[i].deadline<=d&&queue[i].left<=1e-12)queue.splice(i,1);
 const sum=key=>Object.values(totals).reduce((a,t)=>a+t[key],0);
 if(supply>1e-10||Math.abs(sum('requested')-sum('fulfilled')-backlog)>1e-8||Math.abs(activeStructure+maintenanceStock-m.stock.fiber)>1e-8||activeStructure< -1e-10)throw Error('settlement obligations');
 if(phasing!=='synchronized'){if(firstCommissioned===null&&commissioned>=construction-1e-10)firstCommissioned=d+1;if(d>=1095){const gap=Math.max(0,construction-activeStructure);structureGapDays+=gap>1e-10?1:0;structureDeficit+=gap;}}
 peakBacklog=Math.max(peakBacklog,backlog);peakAge=Math.max(peakAge,...queue.filter(q=>q.left>1e-12).map(q=>d-q.day),0);
 if((d-730+1)%365===0)years.push({year:(d-730+1)/365,foodGaps,foodHarvest,foodDemand,backlog,matured:sum('matured'),missed:sum('missed'),activeStructure,materialStock:m.stock,soilN:last.pools.nutrient});
 }
 day++;
 }
 function inspect(){const pending=queue.filter(q=>q.deadline>=day).reduce((a,q)=>a+q.left,0),overdue=queue.filter(q=>q.deadline<day).reduce((a,q)=>a+q.left,0),sum=key=>Object.values(totals).reduce((a,t)=>a+t[key],0);
 return {schema:'sylva-settlement/v1',day,layout,population,scale,pattern,events,foodGaps,longestFoodGap,foodService:foodDemand?foodHarvest/foodDemand:null,totals:JSON.parse(JSON.stringify(totals)),matured:sum('matured'),missed:sum('missed'),pending,overdue,backlog,peakBacklog,peakAge,activeStructure,commissioned,retired,maintenanceStock,constructionTarget:construction,...(phasing==='synchronized'?{}:{phasing,firstCommissioned,structureGapDays,structureDeficit}),peakStock,minN:Number.isFinite(minN)?minN:null,peakError,waterError:last?.hydrology.peakError??0,years:JSON.parse(JSON.stringify(years)),feasible:day>=4380&&foodGaps===0&&sum('missed')<1e-10&&overdue<1e-10&&commissioned>=construction-1e-10};}
 return {ecology,step,inspect};
}
export function settlementTrial(){
 const sites=atlasSites(),results=[];
 for(const layout of ['current','tuber'])for(const population of [1,5,10,25])for(const pattern of ['reference','shifted']){
 const s=createSettlement(sites,{layout,population,pattern});for(let d=0;d<4380;d++)s.step();results.push(s.inspect());
 }
 return {schema:'sylva-settlement-trial/v1',sites:sites.length,days:4380,establishmentDays:730,results};
}
