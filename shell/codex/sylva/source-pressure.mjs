import {atlasSites} from './atlas-fixture.mjs';
import {createConstrainedSettlement} from './constrained-settlement.mjs';
// Matched no-fiber-harvest comparison with same food demand and weather.
// Daily states are post-harvest; deficits integrate only occupied days.
export function sourcePressureTrial(patterns=['reference','shifted']){
 const sites=atlasSites(),results=[];
 for(const pattern of patterns){
 const base=createConstrainedSettlement(sites,{pattern,carrierOptions:{capacity:0}});
 const modes=['nearest','round-robin','near-rest','near-reserve'];
 const variants=modes.map(selection=>{
 const records=sites.map((p,id)=>({id,quantity:0,trips:0,travelDays:0,last:null,minInterval:null,minTissue:Infinity,minStructure:Infinity,belowGate:0,tissueDeficit:0,structureDeficit:0,tissueSurplus:0,structureSurplus:0,finalTissue:0,finalStructure:0,baselineTissue:0,baselineStructure:0,peakTissueDeficit:0}));
 const s=createConstrainedSettlement(sites,{pattern,carrierOptions:{selection,onHarvest:e=>{const r=records[e.source];r.quantity+=e.quantity;r.trips++;r.travelDays+=e.duration;if(r.last!==null)r.minInterval=Math.min(r.minInterval??Infinity,e.day-r.last);r.last=e.day;}}});
 return {selection,s,records};
 });
 for(let d=0;d<4380;d++){base.step();for(const v of variants){v.s.step();if(d<730)continue;
 for(const p of v.s.ecology.plots){if(p.guild!==0)continue;const r=v.records[p.id],b=base.ecology.plots[p.id],dt=b.tissue-p.tissue,ds=b.structure-p.structure;
 r.minTissue=Math.min(r.minTissue,p.tissue);r.minStructure=Math.min(r.minStructure,p.structure);r.belowGate+=p.structure<.28?1:0;r.tissueDeficit+=Math.max(0,dt);r.structureDeficit+=Math.max(0,ds);r.tissueSurplus+=Math.max(0,-dt);r.structureSurplus+=Math.max(0,-ds);r.peakTissueDeficit=Math.max(r.peakTissueDeficit,dt);
 r.finalTissue=p.tissue;r.finalStructure=p.structure;r.baselineTissue=b.tissue;r.baselineStructure=b.structure;
 }}}
 for(const v of variants){
 const s=v.s.inspect(),e=v.s.ecology.inspect(),r=v.records.filter(x=>sites[x.id].guild===0),used=r.filter(x=>x.quantity>1e-12).sort((a,b)=>b.quantity-a.quantity||a.id-b.id),total=used.reduce((a,x)=>a+x.quantity,0);
 if(Math.abs(total-s.transit.extracted)>1e-8)throw Error('source ledger');
 results.push({pattern,selection:v.selection,settlement:s,pools:e.pools,sourceCount:r.length,usedSources:used.length,topShare:used[0]?.quantity/total||0,effectiveSources:total?1/used.reduce((a,x)=>a+(x.quantity/total)**2,0):0,utilization:s.transit.busyDays/3650,aggregateTissueDeficit:r.reduce((a,x)=>a+x.tissueDeficit,0),aggregateStructureDeficit:r.reduce((a,x)=>a+x.structureDeficit,0),aggregateTissueSurplus:r.reduce((a,x)=>a+x.tissueSurplus,0),aggregateStructureSurplus:r.reduce((a,x)=>a+x.structureSurplus,0),minUsedTissue:Math.min(...used.map(x=>x.minTissue)),minUsedStructure:Math.min(...used.map(x=>x.minStructure)),usedBelowGate:used.reduce((a,x)=>a+x.belowGate,0),sources:r});
 }
 results.push({pattern,selection:'zero',settlement:base.inspect(),pools:base.ecology.inspect().pools});
 }
 return {schema:'sylva-source-pressure/v1',days:4380,results};
}
