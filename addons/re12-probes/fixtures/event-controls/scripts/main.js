import {system,world,EntityDamageCause} from '@minecraft/server';

let started=false;
const wait=n=>new Promise(resolve=>system.runTimeout(resolve,n));
async function run(){
  const d=world.getDimension('overworld');
  d.runCommand('tickingarea add circle 8 200 8 2 re12_event_controls true');
  await wait(60);
  const objective=world.scoreboard.addObjective('re12evt');
  const spawn=(id,x)=>d.spawnEntity('re12:'+id,{x,y:203,z:4.5});
  const read=entity=>objective.getScore(entity);
  const sensor=spawn('repeat_sensor',2.5);
  objective.setScore(sensor,0);
  const gates=[read(sensor)];
  await wait(10);
  gates.push(read(sensor));
  sensor.addTag('re12_enable');
  await wait(10);
  gates.push(read(sensor));
  sensor.removeTag('re12_enable');
  await wait(10);
  gates.push(read(sensor));
  const damage=[];
  for(const [i,id] of ['damage_forward','damage_reverse'].entries()){
    const entity=spawn(id,5.5+i*3);
    objective.setScore(entity,0);
    const health=()=>entity.getComponent('minecraft:health').currentValue;
    const before={score:read(entity),health:health()};
    const accepted=entity.applyDamage(1,{cause:EntityDamageCause.magic});
    await wait(5);
    damage.push({id,before,accepted,after:{score:read(entity),health:health()}});
  }
  const entity=spawn('group_commands',12.5);
  objective.setScore(entity,0);
  const sample=()=>({score:read(entity),rideable:entity.hasComponent('minecraft:rideable'),inventory:entity.getComponent('minecraft:inventory')?.container?.size??null});
  entity.triggerEvent('re12:initial');
  await wait(5);
  const before=sample();
  entity.triggerEvent('re12:swap');
  await wait(5);
  console.warn('RE12_CAPTURE '+JSON.stringify({gates,damage,groups:{before,after:sample()}}));
}
system.afterEvents.scriptEventReceive.subscribe(e=>{
  if(e.id!=='re12:batch'||started)return;
  started=true;
  run().catch(e=>console.warn('RE12_ERROR '+e.stack));
});
