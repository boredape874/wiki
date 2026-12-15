import { ScriptEventSource, system, world } from '@minecraft/server';

console.warn('ETC_BOOT Equipment and Timer Controls 1.0.1');
let started=false;
const timerTicks=new Map();
const wait = ticks => new Promise(resolve=>system.runTimeout(resolve,ticks));

async function hands(dimension, rows) {
  const directions = [
    ['empty',null,null],['main_only','minecraft:stick',null],
    ['off_only',null,'minecraft:shield'],['both','minecraft:stick','minecraft:shield'],
  ];
  for (const [label,main,off] of directions) {
    let mob;
    let sensor;
    const row={label,requested:[main,off]};
    rows.push(row);
    try {
      mob=dimension.spawnEntity('minecraft:zombie',{x:8.5,y:200,z:8.5});
      mob.addTag('etc_probe_target');
      function has(slot,item) {
        const selector='@s[hasitem={item='+item+',location=slot.weapon.'+slot+'}]';
        return mob.runCommand('execute if entity '+selector+' run testfor @s').successCount>0;
      }
      const read=()=>[has('mainhand','minecraft:stick')?'minecraft:stick':null,has('offhand','minecraft:shield')?'minecraft:shield':null];
      mob.runCommand('replaceitem entity @s slot.weapon.mainhand 0 minecraft:stick');
      mob.runCommand('replaceitem entity @s slot.weapon.offhand 0 minecraft:shield');
      await wait(2);
      row.seed=read();
      if (!row.seed[0]||!row.seed[1]) throw Error('Two occupied command controls did not read back');
      for (const [slot,item] of [['mainhand',main],['offhand',off]]) {
        row[slot+'Command']=mob.runCommand('replaceitem entity @s slot.weapon.'+slot+' 0 '+(item??'minecraft:air')).successCount;
      }
      await wait(2);
      row.equipped=read();
      if (row.equipped[0]!==main||row.equipped[1]!==off) throw Error('Requested gear was not read back');
      sensor=dimension.spawnEntity('etc:sensor',{x:10.5,y:200,z:8.5});
      await wait(12);
      row.after=read();
      row.seen=sensor.getProperty('etc:seen');
      row.empty=sensor.getProperty('etc:empty');
      row.occupied=sensor.getProperty('etc:occupied');
      if (row.after[0]!==main||row.after[1]!==off||!row.seen||row.empty===row.occupied) throw Error('Gear or sensor control failed');
    } catch (error) { row.error=String(error); }
    finally { if (sensor?.isValid) sensor.remove(); if (mob?.isValid) mob.remove(); }
  }
}

async function timers(dimension, rows) {
  for (const label of ['once','reapply','remove','remove_then_add']) {
    const timer=dimension.spawnEntity('etc:timer',{x:8.5,y:204,z:8.5});
    const start=system.currentTick;
    const ticks=[];
    timerTicks.set(timer.id,ticks);
    const row={label,start,elapsed: ticks};
    rows.push(row);
    try {
      timer.triggerEvent('etc:arm');
      await wait(10);
      row.action=system.currentTick-start;
      if (label==='reapply') timer.triggerEvent('etc:arm');
      if (label.startsWith('remove')) timer.triggerEvent('etc:disarm');
      if (label==='remove_then_add') {
        await wait(4);
        row.addAgain=system.currentTick-start;
        timer.triggerEvent('etc:arm');
      }
      await wait(40);
      row.observedThrough=system.currentTick-start;
    } catch (error) { row.error=String(error); }
    finally { timerTicks.delete(timer.id); if (timer.isValid) timer.remove(); }
    row.offsets=ticks.map(tick=>tick-start);
  }
}

system.afterEvents.scriptEventReceive.subscribe(async event => {
  if (event.id==='etc:elapsed' && event.sourceEntity) {
    timerTicks.get(event.sourceEntity.id)?.push(system.currentTick);
    return;
  }
  if (event.id!=='re12:batch' || event.sourceType!==ScriptEventSource.Server || started) return;
  started=true;
  const dimension=world.getDimension('overworld');
  const result={hands:[],timers:[]};
  try {
    dimension.runCommand('tickingarea add circle 8 200 8 1 etc_test true');
    dimension.runCommand('time set midnight');
    await wait(60);
    dimension.runCommand('fill 6 199 6 12 199 12 stone');
    try { await hands(dimension,result.hands); } catch (error) { result.handsError=String(error); }
    try { await timers(dimension,result.timers); } catch (error) { result.timerError=String(error); }
  } catch (error) { result.setupError=String(error); }
  console.warn('RE12_CAPTURE '+JSON.stringify(result));
});
