import { BlockPermutation, ItemStack, ItemTypes, system, world } from '@minecraft/server';

const anchor={x:8,y:200,z:8};
const wait=n=>new Promise(resolve=>system.runTimeout(resolve,n));
let busy=false;
let loaded=false;
async function material(d,rows){
  for(const id of ['jsoncheck:material_control','jsoncheck:material_oak']){
    const row={id};
    rows.push(row);
    let original;
    try{
      const block=d.getBlock(anchor);
      if(!block?.isAir)throw Error('Expected empty loaded cell');
      const p=BlockPermutation.resolve(id);
      row.resolved=p.type.id;
      original=block.permutation;
      block.setPermutation(p);
      await wait(2);
      row.actual=d.getBlock(anchor)?.typeId??null;
    }catch(error){row.error=String(error);}
    finally{
      if(original){
        const block=d.getBlock(anchor);
        if(!block)throw Error('Cell unloaded before restoration');
        block.setPermutation(original);
        row.restored=block.typeId;
        if(!block.isAir)throw Error('Air restore failed');
      }
    }
  }
  if(!rows.every(r=>r.id===r.resolved&&r.id===r.actual&&r.restored==='minecraft:air'))throw Error('Block registration or readback failed');
}
function placer(_d,rows){
  for(const id of ['jsoncheck:placer_control','jsoncheck:placer_restricted']){
    const row={id};
    rows.push(row);
    try{
      const registered=ItemTypes.get(id);
      row.registered=!!registered;
      if(!registered)continue;
      const stack=new ItemStack(registered,1);
      row.actual=stack.typeId;
      row.amount=stack.amount;
      row.componentIds=stack.getComponents().map(c=>c.typeId).sort();
    }catch(error){row.error=String(error);}
  }
  if(!rows.every(r=>r.registered&&r.actual===r.id&&r.amount===1))throw Error('Item registration or stack readback failed');
}
const cases={material,placer};
system.afterEvents.scriptEventReceive.subscribe(async event=>{
  if(event.sourceType!=='Server'||busy)return;
  const name=event.id.split(':')[1];
  if(event.id!=='re12:batch'&&(!event.id.startsWith('jsoncheck:')||!Object.hasOwn(cases,name)))return;
  busy=true;
  const result={source:event.sourceType,cases:{}};
  const d=world.getDimension('overworld');
  try{
    if(!loaded){
      d.runCommand('tickingarea add 8 200 8 8 200 8 jsoncheck true');
      await wait(60);
      loaded=true;
    }
    for(const [key,run] of event.id==='re12:batch'?Object.entries(cases):[[name,cases[name]]]){
      const rows=[];
      try{await run(d,rows);result.cases[key]={marker:'DONE',rows};}
      catch(error){result.cases[key]={marker:'FAIL',error:String(error),rows};}
    }
  }catch(error){result.setupError=String(error);}
  finally{busy=false;}
  console.warn('RE12_CAPTURE '+JSON.stringify(result));
});
