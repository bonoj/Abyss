// Bounded source queue, one round trip per carrier at a time, no bypass.
export function createConstrainedCarrier({capacity=.004,queueLimit=4,speed=3,destination={x:-.5,z:-.5},selection='nearest',onHarvest=null,sourceAccess=null,onAccess=null,fleetSize=1}={}){
 if(!Number.isInteger(fleetSize)||fleetSize<1||fleetSize>3||!Number.isFinite(capacity)||capacity<0||!Number.isInteger(queueLimit)||queueLimit<1||!Number.isFinite(speed)||speed<=0||!['nearest','round-robin','near-rest','near-reserve'].includes(selection))throw Error('configuration');
 const pending=[],recent=[],fleet=Array.from({length:fleetSize},(_,id)=>({id,available:0,extracted:0,delivered:0,trips:0,arrived:0,busy:0,sources:{}}));let stock=0,peak=0,peakWaiting=0,peakTravel=0,delivered=0,extracted=0,trips=0,arrived=0,busyDays=0,saturatedDays=0,blockedDays=0,planned=[],cursor=0,rr=-1,day=0;
 const lastHarvest=new Map();
 const distance=p=>Math.hypot(p.x-destination.x,p.z-destination.z);
 function allocate(plots,caps,need,d){
 day=d;planned=[];cursor=0;const amounts=plots.map(()=>0),slots=queueLimit-pending.length;
 if(need>1e-12&&slots<=0)saturatedDays++;
 if(need<=1e-12||capacity===0||slots<=0){if(need>1e-12)blockedDays++;return amounts;}
 const order=plots.map((p,i)=>({p,i})).filter(({p,i})=>{if(caps[i]<=1e-12)return false;if(sourceAccess&&!sourceAccess(p,d)){if(onAccess)onAccess({source:p.id,day:d,available:caps[i]});return false;}return true;});
 const duration=p=>Math.max(1,Math.ceil(2*distance(p)/speed));
 const score=p=>selection==='near-rest'?duration(p)+2*Math.max(0,1-(d-(lastHarvest.get(p.id)??-10000))/14):duration(p)+2*(1-Math.min(1,p.tissue/.32));
 order.sort((a,b)=>selection==='nearest'?distance(a.p)-distance(b.p)||a.p.id-b.p.id:selection==='round-robin'?(a.p.id<=rr?1:0)-(b.p.id<=rr?1:0)||a.p.id-b.p.id:score(a.p)-score(b.p)||distance(a.p)-distance(b.p)||a.p.id-b.p.id);
 let remaining=need;
 for(const {p,i} of order){if(planned.length>=slots||remaining<=1e-12)break;const quantity=Math.min(caps[i],capacity,remaining);if(quantity<=1e-12)continue;
 const lane=fleet.reduce((a,b)=>Math.max(day,a.available)<=Math.max(day,b.available)?a:b);const depart=Math.max(day,lane.available),arrival=depart+duration(p);if(depart<lane.available)throw Error('serial overlap');lane.available=arrival;rr=p.id;
 planned.push({id:trips++,source:p.id,sourcePosition:{x:p.x,z:p.z},destination:{...destination},quantity,harvestDay:day,depart,arrival,parts:[],...(fleetSize>1?{carrierId:lane.id}:{})});amounts[i]=quantity;remaining-=quantity;busyDays+=arrival-depart;}
 planned.sort((a,b)=>a.source-b.source);if(remaining>1e-12)blockedDays++;return amounts;
 }
 function arrivalFor(p,h,d){const e=planned[cursor];if(!e||e.source!==p.id||e.harvestDay!==d||Math.abs(e.quantity-h)>1e-10)throw Error('missing admission');return e.arrival;}
 function dispatch(p,h,d,parts){arrivalFor(p,h,d);const e=planned[cursor++];if(Math.abs(parts.reduce((a,x)=>a+x.quantity,0)-h)>1e-10)throw Error('allocation');e.parts=parts;const lane=fleet[e.carrierId??0];lane.sources[e.source]=(lane.sources[e.source]??0)+h;lane.extracted+=h;lane.trips++;lane.busy+=e.arrival-e.depart;pending.push(e);pending.sort((a,b)=>a.arrival-b.arrival);lastHarvest.set(p.id,d);if(onHarvest)onHarvest({source:p.id,day:d,quantity:h,duration:e.arrival-e.depart,...(fleetSize>1?{carrierId:lane.id}:{})});stock+=h;extracted+=h;peak=Math.max(peak,stock);if(pending.length>queueLimit)throw Error('queue overflow');}
 function arrive(d){day=d;const parts=[];while(pending.length&&pending[0].arrival<=d){const e=pending.shift();if(e.arrival!==d)throw Error('missed boundary');stock-=e.quantity;delivered+=e.quantity;arrived++;const lane=fleet[e.carrierId??0];lane.delivered+=e.quantity;lane.arrived++;recent.push(e);if(recent.length>16)recent.shift();parts.push(...e.parts);}return parts;}
 function inspect(d=day){const waiting=pending.filter(e=>e.depart>d).reduce((a,e)=>a+e.quantity,0),travel=pending.filter(e=>e.depart<=d).reduce((a,e)=>a+e.quantity,0);peakWaiting=Math.max(peakWaiting,waiting);peakTravel=Math.max(peakTravel,travel);
 if(Math.abs(extracted-delivered-stock)>1e-8||Math.abs(waiting+travel-stock)>1e-8||pending.length>queueLimit||travel>capacity*fleetSize+1e-10)throw Error('transport conservation');
 for(const lane of fleet){const q=pending.filter(e=>(e.carrierId??0)===lane.id);if(q.filter(e=>e.depart<=d).length>1||q.some(e=>e.quantity>capacity+1e-10)||lane.trips-lane.arrived!==q.length||Math.abs(lane.extracted-lane.delivered-q.reduce((a,e)=>a+e.quantity,0))>1e-8)throw Error('carrier ledger');}
 return {capacity,queueLimit,speed,selection,stock,waiting,travel,peak,peakWaiting,peakTravel,extracted,delivered,trips,arrived,pending:pending.length,busyDays,saturatedDays,blockedDays,recent:recent.map(e=>({...e,parts:e.parts.map(p=>({...p}))})),active:pending.find(e=>e.depart<=d&&d<e.arrival)??null};}
 function fleetInspect(d=day){return fleet.map(l=>{const q=pending.filter(e=>(e.carrierId??0)===l.id),busy=l.busy-q.reduce((n,e)=>n+Math.max(0,e.arrival-Math.max(d,e.depart)),0);if(busy<0||busy>d)throw Error('invalid busy interval');return {id:l.id,extracted:l.extracted,delivered:l.delivered,trips:l.trips,arrived:l.arrived,busyDays:busy,idleDays:d-busy,waiting:q.filter(e=>e.depart>d).reduce((n,e)=>n+e.quantity,0),travel:q.filter(e=>e.depart<=d).reduce((n,e)=>n+e.quantity,0),pending:q.length,sources:{...l.sources}};});}
 function snapshot(){return pending.map(e=>({...e,sourcePosition:{...e.sourcePosition},destination:{...e.destination},parts:e.parts.map(p=>({...p}))}));}
 return {allocate,dispatch,arrivalFor,arrive,inspect,snapshot,fleetInspect};
}
