import { system, TimeOfDay, world } from '@minecraft/server';

const anchor={x:8,y:200,z:8};
const wait=n=>new Promise(resolve=>system.runTimeout(resolve,n));
let busy=false;
system.afterEvents.scriptEventReceive.subscribe(async e=>{
  if(e.sourceType!=='Server'||!['re12:batch','sdcheck:clock'].includes(e.id)||busy)return;
  busy=true;
  const d=world.getDimension('overworld');
  const result={source:e.sourceType,rows:[]};
  let clock;
  let original;
  try{
    d.runCommand('tickingarea add 8 200 8 8 200 8 sdcheck true');
    await wait(60);
    if(!d.getBlock(anchor)?.isAir)throw Error('Anchor not loaded or not air');
    original={time:world.getTimeOfDay(),absolute:world.getAbsoluteTime(),cycle:world.gameRules.doDayLightCycle};
    result.original=original;
    if(typeof original.cycle!=='boolean')throw Error('Daylight cycle readback unavailable');
    world.gameRules.doDayLightCycle=false;
    clock=d.spawnEntity('sdcheck:clock',anchor);
    result.initial=clock.getProperty('sdcheck:value');
    if(result.initial!==-1)throw Error('Clock initial control failed');
    const inputs=[
      ['numeric',null,18000],['numeric',null,0],['numeric',null,6000],['numeric',null,12000],
      ...['Midnight','Sunrise','Noon','Sunset'].map(name=>['TimeOfDay',name,TimeOfDay[name]]),
    ];
    for(const [kind,name,value] of inputs){
      const row={kind,name,requested:value};
      result.rows.push(row);
      try{
        world.setTimeOfDay(value);
        await wait(1);
        row.before=world.getTimeOfDay();
        clock.setProperty('sdcheck:value',-1);
        await wait(1);
        row.reset=clock.getProperty('sdcheck:value');
        clock.triggerEvent('sdcheck:read');
        await wait(2);
        row.after=world.getTimeOfDay();
        row.absolute=world.getAbsoluteTime();
        row.value=clock.getProperty('sdcheck:value');
        row.valid=row.before===value&&row.after===value&&row.reset===-1&&typeof row.value==='number'&&row.value!==-1;
      }catch(error){row.error=String(error);row.after=world.getTimeOfDay();row.absolute=world.getAbsoluteTime();}
    }
    result.marker=result.rows.every(r=>r.valid)?'DONE':'FAIL';
  }catch(error){result.marker='FAIL';result.error=String(error);}
  finally{
    try{clock?.remove();}
    finally{
      if(typeof original?.cycle==='boolean'){
        try{world.setAbsoluteTime(original.absolute);}
        finally{world.gameRules.doDayLightCycle=original.cycle;}
        result.restored={time:world.getTimeOfDay(),absolute:world.getAbsoluteTime(),cycle:world.gameRules.doDayLightCycle};
      }
      busy=false;
      console.warn('RE12_CAPTURE '+JSON.stringify(result));
    }
  }
});
