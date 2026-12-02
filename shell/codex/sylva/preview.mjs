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
