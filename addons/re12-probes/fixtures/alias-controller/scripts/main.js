import { system, world } from '@minecraft/server';

const anchor={x:8,y:200,z:8};
let trace;
system.afterEvents.scriptEventReceive.subscribe(async event=>{
  if(event.id==='acalias:marker'){
    if(trace&&event.sourceEntity?.typeId==='acalias:probe')trace.push({id:event.sourceEntity.id,marker:event.message.trim(),tick:system.currentTick});
    return;
  }
  if(!['re12:batch','acalias:run'].includes(event.id)||event.sourceType!=='Server'||trace)return;
  let entity;
  trace=[];
  const result={source:event.sourceType};
  try{
    const d=world.getDimension('overworld');
    if(!d.getBlock(anchor)?.isAir){
      d.runCommand('tickingarea add 8 200 8 8 200 8 acalias true');
      await new Promise(resolve=>system.runTimeout(resolve,60));
    }
    if(!d.getBlock(anchor)?.isAir)throw Error('Probe cell is unavailable');
    entity=d.spawnEntity('acalias:probe',anchor);
    await new Promise(resolve=>system.runTimeout(resolve,15));
    result.rows=trace.filter(row=>row.id===entity.id).map(({marker,tick})=>({marker,tick}));
    const path=result.rows.map(row=>row.marker).join(',');
    result.marker=['entered,seed_read,alias_match','entered,seed_read,alias_difference'].includes(path)?'DONE':'UNRESOLVED';
  }catch(error){result.marker='FAIL';result.error=String(error);}
  finally{
    try{entity?.remove();}
    finally{trace=undefined;console.warn('RE12_CAPTURE '+JSON.stringify(result));}
  }
});
