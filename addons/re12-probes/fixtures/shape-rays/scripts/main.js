import { world, system } from '@minecraft/server';

let started = false;
async function run() {
  const dimension = world.getDimension('overworld');
  dimension.runCommand('tickingarea add circle 8 200 8 2 re12_shape true');
  await new Promise(resolve => system.runTimeout(resolve, 60));
  dimension.runCommand('fill 0 199 0 8 202 8 air');
  const results = {};
  for (const type of ['minecraft:air', 'minecraft:stone', 're12:ray_full', 're12:ray_split', 're12:ray_select']) {
    dimension.runCommand('setblock 3 200 4 ' + type);
    if (dimension.getBlock({x:3,y:200,z:4}).typeId !== type) throw Error('Placement failed: ' + type);
    results[type] = [3.125, 3.5, 3.875].map(x => {
      const origin = {x, y:200.5, z:1.5};
      const direction = {x:0,y:0,z:1};
      const hit = dimension.getBlockFromRay(origin, direction, {maxDistance:4});
      return {origin,direction,maxDistance:4,hit:hit ? {type:hit.block.typeId,block:hit.block.location,face:hit.face,faceLocation:hit.faceLocation} : null};
    });
  }
  console.warn('RE12_CAPTURE ' + JSON.stringify(results));
}
system.afterEvents.scriptEventReceive.subscribe(event => {
  if (event.id !== 're12:batch' || started) return;
  started = true;
  run().catch(error => console.warn('RE12_ERROR ' + error.stack));
});
