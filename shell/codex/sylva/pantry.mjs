import {createTissueEcology} from './tissues.mjs';
import {atlasSites} from './atlas-fixture.mjs';
// Uncalibrated phenology and nutrient-equivalent yields; not agronomic predictions.
export const PANTRY=[
 {id:'asparagus',species:'Asparagus officinalis',opt:13,span:17,rate:.012,turnover:.0018,color:0x8db16b,service:'food',allocation:.55,cap:.18,decay:.02,harvestRate:.006,start:55,end:125,accessStart:55,accessEnd:145},
 {id:'sunchoke',species:'Helianthus tuberosus',opt:19,span:19,rate:.013,turnover:.002,color:0xa9a057,service:'food',allocation:.65,cap:.30,decay:.0015,harvestRate:.006,start:155,end:300,accessStart:250,accessEnd:85},
 {id:'winter-kale',species:'Brassica oleracea',opt:7,span:15,rate:.013,turnover:.003,color:0x598b86,service:'food',allocation:.55,cap:.20,decay:.012,harvestRate:.006,start:260,end:105,accessStart:260,accessEnd:125}
];
export function pantryTrial(){
 const sites=atlasSites(),n=sites.length,results=[];
 const layouts=['current','asparagus','sunchoke','kale','mixed'];
 const candidates=sites.map((s,i)=>({s,i})).filter(x=>x.s.guild===1||x.s.guild===2);
 // Same 36 sites across all replacements, balanced between existing food guilds.
 const selected=[1,2].flatMap(g=>candidates.filter(x=>x.s.guild===g).filter((_,i)=>i%2===0).slice(0,18)).map(x=>x.i).sort((a,b)=>a-b);
 for(const layout of layouts){
 const map=new Map(selected.map((i,j)=>[i,layout==='mixed'?5+j%3:layout==='asparagus'?5:layout==='sunchoke'?6:7]));
 const planted=sites.map((s,i)=>({...s,guild:layout==='current'?s.guild:map.get(i)??s.guild}));
 for(const timing of ['reference','shifted'])for(const mode of ['normal','drought','cold','heat']){
 const start=timing==='reference'?810:900,end=start+180,e=createTissueEcology(planted,{extraGuilds:PANTRY});
 const make=()=>({days:0,food:0,fiber:0,foodDays:0,jointDays:0,minStructure:Infinity});
 const year=make(),disturbance=make(),recovery=make(),seasonal=Array.from({length:4},make);
 let peak=0,streak=0,recoveryDays=null;
 for(let d=0;d<1460;d++){
 if(d===start)e.setMode(mode);if(d===end)e.setMode('normal');
 e.step();const x=e.inspect(),f=x.services.food,l=x.services.fiber,foodOK=f.lastHarvest>=f.lastDemand-1e-10,joint=foodOK&&l.lastHarvest>=l.lastDemand-1e-10;
 peak=Math.max(peak,Math.abs(x.conservationError));
 if(x.harvestViolation||peak>1e-8||x.hydrology.peakError>1e-7||e.plots.some(p=>['structure','tissue','nutrient','detritus','water'].some(k=>!Number.isFinite(p[k])||p[k]<-1e-10)))throw Error('pantry invariant');
 const min=Math.min(...e.plots.map(p=>p.structure));
 for(const [active,m] of [[d>=730&&d<1095,year],[d>=start&&d<end,disturbance],[d>=end&&d<end+180,recovery],...[0,1,2,3].map(i=>[d>=730&&d<1095&&Math.floor((d-730)*4/365)===i,seasonal[i]])])if(active){m.days++;m.food+=f.lastHarvest;m.fiber+=l.lastHarvest;m.foodDays+=foodOK?1:0;m.jointDays+=joint?1:0;m.minStructure=Math.min(m.minStructure,min);}
 if(d>=end&&recoveryDays===null){streak=joint?streak+1:0;if(streak===30)recoveryDays=d-end-29;}
 }
 for(const m of [year,disturbance,recovery,...seasonal]){m.food/=m.days*n*.0005;m.fiber/=m.days*n*.0003;}
 results.push({layout,timing,mode,year,disturbance,recovery,seasonal,recoveryDays,peakError:peak,waterError:e.inspect().hydrology.peakError,counts:Array.from({length:8},(_,g)=>planted.filter(p=>p.guild===g).length)});
 }
 }
 return {schema:'sylva-pantry/v1',sites:n,days:1460,replacementSites:selected,results};
}
