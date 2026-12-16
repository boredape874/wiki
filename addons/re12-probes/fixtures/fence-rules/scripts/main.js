import {system,world} from '@minecraft/server';

let started=false;
const wait=n=>new Promise(resolve=>system.runTimeout(resolve,n));
async function run(){
  const d=world.getDimension('overworld');
  const cmd=s=>d.runCommand(s);
  cmd('tickingarea add circle 8 200 8 2 re12_fences true');
  await wait(60);
  cmd('fill 0 199 0 15 199 15 stone');
  cmd('fill 0 200 0 15 202 15 air');
  const at=(x,z)=>{
    const block=d.getBlock({x,y:200,z});
    return {type:block.typeId,states:block.permutation.getAllStates()};
  };
  const rows=[];
  for(const [i,mode] of ['only','all','none','unset'].entries()){
    const z=2+3*i;
    const id='re12:fence_'+mode;
    try {
      cmd('setblock 5 200 '+z+' '+id);
      if(at(5,z).type!==id)throw Error('Wrong probe block');
      for(const neighbor of ['minecraft:air','minecraft:oak_fence','minecraft:stone','re12:fence_unset']){
        cmd('setblock 6 200 '+z+' '+neighbor);
        await wait(5);
        rows.push({mode,z,neighbor,probe:at(5,z),east:at(6,z)});
      }
    }catch(error){rows.push({mode,error:error.message});}
  }
  console.warn('RE12_CAPTURE '+JSON.stringify(rows));
}
system.afterEvents.scriptEventReceive.subscribe(e=>{
  if(e.id!=='re12:batch'||started)return;
  started=true;
  run().catch(e=>console.warn('RE12_ERROR '+e.stack));
});
