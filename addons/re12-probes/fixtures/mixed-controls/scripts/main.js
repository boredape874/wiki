import { BlockPermutation, EntityDamageCause, system, world } from '@minecraft/server';

let started=false;
const wait=ticks=>new Promise(resolve=>system.runTimeout(resolve,ticks));
async function run(){
  const d=world.getDimension('overworld');
  d.runCommand('tickingarea add circle 8 200 8 2 re12_mixed true');
  await wait(60);
  d.runCommand('fill 0 199 0 15 199 12 stone');
  d.runCommand('fill 0 200 0 15 205 12 air');
  const blocks=[];
  for(const [i,n] of ['regular','fraction','minmax','legacy'].entries()){
    const x=2+i*3;
    const id='re12:mixed_'+n;
    try {
      d.getBlock({x,y:200,z:3}).setPermutation(BlockPermutation.resolve(id));
      const start={x:x+0.5,y:203,z:3.5};
      blocks.push({id,start,entity:d.spawnEntity('minecraft:armor_stand',start)});
    } catch(error){blocks.push({id,error:error.message});}
  }
  await wait(45);
  const damage=[];
  for(const [i,n] of ['yes','true','no'].entries()){
    const id='re12:mixed_'+n;
    try {
      const entity=d.spawnEntity(id,{x:2.5+i*3,y:202,z:9.5});
      const health=()=>entity.getComponent('minecraft:health').currentValue;
      const before=health();
      const accepted=entity.applyDamage(3,{cause:EntityDamageCause.magic});
      await wait(1);
      damage.push({id,before,accepted,after:health()});
    } catch(error){damage.push({id,error:error.message});}
  }
  console.warn('RE12_CAPTURE '+JSON.stringify({blocks:blocks.map(({entity,...row})=>({...row,end:entity?.location})),damage}));
}
system.afterEvents.scriptEventReceive.subscribe(e=>{
  if(e.id!=='re12:batch'||started)return;
  started=true;
  run().catch(e=>console.warn('RE12_ERROR '+e.stack));
});
