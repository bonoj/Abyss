// Shell source entry. Publisher bundles this entire local dependency graph into
// a single immutable, commit-addressed artifact. Never deploy this source entry directly.
import './athanor/athanor.js';
import {createEntropy} from './codex/entropy/world.js';
import {createEuropa} from './codex/europa/world.js';
import {createStrand} from './codex/strand/world.js';
import {createSylva} from './codex/sylva/world.js';
import {createKardashev} from './codex/kardashev/world.js';
const selection=new URLSearchParams(location.search).get('world');
const kardashev=selection==='kardashev';
const europa=selection==='europa';
const strand=selection==='strand';
const sylva=selection==='sylva';
const settlement=sylva&&new URLSearchParams(location.search).get('settlement')==='1';
const causal=settlement&&new URLSearchParams(location.search).get('carrier')==='causal';
const constrained=settlement&&new URLSearchParams(location.search).get('carrier')==='constrained';
const world=kardashev?createKardashev():sylva?createSylva({settlement,causal,constrained}):strand?createStrand():europa?createEuropa():createEntropy();
globalThis.Athanor.mount(kardashev?'kardashev':sylva?'sylva':strand?'strand':europa?'europa':'entropy',world);
world.attachView(globalThis.Athanor.view());


// Strand's former Orbital Foundry material controls were retired with its unmount.

// Explicit, opt-in diagnostic operation; no automatic excavation on boot.
if(europa)globalThis.europaExtractJSON=(options,recoveryFraction)=>world.extractTestCore(options,recoveryFraction);

if(europa){
 globalThis.europaSectionJSON=options=>world.europaSection(options);
 globalThis.europaMapJSON=options=>world.europaMap(options);
 globalThis.europaProfileJSON=(x,z)=>world.europaProfile(x,z);
 globalThis.europaSiteJSON=(x,z)=>world.europaSite(x,z);
 globalThis.europaCompareJSON=sites=>world.compareSites(sites);
 globalThis.europaInterrogateJSON=()=>world.interrogateEuropa();
}

