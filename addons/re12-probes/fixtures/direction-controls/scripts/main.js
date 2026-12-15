import { BlockPermutation, system, world } from '@minecraft/server';

const wait = ticks => new Promise(resolve => system.runTimeout(resolve, ticks));
async function run() {
  const d = world.getDimension('overworld');
  const result = {};
  d.runCommand('tickingarea add circle 8 200 8 2 re12_directions true');
  await wait(60);
  d.runCommand('fill 0 199 0 15 199 15 stone');
  d.runCommand('fill 0 200 0 15 203 15 air');
  const block = (x,z) => d.getBlock({x,y:200,z});
  const snapshot = b => ({location:b.location,id:b.typeId,states:b.permutation.getAllStates()});
  result.facing = [];
  for (const [i,direction] of ['down','up','north','south','east','west'].entries()) {
    const b=block(2+i*2,2);
    try {
      const command='setblock '+(2+i*2)+' 200 2 re12:dir_facing ["minecraft:facing_direction"="'+direction+'"]';
      const success=d.runCommand(command).successCount;
      result.facing.push({direction,command,success,...snapshot(b)});
    } catch(error) { result.facing.push({direction,error:String(error)}); }
  }
  result.connection = [];
  for (const [i,variant] of ['default','rotated','turned_rule'].entries()) {
    const x=3+5*i, z=7;
    const probe=block(x,z);
    try {
      d.runCommand('setblock '+x+' 200 '+z+' re12:dir_'+variant);
      const observers=[['east',block(x+1,z)],['north',block(x,z-1)],['south',block(x,z+1)],['west',block(x-1,z)]];
      for (const neighborKind of ['minecraft:air','minecraft:oak_fence','re12:dir_observer']) {
        for (const [,neighbor] of observers) {
          const {x:nx,y,z:nz}=neighbor.location;
          try { d.runCommand('setblock '+nx+' '+y+' '+nz+' '+neighborKind); }
          catch (error) { if (neighbor.typeId!==neighborKind) throw error; }
        }
        await wait(5);
        result.connection.push({variant,neighborKind,probe:snapshot(probe),observers:observers.map(([direction,b])=>({direction,...snapshot(b)}))});
      }
    } catch(error) { result.connection.push({variant,error:String(error)}); }
  }
  result.corners = [];
  for (const [i,neighborKind] of ['air','custom','vanilla'].entries()) {
    const target=block(3+5*i,12);
    const neighbor=block(3+5*i,11);
    try {
      target.setPermutation(BlockPermutation.resolve('re12:dir_stair',{'minecraft:cardinal_direction':'north','minecraft:vertical_half':'bottom'}));
      await wait(3);
      const before=snapshot(target);
      if (neighborKind==='custom') neighbor.setPermutation(BlockPermutation.resolve('re12:dir_stair',{'minecraft:cardinal_direction':'west','minecraft:vertical_half':'bottom'}));
      if (neighborKind==='vanilla') neighbor.setPermutation(BlockPermutation.resolve('minecraft:oak_stairs',{weirdo_direction:1,upside_down_bit:false}));
      await wait(5);
      result.corners.push({neighborKind,before,after:snapshot(target),neighbor:snapshot(neighbor)});
    } catch(error) { result.corners.push({neighborKind,target:snapshot(target),neighbor:snapshot(neighbor),error:String(error)}); }
  }
  console.warn('RE12_CAPTURE '+JSON.stringify(result));
}
let started=false;
system.afterEvents.scriptEventReceive.subscribe(e=>{
  if (e.sourceType!=='Server'||e.id!=='re12:batch'||started) return;
  started=true;
  run().catch(e=>console.warn('RE12_ERROR '+e.stack));
});
