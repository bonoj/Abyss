// Conservative, dimensionless soil/surface-water network. No extra rain for any guild.
export function createHydrology(plots,{routing=true,facilitation=true,sedgeRetention=true,understoryRetention=true,spacing=1.55,onFlux=null}={}){
 const n=plots.length, neighbors=plots.map((p,i)=>plots.map((q,j)=>({j,d:Math.hypot(p.x-q.x,p.z-q.z)})).filter(q=>q.j!==i&&q.d<=spacing).map(q=>q.j));
 const surface=new Float64Array(n),delta=new Float64Array(n);
 const sum=()=>plots.reduce((a,p,i)=>a+p.water+surface[i],0);
 const initial=sum();let rain=0,evap=0,outflow=0,transfer=0,peakError=0;
 const retention=p=>Math.min(1,(facilitation&&(p.guild===3||p.guild===4)&&(p.guild!==3||sedgeRetention)?p.biomass:0)+(understoryRetention?(p.understory??0):0));
 function step(climates){
  delta.fill(0);
  for(let i=0;i<n;i++){
   const p=plots[i],c=climates[i],r=retention(p);
   rain+=c.rain;surface[i]+=c.rain;
   const infiltrate=Math.min(surface[i],1-p.water,.035+.035*r);
   surface[i]-=infiltrate;p.water+=infiltrate;
   const demand=.009*Math.max(.2,(c.temp+10)/25)*(1-.45*r)+(p.understory??0)*.004;
   const e=Math.min(p.water,demand);p.water-=e;evap+=e;
   const se=Math.min(surface[i],.004*(1-.5*r));surface[i]-=se;evap+=se;
   const overflow=Math.max(0,surface[i]-(.025+.45*r));
   surface[i]-=overflow;
   const downhill=routing?neighbors[i].filter(j=>plots[j].elevation<p.elevation-1e-6):[];
   if(downhill.length){const weights=downhill.map(j=>p.elevation-plots[j].elevation),w=weights.reduce((a,b)=>a+b,0);downhill.forEach((j,k)=>{const f=overflow*weights[k]/w;delta[j]+=f;if(onFlux)onFlux(i,j,f);});transfer+=overflow;}else {outflow+=overflow;if(onFlux)onFlux(i,-1,overflow);}
  }
  for(let i=0;i<n;i++)surface[i]+=delta[i];
  // Symmetric soil moisture equalization; simultaneous fluxes, bounded by stock.
  if(routing){
   delta.fill(0);
   for(let i=0;i<n;i++)for(const j of neighbors[i])if(j>i){
    const a=plots[i],b=plots[j],f=.12*(a.water-b.water)/Math.max(neighbors[i].length,neighbors[j].length,1);
    delta[i]-=f;delta[j]+=f;transfer+=Math.abs(f);if(onFlux&&f!==0)onFlux(f>0?i:j,f>0?j:i,Math.abs(f));if(onFlux&&f!==0)onFlux(f>0?i:j,f>0?j:i,Math.abs(f));
   }
   for(let i=0;i<n;i++)plots[i].water+=delta[i];
  }
  const error=sum()-initial-rain+evap+outflow;peakError=Math.max(peakError,Math.abs(error));
 }
 function inspect(){return {routing,facilitation,initial,rain,evap,outflow,transfer,soil:plots.reduce((a,p)=>a+p.water,0),surface:surface.reduce((a,b)=>a+b,0),error:sum()-initial-rain+evap+outflow,peakError,edges:neighbors.reduce((a,b)=>a+b.length,0)/2}}
 return {step,inspect,surface};
}
