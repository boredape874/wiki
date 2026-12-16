import {system,world} from '@minecraft/server';

const wait = ticks => new Promise(resolve=>system.runTimeout(resolve,ticks));
let started=false;
async function run(){
  const d=world.getDimension('overworld');
  d.runCommand('tickingarea add circle 8 200 8 2 re12_runner true');
  await wait(60);
  d.runCommand('fill 0 199 0 31 199 15 stone');
  d.runCommand('fill 0 200 0 31 203 15 air');
  const cases = [];
  for(const [z,mode] of [[3.5,'base'],[8.5,'fast'],[13.5,'no_target']]){
    const runner=d.spawnEntity('re12:ground_runner',{x:3.5,y:200,z});
    cases.push({mode,runner,samples:[]});
    if(mode==='fast')runner.triggerEvent('re12:speed_up');
  }
  // Separate targets and runners into lanes so each treatment has a local target.
  for(const z of [6,11])d.runCommand('fill 0 200 '+z+' 31 203 '+z+' stone');
  const targets=[];
  for(const z of [3.5,8.5])targets.push(d.spawnEntity('minecraft:armor_stand',{x:27.5,y:200,z}).location);
  for(let step=0;step<=40;step++){
    if(step%5===0)for(const c of cases)c.samples.push({step,location:c.runner.location,movement:c.runner.getComponent('minecraft:movement')?.currentValue??null});
    if(step<40)await wait(1);
  }
  console.warn('RE12_CAPTURE '+JSON.stringify({targets,cases:cases.map(({mode,samples})=>({mode,samples}))}));
}
system.afterEvents.scriptEventReceive.subscribe(e=>{
  if(e.id!=='re12:batch'||started)return;
  started=true;
  run().catch(e=>console.warn('RE12_ERROR '+e.stack));
});
