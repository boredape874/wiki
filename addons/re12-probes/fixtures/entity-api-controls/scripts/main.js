import {system,world} from '@minecraft/server';

const wait = ticks => new Promise(resolve=>system.runTimeout(resolve,ticks));
const attempt = fn => {
  try { return fn(); }
  catch(error) { return {error:error.name,message:error.message}; }
};
let started=false;
async function run(){
  const d=world.getDimension('overworld');
  d.runCommand('tickingarea add circle 8 200 8 2 re12_api_controls true');
  await wait(60);
  d.runCommand('fill 0 199 0 15 199 15 stone');
  d.runCommand('fill 0 200 0 15 209 15 air');
  const defaults=[];
  for(let i=0;i<8;i++){
    defaults.push(attempt(()=>{
      const entity=d.spawnEntity('re12:property_defaults',{x:1.5+i,y:204,z:2.5});
      return {random:entity.getProperty('re12:random'),fixed:entity.getProperty('re12:fixed')};
    }));
  }
  const gravity=['minecraft:ender_crystal','re12:crystal_gravity_control','re12:crystal_stationary_control'].map((id,i)=>{
    const entity=d.spawnEntity(id,{x:3.5+i*4,y:206,z:6.5});
    return {id,entity,before:entity.location};
  });
  const knockback=['zero','vector'].map((mode,i)=>{
    const entity=d.spawnEntity('minecraft:pig',{x:4.5+i*5,y:200,z:11.5});
    return {mode,entity,before:entity.location};
  });
  for(const row of knockback){
    row.call=attempt(()=>{
      row.entity.applyKnockback({x:row.mode==='vector'?0.4:0,z:0},row.mode==='vector'?0.3:0);
      return 'accepted';
    });
    row.velocity=row.entity.getVelocity();
  }
  await wait(1);
  const nextTick=knockback.map(({mode,before,call,velocity,entity})=>({mode,before,call,velocity,after:entity.location}));
  await wait(19);
  console.warn('RE12_CAPTURE '+JSON.stringify({defaults,gravity:gravity.map(({id,before,entity})=>({id,before,after:entity.location})),knockback:nextTick}));
}
system.afterEvents.scriptEventReceive.subscribe(e=>{
 if(e.id!=='re12:batch'||started)return;
 started=true;
 run().catch(e=>console.warn('RE12_ERROR '+e.stack));
});
