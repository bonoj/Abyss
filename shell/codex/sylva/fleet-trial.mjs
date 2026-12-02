import {atlasSites} from './atlas-fixture.mjs';
import {createConstrainedCarrier} from './constrained-carrier.mjs';
import {createConstrainedSettlement} from './constrained-settlement.mjs';

// Turn 27: fixed demand, matched weather/access; no changes to live settlement.
export const FLEET_CONFIGS=[[1,4],[2,4],[2,8],[3,4],[3,12]];
const close=(a,b)=>Math.abs(a-b)<1e-8;
const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
export function fleetFixtures(){
 const plots=Array.from({length:5},(_,id)=>({id,x:1.5,z:0,tissue:.32}));
 const carrier=createConstrainedCarrier({fleetSize:3,queueLimit:4,destination:{x:0,z:0},sourceAccess:(p,d)=>d<2||p.id!==3});
 const cap=plots.map(()=>.004),a=carrier.allocate(plots,cap,.020,1);
 assert(JSON.stringify(a)===JSON.stringify([.004,.004,.004,.004,0]),'admission capacity');
 for(let i=0;i<4;i++){assert(carrier.arrivalFor(plots[i],a[i],1)===(i===3?3:2),'arrival clock');carrier.dispatch(plots[i],a[i],1,[{quantity:a[i],requestId:i}]);}
 const scheduled=carrier.snapshot();
 assert(scheduled.map(e=>e.carrierId).join(',')==='0,1,2,0','stable tie');
 const initial=carrier.inspect(1);
 assert(close(initial.stock,.016)&&close(initial.travel,.012)&&close(initial.waiting,.004),'initial ownership');
 assert(carrier.fleetInspect(1).every(l=>l.busyDays===0),'horizon clipping');
 assert(carrier.allocate(plots,cap,.004,1).every(x=>x===0),'queue saturation');
 assert(carrier.arrive(2).map(e=>e.requestId).join(',')==='0,1,2','simultaneous arrival');
 assert(carrier.allocate(plots,[0,0,0,.004,0],.004,2).every(x=>x===0),'access closure');
 assert(carrier.arrive(3).map(e=>e.requestId).join(',')==='3','pre-admitted closure delivery');
 assert(carrier.arrive(3).length===0,'duplicate arrival');
 const final=carrier.inspect(3),lanes=carrier.fleetInspect(3);
 assert(close(final.delivered,.016)&&close(final.stock,0)&&final.trips===final.arrived&&lanes.map(l=>l.busyDays).join(',')==='2,1,1','terminal ledger');
 const zero=createConstrainedCarrier({fleetSize:2,capacity:0});
 assert(zero.allocate(plots,cap,.01,1).every(x=>x===0)&&zero.inspect(1).extracted===0,'zero capacity');
 return {schedule:scheduled,initial,final,lanes,zero:true};
}

