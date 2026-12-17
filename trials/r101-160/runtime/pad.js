import {world,system,InputPermissionCategory} from '@minecraft/server';
const movement=InputPermissionCategory.Movement;
export function listen(sessions){
  const report=(p,name,data)=>sessions.get(p.id)?.log(name,data);
  world.afterEvents.playerButtonInput.subscribe(e=>report(e.player,'button',[e.button,e.newButtonState]));
  for(const k of ['itemUse','itemStartUse','itemStopUse','entityHitBlock','entityHitEntity']){
    world.afterEvents[k]?.subscribe(e=>{
      const p=e.source||e.damagingEntity;
      if(p)report(p,k,e.itemStack?.typeId||'hit');
    });
  }
  world.afterEvents.playerHotbarSelectedSlotChange.subscribe(e=>{
    const {player:p,previousSlotSelected:a,newSlotSelected:b}=e,s=sessions.get(p.id);
    if(!s)return;
    s.log('slot',[a,b]);
    if(s.n!==147||s.m==='A'||b!==7||a===b)return;
    const restore=()=>{if(s.active()&&p.isValid&&p.selectedSlotIndex===7)p.selectedSlotIndex=a};
    try{if(s.m==='C')restore();else system.run(restore)}catch(error){s.fail(error)}
  });
  world.afterEvents.playerSpawn.subscribe(({player:p})=>{
    if(p.getDynamicProperty('rt:restore'))unlock(p);
  });
  system.run(()=>{for(const p of world.getAllPlayers())if(p.getDynamicProperty('rt:restore'))unlock(p)});
}
function unlock(p){
  p.inputPermissions.setPermissionCategory(movement,true);
  p.setDynamicProperty('rt:restore',undefined);
}
export function cleanup(p){if(p.getDynamicProperty('rt:restore'))unlock(p)}
export function start(s){
  const {p,n,m}=s;
  s.send(s.key);
  if(n===147||n===148||n===153||n===140){
    p.sendMessage('Use the vanilla slot too. Return to the start slot before the next trial.');
  }
  if(n===154&&m==='B'){
    if(!p.inputPermissions.isPermissionCategoryEnabled(movement))throw Error('Movement already disabled');
    s.limit=200;
    p.setDynamicProperty('rt:restore',true);
    s.cleanup=()=>{if(p.isValid)unlock(p)};
    p.inputPermissions.setPermissionCategory(movement,false);
  }
  if(n===149||n===150){
    const v=p.getViewDirection(),q=p.location;
    s.target=p.dimension.spawnEntity('rt:target'+(n===149||m==='A'?'a':m.toLowerCase()),{x:q.x+2*v.x,y:q.y,z:q.z+2*v.z});
    s.cleanup=()=>{if(s.target.isValid)s.target.remove()};
  }
}
export function tick(s){
  const p=s.p;
  const data={v:p.inputInfo.getMovementVector(),mode:p.inputInfo.lastInputMode,pos:p.location,rot:p.getRotation(),slot:p.selectedSlotIndex,sneak:p.isSneaking,tags:s.target?.isValid?s.target.getTags():[]};
  const key=JSON.stringify(data);
  if(s.last!==key||s.t%20===0)s.log('input',data);
  s.last=key;
}
