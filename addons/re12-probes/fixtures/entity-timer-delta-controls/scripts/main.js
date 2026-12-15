import { system, world } from '@minecraft/server';

const wait=n=>new Promise(resolve=>system.runTimeout(resolve,n));
const point=(x,z)=>({x,y:200,z});
async function attack(d,rows){
  let actor,target;
  const hits=[];
  const callback=world.afterEvents.entityHurt.subscribe(e=>{
    if(e.hurtEntity.id===target?.id&&e.damageSource.damagingEntity?.id===actor?.id)hits.push({tick:system.currentTick,damage:e.damage});
  });
  try{
    for(const mode of ['immediate','missing','gated']){
      actor=d.spawnEntity('etc:'+mode,point(4.5,4.5));
      target=d.spawnEntity('etc:target',point(5.5,4.5));
      const start=system.currentTick;
      let timerTick=null;
      for(let i=0;i<=140;i++){
        if(timerTick===null&&actor.getProperty('etc:timer'))timerTick=system.currentTick-start;
        if(timerTick!==null&&(mode==='missing'||hits.length))break;
        if(i<140)await wait(1);
      }
      rows.push({mode,start,timerTick,hits:hits.splice(0).map(h=>({elapsed:h.tick-start,damage:h.damage})),health:target.getComponent('minecraft:health').currentValue});
      actor.remove();
      target.remove();
    }
  }finally{world.afterEvents.entityHurt.unsubscribe(callback);}
  if(rows.some(r=>r.timerTick===null)||rows[1].hits.length||!rows[0].hits.length||!rows[2].hits.length)throw Error('Attack or timer control did not resolve');
}
async function delta(d,rows){
  for(const moving of [false,true]){
    const e=d.spawnEntity('etc:delta',point(8.5,9.5));
    try{
      if(moving)e.applyImpulse({x:0.25,y:0,z:0});
      for(let i=0;i<4;i++){
        const tick=system.currentTick;
        const before=e.location;
        e.triggerEvent('etc:query');
        await wait(1);
        const after=e.location;
        const observed=['x','y','z'].map(key=>after[key]-before[key]);
        const query=['x','y','z'].map(key=>e.getProperty('etc:'+key));
        rows.push({moving,tick,before,after,observed,query,control:e.getProperty('etc:control')});
      }
    }finally{e.remove();}
  }
  if(!rows.every(r=>r.control===5)||!rows.some(r=>r.moving&&r.observed[0]!==0))throw Error('Expression or movement control failed');
}
let started=false;
system.afterEvents.scriptEventReceive.subscribe(async e=>{
  if(e.sourceType!=='Server'||e.id!=='re12:batch'||started)return;
  started=true;
  const d=world.getDimension('overworld');
  d.runCommand('tickingarea add circle 8 200 8 1 etc_test true');
  await wait(60);
  d.runCommand('fill 0 199 0 15 199 15 stone');
  d.runCommand('fill 0 200 0 15 203 15 air');
  const result={source:e.sourceType,cases:{}};
  for(const [name,fn] of Object.entries({attack,delta})){
    const rows=[];
    try{await fn(d,rows);result.cases[name]={rows,marker:'DONE'};}
    catch(error){result.cases[name]={rows,marker:'FAIL',error:String(error)};}
  }
  console.warn('RE12_CAPTURE '+JSON.stringify(result));
});