export function fleetTrial(pattern,configurations=FLEET_CONFIGS,legacy=null){
 const sites=atlasSites(),cluster=[93,78,108,63],start=1541,end=1631,days=4380;
 assert(['reference','shifted'].includes(pattern),'weather pattern');
 const base=createConstrainedSettlement(sites,{pattern,carrierOptions:{capacity:0}});
 const variants=[];
 for(const [fleetSize,queueLimit] of configurations)for(const selection of ['nearest','near-reserve'])for(const closure of ['none','cluster90']){
  const ids=closure==='none'?[]:cluster;
  const rec={sources:{},closedHarvest:0,windowHarvest:0,blockedOpportunities:0,gateExcess:0,gateAvoided:0,tissueDeficit:0,tissueSurplus:0,structureDeficit:0,structureSurplus:0,minimums:{},preAdmitted:[]};
  const s=createConstrainedSettlement(sites,{pattern,carrierOptions:{fleetSize,queueLimit,selection,
   sourceAccess:(p,d)=>!(d>=start&&d<end&&ids.includes(p.id)),
   onAccess:()=>rec.blockedOpportunities++,
   onHarvest:e=>{rec.sources[e.source]=(rec.sources[e.source]??0)+e.quantity;if(e.day>=start&&e.day<end){rec.windowHarvest+=e.quantity;if(ids.includes(e.source))rec.closedHarvest+=e.quantity;}}
  }});
  variants.push({fleetSize,queueLimit,selection,closure,ids,s,rec});
 }
 for(let d=1;d<=days;d++){
  base.step();
  for(const v of variants){
   const r=v.rec;
   if(d===start&&v.ids.length)r.preAdmitted=v.s.transportSnapshot().filter(e=>v.ids.includes(e.source)).map(e=>({id:e.id,arrival:e.arrival,quantity:e.quantity}));
   v.s.step();
   if(r.preAdmitted.length&&r.preAdmitted.some(e=>e.arrival===d)){
    const pending=v.s.transportSnapshot();assert(!r.preAdmitted.some(e=>e.arrival<=d&&pending.some(p=>p.id===e.id)),'pre-admitted trip late');
   }
   if(d<731)continue;
   for(const p of v.s.ecology.plots){if(p.guild!==0)continue;
    const q=base.ecology.plots[p.id];
    r.gateExcess+=p.structure<.28&&q.structure>=.28?1:0;r.gateAvoided+=p.structure>=.28&&q.structure<.28?1:0;
    r.tissueDeficit+=Math.max(0,q.tissue-p.tissue);r.tissueSurplus+=Math.max(0,p.tissue-q.tissue);
    r.structureDeficit+=Math.max(0,q.structure-p.structure);r.structureSurplus+=Math.max(0,p.structure-q.structure);
    const m=r.minimums[p.id]??={tissue:Infinity,structure:Infinity};m.tissue=Math.min(m.tissue,p.tissue);m.structure=Math.min(m.structure,p.structure);
   }
  }
 }
 const results=variants.map(v=>{
  const full=v.s.inspect(),t=full.transit,r=v.rec,lanes=v.s.fleetInspect(),e=v.s.ecology.inspect();
  const values=Object.values(r.sources),sum=xs=>xs.reduce((a,b)=>a+b,0),sourceIds=Object.keys(r.sources);
  assert(close(sum(values),t.extracted)&&close(e.services.fiber.harvest,t.extracted)&&close(sum(Object.values(full.totals).map(x=>x.fulfilled)),t.delivered)&&r.closedHarvest===0,'source/obligation ledger');
  assert(t.trips-t.arrived===t.pending&&sum(lanes.map(l=>l.trips))===t.trips&&sum(lanes.map(l=>l.arrived))===t.arrived&&close(sum(lanes.map(l=>l.waiting+l.travel)),t.stock),'fleet reconciliation');
  assert(lanes.every(l=>close(l.extracted,sum(Object.values(l.sources)))&&l.busyDays+l.idleDays===days),'per-carrier provenance');
  let legacyExact=null;
  if(v.fleetSize===1&&v.queueLimit===4&&legacy){
   const prior=legacy.results.find(x=>x.pattern===pattern&&x.selection===v.selection&&x.closure===v.closure);
   assert(prior&&JSON.stringify(prior.settlement)===JSON.stringify(full),'one-carrier historical control '+pattern+'/'+v.selection+'/'+v.closure);
   legacyExact=true;
  }
  const {recent,active,...transit}=t;
  return {fleetSize:v.fleetSize,queueLimit:v.queueLimit,selection:v.selection,closure:v.closure,legacyExact,settlement:{...full,transit},lanes,
   sources:r.sources,uniqueSources:values.length,effectiveSources:values.length?t.extracted*t.extracted/sum(values.map(x=>x*x)):0,topShare:values.length?Math.max(...values)/t.extracted:0,
   minimumUsedTissue:sourceIds.length?Math.min(...sourceIds.map(i=>r.minimums[i].tissue)):null,minimumUsedStructure:sourceIds.length?Math.min(...sourceIds.map(i=>r.minimums[i].structure)):null,
   tissueDeficit:r.tissueDeficit,tissueSurplus:r.tissueSurplus,structureDeficit:r.structureDeficit,structureSurplus:r.structureSurplus,gateExcess:r.gateExcess,gateAvoided:r.gateAvoided,
   closedHarvest:r.closedHarvest,windowHarvest:r.windowHarvest,blockedOpportunities:r.blockedOpportunities,preAdmitted:r.preAdmitted};
 });
 const b=base.inspect();assert(b.transit.extracted===0&&b.transit.trips===0,'zero-fiber ecological baseline');
 return {schema:'sylva-fleet/v1',pattern,days,cluster,closure:{start,endExclusive:end},capacity:.004,speed:3,population:1,lead:90,layout:'tuber',baseline:{fiber:b.transit.extracted,foodGaps:b.foodGaps,peakError:b.peakError,waterError:b.waterError},results};
}
