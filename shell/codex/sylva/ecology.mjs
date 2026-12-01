import {createHydrology} from './hydrology.mjs';
// Sylva 01: dimensionless, deterministic seasonal cohort experiment.
export const GUILDS=Object.freeze([
 {id:'willow',species:'Salix viminalis',opt:15,span:18,rate:.011,turnover:.0015,color:0x749b43},
 {id:'chestnut',species:'Castanea dentata',opt:22,span:16,rate:.009,turnover:.001,color:0x507a37},
 {id:'rye',species:'Secale cereale',opt:8,span:17,rate:.022,turnover:.006,color:0xadb85b},
 {id:'sedge',species:'Carex stricta',opt:17,span:19,rate:.015,turnover:.003,color:0x568a66},
 {id:'moss',species:'Polytrichum commune',opt:7,span:16,rate:.008,turnover:.002,color:0x72904c}
]);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function createEcology(sites,{hydrology=null}={}){
 const plots=sites.map((s,i)=>({...s,id:i,biomass:.35,nutrient:1,detritus:.15,water:.55}));
 const water=hydrology?createHydrology(plots,hydrology):null;
 let day=0,harvest=0,shortfall=0,mode='normal';
 const initial=plots.reduce((a,p)=>a+p.biomass+p.nutrient+p.detritus,0);
 const climate=p=>{const angle=2*Math.PI*(day-80)/365;return {temp:12+13*Math.sin(angle)-p.elevation*2.2+(mode==='cold'?-8:mode==='heat'?8:0),rain:(.012+.006*Math.cos(angle))*(mode==='drought'?.12:1),light:.62+.38*Math.sin(angle)}};
 function step(){
  day++;let available=0;const demand=.0008*plots.length;
  if(water)water.step(plots.map(climate));
  for(const p of plots){
   const g=GUILDS[p.guild],c=climate(p);
   if(!water)p.water=clamp(p.water+c.rain*(p.guild===3?1.5:1)-.009*Math.max(.2,(c.temp+10)/25),0,1);
   const suitability=Math.max(0,1-Math.abs(c.temp-g.opt)/g.span)*clamp(c.light,0,1)*Math.min(1,p.water*2);
   const decay=Math.min(p.detritus,.012*p.detritus*Math.max(.1,clamp((c.temp+8)/28,0,1))*p.water);
   p.detritus-=decay;p.nutrient+=decay;
   const growth=Math.min(p.nutrient,Math.max(0,1-p.biomass)*g.rate*suitability);
   p.nutrient-=growth;p.biomass+=growth;
   const litter=p.biomass*g.turnover*(1+.8*(1-suitability));p.biomass-=litter;p.detritus+=litter;
   if(p.guild===0||p.guild===1||p.guild===2)available+=Math.min(.004,Math.max(0,p.biomass-.40));
  }
  const taken=Math.min(available,demand);harvest+=taken;shortfall+=demand-taken;
  if(available>0)for(const p of plots)if(p.guild<=2){const h=taken*Math.min(.004,Math.max(0,p.biomass-.40))/available;p.biomass-=h;p.detritus+=h;}
 }
 function inspect(){
  const pools=plots.reduce((a,p)=>{a.biomass+=p.biomass;a.nutrient+=p.nutrient;a.detritus+=p.detritus;return a},{biomass:0,nutrient:0,detritus:0});
  return {schema:'sylva-ecology/v1',day,mode,plots:plots.length,pools,conservationError:pools.biomass+pools.nutrient+pools.detritus-initial,harvest,shortfall, ...(water?{hydrology:water.inspect()}:{}),guilds:GUILDS.map((g,i)=>({id:g.id,species:g.species,count:plots.filter(p=>p.guild===i).length,biomass:plots.filter(p=>p.guild===i).reduce((a,p)=>a+p.biomass,0)})),units:'dimensionless nutrient-equivalent proxies; harvest returned immediately to detritus'};
 }
 return {plots,step,inspect,climate,setMode(m){if(!['normal','cold','heat','drought'].includes(m))throw Error('unknown climate');mode=m}};
}
export function smoke(){
 const sites=Array.from({length:30},(_,i)=>({guild:i%5,elevation:(i%7)/3}));
 const a=createEcology(sites),b=createEcology(sites);
 for(let i=0;i<1460;i++){if(i===365){a.setMode('drought');b.setMode('drought')}a.step();b.step()}
 const x=a.inspect();if(JSON.stringify(x)!==JSON.stringify(b.inspect())||Math.abs(x.conservationError)>1e-8||a.plots.some(p=>[p.biomass,p.nutrient,p.detritus,p.water].some(v=>!Number.isFinite(v)||v<0)))throw Error('Sylva ecological smoke failed');
 return {days:x.day,deterministic:true,conservationError:x.conservationError};
}
