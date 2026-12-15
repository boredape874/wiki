import { system, world } from '@minecraft/server';

const wait = ticks => new Promise(resolve => system.runTimeout(resolve, ticks));
async function run() {
  const d = world.getDimension('overworld');
  const result = {};
  d.runCommand('tickingarea add circle 8 200 8 2 re12_traits true');
  await wait(60);
  d.runCommand('fill 0 199 0 15 199 15 stone');
  d.runCommand('fill 0 200 0 15 205 15 air');

  const landings = [];
  for (const [x,id] of [[2,'plain'],[6,'rotated'],[10,'stone'],[13,'air']]) {
    d.runCommand('setblock '+x+' 200 4 '+(x<10?'re12:trait_'+id:id));
    for (const [label,dx,dz] of [['west',.125,.5],['north',.5,.125],['center',.5,.5]]) {
      const start = {x:x+dx,y:203,z:4+dz};
      landings.push({id,label,start,stand:d.spawnEntity('minecraft:armor_stand',start)});
    }
  }
  await wait(50);
  result.landings = landings.map(({stand,...row})=>({...row,end:stand.location}));

  result.support = [];
  for (const [x,id] of [[2,'re12:trait_stair'],[5,'re12:trait_no_support'],[8,'minecraft:stone'],[11,'minecraft:air']]) {
    const base = d.getBlock({x,y:200,z:8});
    const above = d.getBlock({x,y:201,z:8});
    base.setType(id);
    const row = {id,states:base.permutation.getAllStates()};
    try { d.runCommand('setblock '+x+' 201 8 torch'); }
    catch (error) { row.error=String(error); }
    row.immediate=above.typeId;
    await wait(5);
    row.after=above.typeId;
    result.support.push(row);
  }
  result.entities = [];
  for (const [i,id] of ['re12:trait_clean','re12:trait_unknown'].entries()) {
    try {
      const entity=d.spawnEntity(id,{x:4.5+i*3,y:200,z:12.5});
      result.entities.push({requested:id,actual:entity.typeId,health:entity.getComponent('minecraft:health')?.currentValue});
    } catch(error) { result.entities.push({requested:id,error:String(error)}); }
  }
  console.warn('RE12_CAPTURE '+JSON.stringify(result));
}
let started=false;
system.afterEvents.scriptEventReceive.subscribe(e=>{
  if (e.id!=='re12:batch'||started) return;
  started=true;
  run().catch(e=>console.warn('RE12_ERROR '+e.stack));
});
