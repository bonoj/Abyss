import {createMaterialCirculation} from './materials.mjs';
import {createNutrientExchange} from './nutrients.mjs';
import {GUILDS} from './ecology.mjs';
import {createHydrology} from './hydrology.mjs';
const bound=(x,a,b)=>Math.min(b,Math.max(a,x));
export const TISSUES=Object.freeze([
 {service:'fiber',allocation:.48,cap:.32,decay:.001,rate:.004},
 {service:'food',allocation:.55,cap:.24,decay:.009,rate:.006},
 {service:'food',allocation:.65,cap:.20,decay:.014,rate:.006},
 {service:null,allocation:0,cap:0,decay:0,rate:0},
 {service:null,allocation:0,cap:0,decay:0,rate:0}
]);
export function createTissueEcology(sites,{hydrology={routing:true,facilitation:true},demand={food:.0005,fiber:.0003},understory=false,extraGuilds=[],harvestPolicy=null,nutrientExchange=null,materialResidence=null,fiberPolicy=null}={}){
 const guilds=[...GUILDS,...extraGuilds],tissues=[...TISSUES,...extraGuilds.map(g=>({...g,rate:g.harvestRate}))];
 const inWindow=(d,a,b)=>a<=b?d>=a&&d<=b:d>=a||d<=b;
 let season=0;
 const plots=sites.map((s,i)=>({...s,id:i,structure:.35,tissue:0,nutrient:1,detritus:.15,water:.55,biomass:.35}));
 if(understory)for(const p of plots){p.understory=p.guild<3?.05:0;p.structure-=p.understory;p.biomass=p.structure+p.understory;}
 const protectedReserve=extraGuilds.some(g=>g.propaguleCap>0);
 if(protectedReserve)for(const p of plots){const g=guilds[p.guild];p.propagule=Math.min(p.structure,g.propaguleCap??0);p.structure-=p.propagule;}
 const circulation=materialResidence?createMaterialCirculation(plots,materialResidence):null;
 const exchange=nutrientExchange?createNutrientExchange(plots,nutrientExchange):null;
 const water=createHydrology(plots,exchange?{...hydrology,onFlux:exchange.record}:hydrology);
 const initial=plots.length*1.5,services=['food','fiber'],ledger=Object.fromEntries(services.map(k=>[k,{demand:0,harvest:0,shortfall:0,gapDays:0,lastDemand:0,lastHarvest:0}]));
 let day=0,mode='normal',harvestViolation=0,foodShed=0;
 const climate=p=>{const a=2*Math.PI*(day-80)/365;return {temp:12+13*Math.sin(a)-p.elevation*2.2+(mode==='cold'?-8:mode==='heat'?8:0),rain:(.012+.006*Math.cos(a))*(mode==='drought'?.12:1),light:.62+.38*Math.sin(a)}};
 function step(){
  day++;if(circulation)circulation.step(day);const climates=plots.map(climate);water.step(climates);if(exchange)exchange.step();
  season=(day-1)%365;
  for(const p of plots){
   const g=guilds[p.guild],t=tissues[p.guild],c=climates[p.id];
   const suitability=Math.max(0,1-Math.abs(c.temp-g.opt)/g.span)*bound(c.light,0,1)*Math.min(1,p.water*2);
   const decay=Math.min(p.detritus,.012*p.detritus*Math.max(.1,bound((c.temp+8)/28,0,1))*p.water);
   p.detritus-=decay;p.nutrient+=decay;if(exchange)exchange.mineralize(decay);
   let growth=Math.min(p.nutrient,Math.max(0,1-p.structure-p.tissue-(p.propagule??0))*g.rate*suitability);
   if(understory&&p.guild<3){
    const u=p.understory,space=Math.max(0,1-p.structure-p.tissue-u);
    const light=bound(c.light,0,1),shade=Math.min(.85,p.structure*.8);
    const cover=Math.max(0,1-Math.abs(c.temp-7)/16)*light*(1-shade)*Math.min(1,p.water*2);
    growth=space*g.rate*suitability*(1-.25*u);
    let ug=Math.min(Math.max(0,.30-u),space*.008*cover);
    const scale=Math.min(1,p.nutrient/Math.max(1e-30,growth+ug),space/Math.max(1e-30,growth+ug));
    growth*=scale;ug*=scale;
    const loss=u*.002*(1+.8*(1-cover));p.understory+=ug-loss;p.nutrient-=ug;p.detritus+=loss;
   }
   const phenology=p.guild>=5?(inWindow(season,t.start,t.end)?1:0):p.guild===1?(season>=155&&season<=285?1:0):p.guild===2?(season>=55&&season<=190?1:0):1;
   if(protectedReserve&&g.propaguleCap>0){
    // Internal transfer sustains regrowth; reserve is never directly harvested.
    const mobilize=Math.min(p.propagule,Math.max(0,.28-p.structure),.003*suitability);
    p.propagule-=mobilize;p.structure+=mobilize;
    const refill=Math.min(growth*.30,Math.max(0,g.propaguleCap-p.propagule));
    p.propagule+=refill;p.nutrient-=refill;growth-=refill;
   }
   const allocation=p.structure>=.28?t.allocation*phenology:0;
   const tissue=Math.min(Math.max(0,t.cap-p.tissue),growth*allocation);
   p.nutrient-=growth;p.structure+=growth-tissue;p.tissue+=tissue;
   const litter=p.structure*g.turnover*(1+.8*(1-suitability)),shed=p.tissue*t.decay;
   p.structure-=litter;p.tissue-=shed;p.detritus+=litter+shed;if(harvestPolicy&&t.service==='food')foodShed+=shed;
  }
  for(const k of services){
   const candidates=plots.filter(p=>tissues[p.guild].service===k);
   const available=p=>p.structure>=.28&&(p.guild<5||inWindow(season,tissues[p.guild].accessStart,tissues[p.guild].accessEnd))?Math.min(tissues[p.guild].rate,p.tissue):0;
   const need=demand[k]*plots.length,l=ledger[k];
   let taken=0;
   if((harvestPolicy&&k==='food')||(fiberPolicy&&k==='fiber')){
    const caps=candidates.map(p=>available(p)), amounts=(k==='fiber'?fiberPolicy:harvestPolicy)(candidates,caps,need,season,tissues);
    if(amounts.length!==caps.length||amounts.some((v,i)=>!Number.isFinite(v)||v<0||v>caps[i]+1e-12)||amounts.reduce((a,b)=>a+b,0)>need+1e-12)throw Error('invalid harvest policy');
    candidates.forEach((p,i)=>{const h=Math.min(p.tissue,amounts[i]);p.tissue-=h;if(circulation)circulation.deposit(p,k,h,day);else p.detritus+=h;taken+=h;});
   }else{
    const total=candidates.reduce((a,p)=>a+available(p),0);taken=Math.min(total,need);
    if(total>0)for(const p of candidates){const before=p.structure,h=Math.min(p.tissue,taken*available(p)/total);p.tissue-=h;if(circulation)circulation.deposit(p,k,h,day);else p.detritus+=h;if(p.structure!==before||p.structure<.28&&h>0)harvestViolation++;}
   }
   l.demand+=need;l.harvest+=taken;l.shortfall+=need-taken;l.gapDays+=taken<need-1e-10?1:0;l.lastDemand=need;l.lastHarvest=taken;
  }
  for(const p of plots)p.biomass=p.structure+p.tissue+(p.understory??0)+(p.propagule??0);
 }
 function inspect(){
  const pools=plots.reduce((a,p)=>{for(const k of ['structure','tissue','nutrient','detritus'])a[k]+=p[k];return a},{structure:0,tissue:0,nutrient:0,detritus:0});
  if(protectedReserve)pools.propagule=plots.reduce((a,p)=>a+p.propagule,0);
  if(circulation){const stock=circulation.inspect().stock;pools.foodInUse=stock.food;pools.fiberInUse=stock.fiber;}
  if(understory)pools.understory=plots.reduce((a,p)=>a+p.understory,0);
  return {schema:'sylva-tissue/v1',day,mode,pools,services:JSON.parse(JSON.stringify(ledger)),harvestViolation,...(circulation?{materialCirculation:circulation.inspect()}:{}),...(harvestPolicy?{foodShed}:{}),...(exchange?{nutrientExchange:exchange.inspect()}:{}),conservationError:Object.values(pools).reduce((a,b)=>a+b,0)+(exchange?exchange.exported:0)-initial,hydrology:water.inspect(),guilds:guilds.map((g,i)=>({id:g.id,count:plots.filter(p=>p.guild===i).length,structure:plots.filter(p=>p.guild===i).reduce((a,p)=>a+p.structure,0),tissue:plots.filter(p=>p.guild===i).reduce((a,p)=>a+p.tissue,0)})),units:circulation?'dimensionless nutrient-equivalent proxies; harvested material held in finite residence pools before local return':'dimensionless nutrient-equivalent proxies; food/fiber cannot substitute; harvested material immediately returned to detritus'};
 }
 return {plots,step,inspect,climate,setMode(m){if(!['normal','cold','heat','drought'].includes(m))throw Error('unknown climate');mode=m}};
}
