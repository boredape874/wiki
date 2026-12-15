import {world,system,LiquidType} from '@minecraft/server';

const signals=[];
system.beforeEvents.startup.subscribe(({blockComponentRegistry})=>{
  blockComponentRegistry.registerCustomComponent('re12:signal',{
    onRedstoneUpdate(e){signals.push([e.block.typeId,e.powerLevel]);}
  });
});
const wait=n=>new Promise(resolve=>system.runTimeout(resolve,n));
async function run(){
  const d=world.getDimension('overworld');
  const cmd=s=>d.runCommand(s);
  cmd('tickingarea add circle 8 200 8 2 re12_neighbors true');
  await wait(60);
  cmd('fill 0 199 0 15 199 12 stone');
  cmd('fill 0 200 0 15 203 12 air');
  const block=(x,z)=>d.getBlock({x,y:200,z});
  for(const [x,z,name] of [[3,3,'connect'],[9,3,'plain'],[3,6,'allow'],[9,6,'deny'],[3,9,'red0'],[9,9,'red1']]){
    cmd('setblock '+x+' 200 '+z+' re12:neighbor_'+name);
  }
  await wait(5);
  const states=()=>[3,9].map(x=>block(x,3).permutation.getAllStates());
  const before=states();
  for(const x of [4,10])cmd('setblock '+x+' 200 3 stone');
  await wait(5);
  const placed=states();
  for(const x of [4,10])cmd('setblock '+x+' 200 3 air');
  await wait(5);
  const removed=states();
  const liquid=[3,9].map(x=>{
    const b=block(x,6);
    const row={type:b.typeId,can:b.permutation.canContainLiquid(LiquidType.Water),before:b.isWaterlogged};
    try {b.setWaterlogged(true);} catch(error){row.error=error.message;}
    row.after=b.isWaterlogged;
    return row;
  });
  const initial=signals.splice(0);
  for(const x of [4,10])cmd('setblock '+x+' 200 9 redstone_block');
  await wait(5);
  const powered=signals.splice(0);
  for(const x of [4,10])cmd('setblock '+x+' 200 9 air');
  await wait(5);
  console.warn('RE12_CAPTURE '+JSON.stringify({connection:{before,placed,removed},liquid,redstone:{initial,powered,removed:signals.splice(0)}}));
}
let started=false;
system.afterEvents.scriptEventReceive.subscribe(e=>{
  if(e.id!=='re12:batch'||started)return;
  started=true;
  run().catch(e=>console.warn('RE12_ERROR '+e.stack));
});
