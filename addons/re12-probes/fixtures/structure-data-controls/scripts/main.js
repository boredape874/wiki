import { EntityDamageCause, system, world } from '@minecraft/server';

const wait=n=>new Promise(resolve=>system.runTimeout(resolve,n));
const location=(x,z)=>({x,y:200,z});
function place(d,name,loc){
  const id='nsc:'+name;
  const manager=world.structureManager;
  const structure=manager.get(id);
  if(!structure)throw Error('Unregistered structure '+id);
  manager.place(structure,d,loc);
}
async function spawned(d,name,type,loc){
  const filter={type,location:loc,maxDistance:3};
  if(d.getEntities(filter).length)throw Error('Destination already has '+type);
  place(d,name,loc);
  await wait(2);
  const found=d.getEntities(filter);
  if(found.length!==1)throw Error('Expected one '+type+'; found '+found.length);
  return found[0];
}
async function damage(d,rows){
  const signals=[];
  let active;
  const before=world.beforeEvents.entityHurt.subscribe(e=>{
    if(e.hurtEntity.id===active?.id)signals.push({phase:'before',tick:system.currentTick,damage:e.damage,cause:e.damageSource.cause});
  });
  const after=world.afterEvents.entityHurt.subscribe(e=>{
    if(e.hurtEntity.id===active?.id)signals.push({phase:'after',tick:system.currentTick,damage:e.damage,cause:e.damageSource.cause});
  });
  try{
    for(const method of ['script','command'])for(const flag of [0,1]){
      const row={method,flag};
      rows.push(row);
      try{
        active=await spawned(d,'pig_'+flag,'minecraft:pig',location(4,4));
        active.addTag('nsc_pig');
        const health=()=>active.getComponent('minecraft:health').currentValue;
        row.before=health();
        if(method==='script')row.returned=active.applyDamage(2,{cause:EntityDamageCause.magic});
        else row.successCount=d.runCommand('damage @e[type=pig,tag=nsc_pig,c=1] 2 magic').successCount;
        await wait(2);
        row.after=health();
      }catch(error){row.error=String(error);}
      finally{row.signals=signals.splice(0);active?.remove();active=undefined;}
    }
  }finally{world.beforeEvents.entityHurt.unsubscribe(before);world.afterEvents.entityHurt.unsubscribe(after);}
  if(rows.some(r=>r.flag===0&&(r.before-r.after!==2||!r.signals.some(s=>s.phase==='after'))))throw Error('Flag-zero damage control failed');
}
async function slime(d,rows){
  for(const size of [0,3]){
    const row={size};
    rows.push(row);
    let actor;
    try{
      actor=await spawned(d,'slime_'+size,'minecraft:slime',location(8,8));
      row.id=actor.typeId;
      row.health=actor.getComponent('minecraft:health')?.currentValue;
      row.scale=actor.getComponent('minecraft:scale')?.value??null;
      row.aabb=typeof actor.getAABB==='function'?actor.getAABB():null;
      const center=actor.location;
      row.rays=[];
      for(const y of [.2,.7,1.2]){
        const hits=d.getEntitiesFromRay({x:center.x-2,y:center.y+y,z:center.z},{x:1,y:0,z:0},{maxDistance:4,type:'minecraft:slime'});
        row.rays.push({y,hit:hits.some(h=>h.entity.id===actor.id)});
      }
    }catch(error){row.error=String(error);}
    finally{actor?.remove();}
  }
  if(rows.some(r=>r.error)||!rows.every(r=>r.rays.some(x=>x.hit)))throw Error('Slime spawn or ray control failed');
}
async function chest(d,rows){
  for(const [i,mode] of ['empty','name','block'].entries()){
    const loc=location(3+i*4,12);
    const row={mode,position:loc};
    rows.push(row);
    try{
      if(!d.getBlock(loc)?.isAir)throw Error('Chest destination not empty');
      place(d,'chest_'+mode,loc);
      await wait(2);
      const b=d.getBlock(loc),container=b?.getComponent('minecraft:inventory')?.container;
      if(!container)throw Error('Missing chest inventory; actual '+b?.typeId);
      const item=container.getItem(0);
      row.block=b.typeId;
      row.slot=item?{id:item.typeId,count:item.amount}:null;
    }catch(error){row.error=String(error);}
  }
  if(rows[0].slot!==null||rows[1].slot?.id!=='minecraft:stone')throw Error('Empty chest or ordinary item control failed');
}
let started=false;
system.afterEvents.scriptEventReceive.subscribe(async e=>{
  if(e.sourceType!=='Server'||e.id!=='re12:batch'||started)return;
  started=true;
  const d=world.getDimension('overworld');
  d.runCommand('tickingarea add circle 8 200 8 1 nsc_test true');
  await wait(60);
  d.runCommand('gamerule doMobSpawning false');
  d.runCommand('difficulty normal');
  d.runCommand('fill 0 199 0 15 199 15 stone');
  d.runCommand('fill 0 200 0 15 203 15 air');
  const result={source:e.sourceType,cases:{}};
  for(const [name,run] of Object.entries({damage,slime,chest})){
    const rows=[];
    try{await run(d,rows);result.cases[name]={marker:'DONE',rows};}
    catch(error){result.cases[name]={marker:'FAIL',error:String(error),rows};}
  }
  console.warn('RE12_CAPTURE '+JSON.stringify(result));
});
