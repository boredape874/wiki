import {system} from '@minecraft/server';
import {ActionFormData} from '@minecraft/server-ui';
export async function start(s){
  const repeat=s.n===152&&s.m!=='A';
  for(let i=0;i<(repeat?3:1)&&s.active();i++){
    const r=await new ActionFormData().title('RT overlay '+i).button('Signal').show(s.p);
    s.log('response',{i,selection:r.selection,canceled:r.canceled,reason:r.cancelationReason});
    if(r.canceled)break;
    if(repeat)await system.waitTicks(s.m==='C'?5:1);
  }
  s.end('closed');
}
export function tick(s){
  if(!(s.t%4))s.log('move',{v:s.p.inputInfo.getMovementVector(),pos:s.p.location,rot:s.p.getRotation()});
}
