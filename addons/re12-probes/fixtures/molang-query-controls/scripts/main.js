import { system, world } from '@minecraft/server';

const wait=n=>new Promise(resolve=>system.runTimeout(resolve,n));
const loc={x:8,y:200,z:8};
const fire=async(e,name)=>{e.triggerEvent('mqcheck:'+name);await wait(2);};
async function lookup(e,row){
  const get=()=>e.getProperty('mqcheck:result');
  row.initial=get();
  await fire(e,'known');
  row.known=get();
  await fire(e,'reset');
  row.reset=get();
  row.resetRan=e.getProperty('mqcheck:ran');
  if(row.initial!==-1||row.known!==7||row.reset!==-1||row.resetRan!==false)throw Error('Known or reset control failed');
  console.warn('MQ_LOOKUP_MISSING_BEGIN');
  await fire(e,'missing');
  row.ran=e.getProperty('mqcheck:ran');
  row.result=get()??null;
  if(row.ran!==true)throw Error('Missing lookup event not applied');
}
async function expression(e,row,name){
  await fire(e,name);
  [row.a,row.b,row.c,row.d]=['a','b','c','d'].map(k=>e.getProperty('mqcheck:'+k));
  if(name==='cos'&&(row.a!==1000||row.c!==-1000||!Number.isFinite(row.b)||row.b===-1001))throw Error('Cosine control failed');
  if(name==='not'&&(![0,1].includes(row.a)||![0,1].includes(row.d)||row.b!==0||row.c!==1))throw Error('Precedence control failed');
}
const cases={lookup,cos:expression,not:expression};
let busy=false;
let prepared=false;
system.afterEvents.scriptEventReceive.subscribe(async e=>{
  if(e.sourceType!=='Server'||busy)return;
  const name=e.id.split(':')[1];
  if(e.id!=='re12:batch'&&(!e.id.startsWith('mqcheck:')||!Object.hasOwn(cases,name)))return;
  busy=true;
  const result={source:e.sourceType,cases:{}};
  const d=world.getDimension('overworld');
  try{
    if(!prepared){
      d.runCommand('tickingarea add 8 200 8 8 200 8 mqcheck true');
      await wait(60);
      prepared=true;
    }
    for(const [key,run] of e.id==='re12:batch'?Object.entries(cases):[[name,cases[name]]]){
      let actor;
      const row={};
      try{
        if(!d.getBlock(loc)?.isAir)throw Error('Probe position unavailable');
        actor=d.spawnEntity('mqcheck:'+(key==='lookup'?'lookup_probe':'expression_probe'),loc);
        await wait(2);
        await run(actor,row,key);
        result.cases[key]={marker:'DONE',row};
      }catch(error){result.cases[key]={marker:'FAIL',row,error:String(error)};}
      finally{actor?.remove();}
    }
  }catch(error){result.setupError=String(error);}
  finally{busy=false;}
  console.warn('RE12_CAPTURE '+JSON.stringify(result));
});
