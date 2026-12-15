import { system, world } from '@minecraft/server';

const wait=n=>new Promise(resolve=>system.runTimeout(resolve,n));
let trace;
let busy=false;
let prepared=false;
async function prepare(d){
  if(prepared)return;
  d.runCommand('tickingarea add circle 16 200 8 1 bpc_test true');
  await wait(60);
  d.runCommand('fill 8 200 8 25 200 8 air');
  prepared=true;
}
async function controller(d,result){
  trace=[];
  let actor;
  try{
    result.spawnTick=system.currentTick;
    actor=d.spawnEntity('bpcheck:clock',{x:8.5,y:200,z:5.5});
    await wait(15);
    result.windowEnd=system.currentTick;
    result.entries=trace.map(({sourceId,...row})=>({...row,actorMatch:sourceId===actor.id}));
    const rows=result.entries.filter(r=>r.actorMatch);
    result.states=rows.map(r=>r.state);
    result.gaps=rows.slice(1).map((r,i)=>r.tick-rows[i].tick);
    const path=result.states.join(',');
    if(path!=='default,first,second,third'&&path!=='first,second,third')throw Error('Unexpected entry sequence');
  }finally{trace=undefined;actor?.remove();}
}
async function targets(d,result){
  const origin={x:8.5,y:200.5,z:8.5};
  const direction={x:1,y:0,z:0};
  result.origin=origin;
  result.direction=direction;
  result.radius=1;
  result.steps=18;
  result.maxDistance=18;
  for(let i=0;i<18;i++)if(!d.getBlock({x:8+i,y:200,z:8})?.isAir)throw Error('Ray lane unavailable at '+i);
  const targets=[];
  try{
    for(const [label,x,z] of [['near',11.5,8.5],['far',22.5,8.5],['offset',16.5,9.25],['outside',16.5,11.5]]){
      const entity=d.spawnEntity('bpcheck:target',{x,y:200,z});
      targets.push({label,entity});
      entity.addTag('bpc_candidate');
    }
    await wait(2);
    const hits=d.getEntitiesFromRay(origin,direction,{maxDistance:18,type:'bpcheck:target',tags:['bpc_candidate']});
    const ids=new Set(hits.map(h=>h.entity.id));
    result.commands=[];
    for(let i=0;i<18;i++){
      const command='execute positioned '+(origin.x+i)+' 200.5 8.5 run tag @e[type=bpcheck:target,tag=bpc_candidate,r=1] add bpc_radius_hit';
      try{
        result.commands.push({i,success:d.runCommand(command).successCount});
      }catch(error){result.commands.push({i,error:String(error)});}
    }
    result.rows=targets.map(({label,entity})=>({label,position:entity.location,ray:ids.has(entity.id),radius:entity.hasTag('bpc_radius_hit')}));
    result.sameSet=result.rows.every(r=>r.ray===r.radius);
    if(result.rows.slice(0,2).some(r=>!r.ray||!r.radius)||result.rows.at(-1).ray||result.rows.at(-1).radius)throw Error('On-axis or outside control failed');
  }finally{for(const {entity} of targets)entity.remove();}
}
const cases={controller,targets};
system.afterEvents.scriptEventReceive.subscribe(async e=>{
  if(e.id==='bpcheck:entry'&&trace){
    trace.push({sourceId:e.sourceEntity?.id,sourceType:e.sourceType,state:e.message,tick:system.currentTick});
    return;
  }
  if(e.sourceType!=='Server'||busy)return;
  const name=e.id.split(':')[1];
  if(e.id!=='re12:batch'&&(!e.id.startsWith('bpcheck:')||!Object.hasOwn(cases,name)))return;
  busy=true;
  const d=world.getDimension('overworld');
  const result={source:e.sourceType,cases:{}};
  try{
    await prepare(d);
    for(const [key,test] of e.id==='re12:batch'?Object.entries(cases):[[name,cases[name]]]){
      const details={};
      try{await test(d,details);result.cases[key]={marker:'DONE',...details};}
      catch(error){result.cases[key]={marker:'FAIL',error:String(error),...details};}
    }
  }catch(error){result.setupError=String(error);}
  finally{busy=false;}
  console.warn('RE12_CAPTURE '+JSON.stringify(result));
});
