import { system, world } from '@minecraft/server';

const anchor={x:0,y:250,z:0};
const wait=n=>new Promise(resolve=>system.runTimeout(resolve,n));
async function coords(d,rows) {
  for(const [i,x] of [0,-12346,12345].entries()) d.runCommand('tickingarea add circle '+x+' 250 0 1 rtc_area'+i+' true');
  await wait(80);
  if(!d.getBlock(anchor)) throw Error('Anchor unloaded');
  const e=d.spawnEntity('rtc:marker',anchor);
  try {
    for(const [label,x] of [['origin',0],['negative',-12345.678],['positive',12345.678],['return',0]]) {
      const input={...anchor,x};
      const block=d.getBlock({...input,x:Math.floor(x)});
      if(!block) throw Error('Destination unloaded: '+label);
      const start=system.currentTick;
      e.teleport(input);
      const immediate=e.location;
      await wait(2);
      const later=e.location;
      rows.push({label,input,loaded:block.typeId,immediate,later,float32:Math.fround(x),errorX:later.x-x,ticks:system.currentTick-start});
    }
  } finally {e.remove();}
  if(!rows.filter(r=>r.input.x===0).every(r=>r.later.x===0&&r.later.y===250&&r.later.z===0)) throw Error('Origin or return control failed');
}
async function props(d,rows) {
  let ok=true;
  for(const [name,count] of [['props_one',1],['props_32',32]]) {
    let e;
    try {
      if(!d.getBlock(anchor)) throw Error('Anchor unloaded');
      e=d.spawnEntity('rtc:'+name,anchor);
      const defaults=Array.from({length:count},(_,i)=>e.getProperty('rtc:p'+i)??null);
      const missing=e.getProperty('rtc:undeclared')===undefined;
      rows.push({name,count,defaults,missing});
      ok&&=missing&&defaults.every((v,i)=>v===i);
      for(const i of count===1?[0]:[0,31]) for(const requested of [0,262142,262143,1]) {
        const key='rtc:p'+i,before=e.getProperty(key);
        e.setProperty(key,requested);
        const immediate=e.getProperty(key);
        await wait(2);
        const later=e.getProperty(key);
        rows.push({name,key,clientSync:i===31,requested,before,immediate,later});
        if(requested===1)ok&&=later===1;
      }
    } catch(error){ok=false;rows.push({name,error:String(error)});}
    finally{if(e)e.remove();}
  }
  if(!ok)throw Error('Property control failed');
}
let started=false;
system.afterEvents.scriptEventReceive.subscribe(async e=>{
  if(e.id!=='re12:batch'||e.sourceType!=='Server'||started)return;
  started=true;
  const d=world.getDimension('overworld');
  const result={source:e.sourceType};
  for(const [name,fn] of Object.entries({coords,props})){
    const rows=[];
    try{await fn(d,rows);result[name]={marker:'DONE',rows};}
    catch(error){result[name]={marker:'FAIL',rows,error:String(error)};}
  }
  console.warn('RTC_CAPTURE '+JSON.stringify(result));
});
