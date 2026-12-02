// Read-only visual projection of renewal state. No change to ecology or obligations.
export function settlementProjection(s,e){
 const clamp=v=>Math.max(0,Math.min(1,v)),target=s.target;
 const food=e.services.food,occupied=s.day>730;
 return {day:s.day,phase:s.day<=730?'Establishment':s.day>=4380?'Observation complete':s.commissioned<target-1e-10?'Commissioning':'Occupied',active:clamp(s.active/target),commissioned:clamp(s.commissioned/target),staged:Math.max(0,s.staged/target),food:occupied&&food.lastDemand>0?clamp(food.lastHarvest/food.lastDemand):null,foodGaps:s.foodGaps,maintenanceLate:s.totals.maintenance.missed,maintenanceMatured:s.totals.maintenance.matured,backlog:Math.max(0,s.backlog),climate:e.mode,structureGapDays:s.structureGapDays};
}
export function settlementSite(sites,surface,visible){
 // Choose a small existing gap, never remove a plot or alter the terrain.
 let best=null;
 for(let z=-2.5;z<=2.5;z+=.25)for(let x=-2.5;x<=2.5;x+=.25){
 const y=surface(x,z);if(y===null||!visible(x,y+.8,z,1))continue;
 const distance=Math.min(...sites.map(p=>Math.hypot(x-p.x,z-p.z)));
 const heights=[[.24,0],[-.24,0],[0,.24],[0,-.24]].map(([dx,dz])=>surface(x+dx,z+dz));if(heights.some(v=>v===null))continue;
 const slope=Math.max(...heights)-Math.min(...heights);
 const score=distance-.6*slope-.025*Math.hypot(x,z);
 if(!best||score>best.score)best={x,y,z,score,distance};
 }
 return best;
}

// The causal clock is the completed ecological day plus its fractional interpolation.
// Position is a schematic round trip; source stock is already reserved at harvest.
export function causalProjection(s,clock=s.day){
 const t=s.transit,now=Math.max(s.day,Math.min(s.day+1,clock));
 const e=t.events.find(e=>!e.delivered&&e.depart<=now&&now<e.arrival);
 const destination=t.events[0]?.destination??null;
 let position=destination,phase=t.pending?'waiting':'idle',cargo=0;
 if(e){
 const u=(now-e.depart)/(e.arrival-e.depart),f=u<.5?u*2:(1-u)*2;
 position={x:e.destination.x+(e.sourcePosition.x-e.destination.x)*f,z:e.destination.z+(e.sourcePosition.z-e.destination.z)*f};
 phase=u<.5?'collect':'carry';cargo=phase==='carry'?e.quantity:0;
 }
 return {clock:now,phase,position,cargo,eventId:e?.id??null,reserved:Math.max(0,t.stock),delivered:t.delivered,queued:t.pending-(e?1:0),fulfilled:Object.values(s.totals).reduce((a,v)=>a+v.fulfilled,0),bypass:Math.max(0,Object.values(s.totals).reduce((a,v)=>a+v.fulfilled,0)-t.delivered)};
}

// All extracted batches are represented exactly once: source stock until pickup,
// then cargo until the scheduled delivery boundary. No physical pool is added.
export function constrainedProjection(s,pending,site,clock=s.day){
 const t=s.transit,now=Math.max(s.day,Math.min(4380,s.day+1,clock));
 const e=pending.find(e=>e.depart<=now&&now<e.arrival);
 let position={x:site.x,z:site.z},phase=pending.length?'waiting':'idle',cargo=0;
 if(e){const u=(now-e.depart)/(e.arrival-e.depart),f=u<.5?u*2:(1-u)*2;
 position={x:e.destination.x+(e.sourcePosition.x-e.destination.x)*f,z:e.destination.z+(e.sourcePosition.z-e.destination.z)*f};
 phase=u<.5?'collect':'carry';cargo=phase==='carry'?e.quantity:0;}
 const sourceBatches=pending.filter(p=>p.id!==e?.id||phase==='collect').map(p=>({id:p.id,source:p.source,position:{...p.sourcePosition},quantity:p.quantity}));
 const sourceMass=sourceBatches.reduce((a,b)=>a+b.quantity,0);
 if(Math.abs(sourceMass+cargo-t.stock)>1e-8)throw Error('projection transport balance');
 return {clock:now,phase,position,cargo,eventId:e?.id??null,sourceBatches,sourceMass,reserved:t.stock,extracted:t.extracted,delivered:t.delivered,queued:t.pending,queueLimit:t.queueLimit,trips:t.arrived,blockedDays:t.blockedDays,fulfilled:Object.values(s.totals).reduce((a,v)=>a+v.fulfilled,0)};
}
