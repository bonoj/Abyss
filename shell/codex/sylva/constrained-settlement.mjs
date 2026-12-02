import {createConstrainedCarrier} from './constrained-carrier.mjs';
import {createCausalSettlement} from './causal-settlement.mjs';
import {createRenewalSettlement} from './renewal.mjs';
import {createTissueEcology} from './tissues.mjs';
import {atlasSites} from './atlas-fixture.mjs';
import {PANTRY} from './pantry.mjs';
import {stewardshipPolicy} from './stewardship.mjs';
// Deterministic retirement is known; future weather is not. No new stock.
export function createConstrainedSettlement(sites,{layout='tuber',population=1,pattern='reference',lead=90,carrierOptions={}}={}){
 if(![0,90,180].includes(lead))throw Error('invalid lead');
 const n=sites.length,selected=new Set([1,2].flatMap(g=>sites.map((s,i)=>({s,i})).filter(x=>x.s.guild===g).filter((_,i)=>i%2===0).slice(0,18).map(x=>x.i)));
 const planted=sites.map((s,i)=>({...s,guild:layout==='tuber'&&selected.has(i)?6:s.guild}));
 const catalog=PANTRY.map((g,i)=>i===1?{...g,accessStart:0,accessEnd:364}:g);
 const scale=population*.01,daily=.0003*scale*n,target=365*daily,maintenance=182.5*daily;
 const carrier=createConstrainedCarrier(carrierOptions),requests=new Map();let requestId=0;
 const demand={food:0,fiber:0},queue=[],retire=new Map(),release=new Map(),activate=new Map(),maintReturn=new Map();
 const totals=Object.fromEntries(['construction','maintenance','replacement'].map(k=>[k,{requested:0,fulfilled:0,matured:0,missed:0}]));
 let day=0,active=0,staged=0,maint=0,commissioned=0,backlog=0,foodGaps=0,structureGapDays=0,structureDeficit=0,peakStaged=0,peakError=0,minN=Infinity,last=null,firstCommissioned=null;
 let plan=[],cursor=0;
 const add=(map,key,v)=>map.set(key,(map.get(key)??0)+v);
 const pop=(map,key)=>{const v=map.get(key)??0;map.delete(key);return v;};
 function request(kind,amount,activation,deadline){if(amount<=0)return;const q={id:requestId++,kind,amount,left:amount,reserved:0,activation,deadline};queue.push(q);requests.set(q.id,q);totals[kind].requested+=amount;backlog+=amount;}
 function install(amount,at){if(amount<=0)return;add(retire,at+730,amount);add(release,at+730-lead,amount);}
 function credit(q,take,d){
  if(take<=0)return;
  if(take>q.left+1e-10)throw Error('duplicate fulfillment');
  q.left-=take;backlog-=take;totals[q.kind].fulfilled+=take;
  if(q.kind==='maintenance'){maint+=take;add(maintReturn,d+730,take);}
  else if(q.activation>d){staged+=take;add(activate,q.activation,take);}
  else{active+=take;install(take,d);if(q.kind==='construction')commissioned+=take;}
 }
 function arrivals(harvestDay,d){
  for(const e of carrier.arrive(harvestDay)){const q=requests.get(e.requestId);if(!q||q.reserved+1e-10<e.quantity)throw Error('unreserved arrival '+JSON.stringify({d,e,q}));q.reserved-=e.quantity;credit(q,e.quantity,d);}
 }
 function fiberActivation(h,harvestDay,p){
 let remaining=h,parts=[],allocation=[];const arrival=carrier.arrivalFor(p,h,harvestDay);
 while(remaining>0&&cursor<plan.length){const entry=plan[cursor],q=entry.q,take=Math.min(entry.left,remaining);entry.left-=take;remaining-=take;
 if(take>0){q.reserved+=take;allocation.push({quantity:take,requestId:q.id});parts.push({amount:take,activation:Math.max(arrival,q.activation+1),kind:q.kind});}
 if(entry.left<=1e-15)cursor++;}
 if(remaining>1e-10)throw Error('unplanned fiber');if(remaining>0)parts.push({amount:remaining,activation:arrival,kind:'roundoff'});
 carrier.dispatch(p,h,harvestDay,allocation);return parts;
 }
 const ecology=createTissueEcology(planted,{extraGuilds:catalog,harvestPolicy:layout==='tuber'?stewardshipPolicy('perishable-first'):null,demand,fiberPolicy:(p,c,n)=>carrier.allocate(p,c,n,day+1),materialResidence:{foodDays:7,fiberDays:730,fiberActivation}});
 const events=Array.from({length:5},(_,i)=>({start:730+i*730+(pattern==='reference'?80:170),mode:(pattern==='reference'?['drought','cold','heat','drought','heat']:['heat','drought','cold','heat','drought'])[i]}));
 function step(){
 const d=day,occupied=d>=730,season=d%365;
 const event=events.find(e=>d>=e.start&&d<e.start+180);ecology.setMode(event?.mode??'normal');
 if(occupied){
 demand.food=.0005*scale;
 active-=pop(retire,d);const activated=pop(activate,d);staged-=activated;active+=activated;install(activated,d);
 maint-=pop(maintReturn,d);
 arrivals(d+1,d);
 const due=pop(release,d);if(due)request('replacement',due,d+lead,d+(lead||180));
 if(d===730)request('construction',target,d,d+180);
 if([0,91,182,273].includes((d-730)%365))request('maintenance',maintenance/4,d,d+180);
 queue.sort((a,b)=>a.deadline-b.deadline);
 const urgent=queue.some(q=>q.left-q.reserved>1e-12&&q.deadline-d<=30);
 const unreserved=queue.reduce((a,q)=>a+Math.max(0,q.left-q.reserved),0);
 demand.fiber=((season>=80&&season<=300)||urgent?Math.min(unreserved,4*daily):0)/n;
 plan=queue.map(q=>({q,left:Math.max(0,q.left-q.reserved)}));cursor=0;
 }
 ecology.step();last=ecology.inspect();const f=last.services.food,l=last.services.fiber,m=last.materialCirculation;
 peakError=Math.max(peakError,Math.abs(last.conservationError));
 if(last.harvestViolation||peakError>1e-8||Math.abs(m.error)>1e-8||last.hydrology.peakError>1e-6||ecology.plots.some(p=>['structure','tissue','nutrient','detritus','water'].some(k=>!Number.isFinite(p[k])||p[k]<-1e-10)))throw Error('renewal ecology invariant');
 if(occupied){
 foodGaps+=f.lastHarvest<f.lastDemand-1e-10?1:0;minN=Math.min(minN,...ecology.plots.map(p=>p.nutrient));
 arrivals(d+1,d);
 const transport=carrier.inspect(d+1),reserved=queue.reduce((a,q)=>a+q.reserved,0);
 if(Math.abs(reserved-transport.stock)>1e-8||queue.some(q=>q.reserved< -1e-10||q.reserved>q.left+1e-10))throw Error('reservation ledger');
 for(const q of queue)if(q.deadline===d){totals[q.kind].matured+=q.amount;totals[q.kind].missed+=q.left;}
 for(let i=queue.length-1;i>=0;i--)if(queue[i].deadline<=d&&queue[i].left<=1e-12&&queue[i].reserved<=0){requests.delete(queue[i].id);queue.splice(i,1);}
 const sum=k=>Object.values(totals).reduce((a,t)=>a+t[k],0);
 if(Math.abs(sum('requested')-sum('fulfilled')-backlog)>1e-8||Math.abs(active+staged+maint+transport.stock-m.stock.fiber)>1e-8||active< -1e-10||staged< -1e-10||active>target+1e-8)throw Error('renewal ledger');
 if(firstCommissioned===null&&commissioned>=target-1e-10)firstCommissioned=d+1;
 if(d>=1095){const deficit=Math.max(0,target-active);structureGapDays+=deficit>1e-10?1:0;structureDeficit+=deficit;}
 peakStaged=Math.max(peakStaged,staged);
 }
 day++;
 }
 function inspect(){const matured=Object.values(totals).reduce((a,t)=>a+t.matured,0),missed=Object.values(totals).reduce((a,t)=>a+t.missed,0);return {day,layout,population,pattern,lead,transit:carrier.inspect(day),foodGaps,structureGapDays,structureDeficit,active,staged,maint,peakStaged,target,commissioned,firstCommissioned,backlog,matured,missed,totals:JSON.parse(JSON.stringify(totals)),minN:Number.isFinite(minN)?minN:null,peakError,waterError:last?.hydrology.peakError??0,feasible:day>=4380&&foodGaps===0&&structureGapDays===0&&missed<1e-10&&commissioned>=target-1e-10};}
 return {ecology,step,inspect,transportSnapshot:carrier.snapshot,fleetInspect:()=>carrier.fleetInspect(day)};
}
export function constrainedTrial(){
 const sites=atlasSites(),results=[];
 for(const pattern of ['reference','shifted'])for(const mode of ['instant','tagged','zero','small','standard','wide','rotating']){
 const opts=mode==='zero'?{capacity:0,queueLimit:4}:mode==='small'?{capacity:.001,queueLimit:2}:mode==='standard'?{capacity:.004,queueLimit:4}:mode==='wide'?{capacity:.004,queueLimit:12}:{capacity:.004,queueLimit:4,selection:'round-robin'};
 const s=mode==='instant'?createRenewalSettlement(sites,{pattern}):mode==='tagged'?createCausalSettlement(sites,{pattern}):createConstrainedSettlement(sites,{pattern,carrierOptions:opts});
 for(let d=0;d<4380;d++)s.step();const x=s.inspect(),e=s.ecology.inspect();
 if(!['instant','tagged'].includes(mode)){if(Math.abs(e.services.fiber.harvest-x.transit.extracted)>1e-8||Math.abs(Object.values(x.totals).reduce((a,v)=>a+v.fulfilled,0)-x.transit.delivered)>1e-8)throw Error('bypass');if(mode==='zero'&&(x.transit.extracted!==0||x.active!==0||x.commissioned!==0))throw Error('zero capacity');}
 results.push({mode,pattern,settlement:x,fiberHarvest:e.services.fiber.harvest,foodHarvest:e.services.food.harvest});}
 return {schema:'sylva-constrained/v1',days:4380,results};
}
