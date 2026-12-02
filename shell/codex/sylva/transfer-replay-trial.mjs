import {createRenewalSettlement} from './renewal.mjs';
import {atlasSites} from './atlas-fixture.mjs';
import {createTransferReplay} from './transfers.mjs';
export function transferReplayTrial(){
 const sites=atlasSites(),control=createRenewalSettlement(sites),witness=createRenewalSettlement(sites,{onTransfer:e=>replay.observe(e)});
 const replay=createTransferReplay(witness.ecology.plots,{x:-.5,z:-.5});
 const balances={food:0,fiber:0};let peakError=0;
 for(let d=0;d<4380;d++){
 control.step();witness.step();const a=control.ecology.inspect(),b=witness.ecology.inspect();
 if(JSON.stringify(a)!==JSON.stringify(b)||JSON.stringify(control.inspect())!==JSON.stringify(witness.inspect()))throw Error('observer altered ecology');
 if(d+1>=811&&d+1<821){for(const k of ['food','fiber'])balances[k]+=b.services[k].lastHarvest;}
 replay.advance(1/48,d+1);peakError=Math.max(peakError,Math.abs(b.conservationError));
 }
 const before=replay.inspect();replay.advance(1000,4380);const after=replay.inspect();
 for(const k of ['food','fiber'])if(Math.abs(balances[k]-after.byService[k])>1e-10)throw Error('source witness mismatch');
 if(after.queued||after.current||Math.abs(after.completed-after.selected)>1e-10||after.dispatched!==after.events.length)throw Error('replay closure');
 return {schema:'sylva-transfer-trial/v1',days:4380,balances,before,after,peakError,settlement:witness.inspect()};
}