if(europa){
 const button=document.createElement('button');
 button.type='button';button.textContent='▤';button.title='Europa synthetic cross-section';button.setAttribute('aria-label','Toggle Europa cross-section');
 document.querySelector('#buttons')?.prepend(button);
 const panel=document.createElement('section');
 panel.id='europaSectionPanel';panel.hidden=true;
 Object.assign(panel.style,{position:'fixed',top:'12%',left:'4%',width:'92%',maxHeight:'70vh',overflow:'auto',zIndex:'80',background:'#091725',color:'#e8f2f6',border:'1px solid #668699',borderRadius:'12px',padding:'12px',boxSizing:'border-box',boxShadow:'0 8px 30px #000a'});
 const heading=document.createElement('div');
 heading.textContent='EUROPA · SYNTHETIC STRATIGRAPHY — NOT OBSERVED';
 heading.style.cssText='font:600 12px system-ui;margin-bottom:8px';
 const canvas=document.createElement('canvas');canvas.style.cssText='width:100%;height:auto;image-rendering:pixelated';
 const legend=document.createElement('div');
 legend.textContent='Blue: radiolytic skin · Teal: reworked ice · Violet: inherited ice · Gold: transported lens · Black: terrain void (signed field)';
 legend.style.cssText='font:11px/1.5 system-ui;margin-top:8px';
 const mode=document.createElement('button');mode.textContent='MAP / SECTION';let mapMode=false,siteX=0,siteZ=0;
 const site=document.createElement('div');site.style.cssText='font:12px system-ui;margin:8px 0';
 const compare=document.createElement('button');compare.textContent='COMPARE SITES';
 const comparison=document.createElement('div');comparison.style.cssText='font:11px/1.5 system-ui;white-space:pre-wrap;margin:8px 0';
 const drill=document.createElement('button');drill.textContent='EXTRACT TWO CORES';
 drill.onclick=()=>{try{const report=world.interrogateEuropa();drill.disabled=true;const blind=world.blindTrial();comparison.textContent=report.trials.map(t=>t.site.name+': '+t.removedNodes+' nodes · balance '+t.ledgerBalanced+' · terrain '+t.inventoryMatchesTerrain).join('\n')+'\nBLIND INSTRUMENT: '+blind.comparison.decision+' · contrast '+(blind.comparison.difference===null?'unavailable':blind.comparison.difference.toFixed(3))+'\nSynthetic generic material contrast; geological origin NOT inferred.';render()}catch(error){comparison.textContent='Trial failed: '+error.message}};
 compare.onclick=()=>{const results=world.compareSites([{x:-3.1,z:2.2},{x:5,z:-3}]);comparison.textContent=results.map(r=>'('+r.x+', '+r.z+') · lens '+(r.transportedLens?'YES':'NO')+' · solute proxy '+r.meanSoluteProxy.toFixed(3)).join('\n')+'\nSynthetic hypotheses only; no cores extracted.'};
 mode.onclick=()=>{mapMode=!mapMode;render()};
 const close=document.createElement('button');close.textContent='CLOSE';close.onclick=()=>{panel.hidden=true};
 panel.append(heading,canvas,site,legend,mode,compare,drill,comparison,close);document.body.append(panel);
 const colors={'radiolytic-skin':'#9ce6fc','reworked-ice':'#48a9b3','inherited-ice':'#7167b6','transported-lens':'#e3b35e'};
 const render=()=>{
  const section=mapMode?world.europaMap({columns:81,rows:42,depth:.15}):world.europaSection({x:siteX,columns:81,rows:42});
  site.textContent='SITE x='+siteX.toFixed(1)+' z='+siteZ.toFixed(1)+' · '+(mapMode?'tap map to choose a site':'section at selected x');
  canvas.width=section.columns*4;canvas.height=section.rows*4;
  const ctx=canvas.getContext('2d');
  section.cells.forEach((row,j)=>row.forEach((cell,i)=>{
   ctx.fillStyle=section.occupancy?.[j]?.[i]===false?'#091725':colors[cell.unit];
   ctx.fillRect(i*4,j*4,4,4);
  }));
  if(mapMode){const i=Math.round((siteX-section.xStart)/(section.xEnd-section.xStart)*(section.columns-1)),j=Math.round((siteZ-section.zStart)/(section.zEnd-section.zStart)*(section.rows-1));ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.strokeRect(i*4-3,j*4-3,10,10)}
 };
 canvas.addEventListener('click',event=>{if(!mapMode)return;const rect=canvas.getBoundingClientRect(),u=Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width)),v=Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height));siteX=-8+16*u;siteZ=-8+16*v;render()});
 button.onclick=()=>{panel.hidden=!panel.hidden;if(!panel.hidden)render()};
}

if(sylva){
 const toggle=document.createElement('button');toggle.type='button';toggle.textContent=settlement?'🌿':'⌂';toggle.title=settlement?'Return to baseline Sylva':'Open experimental settlement';toggle.setAttribute('aria-label',toggle.title);
 toggle.onclick=()=>{const u=new URL(location.href);if(settlement){u.searchParams.delete('settlement');u.searchParams.delete('carrier');}else u.searchParams.set('settlement','1');location.href=u.href;};document.querySelector('#buttons')?.prepend(toggle);
}
if(settlement){const mode=document.createElement('button');mode.type='button';mode.textContent=constrained?'↺':causal?'▣':'⇄';mode.title=constrained?'Observational carrier preview':causal?'Fully constrained fiber preview':'Causal fiber carrier preview';mode.setAttribute('aria-label',mode.title);mode.onclick=()=>{const u=new URL(location.href);if(constrained)u.searchParams.delete('carrier');else u.searchParams.set('carrier',causal?'constrained':'causal');location.href=u.href;};document.querySelector('#buttons')?.prepend(mode);}
if(sylva&&!settlement){
 const climate=document.createElement('button');climate.type='button';climate.textContent='☀';climate.title='Cycle Sylva climate: normal / drought / cold / heat';
 const modes=['normal','drought','cold','heat'];let i=0;
 climate.onclick=()=>{i=(i+1)%modes.length;world.setClimate(modes[i]);climate.textContent=['☀','Drought','Cold','Heat'][i]};document.querySelector('#buttons')?.prepend(climate);
}
