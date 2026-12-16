import { system, world } from '@minecraft/server';

const ticks = [];
const neighbors = [];
let observe = false;
system.beforeEvents.startup.subscribe(({blockComponentRegistry}) => {
  console.warn('RE12_API212_STARTUP');
  blockComponentRegistry.registerCustomComponent('re12:stable_events', {
    onNamedTick(e) { ticks.push({name:e.name, mine:e.isMine(), tick:system.currentTick}); },
    onNeighborChanged(e) {
      if (observe) neighbors.push({tick:system.currentTick, changes:e.getChanges().map(c=>String(c.direction))});
    },
  });
});
const wait = n => new Promise(resolve => system.runTimeout(resolve,n));
async function run() {
  const d = world.getDimension('overworld');
  d.runCommand('tickingarea add circle 8 200 8 2 re12_stable true');
  await wait(60);
  d.runCommand('setblock 8 200 8 re12:stable_events');
  const block = d.getBlock({x:8,y:200,z:8});
  const result = {block:block.typeId};
  try {
    const snapshot = () => ({
      count:block.getScheduledNamedTickCount(),
      pending:block.getAllScheduledNamedTicks().map(t=>({name:t.eventName, delay:t.tickDelay})),
    });
    result.named = {before:snapshot(), start:system.currentTick};
    block.scheduleNamedTick('keep', 12);
    block.scheduleNamedTick('remove', 12);
    result.named.scheduled = snapshot();
    block.removeScheduledNamedTicks('remove');
    result.named.removed = snapshot();
    await wait(24);
    result.named.end = snapshot();
    result.named.callbacks = ticks;
  } catch (error) { result.namedError = String(error); }
  const neighbor = d.getBlock({x:9,y:200,z:8});
  await wait(4);
  observe = true;
  result.neighbor = [];
  for (const [label, command] of [['idle',null],['place','setblock 9 200 8 stone'],['same','setblock 9 200 8 stone'],['remove','setblock 9 200 8 air']]) {
    const from = neighbor.typeId;
    const start = neighbors.length;
    let commandError;
    try { if (command) d.runCommand(command); } catch (error) { commandError=String(error); }
    await wait(4);
    result.neighbor.push({label,from,to:neighbor.typeId,commandError,callbacks:neighbors.slice(start)});
  }
  console.warn('RE12_CAPTURE '+JSON.stringify(result));
}
let started = false;
system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 're12:batch' || started) return;
  started = true;
  run().catch(error=>console.warn('RE12_ERROR '+error.stack));
});
