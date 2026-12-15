import { BlockPermutation, system, world } from '@minecraft/server';

const wait = ticks => new Promise(resolve => system.runTimeout(resolve, ticks));
let started = false;

async function run() {
  const dimension = world.getDimension('overworld');
  dimension.runCommand('tickingarea add circle 8 200 8 1 scprobe true');
  await wait(60);
  const read = (x, z) => {
    const block = dimension.getBlock({x, y: 200, z});
    if (!block) throw Error('Probe cell not loaded');
    return {id: block.typeId, states: block.permutation.getAllStates()};
  };
  const structure = [];
  for (const [index, name] of ['fence', 'pane', 'wall_default', 'wall_explicit'].entries()) {
    const z = 2 + 3 * index;
    const row = {name, z};
    structure.push(row);
    try {
      row.before = [read(3,z), read(4,z)];
      if (row.before.some(cell => cell.id !== 'minecraft:air')) throw Error('Expected air');
      row.load = dimension.runCommand('structure load scprobe:' + name + ' 3 200 ' + z).successCount;
      row.immediate = [read(3,z), read(4,z)];
      await wait(5);
      row.later = [read(3,z), read(4,z)];
      row.standalone = read(5,z);
    } catch (error) { row.error = String(error); }
  }

  const stairs = [];
  for (const [x, side] of [[8, 'north'], [13, 'south']]) {
    const row = {x, side};
    stairs.push(row);
    try {
      const positions = [[x,8], [x,7], [x,9]];
      row.before = positions.map(([px,pz]) => read(px,pz));
      if (row.before.some(cell => cell.id !== 'minecraft:air')) throw Error('Expected air');
      dimension.getBlock({x,y:200,z:8}).setPermutation(BlockPermutation.resolve(
        'scprobe:stair_' + side, {'minecraft:vertical_half':'bottom', 'minecraft:cardinal_direction': side}));
      for (const z of [7,9]) dimension.runCommand('setblock ' + x + ' 200 ' + z + ' oak_fence');
      await wait(5);
      row.after = positions.map(([px,pz]) => read(px,pz));
    } catch (error) { row.error = String(error); }
  }
  console.warn('RE12_CAPTURE ' + JSON.stringify({structure, stairs}));
}
system.afterEvents.scriptEventReceive.subscribe(event => {
  if (event.sourceType !== 'Server' || event.id !== 're12:batch' || started) return;
  started = true;
  run().catch(error => console.warn('RE12_ERROR ' + String(error)));
});
