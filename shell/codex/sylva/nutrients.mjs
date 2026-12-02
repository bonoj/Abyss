// Optional conservative transport. Dissolved fraction is a proxy, not chemical speciation.
export function createNutrientExchange(plots,mode){
 if(!['abiotic','biotic'].includes(mode))throw Error('unknown exchange');
 const edges=[];const degree=new Uint16Array(plots.length);
 for(let i=0;i<plots.length;i++)for(let j=i+1;j<plots.length;j++)if(Math.hypot(plots[i].x-plots[j].x,plots[i].z-plots[j].z)<=1.55){edges.push([i,j]);degree[i]++;degree[j]++;}
 const fluxes=[],delta=new Float64Array(plots.length),outgoing=new Float64Array(plots.length),donated=new Float64Array(plots.length),received=new Float64Array(plots.length);
 let exported=0,waterMoved=0,bioticMoved=0,mineralized=0;
 function record(i,j,water){if(water>0)fluxes.push([i,j,water]);}
 function step(){
  delta.fill(0);outgoing.fill(0);
  const proposals=fluxes.map(([i,j,w])=>[i,j,w*.035*plots[i].nutrient/Math.max(.15,plots[i].water),'water']);
  fluxes.length=0;
  if(mode==='biotic')for(const [i,j] of edges){
   const a=plots[i],b=plots[j];
   // Local litter and moisture proxy decomposer activity; no new nutrient.
   const activity=Math.min(a.water,b.water)*Math.min(1,(a.detritus+b.detritus)*.5);
   const f=.025*activity*(a.nutrient-b.nutrient)/Math.max(degree[i],degree[j],1);
   if(f!==0)proposals.push([f>0?i:j,f>0?j:i,Math.abs(f),'biotic']);
  }
  for(const [i,j,v] of proposals)outgoing[i]+=v;
  for(const [i,j,v,type] of proposals){
   const f=v*Math.min(1,plots[i].nutrient/Math.max(outgoing[i],1e-30));
   delta[i]-=f;donated[i]+=f;
   if(j<0)exported+=f;else{delta[j]+=f;received[j]+=f;if(type==='water')waterMoved+=f;else bioticMoved+=f;}
  }
  for(let i=0;i<plots.length;i++)plots[i].nutrient+=delta[i];
 }
 function inspect(){return {mode,exported,waterMoved,bioticMoved,mineralized,donated:Array.from(donated),received:Array.from(received),edges:edges.length};}
 return {record,step,inspect,mineralize(v){mineralized+=v},get exported(){return exported}};
}
