import {system,world} from '@minecraft/server';

const wait=n=>new Promise(resolve=>system.runTimeout(resolve,n));
const anchor={x:8.5,y:200,z:8.5};
let signals=[];
let used=false;
async function protectedClock(fn,result){
  const original={absolute:world.getAbsoluteTime(),time:world.getTimeOfDay(),cycle:world.gameRules.doDayLightCycle};
  result.original=original;
  if(typeof original.cycle!=='boolean')throw Error('Daylight cycle property unavailable');
  try{
    world.gameRules.doDayLightCycle=false;
    await fn();
  }finally{
    try{world.setAbsoluteTime(original.absolute);}
    finally{world.gameRules.doDayLightCycle=original.cycle;}
    result.restored={absolute:world.getAbsoluteTime(),time:world.getTimeOfDay(),cycle:world.gameRules.doDayLightCycle};
  }
}
const snapshot=e=>signals.filter(x=>x.id===e.id).map(({kind,value,tick})=>({kind,value,tick}));
async function time(d,result){
  result.rows=[];
  await protectedClock(async()=>{
    for(const input of [17976,18000,18024,0,6000,12000,23000]){
      world.setTimeOfDay(input);
      await wait(1);
      const a=d.spawnEntity('tc:quarter',anchor);
      try{
        const before=world.getTimeOfDay(),start=system.currentTick;
        await wait(8);
        result.rows.push({input,before,after:world.getTimeOfDay(),start,signals:snapshot(a)});
      }finally{a.remove();}
    }
  },result);
  if(result.rows.some(r=>r.before!==r.input||r.after!==r.input||!r.signals.some(s=>s.value==='entered')))throw Error('Fixed time or entry control failed');
}
async function timeline(d,result){
  result.rows=[];
  await protectedClock(async()=>{
    world.setTimeOfDay(18000);
    await wait(1);
    const elapsed=d.spawnEntity('tc:elapsed',anchor);
    const day=d.spawnEntity('tc:day',{...anchor,x:10.5});
    try{
      for(const [wanted,window] of [[18000,12],[0,5],[6000,5]]){
        world.setTimeOfDay(wanted);
        const start=system.currentTick,before=world.getTimeOfDay();
        await wait(window);
        const after=world.getTimeOfDay();
        const since=actor=>snapshot(actor).filter(s=>s.tick>start);
        result.rows.push({wanted,start,window,before,after,elapsed:since(elapsed),day:since(day)});
      }
    }finally{elapsed.remove();day.remove();}
  },result);
  if(result.rows.some(r=>r.before!==r.wanted||r.after!==r.wanted)||!result.rows[0].elapsed.some(s=>s.value==='late'))throw Error('Fixed time or elapsed animation control failed');
}
async function cosine(d,result){
  const actor=d.spawnEntity('tc:cosine',anchor);
  result.rows=[];
  try{
    result.initial=actor.getProperty('tc:value');
    if(result.initial!==-1)throw Error('Cosine sentinel missing');
    for(let i=0;i<=20;i++){
      const issued=system.currentTick;
      actor.triggerEvent('tc:sample'+i);
      await wait(1);
      result.rows.push({i,issued,readTick:system.currentTick,value:actor.getProperty('tc:value'),linear:500*i});
    }
  }finally{actor.remove();}
  const rows=result.rows;
  if(rows[0].value!==0||rows[10].value!==5000||rows[20].value!==10000||!rows.every((r,i)=>r.readTick-r.issued===1&&(i===0||r.issued-rows[i-1].issued===1&&r.value>rows[i-1].value)))throw Error('Cosine endpoints, monotonicity, or cadence failed');
}
system.afterEvents.scriptEventReceive.subscribe(async e=>{
  if(e.sourceType==='Entity'&&(e.id==='tc:quarter'||e.id==='tc:timeline')){
    signals.push({id:e.sourceEntity?.id,kind:e.id,value:e.message,tick:system.currentTick});
    return;
  }
  if(e.sourceType!=='Server'||e.id!=='re12:batch'||used)return;
  used=true;
  const d=world.getDimension('overworld');
  d.runCommand('tickingarea add circle 8 200 8 1 tc_test true');
  await wait(60);
  const result={source:e.sourceType,cases:{}};
  for(const [name,run] of Object.entries({time,timeline,cosine})){
    const details={};
    try{await run(d,details);result.cases[name]={marker:'DONE',...details};}
    catch(error){result.cases[name]={marker:'FAIL',error:String(error),...details};}
  }
  console.warn('RE12_CAPTURE '+JSON.stringify(result));
});
