import { BlockPermutation, system, world } from '@minecraft/server';

const wait = ticks => new Promise(resolve => system.runTimeout(resolve, ticks));
let started = false;
let actor;
const entries = [];
const damage = [];

world.afterEvents.entityHurt.subscribe(event => {
  if (actor && event.damageSource.damagingEntity?.id === actor.id) {
    damage.push({tick: system.currentTick, target: event.hurtEntity.typeId, damage: event.damage});
  }
});

async function run() {
  const d = world.getDimension('overworld');
  d.runCommand('tickingarea add circle 8 200 8 1 amc true');
  await wait(60);
  d.runCommand('fill 4 199 4 12 199 12 stone');
  const material = [];
  for (const [index,name] of ['uniform','mixed'].entries()) {
    const row = {name};
    material.push(row);
    try {
      const point = {x:4+index, y:200, z:4};
      const block = d.getBlock(point);
      if (!block?.isAir) throw Error('Expected loaded air');
      const permutation = BlockPermutation.resolve('amc:'+name);
      block.setPermutation(permutation);
      row.typeId = d.getBlock(point).typeId;
    } catch (error) { row.error = String(error); }
  }
  let target;
  const attack = {};
  try {
    actor = d.spawnEntity('amc:attacker',{x:8.5,y:200,z:8.5});
    attack.spawnTick = system.currentTick;
    await wait(12);
    attack.idleFlag = actor.getProperty('amc:attacked');
    attack.targetSpawnTick = system.currentTick;
    target = d.spawnEntity('amc:target',{x:9.5,y:200,z:8.5});
    await wait(60);
    attack.attackFlag = actor.getProperty('amc:attacked');
    attack.health = target.getComponent('minecraft:health').currentValue;
  } catch (error) { attack.error = String(error); }
  finally { actor?.remove(); target?.remove(); }
  console.warn('RE12_CAPTURE '+JSON.stringify({material,attack,entries,damage}));
}

system.afterEvents.scriptEventReceive.subscribe(event => {
  if (event.id === 'amc:attack' && actor && event.sourceEntity?.id === actor.id) {
    entries.push({valueClass:event.message,tick:system.currentTick});
  }
  if (event.sourceType !== 'Server' || event.id !== 're12:batch' || started) return;
  started = true;
  run().catch(error => console.warn('RE12_ERROR '+String(error)));
});
