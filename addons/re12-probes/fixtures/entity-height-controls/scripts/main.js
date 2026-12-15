import { system, world } from '@minecraft/server';

const wait = ticks => new Promise(resolve => system.runTimeout(resolve, ticks));
let started = false;

async function run() {
  const dimension = world.getDimension('overworld');
  dimension.runCommand('tickingarea add circle 8 180 8 1 ehc_test true');
  await wait(60);
  dimension.runCommand('fill 6 179 6 10 179 10 stone');
  if (dimension.getBlock({x:8,y:179,z:8})?.typeId !== 'minecraft:stone' ||
      !dimension.getBlock({x:8,y:205,z:8})?.isAir) throw Error('Invalid floor or landing lane');

  const rows = [];
  for (const name of ['empty','base','scaled','scaled_without_flag','tall']) {
    const row = {name};
    rows.push(row);
    let platform;
    let falling;
    try {
      if (name !== 'empty') platform = dimension.spawnEntity('ehc:'+name,{x:8.5,y:180,z:8.5});
      const offsets = [0.5,1.5,8.5,9.5,23.5,24.5];
      row.rays = offsets.map(offset => {
        const hits = dimension.getEntitiesFromRay({x:3.5,y:180+offset,z:8.5},{x:1,y:0,z:0},{maxDistance:10});
        return {offset,types:hits.map(hit=>hit.entity.typeId)};
      });
      falling = dimension.spawnEntity('ehc:falling',{x:8.5,y:206,z:8.5});
      row.start = falling.location;
      row.samples = [];
      for (const tick of [10,25,45,65]) {
        await wait(tick - (row.samples.at(-1)?.tick ?? 0));
        row.samples.push({tick,location:falling.location});
      }
    } catch (error) { row.error = String(error); }
    finally { if (falling?.isValid) falling.remove(); if (platform?.isValid) platform.remove(); }
  }
  console.warn('RE12_CAPTURE '+JSON.stringify({rows}));
}
system.afterEvents.scriptEventReceive.subscribe(event => {
  if (event.sourceType !== 'Server' || event.id !== 're12:batch' || started) return;
  started = true;
  run().catch(error => console.warn('RE12_ERROR '+String(error)));
});
