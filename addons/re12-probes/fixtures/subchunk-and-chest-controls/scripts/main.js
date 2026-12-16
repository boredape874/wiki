import { ItemTypes, ScriptEventSource, system, world } from '@minecraft/server';

console.warn('SCC_BOOT Subchunk and Chest Controls 1.0.1');
let started = false;

system.afterEvents.scriptEventReceive.subscribe(async event => {
  if (event.id!=='re12:batch' || event.sourceType!==ScriptEventSource.Server || started) return;
  started=true;
  const dimension=world.getDimension('overworld');
  const result={markers:[],chests:[]};
  try {
    dimension.runCommand('tickingarea add circle 8 200 8 1 scc_test true');
    await new Promise(resolve=>system.runTimeout(resolve,60));
    for (const [y,type] of [[200,'minecraft:stone'],[216,'minecraft:gold_block']]) {
      const position={x:8,y,z:8};
      const block=dimension.getBlock(position);
      if (!block?.isAir) throw Error('Marker cell is not loaded air');
      block.setType(type);
      result.markers.push({position,section:Math.floor(y/16),type:block.typeId});
    }
    for (const [i,name] of ['stone','farmland','lit_furnace'].entries()) {
      const row={id:name,registeredAsItem:ItemTypes.get('minecraft:'+name)!==undefined};
      result.chests.push(row);
      try { row.give={success:dimension.runCommand('give @a minecraft:'+name).successCount}; }
      catch (error) { row.give={error:String(error)}; }
      const commandChest=dimension.getBlock({x:3+i*4,y:200,z:13});
      if (!commandChest?.isAir) throw Error('Command chest cell is not loaded air');
      commandChest.setType('minecraft:chest');
      try {
        const command='replaceitem block '+(3+i*4)+' 200 13 slot.container 0 minecraft:'+name;
        row.replace={success:dimension.runCommand(command).successCount};
      } catch (error) { row.replace={error:String(error)}; }
      row.commandItem=commandChest.getComponent('minecraft:inventory').container.getItem(0)?.typeId ?? null;
      for (const [j,variant] of ['name','block'].entries()) {
        const position={x:3+i*4,y:200,z:4+j*6};
        try {
          if (!dimension.getBlock(position)?.isAir) throw Error('Chest cell is not loaded air');
          row[variant]={loaded:dimension.runCommand('structure load scc:'+name+'_'+variant+' '+position.x+' 200 '+position.z).successCount};
          const chest=dimension.getBlock(position).getComponent('minecraft:inventory')?.container;
          if (!chest) throw Error('No loaded chest inventory');
          const item=chest.getItem(0);
          row[variant].item=item ? {type:item.typeId,amount:item.amount} : null;
        } catch (error) { row[variant]={error:String(error)}; }
      }
    }
  } catch (error) { result.error=String(error); }
  console.warn('RE12_CAPTURE '+JSON.stringify(result));
});
