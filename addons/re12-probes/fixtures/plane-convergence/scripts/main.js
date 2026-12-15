import { world, system } from '@minecraft/server';

const wait = ticks => new Promise(resolve => system.runTimeout(resolve, ticks));
let started = false;

async function run() {
  const dimension = world.getDimension('overworld');
  dimension.runCommand('tickingarea add circle 8 200 8 2 re12_plane true');
  await wait(60);
  dimension.runCommand('fill 0 199 0 24 199 12 stone');
  dimension.runCommand('fill 0 200 0 24 203 12 air');
  const target = 6.5;
  const cases = ['half', 'fixed', 'still'].map((mode, index) => {
    const entity = dimension.spawnEntity('minecraft:armor_stand', {x: 2.5, y: 200, z: 2.5 + index * 3});
    entity.addTag('re12_plane_' + mode);
    return {mode, entity, samples: []};
  });
  await wait(5);
  if (cases.some(({entity}) => entity.location.x !== 2.5 || entity.location.y !== 200)) {
    throw Error('Starting position changed');
  }
  const start = system.currentTick;
  for (let step = 0; step <= 10; step++) {
    for (const {mode, entity, samples} of cases) {
      const {x, y, z} = entity.location;
      samples.push({step, tick: system.currentTick - start, x, y, z, error: Math.abs(target - x)});
      if (step < 10 && mode !== 'still') {
        const dx = mode === 'half' ? (target - x) / 2 : 2;
        entity.teleport({x: x + dx, y, z}, {checkForBlocks: true});
      }
    }
    if (step < 10) await wait(1);
  }
  const rows = cases.map(({mode, samples}) => ({
    mode, samples,
    firstWithin: samples.find(sample => sample.error <= 0.01)?.tick ?? null,
    finalError: samples.at(-1).error,
  }));
  console.warn('RE12_CAPTURE ' + JSON.stringify({target, rows}));
}

system.afterEvents.scriptEventReceive.subscribe(event => {
  if (event.id !== 're12:batch' || started) return;
  started = true;
  run().catch(error => console.warn('RE12_ERROR ' + error.stack));
});
