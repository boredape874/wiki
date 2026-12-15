import { ItemStack, system, world } from '@minecraft/server';

const wait = ticks => new Promise(resolve => system.runTimeout(resolve, ticks));
let started = false;
console.warn('CMC_BOOT Container Method Controls 1.0.0');

function item(type, amount, name) {
  const stack = new ItemStack(type, amount);
  if (name) stack.nameTag = name;
  return stack;
}

function snapshot(stack) {
  return stack ? {type:stack.typeId, amount:stack.amount, name:stack.nameTag ?? null} : null;
}

function chest(dimension, x, z) {
  const block = dimension.getBlock({x,y:200,z});
  if (!block?.isAir) throw Error('Expected loaded air');
  block.setType('minecraft:chest');
  const container = block.getComponent('minecraft:inventory')?.container;
  if (container?.size !== 27) throw Error('Expected single chest');
  return container;
}

async function transfer(source, destination, rows) {
  for (const [label, existing] of [['empty',0],['partial',62],['full',64]]) {
    source.setItem(3,item('minecraft:stone',5));
    destination.clearAll();
    if (existing) {
      for (let slot=0;slot<destination.size;slot++) destination.setItem(slot,item('minecraft:dirt',64));
      destination.setItem(0,item('minecraft:stone',existing));
    }
    const sample = () => ({
      tick:system.currentTick, source:snapshot(source.getItem(3)),
      destination:snapshot(destination.getItem(0)), emptySlots:destination.emptySlotsCount,
    });
    const row = {label,before:sample()};
    rows.push(row);
    try { row.returned = snapshot(source.transferItem(3,destination)); }
    catch (error) { row.error = String(error); }
    row.immediate = sample();
    await wait(1);
    row.next = sample();
  }
}

function contains(container, rows) {
  container.setItem(0,item('minecraft:stone',5,'Marked'));
  container.setItem(1,item('minecraft:stone',5,'Marked'));
  container.setItem(2,item('minecraft:dirt',4));
  for (const [label, type, amount, name] of [
    ['same', 'minecraft:stone', 5, 'Marked'],
    ['lower', 'minecraft:stone', 1, 'Marked'],
    ['above_stack', 'minecraft:stone', 6, 'Marked'],
    ['above_total', 'minecraft:stone', 11, 'Marked'],
    ['unnamed', 'minecraft:stone', 5],
    ['other_name', 'minecraft:stone', 5, 'Other'],
    ['other_present', 'minecraft:dirt', 4],
    ['absent', 'minecraft:stick', 1],
  ]) {
    const wanted = item(type,amount,name);
    rows.push({label,wanted:snapshot(wanted),contains:container.contains(wanted)});
  }
}

system.afterEvents.scriptEventReceive.subscribe(async event => {
  if (event.id !== 're12:batch' || event.sourceType !== 'Server' || started) return;
  started = true;
  const dimension = world.getDimension('overworld');
  const result = {transfer:[],contains:[]};
  try {
    dimension.runCommand('tickingarea add circle 8 200 8 1 cmc_test true');
    await wait(60);
    try { await transfer(chest(dimension,5,8),chest(dimension,8,8),result.transfer); }
    catch (error) { result.transferError = String(error); }
    try { contains(chest(dimension,11,8),result.contains); }
    catch (error) { result.containsError = String(error); }
  } catch (error) { result.setupError = String(error); }
  console.warn('RE12_CAPTURE '+JSON.stringify(result));
});
