// Fixed residence times, source-local return. No new material or external storage.
export function createMaterialCirculation(plots,{foodDays=0,fiberDays=0}={}){
 const duration={food:foodDays,fiber:fiberDays},slots=new Map(),stock={food:0,fiber:0},entered={food:0,fiber:0},returned={food:0,fiber:0};
 for(const v of Object.values(duration))if(!Number.isInteger(v)||v<0)throw Error('invalid residence');
 function deposit(p,k,h,day){
 if(h<=0)return;
 entered[k]+=h;
 if(!duration[k]){p.detritus+=h;returned[k]+=h;return;}
 const due=day+duration[k],key=due;
 if(!slots.has(key))slots.set(key,[]);
 slots.get(key).push([p.id,k,h]);stock[k]+=h;
 }
 function step(day){
 for(const [i,k,h] of slots.get(day)??[]){plots[i].detritus+=h;stock[k]-=h;returned[k]+=h;}
 slots.delete(day);
 }
 function inspect(){return {duration:{...duration},stock:{...stock},entered:{...entered},returned:{...returned},pendingDays:slots.size,error:entered.food+entered.fiber-returned.food-returned.fiber-stock.food-stock.fiber};}
 return {deposit,step,inspect};
}
