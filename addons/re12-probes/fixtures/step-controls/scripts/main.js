import { system, world } from '@minecraft/server';

const steps = [];
system.beforeEvents.startup.subscribe(({blockComponentRegistry}) => {
  blockComponentRegistry.registerCustomComponent('re12:step', {
    onStepOn(event) {
      steps.push({name:event.entity?.nameTag,type:event.block.typeId});
    },
  });
});
let started = false;
async function run() {
  const d = world.getDimension('overworld');
  const wait = ticks => new Promise(resolve => system.runTimeout(resolve,ticks));
  d.runCommand('tickingarea add circle 8 200 8 2 re12_steps true');
  await wait(60);
  d.runCommand('fill 0 199 0 15 199 8 stone');
  d.runCommand('fill 0 200 0 15 207 8 air');
  const rows = [];
  for (const [type,x,offsets] of [['full',2,[0.5]],['short',5,[0.5]],['split',8,[0.125,0.5,0.875]],['empty',11,[0.5]]]) {
    d.runCommand('setblock '+x+' 200 4 re12:step_'+type);
    for (const offset of offsets) {
      const start = {x:x+offset,y:203,z:4.5};
      const entity = d.spawnEntity('minecraft:armor_stand',start);
      const name = type+'-'+offset;
      entity.nameTag = name;
      rows.push({name,start,entity});
    }
  }
  await wait(50);
  console.warn('RE12_CAPTURE '+JSON.stringify({landings:rows.map(({name,start,entity})=>({name,start,end:entity.location})),steps}));
}
system.afterEvents.scriptEventReceive.subscribe(event=>{
  if(event.id!=='re12:batch'||started)return;
  started=true;
  run().catch(error=>console.warn('RE12_ERROR '+error.stack));
});
