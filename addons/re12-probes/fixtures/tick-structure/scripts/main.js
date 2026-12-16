import { BlockPermutation, system, world } from '@minecraft/server';

const counters = new Map();
const wait = ticks => new Promise(resolve => system.runTimeout(resolve,ticks));
system.beforeEvents.startup.subscribe(({blockComponentRegistry}) => {
  blockComponentRegistry.registerCustomComponent('re12:count', {
    onTick({block}) {
      if(block.y===200 && block.z===4 && counters.has(block.x)) {
        counters.get(block.x).push(system.currentTick);
      }
    },
  });
});
let started = false;
async function run() {
  const d = world.getDimension('overworld');
  const cmd = command => d.runCommand(command);
  cmd('tickingarea add circle 8 200 8 2 re12_ticks true');
  await wait(60);
  const location = (x,z) => ({x,y:200,z});
  const read = (x,z) => {
    const b = d.getBlock(location(x,z));
    return {type:b?.typeId??null,flag:b?.permutation.getState('re12:flag')??null};
  };
  const positions = [7,15,16,24];
  for(const x of positions) {
    cmd('setblock '+x+' 200 5 gold_block');
    cmd('setblock '+x+' 200 4 re12:tick_state');
    counters.set(x,[]);
  }
  const sample = () => positions.map(x=>({x,chunkX:Math.floor(x/16),sentinel:read(x,5),probe:read(x,4)}));
  const before = sample();
  await wait(5);
  const start = system.currentTick;
  await wait(40);
  const end = system.currentTick;
  const ticks = positions.map(x=>({x,offsets:counters.get(x).filter(t=>t>=start&&t<end).map(t=>t-start)}));
  const after = sample();
  for(const [x,flag] of [[4,false],[5,true]]) {
    d.getBlock(location(x,10)).setPermutation(BlockPermutation.resolve('re12:tick_state',{'re12:flag':flag}));
  }
  const source = [4,5].map(x=>read(x,10));
  cmd('fill 4 200 12 5 200 12 air');
  cmd('fill 4 200 14 5 200 14 gold_block');
  const destinations = () => [12,14].map(z=>[4,5].map(x=>read(x,z)));
  const beforePlace = destinations();
  const manager = world.structureManager;
  const saved = manager.createFromWorld('re12:state_roundtrip',d,location(4,10),location(5,10),{includeBlocks:true,includeEntities:false});
  manager.place(saved,d,location(4,12),{includeBlocks:true,includeEntities:false});
  manager.place(saved,d,location(4,14),{includeBlocks:false,includeEntities:false});
  console.warn('RE12_CAPTURE '+JSON.stringify({tick:{window:end-start,before,after,ticks},structure:{source,beforePlace,afterPlace:destinations()}}));
}
system.afterEvents.scriptEventReceive.subscribe(event=>{
  if(event.id!=='re12:batch'||started)return;
  started=true;
  run().catch(error=>console.warn('RE12_ERROR '+error.stack));
});
