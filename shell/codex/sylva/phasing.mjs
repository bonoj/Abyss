import {createSettlement} from './settlement.mjs';
import {atlasSites} from './atlas-fixture.mjs';
export function phasingTrial(){
 const sites=atlasSites(),results=[];
 for(const layout of ['current','tuber'])for(const population of [1,5,10,25])for(const pattern of ['reference','shifted'])for(const phasing of ['synchronized','maintenance','staggered']){
 const s=createSettlement(sites,{layout,population,pattern,phasing});
 let structureGapDays=0,structureDeficit=0,firstCommissioned=null;
 for(let d=0;d<4380;d++){s.step();if(d>=730){const x=s.inspect();if(firstCommissioned===null&&x.commissioned>=x.constructionTarget-1e-10)firstCommissioned=d+1;if(d>=1095){const gap=Math.max(0,x.constructionTarget-x.activeStructure);structureGapDays+=gap>1e-10?1:0;structureDeficit+=gap;}}}
 const x=s.inspect();if(Math.abs(x.totals.construction.requested-x.constructionTarget)>1e-8||Math.abs(x.totals.maintenance.requested-x.constructionTarget*5)>1e-8)throw Error('phasing changed obligations');
 results.push({...x,phasing,firstCommissioned,structureGapDays,structureDeficit});
 }
 return {schema:'sylva-phasing/v1',days:4380,results};
}
