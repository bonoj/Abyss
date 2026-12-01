// Headless extraction of unmodified Atlas source sections; no renderer.
export function atlasSites(){
const topology='atlas',NX=85,NY=21,NZ=85,MINY=-3.6,MAXY=3.6,WORLD_HALF=25.2;
 const atlas=(()=>{const width=85,height=85,halfExtent=25.2,size=width*height;
 const fields={jurisdiction:new Uint8Array(size),gradientWeight:new Uint8Array(size),elevation:new Float32Array(size),substrate:new Uint8Array(size),hydrology:new Uint8Array(size),provenance:new Uint8Array(size),strata:new Uint8Array(size),population:new Uint8Array(size),features:new Uint8Array(size)};
 return {version:2,origin:[0,0],halfExtent,resolution:[width,height],seed:741,fields,regions:{0:'unassigned',1:'summerlands',2:'winter-kings-realm',3:'gradient',4:'other'},compiled:true};})();
 atlas.fields.elevation.fill(1.15);atlas.fields.strata.fill(1);
 if(topology==='atlas')for(let z=0;z<85;z++)for(let x=0;x<85;x++){
  const X=(x/84*2-1)*25.2,Z=(z/84*2-1)*25.2;
  const mesa=(cx,cz,r,h)=>{
   const dx=X-cx,dz=Z-cz,a=Math.atan2(dz,dx);
   const edge=r*(1+.08*Math.sin(5*a+cx)+.05*Math.sin(9*a+cz));
   const t=Math.max(0,Math.min(1,(Math.hypot(dx,dz)-edge+.3)/1.05));
   return h*(1-t*t*(3-2*t));
  };
  const m=Math.max(mesa(-10,6,4.4,1.55),mesa(11,-8,3.7,1.3));
  const dx=X-10,dz=Z-10,rad=Math.hypot(dx/8.5,dz/8);
  const t=Math.max(0,Math.min(1,(rad-.62)/.56)),mask=1-t*t*(3-2*t);
  const ridge=Math.pow(1-Math.abs(Math.sin(dx*.57+Math.sin(dz*.38))),.65);
  const spur=Math.pow(1-Math.abs(Math.sin(dz*.83-dx*.31)),1.7);
  const peak=mask*(.3+1.65*(ridge*.74+spur*.26));
  const i=x+85*z;
  atlas.fields.elevation[i]=1.15+Math.max(m,peak);
  atlas.fields.features[i]=peak>.12?2:m>.04?1:0;
  atlas.fields.substrate[i]=peak>.12?3:m>.04?4:1;
 }


 const field=new Float32Array(NX*NY*NZ),id=(x,y,z)=>x+NX*(y+NY*z);
 const xp=x=>(x/(NX-1)*2-1)*WORLD_HALF,yp=y=>MINY+y/(NY-1)*(MAXY-MINY),zp=z=>(z/(NZ-1)*2-1)*WORLD_HALF;

let fieldMin,fieldMax,solidCount,voidCount;const operations=[];
 fieldMin=Infinity;fieldMax=-Infinity;solidCount=0;voidCount=0;
 for(let z=0;z<NZ;z++)for(let y=0;y<NY;y++)for(let x=0;x<NX;x++){
  const X=xp(x),Y=yp(y),Z=zp(z);
  let top=topology==='atlas'?atlas.fields.elevation[x+NX*z]:1.15,bottom=-1.15;
  for(const op of operations){if(op.kind==='through-hole')continue;const d=Math.hypot(X-op.x,Z-op.z)/op.r;if(d<1){const w=(1-d*d)**2;if(op.face==='top')top+=op.delta*w;else bottom-=op.delta*w}}
  let v=Math.min(top-Y,Y-bottom);
  for(const op of operations){if(op.kind!=='through-hole')continue;const d=Math.hypot(X-op.x,Z-op.z);v=Math.min(v,d-op.r)}
  field[id(x,y,z)]=v;fieldMin=Math.min(fieldMin,v);fieldMax=Math.max(fieldMax,v);if(v>0)solidCount++;else voidCount++;
 }

 function fieldSample(X,Y,Z){const gx=(X/WORLD_HALF+1)*(NX-1)/2,gy=(Y-MINY)/(MAXY-MINY)*(NY-1),gz=(Z/WORLD_HALF+1)*(NZ-1)/2;if(gx<0||gy<0||gz<0||gx>=NX-1||gy>=NY-1||gz>=NZ-1)return -1;const x=Math.floor(gx),y=Math.floor(gy),z=Math.floor(gz),a=gx-x,b=gy-y,c=gz-z,lerp=(p,q,t)=>p+(q-p)*t;const layer=k=>lerp(lerp(field[id(x,y,k)],field[id(x+1,y,k)],a),lerp(field[id(x,y+1,k)],field[id(x+1,y+1,k)],a),b);return lerp(layer(z),layer(z+1),c)}

// Shared signed-field top-surface lookup. Preserve Genesis's original crossing semantics.
function createTerrainSurfaceQuery(terrain){
 return function terrainSurface(x,z){
  let prior=terrain.sample(x,3.58,z);
  for(let y=3.52;y>=-3.58;y-=.07){
   const value=terrain.sample(x,y,z);
   if(prior<=0&&value>0){
    let lo=y,hi=y+.07;
    for(let k=0;k<9;k++){const mid=(lo+hi)/2;if(terrain.sample(x,mid,z)>0)lo=mid;else hi=mid;}
    return (lo+hi)/2;
   }
   prior=value;
  }
  return null;
 };
}

const surface=createTerrainSurfaceQuery({sample:fieldSample}),world={visibleEntity:(x,y,z,r=0)=>Math.hypot(x,y,z)+r<=10.07},sites=[];
 for(let iz=-7;iz<=7;iz++)for(let ix=-7;ix<=7;ix++){
  const x=ix*1.05+.12*Math.sin(iz*13+ix*5),z=iz*1.05+.12*Math.cos(ix*7-iz*3);
  if(Math.hypot(x,z)>8.2)continue;
  const y=surface(x,z);if(y===null||!world.visibleEntity(x,y+.9,z,.7))continue;
  const guild=y>1.2?4:y<-.4?3:((ix+iz*3)%3+3)%3;
  sites.push({x,y,z,elevation:y,guild});
 }

return sites;
}
