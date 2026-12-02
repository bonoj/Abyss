import {createTissueEcology} from './tissues.mjs';
import {atlasSites} from './atlas-fixture.mjs';
import {PANTRY} from './pantry.mjs';
import {stewardshipPolicy} from './stewardship.mjs';
// Deterministic retirement is known; future weather is not. No new stock.
export function createRenewalSettlement(sites,{layout='tuber',population=1,pattern='reference',lead=90,onTransfer=null}={}){
 if(![0,90,180].includes(lead))throw Error('invalid lead');
 const n=sites.length,selected=new Set([1,2].flatMap(g=>sites.map((s,i)=>({s,i})).filter(x=>x.s.guild===g).filter((_,i)=>i%2===0).slice(0,18).map(x=>x.i)));
 const planted=sites.map((s,i)=>({...s,guild:layout==='tuber'&&selected.has(i)?6:s.guild}));
 const catalog=PANTRY.map((g,i)=>i===1?{...g,accessStart:0,accessEnd:364}:g);
 const scale=population*.01,daily=.0003*scale*n,target=365*daily,maintenance=182.5*daily;
 const demand={food:0,fiber:0},queue=[],retire=new Map(),release=new Map(),activate=new Map(),maintReturn=new Map();
 const totals=Object.fromEntries(['construction','maintenance','replacement'].map(k=>[k,{requested:0,fulfilled:0,matured:0,missed:0}]));
 let day=0,active=0,staged=0,maint=0,commissioned=0,backlog=0,foodGaps=0,structureGapDays=0,structureDeficit=0,peakStaged=0,peakError=0,minN=Infinity,last=null,firstCommissioned=null;
 let plan=[],cursor=0;
 const add=(map,key,v)=>map.set(key,(map.get(key)??0)+v);
 const pop=(map,key)=>{const v=map.get(key)??0;map.delete(key);return v;};
 function request(kind,amount,activation,deadline){if(amount<=0)return;queue.push({kind,amount,left:amount,activation,deadline});totals[kind].requested+=amount;backlog+=amount;}
 function install(amount,at){if(amount<=0)return;add(retire,at+730,amount);add(release,at+730-lead,amount);}
 function fiberActivation(h,harvestDay){
 // harvestDay is ecology's one-based day; settlement clock is zero-based.
 let remaining=h,parts=[];
 while(remaining>1e-15&&cursor<plan.length){
 const q=plan[cursor],take=Math.min(q.left,remaining);q.left-=take;remaining-=take;
 if(take>0)parts.push({amount:take,activation:Math.max(harvestDay,q.activation+1),kind:q.kind});
 if(q.left<=1e-15)cursor++;
 }
 if(remaining>0)parts.push({amount:remaining,activation:harvestDay,kind:'roundoff'});
 if(remaining>1e-10)throw Error('unplanned fiber');
 return parts;
 }
 const ecology=createTissueEcology(planted,{extraGuilds:catalog,harvestPolicy:layout==='tuber'?stewardshipPolicy('perishable-first'):null,demand,materialResidence:{foodDays:7,fiberDays:730,fiberActivation,onTransfer}});
 const events=Array.from({length:5},(_,i)=>({start:730+i*730+(pattern==='reference'?80:170),mode:(pattern==='reference'?['drought','cold','heat','drought','heat']:['heat','drought','cold','heat','drought'])[i]}));
 function step(){
 const d=day,occupied=d>=730,season=d%365;
 const event=events.find(e=>d>=e.start&&d<e.start+180);ecology.setMode(event?.mode??'normal');
 if(occupied){
 demand.food=.0005*scale;
 active-=pop(retire,d);const activated=pop(activate,d);staged-=activated;active+=activated;install(activated,d);
 maint-=pop(maintReturn,d);
 const due=pop(release,d);if(due)request('replacement',due,d+lead,d+(lead||180));
 if(d===730)request('construction',target,d,d+180);
 if([0,91,182,273].includes((d-730)%365))request('maintenance',maintenance/4,d,d+180);
 queue.sort((a,b)=>a.deadline-b.deadline);
 const urgent=queue.some(q=>q.left>1e-12&&q.deadline-d<=30);
 demand.fiber=((season>=80&&season<=300)||urgent?Math.min(Math.max(0,backlog),4*daily):0)/n;
 plan=queue.map(q=>({left:q.left,activation:q.activation,kind:q.kind}));cursor=0;
 }
 ecology.step();last=ecology.inspect();const f=last.services.food,l=last.services.fiber,m=last.materialCirculation;
 peakError=Math.max(peakError,Math.abs(last.conservationError));
 if(last.harvestViolation||peakError>1e-8||Math.abs(m.error)>1e-8||last.hydrology.peakError>1e-6||ecology.plots.some(p=>['structure','tissue','nutrient','detritus','water'].some(k=>!Number.isFinite(p[k])||p[k]<-1e-10)))throw Error('renewal ecology invariant');
 if(occupied){
 foodGaps+=f.lastHarvest<f.lastDemand-1e-10?1:0;minN=Math.min(minN,...ecology.plots.map(p=>p.nutrient));
 let supply=l.lastHarvest;
 for(const q of queue){
 const take=Math.min(q.left,supply);q.left-=take;supply-=take;backlog-=take;totals[q.kind].fulfilled+=take;
 if(q.kind==='maintenance'){maint+=take;add(maintReturn,d+730,take);}
 else if(q.activation>d){staged+=take;add(activate,q.activation,take);}
 else{active+=take;install(take,d);if(q.kind==='construction')commissioned+=take;}
 if(supply<=0)break;
 }
 for(const q of queue)if(q.deadline===d){totals[q.kind].matured+=q.amount;totals[q.kind].missed+=q.left;}
 for(let i=queue.length-1;i>=0;i--)if(queue[i].deadline<=d&&queue[i].left<=1e-12)queue.splice(i,1);
 const sum=k=>Object.values(totals).reduce((a,t)=>a+t[k],0);
 if(supply>1e-10||Math.abs(sum('requested')-sum('fulfilled')-backlog)>1e-8||Math.abs(active+staged+maint-m.stock.fiber)>1e-8||active< -1e-10||staged< -1e-10||active>target+1e-8)throw Error('renewal ledger');
 if(firstCommissioned===null&&commissioned>=target-1e-10)firstCommissioned=d+1;
 if(d>=1095){const deficit=Math.max(0,target-active);structureGapDays+=deficit>1e-10?1:0;structureDeficit+=deficit;}
 peakStaged=Math.max(peakStaged,staged);
 }
 day++;
 }
 function inspect(){const matured=Object.values(totals).reduce((a,t)=>a+t.matured,0),missed=Object.values(totals).reduce((a,t)=>a+t.missed,0);return {day,layout,population,pattern,lead,foodGaps,structureGapDays,structureDeficit,active,staged,maint,peakStaged,target,commissioned,firstCommissioned,backlog,matured,missed,totals:JSON.parse(JSON.stringify(totals)),minN:Number.isFinite(minN)?minN:null,peakError,waterError:last?.hydrology.peakError??0,feasible:day>=4380&&foodGaps===0&&structureGapDays===0&&missed<1e-10&&commissioned>=target-1e-10};}
 return {ecology,step,inspect};
}
export function renewalTrial(){
 const sites=atlasSites(),results=[];
 for(const layout of ['current','tuber'])for(const population of [1,5,25])for(const pattern of ['reference','shifted'])for(const lead of [0,90,180]){
 const s=createRenewalSettlement(sites,{layout,population,pattern,lead});for(let d=0;d<4380;d++)s.step();results.push(s.inspect());
 }
 return {schema:'sylva-renewal/v1',days:4380,results};
}
