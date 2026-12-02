// Single carrier; finite tagged cohort. Extraction reserves material, arrival releases it.
export function createCausalCarrier({start=811,end=821,limit=24,capacity=.01,speed=3,delay=true,destination={x:-.5,z:-.5}}={}){
 if(!Number.isInteger(limit)||limit<0||!Number.isFinite(capacity)||capacity<=0||!Number.isFinite(speed)||speed<=0)throw Error('carrier configuration');
 const events=[],pending=new Map();let available=0,stock=0,peak=0,delivered=0,excluded=0,considered=0;
 function dispatch(p,quantity,day,kind,requestId){
  if(day<start||day>=end)return null;
  considered+=quantity;
  if(events.length>=limit||quantity>capacity){excluded+=quantity;return null;}
  const depart=Math.max(day,available),duration=delay?Math.max(1,Math.ceil(2*Math.hypot(p.x-destination.x,p.z-destination.z)/speed)):0,arrival=depart+duration;
  available=arrival;
  const e={id:events.length,source:p.id,sourcePosition:{x:p.x,z:p.z},destination:{...destination},quantity,harvestDay:day,depart,arrival,kind,requestId};
  events.push(e);stock+=quantity;peak=Math.max(peak,stock);
  if(!pending.has(arrival))pending.set(arrival,[]);pending.get(arrival).push(e);return e;
 }
 function arrive(day){
  const batch=pending.get(day)??[];pending.delete(day);
  for(const e of batch){if(e.arrival!==day||e.delivered)throw Error('early/duplicate arrival');e.delivered=true;stock-=e.quantity;delivered+=e.quantity;}
  return batch;
 }
 function inspect(){const selected=events.reduce((a,e)=>a+e.quantity,0),waiting=[...pending.values()].flat().reduce((a,e)=>a+e.quantity,0);
  if(Math.abs(selected-delivered-stock)>1e-10||Math.abs(waiting-stock)>1e-10||Math.abs(considered-selected-excluded)>1e-10)throw Error('carrier ledger');
  return {stock,peak,selected,delivered,excluded,considered,events:events.map(e=>({...e})),pending:[...pending.values()].reduce((a,e)=>a+e.length,0)};
 }
 return {dispatch,arrive,inspect};
}
