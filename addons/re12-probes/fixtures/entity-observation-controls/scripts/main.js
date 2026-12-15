import { EntityDamageCause, system, world } from '@minecraft/server';

const wait=n=>new Promise(resolve=>system.runTimeout(resolve,n));
const at=(x,z)=>({x,y:200,z});
const type='eoc:marker';
async function relocate(d,rows){
  const start=at(2.5,3.5),end=at(5.5,3.5);
  const stay=d.spawnEntity(type,at(2.5,5.5));
  const moved=d.spawnEntity(type,start);
  let old,replacement;
  try{
    old=d.spawnEntity(type,at(2.5,7.5));
    const oldId=old.id;
    moved.teleport(end);
    old.remove();
    replacement=d.spawnEntity(type,at(5.5,7.5));
    const snap=()=>({stay:stay.location,moved:moved.location,replacement:replacement.location,oldStillPresent:d.getEntities({type}).some(e=>e.id===oldId)});
    rows.push({start,end,sameReplacementId:replacement.id===oldId,immediate:snap()});
    await wait(2);
    rows.push({afterTwo:snap()});
    if(rows[0].immediate.moved.x!==end.x||rows[0].immediate.stay.x!==start.x||rows[0].immediate.oldStillPresent)throw Error('Location or identity control failed');
  }finally{stay.remove();moved.remove();replacement?.remove();}
}
async function impulse(d,rows){
  const actors=[];
  try{
    for(const [mode,z] of [['none',9.5],['single',11.5],['repeat',13.5]])actors.push({mode,entity:d.spawnEntity(type,at(2.5,z))});
    for(let i=0;i<5;i++){
      for(const {mode,entity} of actors){
        const before=entity.getVelocity();
        const applied=mode==='repeat'||mode==='single'&&i===0;
        if(applied)entity.applyImpulse({x:.15,y:0,z:0});
        rows.push({mode,step:i,applied,before,immediate:entity.getVelocity(),position:entity.location});
      }
      await wait(1);
    }
    if(rows.some(r=>r.mode==='none'&&r.before.x!==0)||!rows.some(r=>r.mode==='single'&&r.before.x>0))throw Error('Impulse controls failed');
  }finally{for(const {entity} of actors)entity.remove();}
}
async function hurt(d,rows){
  let active;
  const trace=[];
  const before=world.beforeEvents.entityHurt.subscribe(e=>{
    if(e.hurtEntity.id!==active?.id)return;
    const cancel=e.hurtEntity.hasTag('eoc_cancel');
    if(cancel)e.cancel=true;
    trace.push({phase:'before',tick:system.currentTick,damage:e.damage,cause:e.damageSource.cause,cancel});
  });
  const after=world.afterEvents.entityHurt.subscribe(e=>{
    if(e.hurtEntity.id===active?.id)trace.push({phase:'after',tick:system.currentTick,damage:e.damage,cause:e.damageSource.cause});
  });
  try{
    for(const cancel of [false,true]){
      active=d.spawnEntity(type,at(8.5,3.5));
      if(cancel)active.addTag('eoc_cancel');
      const health=()=>active.getComponent('minecraft:health').currentValue;
      const initial=health();
      const applied=active.applyDamage(3,{cause:EntityDamageCause.magic});
      await wait(2);
      rows.push({cancel,initial,applied,health:health(),trace:trace.splice(0)});
      active.remove();
    }
  }finally{world.beforeEvents.entityHurt.unsubscribe(before);world.afterEvents.entityHurt.unsubscribe(after);}
  if(rows[0].health!==17||!rows[0].trace.some(r=>r.phase==='after')||!rows[1].trace.some(r=>r.phase==='before'))throw Error('Damage signal control failed');
}
function range(d,rows){
  const origin=at(8.5,9.5);
  const actors=[];
  try{
    for(const [i,offset] of [0,1.5,2,2.5,4,4.5].entries()){
      const entity=d.spawnEntity(type,{...origin,x:origin.x+offset});
      entity.addTag('eoc_'+i);
      actors.push(entity);
    }
    for(const [minDistance,maxDistance] of [[0,2],[2,4],[0,4]]){
      const hits=d.getEntities({type,location:origin,minDistance,maxDistance});
      rows.push({origin,minDistance,maxDistance,matched:actors.map((a,i)=>hits.some(h=>h.id===a.id)?i:null).filter(i=>i!==null),positions:actors.map(a=>a.location)});
    }
    if(!rows[0].matched.includes(1)||rows[0].matched.includes(3)||!rows[1].matched.includes(3)||rows[1].matched.includes(5))throw Error('In-range or outside control failed');
  }finally{for(const e of actors)e.remove();}
}
let started=false;
system.afterEvents.scriptEventReceive.subscribe(async e=>{
  if(e.sourceType!=='Server'||e.id!=='re12:batch'||started)return;
  started=true;
  const d=world.getDimension('overworld');
  d.runCommand('tickingarea add circle 8 200 8 1 eoc_test true');
  await wait(60);
  d.runCommand('fill 0 199 0 15 199 15 stone');
  d.runCommand('fill 0 200 0 15 203 15 air');
  const result={source:e.sourceType,cases:{}};
  for(const [name,run] of Object.entries({relocate,impulse,hurt,range})){
    const rows=[];
    try{await run(d,rows);result.cases[name]={marker:'DONE',rows};}
    catch(error){result.cases[name]={marker:'FAIL',error:String(error),rows};}
  }
  console.warn('RE12_CAPTURE '+JSON.stringify(result));
});
