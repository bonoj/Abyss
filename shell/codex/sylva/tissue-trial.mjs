import {createTissueEcology} from './tissues.mjs';
export function tissueTrial(){
 const sites=Array.from({length:60},(_,i)=>({x:i%10,z:Math.floor(i/10),elevation:(i%10)*.22+Math.floor(i/10)*.08,guild:i%5}));
 const configs=[{id:'local',routing:false,facilitation:false},{id:'routing',routing:true,facilitation:false},{id:'living',routing:true,facilitation:true}];
 const results=[];
 for(const mix of ['five','harvest'])for(const mode of ['normal','drought','cold','heat'])for(const h of configs){
 const e=createTissueEcology(sites.map((s,i)=>({...s,guild:mix==='five'?s.guild:i%3})),{hydrology:h});
 const keys=['food','fiber'],seasonal=Array.from({length:4},()=>Object.fromEntries(keys.map(k=>[k,{demand:0,harvest:0,gapDays:0}])));
 let minStructure=Infinity,peakError=0;
 for(let d=0;d<1460;d++){
 if(d===810)e.setMode(mode);if(d===990)e.setMode('normal');e.step();const x=e.inspect();peakError=Math.max(peakError,Math.abs(x.conservationError));
 if(x.harvestViolation||peakError>1e-8||x.hydrology.peakError>1e-7||e.plots.some(p=>['structure','tissue','nutrient','detritus','water'].some(k=>!Number.isFinite(p[k])||p[k]<-1e-10)))throw Error('tissue invariant');
 if(d>=730&&d<1095){minStructure=Math.min(minStructure,...e.plots.map(p=>p.structure));const season=seasonal[Math.min(3,Math.floor((d-730)*4/365))];for(const k of keys){const l=x.services[k],s=season[k];s.demand+=l.lastDemand;s.harvest+=l.lastHarvest;s.gapDays+=l.lastHarvest<l.lastDemand-1e-10?1:0;}}
 }
 const annual=Object.fromEntries(keys.map(k=>{const a=seasonal.reduce((a,s)=>({demand:a.demand+s[k].demand,harvest:a.harvest+s[k].harvest,gapDays:a.gapDays+s[k].gapDays}),{demand:0,harvest:0,gapDays:0});return [k,{...a,service:a.harvest/a.demand}]}));
 results.push({mix,mode,configuration:h.id,annual,seasonal,minStructure,peakError,waterError:e.inspect().hydrology.peakError});
 }
 return {schema:'sylva-tissue-trial/v1',sites:60,days:1460,demandPerSite:{food:.0005,fiber:.0003},results};
}
