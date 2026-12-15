import { system, world } from '@minecraft/server';

const wait = ticks => new Promise(resolve => system.runTimeout(resolve,ticks));
let started = false;
async function run() {
  const d = world.getDimension('overworld');
  d.runCommand('tickingarea add circle 8 200 8 2 re12_entities true');
  await wait(60);
  d.runCommand('fill 0 199 0 15 205 12 air');
  d.runCommand('setblock 3 200 3 re12:sensor_block');
  d.runCommand('setblock 8 200 3 stone');
  const sensors = [3,8,12].map(x=>d.spawnEntity('re12:sensor',{x:x+0.5,y:200.5,z:3.5}));
  const read = () => sensors.map(entity=>({position:entity.location,mode:entity.getProperty('re12:mode'),entered:entity.getProperty('re12:entered'),inside:entity.getProperty('re12:inside')}));
  await wait(15);
  const before = read();
  sensors[1].setProperty('re12:mode','active');
  await wait(15);
  const after = read();
  const cases = [[1,1],[3,1],[3,0.5]];
  const projectiles = cases.map(([power,speed],index)=>{
    const entity = d.spawnEntity('re12:projectile_'+power,{x:2.5,y:202,z:6.5+index*2});
    return {power,speed,entity,component:entity.getComponent('minecraft:projectile'),samples:[]};
  });
  for(const p of projectiles) p.component?.shoot({x:p.speed,y:0,z:0});
  for(let step=0;step<=4;step++){
    for(const p of projectiles) p.samples.push({step,location:p.entity.location,velocity:p.entity.getVelocity()});
    if(step<4) await wait(1);
  }
  console.warn('RE12_CAPTURE '+JSON.stringify({sensors:{before,after},projectiles:projectiles.map(({power,speed,component,samples})=>({power,speed,component:!!component,samples}))}));
}
system.afterEvents.scriptEventReceive.subscribe(event=>{
  if(event.id!=='re12:batch'||started)return;
  started=true;
  run().catch(error=>console.warn('RE12_ERROR '+error.stack));
});
