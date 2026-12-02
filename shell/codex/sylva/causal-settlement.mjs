import {createCausalCarrier} from './causal-carrier.mjs';
import {createRenewalSettlement} from './renewal.mjs';
import {createTissueEcology} from './tissues.mjs';
import {atlasSites} from './atlas-fixture.mjs';
import {PANTRY} from './pantry.mjs';
import {stewardshipPolicy} from './stewardship.mjs';
// Deterministic retirement is known; future weather is not. No new stock.
export function createCausalSettlement(sites,{layout='tuber',population=1,pattern='reference',lead=90,carrierOptions={}}={}){
 if(![0,90,180].includes(lead))throw Error('invalid lead');
 const n=sites.length,selected=new Set([1,2].flatMap(g=>sites.map((s,i)=>({s,i})).filter(x=>x.s.guild===g).filter((_,i)=>i%2===0).slice(0,18).map(x=>x.i)));
 const planted=sites.map((s,i)=>({...s,guild:layout==='tuber'&&selected.has(i)?6:s.guild}));
 const catalog=PANTRY.map((g,i)=>i===1?{...g,accessStart:0,accessEnd:364}:g);
 const scale=population*.01,daily=.0003*scale*n,target=365*daily,maintenance=182.5*daily;
 const carrier=createCausalCarrier(carrierOptions),requests=new Map();let requestId=0;
 const demand={food:0,fiber:0},queue=[],retire=new Map(),release=new Map(),activate=new Map(),maintReturn=new Map();
 const totals=Object.fromEntries(['construction','maintenance','replacement'].map(k=>[k,{requested:0,fulfilled:0,matured:0,missed:0}]));
 let day=0,active=0,staged=0,maint=0,commissioned=0,backlog=0,foodGaps=0,structureGapDays=0,structureDeficit=0,peakStaged=0,peakError=0,minN=Infinity,last=null,firstCommissioned=null;
 let plan=[],cursor=0,immediate=new Map();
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
  for(const e of carrier.arrive(harvestDay)){const q=requests.get(e.requestId);if(!q||q.reserved+1e-10<e.quantity)throw Error('unreserved arrival');q.reserved-=e.quantity;credit(q,e.quantity,d);}
 }
 function fiberActivation(h,harvestDay,p){
  let remaining=h,parts=[];
  while(remaining>1e-15&&cursor<plan.length){
   const entry=plan[cursor],q=entry.q,take=Math.min(entry.left,remaining);entry.left-=take;remaining-=take;
   if(take>0){const event=carrier.dispatch(p,take,harvestDay,q.kind,q.id);
    if(event)q.reserved+=take;else add(immediate,q.id,take);
    parts.push({amount:take,activation:Math.max(event?.arrival??harvestDay,q.activation+1),kind:q.kind});
   }
   if(entry.left<=1e-15)cursor++;
  }
  if(remaining>0)parts.push({amount:remaining,activation:harvestDay,kind:'roundoff'});
  if(remaining>1e-10)throw Error('unplanned fiber');
  return parts;
 }
 const ecology=createTissueEcology(planted,{extraGuilds:catalog,harvestPolicy:layout==='tuber'?stewardshipPolicy('perishable-first'):null,demand,materialResidence:{foodDays:7,fiberDays:730,fiberActivation}});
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
 plan=queue.map(q=>({q,left:Math.max(0,q.left-q.reserved)}));cursor=0;immediate=new Map();
 }
 ecology.step();last=ecology.inspect();const f=last.services.food,l=last.services.fiber,m=last.materialCirculation;
 peakError=Math.max(peakError,Math.abs(last.conservationError));
 if(last.harvestViolation||peakError>1e-8||Math.abs(m.error)>1e-8||last.hydrology.peakError>1e-6||ecology.plots.some(p=>['structure','tissue','nutrient','detritus','water'].some(k=>!Number.isFinite(p[k])||p[k]<-1e-10)))throw Error('renewal ecology invariant');
 if(occupied){
 foodGaps+=f.lastHarvest<f.lastDemand-1e-10?1:0;minN=Math.min(minN,...ecology.plots.map(p=>p.nutrient));
 for(const [id,take] of immediate)credit(requests.get(id),take,d);
 arrivals(d+1,d);
 const transport=carrier.inspect(),reserved=queue.reduce((a,q)=>a+q.reserved,0);
 if(Math.abs(reserved-transport.stock)>1e-8||queue.some(q=>q.reserved< -1e-10||q.reserved>q.left+1e-10))throw Error('reservation ledger');
 for(const q of queue)if(q.deadline===d){totals[q.kind].matured+=q.amount;totals[q.kind].missed+=q.left;}
 for(let i=queue.length-1;i>=0;i--)if(queue[i].deadline<=d&&queue[i].left<=1e-12){requests.delete(queue[i].id);queue.splice(i,1);}
 const sum=k=>Object.values(totals).reduce((a,t)=>a+t[k],0);
 if(Math.abs(sum('requested')-sum('fulfilled')-backlog)>1e-8||Math.abs(active+staged+maint+transport.stock-m.stock.fiber)>1e-8||active< -1e-10||staged< -1e-10||active>target+1e-8)throw Error('renewal ledger');
 if(firstCommissioned===null&&commissioned>=target-1e-10)firstCommissioned=d+1;
 if(d>=1095){const deficit=Math.max(0,target-active);structureGapDays+=deficit>1e-10?1:0;structureDeficit+=deficit;}
 peakStaged=Math.max(peakStaged,staged);
 }
 day++;
 }
 function inspect(){const matured=Object.values(totals).reduce((a,t)=>a+t.matured,0),missed=Object.values(totals).reduce((a,t)=>a+t.missed,0);return {day,layout,population,pattern,lead,transit:carrier.inspect(),foodGaps,structureGapDays,structureDeficit,active,staged,maint,peakStaged,target,commissioned,firstCommissioned,backlog,matured,missed,totals:JSON.parse(JSON.stringify(totals)),minN:Number.isFinite(minN)?minN:null,peakError,waterError:last?.hydrology.peakError??0,feasible:day>=4380&&foodGaps===0&&structureGapDays===0&&missed<1e-10&&commissioned>=target-1e-10};}
 return {ecology,step,inspect};
}
export function causalTransitTrial(){
 const sites=atlasSites(),control=createRenewalSettlement(sites),zero=createCausalSettlement(sites,{carrierOptions:{delay:false}}),delayed=createCausalSettlement(sites),blocked=createCausalSettlement(sites,{carrierOptions:{capacity:1e-12}}),results=[];
 let firstDispatch=null,firstArrival=null,peakDifference=0,maxZero=0,maxBlocked=0;
 for(let d=0;d<4380;d++){
  for(const s of [control,zero,delayed,blocked])s.step();
  const a=control.inspect(),z=zero.inspect(),b=blocked.inspect(),r=delayed.inspect();
  for(const k of ['active','staged','maint','commissioned','backlog','matured','missed','foodGaps','structureGapDays']){
   maxZero=Math.max(maxZero,Math.abs(a[k]-z[k]));maxBlocked=Math.max(maxBlocked,Math.abs(a[k]-b[k]));
  }
  if(r.transit.stock>1e-12&&firstDispatch===null)firstDispatch={day:d+1,transit:r.transit.stock,fulfilled:r.totals.construction.fulfilled,controlFulfilled:a.totals.construction.fulfilled};
  if(r.transit.delivered>0&&firstArrival===null)firstArrival={day:d+1,delivered:r.transit.delivered};
  peakDifference=Math.max(peakDifference,Math.abs(a.active-r.active));
 }
 for(const s of [zero,delayed,blocked]){const x=s.inspect();if(x.transit.pending||Math.abs(x.transit.selected-x.transit.delivered)>1e-10)throw Error('cohort did not close');results.push(x);}
 if(maxZero>1e-8||maxBlocked>1e-8||!firstDispatch||!firstArrival||firstArrival.day<=firstDispatch.day)throw Error('causal control mismatch '+maxZero+' '+maxBlocked);
 return {schema:'sylva-causal-transit/v1',days:4380,control:control.inspect(),results,firstDispatch,firstArrival,peakDifference,maxZero,maxBlocked};
}
