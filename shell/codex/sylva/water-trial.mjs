import {createEcology} from './ecology.mjs';
export function waterTrial(){
 const sites=Array.from({length:60},(_,i)=>({x:i%10,z:Math.floor(i/10),elevation:(i%10)*.22+Math.floor(i/10)*.08,guild:i%5}));
 const configurations=[{id:'local',routing:false,facilitation:false},{id:'routing',routing:true,facilitation:false},{id:'living',routing:true,facilitation:true}];
 const results=[];
 for(const mix of ['five','harvest'])for(const mode of ['normal','drought','cold','heat'])for(const h of configurations){
 const e=createEcology(sites.map((s,i)=>({...s,guild:mix==='five'?s.guild:i%3})),{hydrology:h});
 let prev=0,gap=0,days=0,moisture=0,min=1,wetRefuges=0,recovery=null,streak=0,nutrientError=0;
 for(let d=0;d<1460;d++){
 if(d===810)e.setMode(mode);if(d===990)e.setMode('normal');
 e.step();const x=e.inspect(),g=x.shortfall-prev;prev=x.shortfall;nutrientError=Math.max(nutrientError,Math.abs(x.conservationError));
 if(e.plots.some(p=>!Number.isFinite(p.water)||p.water< -1e-10||p.water>1+1e-10)||x.hydrology.peakError>1e-7||nutrientError>1e-8)throw Error('water trial invariant');
 if(d>=730&&d<1095){gap+=g;days+=g>1e-10?1:0;}
 if(d>=810&&d<990){const p=e.plots.filter(p=>p.guild<=2);moisture+=p.reduce((a,b)=>a+b.water,0)/p.length/180;min=Math.min(min,...p.map(p=>p.water));wetRefuges+=p.filter(p=>p.water>=.3).length/p.length/180;}
 if(d>=990&&recovery===null){streak=g<1e-10?streak+1:0;if(streak===30)recovery=d-990-29;}
 }
 const x=e.inspect();results.push({mix,mode,configuration:h.id,service:1-gap/(365*.048),gapDays:days,meanHarvestMoisture:moisture,minHarvestMoisture:min,refugeFraction:wetRefuges,recovery,water:x.hydrology,nutrientError});
 }
 return {schema:'sylva-water-trial/v1',days:1460,sites:60,results};
}
