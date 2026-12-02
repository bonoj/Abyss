// Observational carrier: traces real harvest allocations. Does NOT delay or repeat ecological transfers.
// Bounded cohort and finite queue. Quantities are evidence, never a second material pool.
export function createTransferReplay(plots,destination,{start=811,end=821,limit=24,capacity=.01,speed=3}={}){
 if(!destination||!Number.isInteger(limit)||limit<1||capacity<=0||speed<=0)throw Error('invalid carrier configuration');
 const queue=[],events=[],byService={food:0,fiber:0},seen=new Set();
 let witnessed=0,selected=0,excluded=0,completed=0,next=0,current=null,elapsed=0,position={x:destination.x,z:destination.z},clock=0;
 function observe(e){
  if(e.harvestDay<start||e.harvestDay>=end)return;
  if(!Number.isFinite(e.quantity)||e.quantity<=0||!plots[e.source])throw Error('invalid transfer witness');
  witnessed+=e.quantity;byService[e.service]+=e.quantity;
  if(events.length>=limit||e.quantity>capacity){excluded+=e.quantity;return;}
  const event={...e,id:next++,destination:{x:destination.x,z:destination.z},sourcePosition:{x:plots[e.source].x,z:plots[e.source].z}};
  events.push(event);queue.push(event);selected+=e.quantity;
 }
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 function advance(dt,day){
  if(!Number.isFinite(dt)||dt<0)throw Error('invalid replay dt');clock+=dt;
  let time=dt;
  while(time>1e-12){
   if(!current){if(!queue.length)break;const event=queue.shift();if(seen.has(event.id))throw Error('duplicate dispatch');seen.add(event.id);current={event,phase:'collect',origin:{...position},target:event.sourcePosition};elapsed=0;}
   const length=distance(current.origin,current.target),duration=length/speed;
   const step=Math.min(time,Math.max(0,duration-elapsed));elapsed+=step;time-=step;
   const u=duration===0?1:Math.min(1,elapsed/duration);
   position={x:current.origin.x+(current.target.x-current.origin.x)*u,z:current.origin.z+(current.target.z-current.origin.z)*u};
   if(u<1)break;
   if(current.phase==='collect'){current={event:current.event,phase:'carry',origin:{...position},target:current.event.destination};elapsed=0;}
   else{completed+=current.event.quantity;current=null;elapsed=0;}
  }
 }
 function inspect(){const pending=queue.reduce((a,e)=>a+e.quantity,0),inReplay=current?.event.quantity??0;
  if(Math.abs(witnessed-selected-excluded)>1e-10||Math.abs(selected-completed-pending-inReplay)>1e-10)throw Error('replay ledger');
  return {schema:'sylva-transfer-replay/v1',causal:false,cohort:{start,end,limit,capacity},witnessed,selected,excluded,completed,pending,inReplay,byService:{...byService},position:{...position},current:current?{id:current.event.id,service:current.event.service,kind:current.event.kind,quantity:current.event.quantity,phase:current.phase,source:current.event.source}:null,queued:queue.length,dispatched:seen.size,events:events.map(e=>({...e})),clock};
 }
 return {observe,advance,inspect};
}
