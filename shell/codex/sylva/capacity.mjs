import {createTissueEcology} from './tissues.mjs';
import {atlasSites} from './atlas-fixture.mjs';
import {PANTRY} from './pantry.mjs';
import {stewardshipPolicy} from './stewardship.mjs';
export function capacityTrial(){
 const sites=atlasSites(),n=sites.length,selected=new Set([1,2].flatMap(g=>sites.map((s,i)=>({s,i})).filter(x=>x.s.guild===g).filter((_,i)=>i%2===0).slice(0,18).map(x=>x.i)));
 const grid=[0,.01,.05,.1,.25,.5,.75,1],results=[];
 for(const layout of ['current','tuber'])for(const scale of grid)for(const timing of ['reference','shifted'])for(const mode of ['normal','drought','cold','heat']){
 const planted=sites.map((s,i)=>({...s,guild:layout==='tuber'&&selected.has(i)?6:s.guild}));
 const catalog=PANTRY.map((g,i)=>i===1?{...g,accessStart:0,accessEnd:364}:g);
 const e=createTissueEcology(planted,{extraGuilds:catalog,harvestPolicy:layout==='tuber'?stewardshipPolicy('perishable-first'):null,demand:{food:.0005*scale,fiber:.0003*scale}});
 const start=timing==='reference'?810:900,end=start+180;
 const make=()=>({days:0,food:0,fiber:0,foodDemand:0,fiberDemand:0,jointDays:0,foodDays:0,longestFoodGap:0,longestJointGap:0,foodStreak:0,jointStreak:0,minStructure:Infinity,minFoodStock:Infinity});
 const year=make(),disturbance=make(),recovery=make(),postEstablishment=make(),seasons=Array.from({length:4},make);
 let peakError=0,firstGap=null,zeroFoodDays=0,minPotential=Infinity;
 for(let d=0;d<1460;d++){
 if(d===start)e.setMode(mode);if(d===end)e.setMode('normal');e.step();
 const x=e.inspect(),f=x.services.food,l=x.services.fiber,ok=f.lastHarvest>=f.lastDemand-1e-10,both=ok&&l.lastHarvest>=l.lastDemand-1e-10;
 peakError=Math.max(peakError,Math.abs(x.conservationError));
 if(x.harvestViolation||peakError>1e-8||x.hydrology.peakError>1e-7||e.plots.some(p=>['structure','tissue','nutrient','detritus','water'].some(k=>!Number.isFinite(p[k])||p[k]<-1e-10)))throw Error('capacity invariant');
 if(scale===0&&(f.lastHarvest!==0||l.lastHarvest!==0))throw Error('zero demand harvested');
 const min=Math.min(...e.plots.map(p=>p.structure)),foodStock=e.plots.filter(p=>[1,2,6].includes(p.guild)).reduce((a,p)=>a+p.tissue,0);
 if(d>=730){if(!both&&firstGap===null)firstGap=d+1;if(scale>0&&f.lastHarvest<=1e-12)zeroFoodDays++;minPotential=Math.min(minPotential,f.lastHarvest);}
 for(const [active,m] of [[d>=730,postEstablishment],[d>=730&&d<1095,year],[d>=start&&d<end,disturbance],[d>=end&&d<end+180,recovery],...[0,1,2,3].map(i=>[d>=730&&d<1095&&Math.floor((d-730)*4/365)===i,seasons[i]])])if(active){
 m.days++;m.food+=f.lastHarvest;m.fiber+=l.lastHarvest;m.foodDemand+=f.lastDemand;m.fiberDemand+=l.lastDemand;m.jointDays+=both?1:0;m.foodDays+=ok?1:0;m.foodStreak=ok?0:m.foodStreak+1;m.jointStreak=both?0:m.jointStreak+1;m.longestFoodGap=Math.max(m.longestFoodGap,m.foodStreak);m.longestJointGap=Math.max(m.longestJointGap,m.jointStreak);m.minStructure=Math.min(m.minStructure,min);m.minFoodStock=Math.min(m.minFoodStock,foodStock);
 }
 }
 for(const m of [year,disturbance,recovery,postEstablishment,...seasons]){delete m.foodStreak;delete m.jointStreak;m.foodService=m.foodDemand?m.food/m.foodDemand:null;m.fiberService=m.fiberDemand?m.fiber/m.fiberDemand:null;}
 results.push({layout,scale,timing,mode,year,disturbance,recovery,postEstablishment,seasons,firstGap,zeroFoodDays,minHarvest:minPotential,peakError,waterError:e.inspect().hydrology.peakError});
 }
 const envelope=['current','tuber'].map(layout=>({layout,grid:grid.map(scale=>{const a=results.filter(r=>r.layout===layout&&r.scale===scale);return {scale,feasible:a.every(r=>r.postEstablishment.jointDays===730),worstJoint:Math.min(...a.map(r=>r.postEstablishment.jointDays)),worstFoodService:scale?Math.min(...a.map(r=>r.postEstablishment.foodService)):null,worstSeason:scale?Math.min(...a.flatMap(r=>r.seasons.map(s=>s.foodService))):null,longestFoodGap:Math.max(...a.map(r=>r.postEstablishment.longestFoodGap)),zeroFoodDays:Math.max(...a.map(r=>r.zeroFoodDays))};})}));
 return {schema:'sylva-capacity/v1',sites:n,days:1460,grid,results,envelope};
}
