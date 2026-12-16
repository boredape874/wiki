import { EquipmentSlot, ItemStack, system, world } from '@minecraft/server';

const signal=system.afterEvents.scriptEventReceive;
const wait=n=>new Promise(resolve=>system.runTimeout(resolve,n));
const calls={direct:0,proxy:0};
const subscribe=(label,target,callback)=>{
  try{const returned=target.subscribe(callback);return {label,outcome:'returned',type:typeof returned,same:returned===callback};}
  catch(error){return {label,outcome:'exception',error:String(error)};}
};
const match=e=>e.id==='re12:batch'&&e.sourceType==='Server';
let started=false;
const direct=subscribe('direct',signal,async e=>{
  if(!match(e))return;
  calls.direct++;
  if(started)return;
  started=true;
  await wait(2);
  const proxyResult={direct,proxy,calls:{...calls},marker:calls.direct===1?'DONE':'FAIL'};
  const d=world.getDimension('overworld'), anchor={x:8,y:200,z:8};
  const rows=[];
  try {
    d.runCommand('tickingarea add circle 8 200 8 1 eh_hands true');
    await wait(60);
    if(!d.getBlock(anchor))throw Error('Hand probe chunk unloaded');
    for(const [label,main,off] of [['empty',null,null],['main_only','minecraft:stick',null],['off_only',null,'minecraft:shield']]){
      let entity;
      const row={label,requested:{main,off}};
      rows.push(row);
      try {
        entity=d.spawnEntity('eh:hand_probe',anchor);
        const eq=entity.getComponent('minecraft:equippable');
        if(!eq)throw Error('Script equipment component missing');
        const read=()=>({main:eq.getEquipment(EquipmentSlot.Mainhand)?.typeId??null,off:eq.getEquipment(EquipmentSlot.Offhand)?.typeId??null});
        if(main)row.writeAccepted=eq.setEquipment(EquipmentSlot.Mainhand,new ItemStack(main));
        if(off)row.writeAccepted=eq.setEquipment(EquipmentSlot.Offhand,new ItemStack(off));
        await wait(2);
        row.before=read();
        if(row.before.main!==main||row.before.off!==off)throw Error('Equipment precondition failed');
        entity.triggerEvent('eh:check');
        await wait(2);
        row.after=read();
        row.ran=entity.getProperty('eh:ran');
        row.result=entity.getProperty('eh:result');
        row.valid=row.after.main===main&&row.after.off===off&&row.ran===true&&[1,2].includes(row.result);
      }catch(error){row.error=String(error);}
      finally{if(entity)entity.remove();}
    }
  } catch(error){rows.push({error:String(error)});}
  console.warn('EH_CAPTURE '+JSON.stringify({source:e.sourceType,proxy:proxyResult,hands:{marker:rows.length===3&&rows.every(r=>r.valid)?'DONE':'FAIL',rows}}));
});
const proxy=subscribe('proxy',new Proxy(signal,{}),e=>{if(match(e))calls.proxy++;});
