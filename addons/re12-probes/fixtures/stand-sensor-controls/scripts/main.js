import { EquipmentSlot, system, world } from '@minecraft/server';

const wait=n=>new Promise(resolve=>system.runTimeout(resolve,n));
const at=(x,z)=>({x,y:200,z});
function handsOf(stand){
  const eq=stand.getComponent('minecraft:equippable');
  if(!eq)throw Error('Vanilla stand has no Script equipment component');
  return [eq.getEquipment(EquipmentSlot.Mainhand)?.typeId??null,eq.getEquipment(EquipmentSlot.Offhand)?.typeId??null];
}
async function hands(d,rows){
  for(const [label,main,off] of [['empty',null,null],['main_only','minecraft:stick',null],['off_only',null,'minecraft:shield']]){
    const row={label,requested:[main,off]};
    rows.push(row);
    let stand,sensor;
    try{
      if(d.getEntities({tags:['vh_probe_target']}).length)throw Error('Probe tag already in use');
      stand=d.spawnEntity('minecraft:armor_stand',at(8.5,8.5));
      stand.addTag('vh_probe_target');
      if(main)row.write=stand.runCommand('replaceitem entity @s slot.weapon.mainhand 0 '+main).successCount;
      if(off)row.write=stand.runCommand('replaceitem entity @s slot.weapon.offhand 0 '+off).successCount;
      await wait(2);
      row.before=handsOf(stand);
      if(row.before[0]!==main||row.before[1]!==off)throw Error('Equipment readback mismatch');
      sensor=d.spawnEntity('vh:sensor',at(10.5,8.5));
      await wait(12);
      row.after=handsOf(stand);
      row.seen=sensor.getProperty('vh:seen');
      row.empty=sensor.getProperty('vh:empty');
      row.occupied=sensor.getProperty('vh:occupied');
      row.valid=row.after[0]===main&&row.after[1]===off&&row.seen===true&&row.empty!==row.occupied;
      if(!row.valid)throw Error('Sensor or equipment control did not resolve');
    }catch(error){row.error=String(error);}
    finally{sensor?.remove();stand?.remove();}
  }
  if(!rows.every(r=>r.valid))throw Error('One or more equipment or sensor controls failed');
}
async function bounds(d,rows){
  const e=d.spawnEntity('vh:bounds',at(4.5,4.5));
  try{
    rows.push({label:'default',value:e.getProperty('vh:value')});
    for(const [label,v] of [['floor',30],['ceiling',34],['interior',32]]){
      e.setProperty('vh:value',v);
      await wait(2);
      rows.push({label,value:e.getProperty('vh:value')});
    }
    for(const mode of ['full','inset']){
      const values=[];
      for(let i=0;i<16;i++){
        e.triggerEvent('vh:'+mode);
        await wait(2);
        values.push(e.getProperty('vh:value'));
      }
      rows.push({mode,values});
    }
  }finally{e.remove();}
}
async function melee(d,rows){
  const hurt=[];
  let attacker,target;
  const handler=world.afterEvents.entityHurt.subscribe(e=>{
    if(e.hurtEntity.id===target?.id&&e.damageSource.damagingEntity?.id===attacker?.id)hurt.push({tick:system.currentTick,damage:e.damage});
  });
  try{
    for(const present of [false,true]){
      attacker=d.spawnEntity('vh:attacker',at(4.5,12.5));
      target=present?d.spawnEntity('vh:target',at(5.5,12.5)):undefined;
      const trace=[],start=system.currentTick;
      for(let i=0;i<=40;i++){
        trace.push({tick:system.currentTick,attackEvent:attacker.getProperty('vh:attacked'),health:target?.getComponent('minecraft:health').currentValue});
        if(trace.at(-1).attackEvent&&hurt.length)break;
        if(i<40)await wait(1);
      }
      rows.push({present,start,hurt:hurt.splice(0),trace});
      attacker.remove();
      target?.remove();
    }
  }finally{world.afterEvents.entityHurt.unsubscribe(handler);}
}
let started=false;
system.afterEvents.scriptEventReceive.subscribe(async e=>{
  if(e.id!=='re12:batch'||e.sourceType!=='Server'||started)return;
  started=true;
  const d=world.getDimension('overworld');
  d.runCommand('tickingarea add circle 8 200 8 1 vh_test true');
  await wait(60);
  d.runCommand('fill 0 199 0 15 199 15 stone');
  d.runCommand('fill 0 200 0 15 203 15 air');
  if(!d.getBlock(at(8,8)))throw Error('Test chunk unavailable');
  const result={source:e.sourceType,cases:{}};
  for(const [name,run] of Object.entries(e.message==='bounds'?{bounds}:{hands,bounds,melee})){
    const rows=[];
    try{await run(d,rows);result.cases[name]={rows,marker:'DONE'};}
    catch(error){result.cases[name]={rows,marker:'FAIL',error:String(error)};}
  }
  console.warn('RE12_CAPTURE '+JSON.stringify(result));
});
