import { system, world } from '@minecraft/server';

const wait=n=>new Promise(resolve=>system.runTimeout(resolve,n));
let trace;
let used=false;
system.afterEvents.scriptEventReceive.subscribe(async e=>{
  if(trace&&e.id==='lccvertical:entry'){
    trace.push({id:e.sourceEntity?.id,state:e.message,tick:system.currentTick});
    return;
  }
  if(e.sourceType!=='Server'||e.id!=='re12:batch'||used)return;
  used=true;
  const d=world.getDimension('overworld');
  const rows=[];
  try{
    d.runCommand('tickingarea add 8 200 8 11 204 8 lcc_vertical true');
    await wait(60);
    for(const [i,mode] of ['still','fall','rise'].entries()){
      const loc={x:8.5+i,y:200,z:8.5};
      if(!d.getBlock({x:8+i,y:200,z:8})?.isAir)throw Error('Unavailable test cell');
      trace=[];
      const actor=d.spawnEntity('lccvertical:'+mode,loc);
      try{
        if(mode==='rise')actor.applyImpulse({x:0,y:.35,z:0});
        const velocity=[];
        for(let tick=0;tick<10;tick++){
          velocity.push({tick:system.currentTick,y:actor.getVelocity().y});
          await wait(1);
        }
        rows.push({mode,velocity,entries:trace.filter(x=>x.id===actor.id).map(({state,tick})=>({state,tick}))});
      }finally{trace=undefined;actor.remove();}
    }
  }catch(error){rows.push({error:String(error)});}
  console.warn('RE12_CAPTURE '+JSON.stringify({source:e.sourceType,rows}));
});
