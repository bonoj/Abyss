// Explicit one-tap witness. Public anonymous Memory: no personal data, no background writes.
export const MEMORY='https://iqglyokmcobegledbfcm.supabase.co/functions/v1/memory/v1/data/kardashev/observations';
const round=(n)=>Number.isFinite(n)?Math.round(n*1000)/1000:null;
const vec=(v)=>Array.isArray(v)?v.slice(0,4).map(round):null;
export function frameStats(samples){
 const a=samples.filter(x=>Number.isFinite(x)&&x>0).sort((a,b)=>a-b);
 return {n:a.length,p50:round(a[Math.floor((a.length-1)*.5)]),p95:round(a[Math.floor((a.length-1)*.95)]),max:round(a.at(-1)),over33:a.filter(x=>x>33.33).length,over50:a.filter(x=>x>50).length};
}
export function packet(report,{frames=[],viewport=[],screen=null,render=null,nonce,at,executingAsset=null}={}){
 const mount=report.mount?.worlds?.find(x=>x.id==='kardashev'),w=mount?.world||{},c=report.camera||{},v=w.claudia||{},p=w.player||{};
 // Explicit whitelist. Never transmit URL, UA, cookies, account data, screenshots, arbitrary errors or page contents.
 return {schema:'kardashev-eye/v1',nonce,at,build:report.identity?.build||'unverified',executingAsset,viewport:vec(viewport),fps:round(report.identity?.fps),frames:frameStats(frames),
 camera:{position:vec(c.position),azimuth:round(c.azimuth),elevation:round(c.elevation),distance:round(c.distance),targetY:round(c.targetY),fov:round(c.fov),aspect:round(c.aspect)},
 mount:{present:!!mount,active:!!mount?.active,failed:!!(mount?.error||mount?.inspectionError)},
 player:{ready:!!p.ready,state:typeof p.state==='number'?p.state:null,clock:round(p.clock),duration:round(p.duration),follow:!!p.follow,error:!!p.error,rate:round(w.clockSampling?.sampleRate),sample:round(w.clockSampling?.sampleClock)},
 cue:{index:w.cue?.index??null,mode:['home','parallax','ladder','star','galaxy'].includes(w.mode)?w.mode:null,amount:round(w.amount),form:round(v.form),ambient:round(v.ambient)},
 vessel:{stations:Number.isFinite(v.stations)?v.stations:null,watch:!!v.watch,anchor:vec(v.screen?.anchor),center:vec(v.screen?.projectedCenter),size:vec(v.screen?.worldSize),front:v.screen?.front??null,scale:round(v.screen?.scale)},
 ship:v.ship?{stage:['earth','cislunar','solar','belt'].includes(v.ship.stage)?v.ship.stage:null,installed:round(v.ship.installed),inbound:round(v.ship.inbound),earthRadius:round(v.ship.earthRadius),sunRadius:round(v.ship.sunRadius),modules:(v.ship.modules||[]).slice(0,12).map(m=>({id:typeof m.id==='string'&&/^claudia\.[a-z.]{1,40}$/.test(m.id)?m.id:null,parent:typeof m.parent==='string'&&/^claudia\.[a-z.]{1,40}$/.test(m.parent)?m.parent:null,p:vec(m.p),visible:!!m.visible,attached:!!m.attached}))}:null,
 construction:v.ship?.construction?{state:['staged','pickup','transit','alignment','attached'].includes(v.ship.construction.state)?v.ship.construction.state:null,attached:!!v.ship.construction.attached,cargoPosition:vec(v.ship.construction.cargoPosition),workerPosition:vec(v.ship.construction.workerPosition),maxGap:round(v.ship.construction.maxGap),minFacing:round(v.ship.construction.minFacing),modules:round(v.ship.construction.modules),connections:round(v.ship.construction.connections),yardModules:round(v.ship.construction.yardModules),workerModules:round(v.ship.construction.workerModules)}:null,
 screen,render};
}
export async function publishEye(value,request=fetch){
 const body=JSON.stringify(value);if(new TextEncoder().encode(body).length>4096)throw Error('payload_limit');
 const wr=await request(MEMORY,{method:'POST',headers:{'Content-Type':'application/json'},body});
 if(!wr.ok)throw Error('write_'+wr.status);
 const receipt=await wr.json();if(!receipt.ok||receipt.id==null)throw Error('receipt');
 const rd=await request(MEMORY+'?limit=30',{cache:'no-store'});if(!rd.ok)throw Error('read_'+rd.status);
 const result=await rd.json();const found=result.events?.find(e=>String(e.id)===String(receipt.id)&&e.value?.schema===value.schema&&e.value?.nonce===value.nonce);
 if(!found)throw Error('readback_missing');return receipt.id;
}
