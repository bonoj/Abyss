import * as T from 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js';
import {createClaudia} from './vessel.js';
import {scoreAt,STATION_TIMES} from './flight.js';
// A playful, opt-in observatory. Distances and geometry are illustrative, power is calibrated.
export function createKardashev(){
 const group=new T.Group(), exhibits=new T.Group(), stars=new T.Group();group.add(stars,exhibits);const claudia=createClaudia();group.add(claudia.group);exhibits.scale.setScalar(.66);exhibits.position.y=-4.8;
 const palette={ice:0x7adfff,gold:0xffc36c,ink:0x10253c,white:0xfff3d3};
 let seed=741;const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
 const basic=(color,extra={})=>new T.MeshBasicMaterial({color,...extra});
 const sphere=(r,color,parent,x=0,y=0,z=0)=>{const m=new T.Mesh(new T.SphereGeometry(r,32,20),basic(color));m.position.set(x,y,z);parent.add(m);return m};
 function points(parent,coords,colors,size){let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));let p=new T.Points(geo,new T.PointsMaterial({size,vertexColors:true,transparent:true,opacity:.93,depthWrite:false,sizeAttenuation:true}));parent.add(p);return p}
 function ring(parent,r,color,opacity=.5){const o=new T.Mesh(new T.TorusGeometry(r,.025,6,100),basic(color,{transparent:true,opacity}));o.rotation.x=Math.PI/2;parent.add(o);return o}
 function halo(parent,r,color,opacity){let m=sphere(r,color,parent);m.material.transparent=true;m.material.opacity=opacity;m.material.depthWrite=false;m.material.blending=T.AdditiveBlending;return m}
 function mesh(parent,geom,mat,x=0,y=0,z=0){let o=new T.Mesh(geom,mat);o.position.set(x,y,z);parent.add(o);return o}
 const bg=[],bc=[];for(let i=0;i<1100;i++){let v=new T.Vector3(rand()-.5,rand()-.5,rand()-.5).normalize().multiplyScalar(12+rand()*37);bg.push(...v.toArray());let c=new T.Color().setHSL(.53+rand()*.14,.25,.48+rand()*.45);bc.push(c.r,c.g,c.b)}points(stars,bg,bc,.075);
 const modes=['home','parallax','ladder','star','galaxy'], groups=modes.map(()=>{let g=new T.Group();exhibits.add(g);return g});
 const [home,parallax,ladder,stellar,galactic]=groups;
 // Time-scored vignettes live around the cinema, leaving the original lab intact.
 const vignette=new T.Group();group.add(vignette);
 const emberScene=new T.Group(),machineScene=new T.Group(),marsScene=new T.Group(),voyageScene=new T.Group();vignette.add(emberScene,machineScene,marsScene,voyageScene);
 const emberCore=sphere(.48,0xffc36c,emberScene,0,-4.8,1);const emberHalo=halo(emberCore,1.25,0xff7a28,.12);
 const gears=[];for(let i=0;i<3;i++){let g=new T.Group();g.position.set(-4+i*4,-4.4,-1);machineScene.add(g);gears.push(g);let r=1.05+i*.18;const tor=ring(g,r,0xe5ac5c,.8);tor.rotation.x=0;for(let j=0;j<16;j++){let a=j*Math.PI/8,o=mesh(g,new T.BoxGeometry(.26,.37,.16),basic(0xcba15f),Math.cos(a)*r,Math.sin(a)*r,0);o.rotation.z=a-Math.PI/2}}
 const earth=sphere(1.05,0x4698e3,marsScene,-5.2,-3,0),mars=sphere(.86,0xc66a43,marsScene,5.2,-3,0);halo(earth,1.1,0x55c7ff,.12);halo(mars,.95,0x8dcfff,.12);
 const beamLine=new T.Line(new T.BufferGeometry().setFromPoints([earth.position,mars.position]),new T.LineDashedMaterial({color:0x91bfff,dashSize:.15,gapSize:.12,transparent:true,opacity:.6}));beamLine.computeLineDistances();marsScene.add(beamLine);
 const pulse=sphere(.15,0xe0f4ff,marsScene);const moon=sphere(.55,0xb1b9c4,marsScene,-3,-4.7,0);
 const streaks=[];for(let i=0;i<65;i++){let a=rand()*Math.PI*2,r=4+rand()*5;let o=mesh(voyageScene,new T.CylinderGeometry(.025,.007,.6+rand(),5),basic(i%4?0x78bbff:0xffd296,{transparent:true,opacity:.75}),Math.cos(a)*r,Math.sin(a)*r,-4-rand()*8);o.rotation.x=Math.PI/2;streaks.push({o,base:o.position.z,phase:rand()})}
 function poseVignette(t){
  const active=follow;emberScene.visible=active&&cue.ember;machineScene.visible=active&&t>=19&&t<44;
  marsScene.visible=active&&t>=75&&t<92;voyageScene.visible=active&&t>=132&&t<142;
  gears.forEach((g,i)=>g.rotation.z=t*(i%2?-.7:.7));emberHalo.scale.setScalar(1+.22*Math.sin(t*5));emberCore.scale.setScalar(1+.08*Math.sin(t*7));
  pulse.position.copy(earth.position).lerp(mars.position,((t-82)%5+5)%5/5);
  streaks.forEach(({o,base,phase})=>{o.position.z=base+((t*2+phase*12)%12)});
 }

 // Planet, continents and a grid of tiny lights.
 const planet=new T.Group();home.add(planet);
 mesh(planet,new T.SphereGeometry(2.15,48,32),new T.MeshStandardMaterial({color:0x205996,roughness:.88}));
 let pc=[],cc=[];for(let i=0;i<1800;i++){let y=rand()*2-1,a=rand()*Math.PI*2,x=Math.sqrt(1-y*y)*Math.cos(a),z=Math.sqrt(1-y*y)*Math.sin(a);let land=Math.sin(x*7+z*4)+Math.cos(y*9-x*2)+Math.sin(z*12+y*5);if(land>.65){pc.push(x*2.17,y*2.17,z*2.17);let c=new T.Color(land>1.8?0xffd49a:0x70ba8c);cc.push(c.r,c.g,c.b)}}points(planet,pc,cc,.077);
 halo(planet,2.24,0x43adff,.11);halo(planet,2.37,0x379bff,.045);
 const homeArray=new T.Group();home.add(homeArray);ring(homeArray,3.35,palette.ice);ring(homeArray,4.15,palette.ice,.2);
 const panels=[];for(let i=0;i<80;i++){let a=i*2.399963,r=i%2?3.35:4.15,p=mesh(homeArray,new T.BoxGeometry(.33,.035,.58),basic(0x76dcff),Math.cos(a)*r,0,Math.sin(a)*r);p.rotation.y=-a;panels.push(p)}
 // A nearby star against a distant backdrop, seen from either side of a baseline.
 const observer=new T.Group();parallax.add(observer);
 mesh(observer,new T.CylinderGeometry(.25,.4,.6,12),basic(palette.ice),0,.3,0);
 mesh(observer,new T.CylinderGeometry(.14,.22,.7,12),basic(0xcbeaff),0,.65,-.25).rotation.x=-Math.PI/3;
 const nearStar=sphere(.29,0xffd296,parallax,-.25,0,0),farStar=sphere(.24,0xa7c9ff,parallax,0,0,-5.4);
 halo(nearStar,.45,0xffd296,.13);halo(farStar,.39,0xa7c9ff,.12);
 const baseline=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(-2.5,-.05,4),new T.Vector3(2.5,-.05,4)]),new T.LineBasicMaterial({color:0x6ac8e6}));parallax.add(baseline);
 for(let i=0;i<11;i++){let x=-2.5+i*.5;mesh(parallax,new T.BoxGeometry(.035,.04,.2),basic(0x6ac8e6),x,-.05,4)}
 const sight=[nearStar,farStar].map((star,i)=>{let geo=new T.BufferGeometry().setFromPoints([new T.Vector3(),star.position]);let line=new T.Line(geo,new T.LineBasicMaterial({color:i?0x8ec6ff:0xffd296}));parallax.add(line);return line});
 const parallaxAngles=x=>[nearStar,farStar].map(star=>Math.atan2(star.position.x-x,4-star.position.z));
 // A literal light experiment: identical emitters, different distance.
 const lampA=new T.Group(),lampB=new T.Group();ladder.add(lampA,lampB);lampA.position.set(-2.7,0,0);lampB.position.set(2.7,0,-3);
 for(const g of [lampA,lampB]){sphere(.48,palette.gold,g);halo(g,.8,palette.gold,.12);halo(g,1.1,palette.gold,.04)}
 const detector=new T.Group();ladder.add(detector);detector.position.set(0,-1.6,1.6);ring(detector,.7,palette.ice);sphere(.25,palette.ice,detector);
 const rays=[];for(let k=0;k<2;k++){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(6),3));let l=new T.Line(g,new T.LineBasicMaterial({color:k?0xffc36c:0x85dfff,transparent:true,opacity:.75}));ladder.add(l);rays.push(l)}
 const orbitGrid=new T.Group();ladder.add(orbitGrid);for(let i=1;i<=4;i++)ring(orbitGrid,i*1.5,0x587e9f,.15);
 // Stellar swarm: panels in many independently oriented orbits, no solid shell.
 sphere(1.45,0xffd49b,stellar);halo(stellar,1.85,0xffa95a,.18);halo(stellar,2.15,0xffb967,.065);
 const swarms=[];for(let j=0;j<8;j++){let g=new T.Group();g.rotation.set(j*.51,j*.8,j*.31);stellar.add(g);let radius=2.7+j*.28;ring(g,radius,0x89ceef,.22);for(let i=0;i<25;i++){let a=i*Math.PI*2/25+j*.27;let p=mesh(g,new T.BoxGeometry(.34,.045,.63),basic(j%2?0xf4bd70:0x68c9f5),Math.cos(a)*radius,0,Math.sin(a)*radius);p.rotation.y=-a;swarms.push(p)}}
 // Galaxy: logarithmic spiral arms and a bright galactic nucleus.
 const gal=new T.Group();galactic.add(gal);const gp=[],gc=[];for(let i=0;i<4600;i++){let r=.16+Math.sqrt(rand())*6.5,arm=i%4,a=arm*Math.PI/2+r*.83+(rand()-.5)*(.65+.2*r),y=(rand()-.5)*(.16+1.2*Math.exp(-r));gp.push(Math.cos(a)*r,y,Math.sin(a)*r);let c=new T.Color().setHSL(.08+rand()*.52,.55,.53+rand()*.42);gc.push(c.r,c.g,c.b)}points(gal,gp,gc,.083);sphere(.44,palette.gold,gal);halo(gal,.8,palette.gold,.12);
 const nodes=[];for(let j=0;j<100;j++){let r=.9+rand()*5.6,a=j*2.399963;let n=sphere(.065,0x82faff,gal,Math.cos(a)*r,.15,Math.sin(a)*r);nodes.push(n)}
 let mode=0,amount=0,dist=2,baselineX=0,ready=false,player=null,follow=true,clock=0,duration=0,playerState=null,playerError=null,root=null,lastRead=-1;
 const copy=[
  ['A WORLD','Every city, every machine, every little light.','Tap space to build more collectors, or turn the dial.'],
  ['THE WOBBLE','Near things shift against far things. Stars do too.','Slide the telescope — or tap space to blink between viewpoints.'],
  ['A LIGHT IN THE DARK','Calibrate a star nearby; its true brightness becomes a ruler.','Move an identical star farther away. Watch how faint it gets.'],
  ['A SUN','What if a civilization caught the light of its entire star?','Tap space or turn the dial to grow a Dyson swarm.'],
  ['A GALAXY','One star is only the beginning.','Tap space to kindle entire star systems.']
 ];
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const formatPower=k=>{let p=10*k+6;return '10^'+p.toFixed(1)+' watts'};
 let title,sub,hint,reading,dial,dialLabel,buttons,followButton,timeLabel,fluxBar,skyStrip,jumpButton,chapter,consolePanel,labButton;let cue=scoreAt(0),sampleClock=0,sampleAt=0,sampleRate=1,clockLocked=false;
 function apply(){
  groups.forEach((g,i)=>g.visible=i===mode&&(!follow||(!cue.ember&&!(clock>=19&&clock<44)&&!(clock>=82&&clock<92))));poseVignette(clock);exhibits.visible=!follow&&!!consolePanel&&!consolePanel.hidden;vignette.visible=false;
  panels.forEach((p,i)=>p.visible=i<Math.round(amount*panels.length));
  swarms.forEach((p,i)=>p.visible=i<Math.round(amount*swarms.length));
  nodes.forEach((p,i)=>p.visible=i<Math.round(amount*nodes.length));
  lampA.position.copy(detector.position).add(new T.Vector3(-1.2,0,0));lampB.position.copy(detector.position).add(new T.Vector3(.8,.6,-Math.sqrt(.44)).multiplyScalar(dist));
  for(let i=0;i<2;i++){const a=rays[i].geometry.attributes.position;a.setXYZ(0,...[lampA,lampB][i].position.toArray());a.setXYZ(1,...detector.position.toArray());a.needsUpdate=true;rays[i].geometry.computeBoundingSphere()}
  observer.position.set(baselineX,0,4);sight.forEach((line,i)=>{const a=line.geometry.attributes.position;a.setXYZ(0,baselineX,.65,4);a.setXYZ(1,...[nearStar,farStar][i].position.toArray());a.needsUpdate=true;line.geometry.computeBoundingSphere()});
  if(!root||!title)return;
  chapter.textContent=follow?cue.title:copy[mode][0];
  title.textContent=copy[mode][0];sub.textContent=copy[mode][1];hint.textContent=copy[mode][2];
  dialLabel.textContent=mode===1?'Move your telescope':mode===2?'Move the distant candle':'Civilization energy reach';
  dial.value=mode===1?String((baselineX+2.5)/5):mode===2?String((dist-1)/7):String(amount);
  const k=mode===0?.7+.3*amount:mode===3?1+amount:2+amount;
  const angles=parallaxAngles(baselineX);reading.textContent=mode===1?'Near star shifts '+(Math.abs(angles[0]-parallaxAngles(0)[0])*180/Math.PI).toFixed(1)+'° · far star '+(Math.abs(angles[1])*180/Math.PI).toFixed(1)+'°':mode===2?'Relative distance × '+dist.toFixed(1)+' · apparent brightness '+(100/(dist*dist)).toFixed(1)+'% of an equal candle at unit distance':'Type '+(mode===0?'I':mode===3?'II':'III')+' frontier · K '+k.toFixed(2)+' · '+formatPower(k);
  if(fluxBar){fluxBar.hidden=mode!==2;fluxBar.querySelector('i').style.width=(100/(dist*dist))+'%'}
  if(skyStrip){skyStrip.hidden=mode!==1;[...skyStrip.children].forEach((p,i)=>p.style.left=(50+angles[i]*66)+'%')}
  buttons.forEach((b,i)=>{b.classList.toggle('on',i===mode);b.setAttribute('aria-pressed',String(i===mode))});
  followButton.textContent=follow?'✦ SONG FLIGHT ON':'✦ SONG FLIGHT';followButton.setAttribute('aria-pressed',String(follow));
 }
 function choose(i){mode=clamp(i,0,4);amount=mode===0?.25:.45;apply()}
 async function attachView({renderer,camera}){
  document.querySelector('#title h1').textContent='CLAUDIA';document.body.classList.add('kardashev-world');
  const frameView=()=>{camera.clearViewOffset();};
  frameView();addEventListener('resize',frameView);
  for(const id of ['meteor','sieveToggle','githubToggle','edgeLens']){const e=document.getElementById(id);if(e)e.style.display='none'}
  const css=document.createElement('style');css.textContent=`
  .kardashev-world #buildRow{pointer-events:none}.kardashev-world #hud{width:auto;left:auto}.kardashev-world #buttons>button{min-width:38px;min-height:38px;width:38px;height:38px}.kardashev-world #buttons{pointer-events:auto}#kardashev-deck{position:fixed;inset:0;z-index:20;pointer-events:none;color:#e9f6ff;font:13px system-ui;--gold:#ffd296}
  #kardashev-deck *{box-sizing:border-box}#kardashev-deck button,#kardashev-deck input,#kardashev-deck a,#kardashev-screen{pointer-events:auto}
  #kardashev-screen{position:absolute;right:12px;top:64px;width:clamp(240px,34vw,460px);padding:8px;background:#07111de8;border:1px solid #58758b;border-radius:13px;box-shadow:0 8px 32px #0009}
  #kardashev-screen iframe{display:block;border:0;width:100%;height:max(200px,calc((clamp(240px,34vw,460px) - 16px)*.5625));background:#000;border-radius:6px}
  #kardashev-screen .credit{display:flex;justify-content:space-between;gap:7px;align-items:center;margin-top:7px;font-size:10px;color:#a9bfd5}
  #kardashev-screen a{color:#ffd296;text-decoration:underline}
  #kardashev-console{position:absolute;bottom:58px;left:50%;transform:translateX(-50%);width:min(94vw,680px);padding:12px;background:#07111dee;border:1px solid #58758b;border-radius:14px;pointer-events:auto;box-shadow:0 8px 24px #0007}
  #kardashev-console h2{font:500 24px Georgia;margin:0;color:var(--gold);letter-spacing:.13em}
  #kardashev-console p{margin:5px 0;line-height:1.3}
  #kardashev-console .hint{color:#9eb9ce;font-size:12px}
  #kardashev-console .steps{display:grid;grid-template-columns:repeat(5,1fr);gap:5px;margin:9px 0}
  #kardashev-deck button{border:1px solid #627e92;background:#122638;color:#d5ebff;padding:9px 4px;border-radius:8px;font:600 11px system-ui;min-height:40px;white-space:nowrap}
  #kardashev-deck button.on,#kardashev-deck button[aria-pressed=true]{background:#403622;border-color:#ffd296;color:#ffd296}
  #kardashev-console input{width:100%;accent-color:#ffd296;height:24px;margin:0}
  #kardashev-console .flux{margin-top:5px;display:grid;grid-template-columns:45px 1fr;gap:3px;font:10px system-ui;color:#b9d3e4}#kardashev-console .flux[hidden]{display:none}#kardashev-console .flux b,#kardashev-console .flux i{display:block;height:7px;background:#ffd296;border-radius:4px}#kardashev-console .flux span{background:#243444;border-radius:4px;overflow:hidden}#kardashev-console .sky{height:25px;background:radial-gradient(circle at 50% 50%,#163345,#060d17);border:1px solid #28465c;border-radius:6px;position:relative;margin-top:5px;overflow:hidden}#kardashev-console .sky[hidden]{display:none}#kardashev-console .sky span{position:absolute;top:4px;color:#ffd296;font-size:15px;transform:translateX(-50%)}#kardashev-console .sky span+span{color:#8ec6ff;font-size:12px;top:7px}#kardashev-console .reading{color:#a1f1ff;font-variant-numeric:tabular-nums;font-size:13px}
  #kardashev-screen .flight{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-top:6px}
  #kardashev-screen .flight button{padding:5px 8px;min-height:32px}
  @media(max-width:680px) and (orientation:portrait){#kardashev-screen{top:51px;right:50%;transform:translateX(50%);width:min(92vw,370px)}#kardashev-screen iframe{height:max(200px,min(49vw,200px))}#kardashev-console{bottom:60px;padding:9px}#kardashev-console h2{font-size:19px}#kardashev-console .steps{margin:5px 0}#kardashev-console button{font-size:10px;min-height:36px}#kardashev-console p{font-size:12px}}
  @media(max-height:550px) and (orientation:landscape){.kardashev-world #title{right:52%;top:6px}.kardashev-world #title h1{font-size:20px}#kardashev-screen{top:8px;right:8px;width:36vw;min-width:235px}#kardashev-screen iframe{height:200px}#kardashev-console{left:8px;transform:none;width:47vw;bottom:8px;padding:8px}#kardashev-console h2{font-size:17px}#kardashev-console p{font-size:11px;margin:3px 0}#kardashev-console .steps{margin:4px 0}#kardashev-console button{font-size:9px;min-height:30px}}
  /* The film is the central projected world object. Controls live outside the video. */
  #kardashev-screen{position:absolute;right:auto;top:auto;padding:0;transform:none;border:1px solid #ac8955;background:#05090f;border-radius:9px;box-shadow:0 0 26px #ffc16b30}
  #kardashev-screen iframe{width:100%;height:var(--film-height,200px);border-radius:7px 7px 0 0;min-width:200px}
  #kardashev-screen .credit{display:none}
  #kardashev-screen .flight{display:none}
  #k-grip{height:30px;display:flex;align-items:center;justify-content:center;gap:8px;color:#d9b879;background:#151c29;border-radius:0 0 7px 7px;cursor:grab;touch-action:none;pointer-events:auto;font:11px system-ui;letter-spacing:.12em}
  #k-grip:active{cursor:grabbing}
  #k-flightbar{position:absolute;top:56px;left:50%;transform:translateX(-50%);width:min(94vw,680px);text-align:center;pointer-events:none;text-shadow:0 2px 7px #000}
  #k-chapter{font:normal clamp(15px,3vw,23px) Georgia;color:#ffe3b0;letter-spacing:.1em;text-transform:uppercase}
  #k-controls{position:absolute;bottom:max(64px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);display:flex;gap:5px;flex-wrap:wrap;justify-content:center;width:min(95vw,670px);pointer-events:none}
  #k-controls button{pointer-events:auto;font-size:10px;padding:6px 9px;min-height:35px}
  #k-controls #k-time{align-self:center;color:#c5def0;font-size:10px}#k-controls a{color:#ffd296;pointer-events:auto;font-size:11px;align-self:center}
  #kardashev-console{bottom:110px;z-index:3;max-height:42vh;overflow:auto}
  #kardashev-console[hidden]{display:none}
  @media(max-height:550px) and (orientation:landscape){.kardashev-world #title{right:0;top:2px}.kardashev-world #title h1{font-size:17px}#k-flightbar{top:35px}#k-chapter{font-size:13px}#k-controls{bottom:5px;left:8px;transform:none;width:75vw;justify-content:flex-start}#k-controls button{min-height:29px}#kardashev-console{left:8px;transform:none;width:46vw;bottom:42px}}
  /* Shared cinema geometry has one CSS pixel size, transformed in 3D.
     No responsive floating-card overrides or metadata over the picture. */
  .kardashev-world #title{top:8px;left:0;right:0;pointer-events:none}
  .kardashev-world #buildRow{font-size:9px;opacity:.7}
  #k-flightbar{top:70px;pointer-events:none}
  #kardashev-screen iframe{display:block;width:1024px!important;height:576px!important;max-width:none!important;border:0;border-radius:0!important}
  #k-grip{height:28px;background:#151c29;cursor:grab;touch-action:none;font:12px system-ui;letter-spacing:.15em}
  .kardashev-world #stage{touch-action:none}
  #k-controls{bottom:64px}
  @media(max-height:550px) and (orientation:landscape){#k-flightbar{top:32px}#k-controls{bottom:6px}}
  `;document.head.append(css);
  root=document.createElement('div');root.id='kardashev-deck';
  root.innerHTML='<section id="kardashev-screen" aria-label="Music video"><iframe id="kardashev-player" title="Keeping Up With The Kardashevs by Peter Hill" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><div class="credit"><span>KEEPING UP WITH THE KARDASHEVS · PETER HILL</span><a href="https://www.youtube.com/watch?v=NrzbZaSMa_k" target="_blank" rel="noopener">YouTube</a></div><div class="flight"><button type="button" id="k-flight" aria-pressed="false">✦ SONG FLIGHT</button><button type="button" id="k-jump" disabled title="Jump to the associated song cue">↪ JUMP HERE</button><span id="k-time">Explore</span></div></section><section id="kardashev-console"><h2 id="k-title"></h2><p id="k-sub"></p><p id="k-hint" class="hint"></p><div class="steps"><button type="button">🌍 World</button><button type="button">↔ Blink</button><button type="button">✦ Light</button><button type="button">☀ Star</button><button type="button">✺ Galaxy</button></div><label for="k-dial" id="k-label"></label><input id="k-dial" type="range" min="0" max="1" step=".01" value=".25"><div id="k-reading" class="reading"></div><div id="k-sky" class="sky" hidden><span>✦</span><span>✦</span></div><div id="k-flux" class="flux" hidden>Near<span><b></b></span>Far<span><i></i></span></div></section>';
  const screen=root.querySelector('#kardashev-screen'),grip=document.createElement('div');grip.id='k-grip';grip.textContent='⠿  CLAUDIA · DRAG SCREEN';screen.append(grip);
  const bar=document.createElement('div');bar.id='k-flightbar';bar.innerHTML='<div id="k-chapter"></div>';root.append(bar);
  const controls=document.createElement('div');controls.id='k-controls';controls.innerHTML='<button id="k-lab" type="button">✧ EXPLORE</button><button id="k-smaller" type="button" aria-label="Smaller screen">−</button><button id="k-larger" type="button" aria-label="Larger screen">+</button><button id="k-center" type="button">CENTER</button><button id="k-watch" type="button" aria-pressed="false">WATCH</button><a href="https://www.youtube.com/watch?v=NrzbZaSMa_k" target="_blank" rel="noopener">YouTube</a>';
  controls.prepend(screen.querySelector('#k-flight'));controls.append(screen.querySelector('#k-time'));root.append(controls);
  document.body.append(root);const q=id=>document.getElementById(id);
  chapter=q('k-chapter');consolePanel=q('kardashev-console');labButton=q('k-lab');consolePanel.hidden=true;
  // Native-only Ears input: coarse, ephemeral local feature values. No public Memory or audio persistence.
  const ears=document.createElement('span');ears.id='k-ears';ears.hidden=true;ears.style.cssText='color:#a1f1ff;font-size:10px;align-self:center;font-variant-numeric:tabular-nums';controls.append(ears);
  const testTone=document.createElement('button');testTone.type='button';testTone.textContent='EAR TEST';testTone.hidden=true;controls.append(testTone);
  const testResult=document.createElement('span');testResult.id='k-ears-test-result';testResult.hidden=true;testResult.style.cssText='color:#a1f1ff;font-size:10px;flex-basis:100%;text-align:center';controls.append(testResult);
  let earAt=0,earContext=null,earTimer=null,earTest=null;
  const stopTone=(reason='interrupted')=>{
   if(earTimer!==null){clearTimeout(earTimer);earTimer=null}
   if(earTest){const rows=earTest.rows.map((x,i)=>[180,800,4000][i]+'Hz: '+x.n+' samples'+(x.n?' L/M/H '+x.peak.slice(1).join('/'):''));
    testResult.hidden=false;testResult.textContent='EAR TEST '+reason+' · '+rows.join(' · ');earTest=null}
   if(earContext){earContext.close().catch(()=>{});earContext=null}
  };
  function clearEars(){ears.hidden=true;testTone.hidden=true;earAt=0;stopTone();claudia.setAcoustic(0,0)}
  addEventListener('jit:ears',e=>{const v=e.detail;if(!v?.active){clearEars();return}const levels=[v.rms,v.low,v.mid,v.high];if(!levels.every(n=>Number.isInteger(n)&&n>=0&&n<=100))return;
   earAt=performance.now();ears.hidden=false;testTone.hidden=false;ears.textContent='EARS · RMS '+v.rms+' · L '+v.low+' M '+v.mid+' H '+v.high;claudia.setAcoustic(v.rms/100,v.low/100);
   if(earTest&&earContext){const t=earContext.currentTime-earTest.start,i=Math.floor(t/.75),phase=t-i*.75;if(i>=0&&i<3&&phase>=.02&&phase<=.64){const row=earTest.rows[i];row.n++;row.peak=row.peak.map((n,j)=>Math.max(n,levels[j]))}}
  });
  addEventListener('pagehide',clearEars);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clearEars()});
  setInterval(()=>{if(earAt&&performance.now()-earAt>1200)clearEars();if(playerState===1&&earContext)stopTone()},250);
  testTone.onclick=async()=>{if(playerState===1){testTone.textContent='PAUSE VIDEO FIRST';return}stopTone();try{
   const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
   const context=new Audio();earContext=context;await context.resume();if(earContext!==context)return;
   const start=context.currentTime+.12;
   earTest={start,rows:Array.from({length:3},()=>({n:0,peak:[0,0,0,0]}))};testResult.hidden=false;testResult.textContent='EAR TEST · listening to generated tones';
   [180,800,4000].forEach((hz,i)=>{const t=start+i*.75,o=context.createOscillator(),g=context.createGain();o.frequency.value=hz;o.connect(g);g.connect(context.destination);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.04,t+.03);g.gain.setValueAtTime(.04,t+.4);g.gain.linearRampToValueAtTime(0,t+.45);o.start(t);o.stop(t+.46)});
   testTone.textContent='EAR TEST';earTimer=setTimeout(()=>stopTone('complete'),2600)
  }catch(e){stopTone();testTone.textContent='TEST UNAVAILABLE'}};
  let screenScale=1; q('k-smaller').onclick=()=>{screenScale=Math.max(.65,screenScale-.15);claudia.setScale(screenScale)};
  q('k-larger').onclick=()=>{screenScale=Math.min(1.2,screenScale+.15);claudia.setScale(screenScale)};
  q('k-center').onclick=()=>{screenScale=1;claudia.reset()};
  labButton.onclick=()=>{consolePanel.hidden=!consolePanel.hidden;labButton.setAttribute('aria-pressed',String(!consolePanel.hidden));if(!consolePanel.hidden){follow=false;apply()}};
  let watch=false;const watchButton=q('k-watch');watchButton.onclick=()=>{watch=!watch;claudia.watchMode(watch);watchButton.textContent=watch?'SHIP':'WATCH';watchButton.setAttribute('aria-pressed',String(watch))};
  try{await claudia.attach(screen,{renderer,camera},grip)}catch(error){playerError='Spatial cinema unavailable: '+String(error);screen.style.cssText='position:absolute;left:5%;top:22%;width:90%;height:auto';const fallback=document.createElement('style');fallback.textContent='#kardashev-screen iframe{width:100%!important;height:auto!important;aspect-ratio:16/9;min-height:200px}';document.head.append(fallback);grip.textContent='CINEMA FALLBACK';watchButton.disabled=true;}
  title=q('k-title');sub=q('k-sub');hint=q('k-hint');reading=q('k-reading');dial=q('k-dial');dialLabel=q('k-label');followButton=q('k-flight');timeLabel=q('k-time');fluxBar=q('k-flux');skyStrip=q('k-sky');jumpButton=q('k-jump');buttons=[...root.querySelectorAll('.steps button')];
  buttons.forEach((b,i)=>b.onclick=()=>{follow=false;choose(i)});
  dial.oninput=()=>{follow=false;if(mode===1)baselineX=-2.5+5*Number(dial.value);else if(mode===2)dist=1+7*Number(dial.value);else amount=Number(dial.value);apply()};
  followButton.onclick=()=>{if(!ready){timeLabel.textContent='Player not ready — explore manually';return}follow=!follow;if(follow){consolePanel.hidden=true;labButton.setAttribute('aria-pressed','false');cue=scoreAt(clock);mode=cue.mode;amount=cue.amount}apply()};
  jumpButton.onclick=()=>{if(ready&&duration>0){player.seekTo(STATION_TIMES[mode],true);timeLabel.textContent='Jumped to station'}};
  const iframe=q('kardashev-player');iframe.src='https://www.youtube.com/embed/NrzbZaSMa_k?enablejsapi=1&playsinline=1&controls=1&origin='+encodeURIComponent(location.origin);
  function connect(){if(player)return;player=new YT.Player(iframe,{events:{onReady:()=>{ready=true;timeLabel.textContent='Ready · press play in video'},onStateChange:e=>{playerState=e.data;clockLocked=false;lastRead=-1},onError:e=>{playerError=e.data;ready=false;follow=false;timeLabel.textContent='Video unavailable here · open YouTube';jumpButton.disabled=true;apply()}}})}
  if(globalThis.YT?.Player)connect();else{globalThis.onYouTubeIframeAPIReady=connect;const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=()=>{timeLabel.textContent='Player controls unavailable · explore manually'};document.head.append(s)}
  apply();
 }
 function update(dt,now){
  const d=Math.min(Math.max(dt,0),.1);planet.rotation.y+=d*.12;homeArray.rotation.y+=d*.21;stellar.children.forEach((g,i)=>{if(g.isGroup)g.rotation.y+=d*(.12+i*.017)});gal.rotation.y+=d*.055;stars.rotation.y+=d*.007;
  // The media API is a sampled reference, not the animation clock.
  // Advance at RAF frequency, gently correct small phase error; snap seeks.
  if(ready&&playerState===1&&clockLocked){const prediction=sampleClock+(now-sampleAt)*sampleRate;
   clock+=d*sampleRate;clock+=(prediction-clock)*(1-Math.exp(-d*5));
  }
  let sampled=false;
  if(ready&&now-lastRead>.16){lastRead=now;try{
   const observed=player.getCurrentTime()||0;duration=player.getDuration()||0;sampleRate=player.getPlaybackRate?.()||1;
   if(!clockLocked||Math.abs(observed-clock)>.85||playerState!==1)clock=observed;
   sampleClock=observed;sampleAt=now;clockLocked=true;sampled=true;
   if(duration>0){jumpButton.disabled=mode===1||mode===2;const seconds=Math.floor(clock);timeLabel.textContent=(follow?'Song flight · ':'')+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')}
  }catch(e){playerError=String(e)}}
  if(follow){const next=scoreAt(clock),changed=next.index!==cue.index;cue=next;mode=cue.mode;amount=cue.amount;if(sampled||changed)apply()}
  claudia.pose(clock,follow?cue.form:Math.max(.2,amount),follow&&cue.ember,d);

 }
 function tap(){if(follow)return; if(consolePanel?.hidden)return;if(mode===1)baselineX=baselineX>0?-2.5:2.5;else if(mode===2)dist=dist>=7.99?1:Math.min(8,dist*1.6);else amount=Math.min(1,amount+.1);apply()}
 function inspect(){return {world:'kardashev',mode:modes[mode],amount,distanceRatio:dist,relativeFlux:1/(dist*dist),parallax:{baselineX,angles:parallaxAngles(baselineX)},cue,claudia:claudia.inspect(),player:{ready,state:playerState,clock,duration,follow,error:playerError,videoId:'NrzbZaSMa_k'},clockSampling:{sampleClock,sampleRate,clockLocked},calibration:'K=(log10(P watts)-6)/10; geometry illustrative; song flight uses timestamp cues from supplied transcript; future speculative',collectors:{planet:panels.filter(p=>p.visible).length,stellar:swarms.filter(p=>p.visible).length,galactic:nodes.filter(p=>p.visible).length}}}
 apply();return {group,attachView,update,inspect,tap,beforeRender:()=>claudia.beforeRender(),afterRender:()=>claudia.afterRender()};
}
