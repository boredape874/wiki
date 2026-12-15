import { system, world } from '@minecraft/server';
import { marker } from './helper.js';

console.warn('DCC_IMPORT_WITH_EXTENSION '+marker);
const wait=n=>new Promise(resolve=>system.runTimeout(resolve,n));
async function hermite(d,rows){
  const e=d.spawnEntity('dcc:hermite',{x:3.5,y:200,z:3.5});
  try{
    for(const [i,t] of [0,.01,.02,.49,.5,.51,.98,.99,1].entries()){
      e.setProperty('dcc:result',-1);
      await wait(1);
      const reset=e.getProperty('dcc:result');
      e.triggerEvent('dcc:h'+i);
      await wait(2);
      rows.push({t,reset,value:e.getProperty('dcc:result'),expected:Math.round((3*t*t-2*t*t*t)*1000000)});
    }
  }finally{e.remove();}
  if(rows.some(r=>r.reset!==-1||Math.abs(r.value-r.expected)>1))throw Error('Hermite formula or reset control failed');
}
async function collision(d,rows){
  const actors=[];
  try{
    for(const [i,name] of ['legacy_west','legacy_east','legacy_center','modern_west','modern_east','stone','air'].entries()){
      const x=2+3*(i%5),z=8+4*Math.floor(i/5);
      const id=i<5?'dcc:'+name:'minecraft:'+name;
      d.runCommand('setblock '+x+' 200 '+z+' '+id);
      if(d.getBlock({x,y:200,z})?.typeId!==id)throw Error('Block control mismatch for '+name);
      for(const [side,dx] of [['west',.125],['center',.5],['east',.875]]){
        const start={x:x+dx,y:203,z:z+.5};
        const e=d.spawnEntity('minecraft:armor_stand',start);
        actors.push({name,side,start,e});
      }
    }
    await wait(50);
    for(const {name,side,start,e} of actors)rows.push({name,side,start,end:e.location});
  }finally{for(const {e} of actors)e.remove();}
  if(rows.slice(-6,-3).some(r=>r.end.y!==201)||rows.slice(-3).some(r=>r.end.y!==200))throw Error('Stone or air control failed');
}
let started=false;
system.afterEvents.scriptEventReceive.subscribe(async event=>{
  if(event.id!=='re12:batch'||event.sourceType!=='Server'||started)return;
  started=true;
  const d=world.getDimension('overworld');
  d.runCommand('tickingarea add circle 8 200 8 2 dcc_test true');
  await wait(60);
  d.runCommand('fill 0 199 0 15 199 15 stone');
  d.runCommand('fill 0 200 0 15 205 15 air');
  const result={source:event.sourceType,importMarker:marker,cases:{}};
  for(const [name,run] of Object.entries({hermite,collision})){
    const rows=[];
    try{await run(d,rows);result.cases[name]={marker:'DONE',rows};}
    catch(error){result.cases[name]={marker:'FAIL',error:String(error),rows};}
  }
  console.warn('RE12_CAPTURE '+JSON.stringify(result));
});
