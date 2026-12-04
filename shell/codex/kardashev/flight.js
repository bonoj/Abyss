// Original scene directions keyed to timestamps in the supplied video transcript.
// The future epochs are speculative; no physical faster-than-light claim.
export const CUES=Object.freeze([
 [0,'Before the flame',0,0,.00],
 [15,'Ember',0,.02,.08],
 [19,'Engines',0,.13,.16],
 [31,'Atomic age',0,.28,.30],
 [40,'Reusable flight',0,.40,.48],
 [44,'Our world · 0.73',0,.52,.52],
 [50,'Planetary ambition',0,.68,.63],
 [75,'Starmind · lunar industry',3,.12,.70],
 [82,'Mars · light-time',0,.82,.76],
 [92,'Planetary crown',0,1,.82],
 [100,'The solar crown',3,.22,.86],
 [103,'A sea of collectors',3,.40,.91],
 [126,'Speculative machine intelligence',3,1,1],
 [132,'Beyond the solar system · speculative',4,.12,1],
 [142,'Remember the flame',0,.04,.12],
 [149,'The galactic ambition',4,.30,.92],
 [152,'A galaxy of suns',4,.45,1],
 [162,'The long voyage',4,.72,1],
 [198,'Beyond the horizon',4,1,1]
]);
const mix=(a,b,t)=>a+(b-a)*t;
export function scoreAt(seconds){
 const t=Math.max(0,Math.min(198,Number.isFinite(seconds)?seconds:0));
 let i=0;while(i<CUES.length-1&&t>=CUES[i+1][0])i++;
 const a=CUES[i],b=CUES[Math.min(i+1,CUES.length-1)],u=a===b?0:Math.min(1,(t-a[0])/(b[0]-a[0]));
 const v=u*u*(3-2*u);
 return {index:i,time:t,title:a[1],mode:a[2],amount:a[2]===b[2]?mix(a[3],b[3],v):a[3],form:mix(a[4],b[4],v),ember:t>=15&&t<19||t>=142&&t<149};
}
export const STATION_TIMES=Object.freeze([50,0,0,100,152]);
