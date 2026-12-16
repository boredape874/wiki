import { world, system, ItemStack, BlockPermutation } from '@minecraft/server';

const signals = [];
system.beforeEvents.startup.subscribe(({blockComponentRegistry}) => {
  blockComponentRegistry.registerCustomComponent('re12:signal', {
    onRedstoneUpdate(event) {
      signals.push([event.block.typeId, event.powerLevel]);
    },
  });
});
const wait = ticks => new Promise(resolve => system.runTimeout(resolve, ticks));
const observe = fn => {
  try { return {value: fn() ?? null}; }
  catch (error) { return {error: error.name, message: error.message}; }
};
let started = false;
async function run() {
  const d = world.getDimension('overworld');
  d.runCommand('tickingarea add circle 8 200 8 2 re12_controls true');
  await wait(60);
  const collision = Object.fromEntries(['stone', 're12:box_array','re12:box_object'].map(id =>
    [id, observe(() => BlockPermutation.resolve(id).type.id)]));
  const items = [];
  for (const id of ['minecraft:stick','minecraft:wooden_sword']) {
    const stack = new ItemStack(id);
    const before = stack.getDynamicProperty('re12:control') ?? null;
    const write = observe(() => stack.setDynamicProperty('re12:control', 17));
    items.push({id, max: stack.maxAmount, before, write, after: stack.getDynamicProperty('re12:control') ?? null});
  }
  d.runCommand('fill 0 199 0 12 199 8 stone');
  d.runCommand('fill 0 200 0 12 203 8 air');
  d.runCommand('setblock 3 200 3 re12:red_probe');
  d.runCommand('setblock 9 200 3 re12:plain_probe');
  await wait(5);
  const before = signals.splice(0);
  d.runCommand('setblock 4 200 3 redstone_block');
  d.runCommand('setblock 10 200 3 redstone_block');
  await wait(5);
  const powered = signals.splice(0);
  d.runCommand('setblock 4 200 3 air');
  d.runCommand('setblock 10 200 3 air');
  await wait(5);
  console.warn('RE12_CAPTURE ' + JSON.stringify({collision,items,redstone:{before,powered,removed:signals.splice(0)}}));
}
system.afterEvents.scriptEventReceive.subscribe(event => {
  if (event.id !== 're12:batch' || started) return;
  started = true;
  run().catch(error => console.warn('RE12_ERROR ' + error.stack));
});
