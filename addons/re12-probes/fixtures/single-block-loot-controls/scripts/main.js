import { system, world } from '@minecraft/server';

const wait = ticks => new Promise(resolve => system.runTimeout(resolve, ticks));
console.warn('RE12_START single-block loot pack 1.0.2');
let started = false;
let active;

world.beforeEvents.explosion.subscribe(event => {
  if (!active || event.dimension.id !== active.dimensionId) return;
  const {position, row, addGenerated} = active;
  const blocks = event.getImpactedBlocks();
  row.impacted = blocks.map(block => ({type:block.typeId,position:block.location}));
  const target = blocks.find(block => {
    const p = block.location;
    return p.x === position.x && p.y === position.y && p.z === position.z;
  });
  if (!target || !addGenerated) return;
  try {
    const stacks = world.getLootTableManager().generateLootFromBlock(target);
    row.generated = stacks.map(stack => ({type:stack.typeId,amount:stack.amount}));
    const dimension = event.dimension;
    system.run(() => {
      try {
        for (const stack of stacks) dimension.spawnItem(stack,{x:position.x+0.5,y:position.y+1,z:position.z+0.5});
      } catch (error) { row.spawnError = String(error); }
    });
  } catch (error) { row.generateError = String(error); }
});

function capability() {
  const rows = [];
  for (const [label, task] of [
    ['direct', () => 2+3],
    ['eval', () => eval('2 + 3')],
    ['Function', () => new Function('return 2 + 3')()],
  ]) {
    try { rows.push({label,value:task()}); }
    catch (error) { rows.push({label,name:error.name,message:error.message}); }
  }
  return rows;
}

async function loot(rows) {
  const dimension = world.getDimension('overworld');
  dimension.runCommand('tickingarea add circle 8 200 8 1 re12_singleloot true');
  await wait(60);
  for (const [z, blockType, addGenerated] of [[3,'air',true],[8,'dirt',false],[13,'dirt',true]]) {
    const position = {x:8,y:200,z};
    const center = {x:8.5,y:200.5,z:z+0.5};
    const row = {position, center, blockType, addGenerated, generated:[]};
    rows.push(row);
    try {
      const target = dimension.getBlock(position);
      if (!target?.isAir) throw Error('Expected loaded air');
      if (blockType !== 'air') target.setType(blockType);
      row.before = target.typeId;
      const items = () => dimension.getEntities({type:'minecraft:item',location:center,maxDistance:2});
      if (items().length) throw Error('Item lane already occupied');
      active = {row, position, addGenerated, dimensionId: dimension.id};
      row.explosion = dimension.createExplosion(center,1,{breaksBlocks:true});
      await wait(2);
      row.after = dimension.getBlock(position)?.typeId;
      row.drops = items().map(entity => {
        const stack = entity.getComponent('minecraft:item').itemStack;
        return {type:stack.typeId,amount:stack.amount};
      });
    } catch (error) { row.error = String(error); }
    finally { active = undefined; }
  }
}

system.afterEvents.scriptEventReceive.subscribe(async event => {
  if (event.sourceType !== 'Server' || event.id !== 're12:batch' || started) return;
  started = true;
  const result = {capability:capability(),loot:[]};
  try { await loot(result.loot); }
  catch (error) { result.setupError = String(error); }
  console.warn('RE12_CAPTURE '+JSON.stringify(result));
});
