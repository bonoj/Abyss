import {atlasSites} from './atlas-fixture.mjs';
import {createConstrainedSettlement} from './constrained-settlement.mjs';
// Access closures restrict new harvest only; pre-admitted cargo can complete.
export function localResilienceTrial(patterns=['reference','shifted']){
 const sites=atlasSites(),results=[],start=1541,dest={x:-.5,z:-.5};
 const cluster=sites.map((p,id)=>({...p,id})).filter(p=>p.guild===0).sort((a,b)=>Math.hypot(a.x-dest.x,a.z-dest.z)-Math.hypot(b.x-dest.x,b.z-dest.z)||a.id-b.id).slice(0,4).map(p=>p.id);
 for(const pattern of patterns){
 const base=createConstrainedSettlement(sites,{pattern,carrierOptions:{capacity:0}});
 const variants=[];
 for(const selection of ['nearest','near-reserve'])for(const closure of ['none','single30','single90','cluster30','cluster90']){
 const ids=closure==='none'?[]:closure.startsWith('single')?[93]:cluster,end=start+(closure.endsWith('90')?90:closure.endsWith('30')?30:0);
 const rec={blockedOpportunities:0,blockedPotential:0,windowHarvest:0,windowTrips:0,windowSources:{},allSources:{},closedHarvest:0,gateExcess:0,gateAvoided:0,tissueDeficit:0,structureDeficit:0,closedSamples:[],firstResume:null,firstRecoveryTissue:null,firstRecoveryStructure:null};
 const s=createConstrainedSettlement(sites,{pattern,carrierOptions:{selection,sourceAccess:(p,d)=>!(d>=start&&d<end&&ids.includes(p.id)),onAccess:e=>{rec.blockedOpportunities++;rec.blockedPotential+=e.available;},onHarvest:e=>{rec.allSources[e.source]=(rec.allSources[e.source]??0)+e.quantity;if(e.day>=start&&e.day<end){rec.windowHarvest+=e.quantity;rec.windowTrips++;rec.windowSources[e.source]=(rec.windowSources[e.source]??0)+e.quantity;if(ids.includes(e.source))rec.closedHarvest+=e.quantity;}if(ids.includes(e.source)&&e.day>=end&&rec.firstResume===null)rec.firstResume=e.day;}}});
 variants.push({selection,closure,ids,end,s,rec});
 }
 for(let d=1;d<=4380;d++){
 base.step();
 for(const v of variants){v.s.step();if(d<731)continue;const r=v.rec;
 for(const p of v.s.ecology.plots){if(p.guild!==0)continue;const q=base.ecology.plots[p.id];r.gateExcess+=p.structure<.28&&q.structure>=.28?1:0;r.gateAvoided+=p.structure>=.28&&q.structure<.28?1:0;r.tissueDeficit+=Math.max(0,q.tissue-p.tissue);r.structureDeficit+=Math.max(0,q.structure-p.structure);}
 if(v.ids.length&&d>=start-1&&d<=v.end+365){
 const a=v.ids.map(i=>v.s.ecology.plots[i]),b=v.ids.map(i=>base.ecology.plots[i]);const tissue=a.reduce((n,p)=>n+p.tissue,0),structure=a.reduce((n,p)=>n+p.structure,0),bt=b.reduce((n,p)=>n+p.tissue,0),bs=b.reduce((n,p)=>n+p.structure,0);
 if([start-1,v.end-1,v.end+29,v.end+89,v.end+179,v.end+364].includes(d))r.closedSamples.push({day:d,tissue,structure,baselineTissue:bt,baselineStructure:bs});
 if(d>=v.end&&r.firstRecoveryTissue===null&&tissue>=.95*bt)r.firstRecoveryTissue=d-v.end;
 if(d>=v.end&&r.firstRecoveryStructure===null&&structure>=.95*bs)r.firstRecoveryStructure=d-v.end;
 }
 }}
 for(const v of variants){const s=v.s.inspect(),r=v.rec;if(r.closedHarvest!==0||Math.abs(Object.values(r.allSources).reduce((a,b)=>a+b,0)-s.transit.extracted)>1e-8)throw Error('closure/source ledger');
 const total=s.transit.extracted;results.push({pattern,selection:v.selection,closure:v.closure,ids:v.ids,start,end:v.end,settlement:s,...r,uniqueSources:Object.keys(r.allSources).length,topShare:Math.max(0,...Object.values(r.allSources))/Math.max(1e-30,total)});
 }
 }
 return {schema:'sylva-local-resilience/v1',days:4380,cluster,results};
}
