import { BlockPermutation, ScriptEventSource, StructureRotation, StructureSaveMode, system, world } from '@minecraft/server';

console.warn('REC_BOOT Rotation and Endpoint Controls 1.0.0');
let started = false;

function endpoints(dimension, rows) {
  for (const name of ['constant','lower','upper','full','inset']) {
    const row = {name,values:[]};
    rows.push(row);
    const count = ['full','inset'].includes(name) ? 16 : 2;
    try {
      for (let index=0;index<count;index++) {
        const entity = dimension.spawnEntity('rec:'+name,{x:8.5,y:205,z:8.5});
        try { row.values.push(entity.getProperty('rec:value') ?? null); }
        finally { entity.remove(); }
      }
    } catch (error) { row.error=String(error); }
  }
}

function rotation(dimension, result) {
  const position = (x,z) => ({x,y:200,z});
  const source = position(3,3);
  for (const location of [source,position(4,3)]) {
    if (!dimension.getBlock(location)?.isAir) throw Error('Source cell is not loaded air');
  }
  dimension.getBlock(source).setPermutation(BlockPermutation.resolve(
    'minecraft:oak_stairs',{weirdo_direction:0,upside_down_bit:false}));
  dimension.getBlock(position(4,3)).setType('minecraft:gold_block');
  const manager=world.structureManager;
  const structure=manager.createFromWorld('rec:stair_gold',dimension,source,position(4,3),{
    saveMode:StructureSaveMode.Memory,includeEntities:false,includeBlocks:true,
  });
  for (const [label,rotation,z] of [
    ['none',StructureRotation.None,6],
    ['90',StructureRotation.Rotate90,10],
    ['180',StructureRotation.Rotate180,14],
    ['270',StructureRotation.Rotate270,18],
  ]) {
    const row={label,rotation,origin:position(6,z),blocks:[]};
    result.push(row);
    try {
      if (!rotation && label!=='none') throw Error('Rotation enum absent');
      for (let x=5;x<=8;x++) for (let pz=z-1;pz<=z+2;pz++) {
        if (!dimension.getBlock(position(x,pz))?.isAir) throw Error('Destination cell unavailable');
      }
      manager.place(structure,dimension,row.origin,{rotation,includeEntities:false,includeBlocks:true});
      for (let x=5;x<=8;x++) for (let pz=z-1;pz<=z+2;pz++) {
        const block=dimension.getBlock(position(x,pz));
        if (block && !block.isAir) row.blocks.push({type:block.typeId,position:block.location,states:block.permutation.getAllStates()});
      }
    } catch (error) { row.error=String(error); }
  }
}

system.afterEvents.scriptEventReceive.subscribe(async event => {
  if (event.id!=='re12:batch' || event.sourceType!==ScriptEventSource.Server || started) return;
  started=true;
  const dimension=world.getDimension('overworld');
  const result={rotation:[],endpoints:[]};
  try {
    dimension.runCommand('tickingarea add circle 8 200 8 1 rec_test true');
    await new Promise(resolve=>system.runTimeout(resolve,60));
    try { endpoints(dimension,result.endpoints); } catch (error) { result.endpointError=String(error); }
    try { rotation(dimension,result.rotation); } catch (error) { result.rotationError=String(error); }
  } catch (error) { result.setupError=String(error); }
  console.warn('RE12_CAPTURE '+JSON.stringify(result));
});
