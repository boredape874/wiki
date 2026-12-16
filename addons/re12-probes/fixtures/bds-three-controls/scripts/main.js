import { EntityDamageCause, system, world } from '@minecraft/server';

const wait = n => new Promise(resolve => system.runTimeout(resolve,n));
const point = (x,z) => ({x,y:200,z});
const obj = id => world.scoreboard.getObjective(id) ?? world.scoreboard.addObjective(id);
const cases = {
  async damage(d,rows) {
    const self=obj('btc_self'), other=obj('btc_other');
    for (const attributed of [true,false]) {
      const sensor=d.spawnEntity('btc:sensor',point(3.5,3.5));
      const attacker=d.spawnEntity('btc:attacker',point(6.5,3.5));
      for (const e of [sensor,attacker]) {self.setScore(e,0);other.setScore(e,0);}
      await wait(1);
      const options={cause:EntityDamageCause.entityAttack};
      if (attributed) options.damagingEntity=attacker;
      const applied=sensor.applyDamage(1,options);
      await wait(5);
      const scores=e=>({self:self.getScore(e),other:other.getScore(e)});
      rows.push({attributed,applied,sensor:scores(sensor),attacker:scores(attacker)});
      sensor.remove();
      attacker.remove();
    }
    if (!rows.every(r=>r.applied&&r.sensor.self===11&&r.attacker.self===0)) throw Error('self damage control failed');
  },
  branch(d,rows) {
    const limit=world.gameRules.functionCommandLimit;
    if (typeof limit!=='number'||limit<1001) throw Error('functionCommandLimit: '+limit);
    const scores=obj('btc_branch');
    for (const input of [0,1,499,500,998,999]) for (const method of ['flat','tree']) {
      scores.setScore('input',input); scores.setScore('choice',-1); scores.setScore('visits',0);
      d.runCommand('function btc/'+(method==='flat'?'flat':'n_0_999'));
      const visits=scores.getScore('visits'), selected=scores.getScore('choice');
      let lo=0,hi=999,depth=0;
      while(lo<hi) {const mid=Math.floor((lo+hi)/2);if(input<=mid)hi=mid;else lo=mid+1;depth++;}
      const valid=selected===input&&visits===(method==='flat'?1:depth+1);
      rows.push({input,method,selected,visits,depth,limit,valid,sourceLines:valid?(method==='flat'?1001:3*depth+2):null});
    }
    if (!rows.every(r=>r.valid)) throw Error('dispatch control failed');
  },
  async yaw(d,rows) {
    const angles=[0,-178,178,-179,179,-180,180];
    const stands=angles.map((requested,i)=>{
      const location=point(2.5+2*i,9.5);
      const stand=d.spawnEntity('minecraft:armor_stand',location);
      stand.addTag('btc_yaw');
      stand.setRotation({x:0,y:requested});
      return {stand,requested,location};
    });
    await wait(1);
    const errors=[];
    for (const [name,range] of [['normal','rym=-178,ry=178'],['wrap','rym=179,ry=-179'],['split','rym=179,ry=180'],['split','rym=-180,ry=-179']]) {
      try {d.runCommand('tag @e[type=armor_stand,tag=btc_yaw,'+range+'] add btc_'+name);}
      catch(error){errors.push({name,range,error:String(error)});}
    }
    for (const {stand,requested,location} of stands) {
      rows.push({requested,location,actual:stand.getRotation().y,normal:stand.hasTag('btc_normal'),wrap:stand.hasTag('btc_wrap'),split:stand.hasTag('btc_split')});
      stand.remove();
    }
    rows.push({errors});
    if (!rows.slice(0,-1).every(r=>r.normal===(Math.abs(r.actual)<=178)&&r.split===(Math.abs(r.actual)>=179&&Math.abs(r.actual)<=180))) throw Error('yaw interval control failed');
  },
};
let started=false;
system.afterEvents.scriptEventReceive.subscribe(async e=>{
  if(e.sourceType!=='Server'||e.id!=='re12:batch'||started)return;
  started=true;
  const d=world.getDimension('overworld');
  try {
    d.runCommand('tickingarea add circle 8 200 8 2 re12_btc true');
    await wait(60);
    d.runCommand('fill 0 199 0 15 199 15 stone');
    d.runCommand('fill 0 200 0 15 203 15 air');
    const result={source:e.sourceType,origin:point(0,0),cases:{}};
    for(const [name,run] of Object.entries(cases)){
      const rows=[];
      try {await run(d,rows);result.cases[name]={rows,marker:'DONE'};}
      catch(error){result.cases[name]={rows,marker:'FAIL',error:String(error)};}
    }
    console.warn('RE12_CAPTURE '+JSON.stringify(result));
  } catch(error){console.warn('RE12_ERROR '+error.stack);}
});
