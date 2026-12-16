import {world,system,StructureSaveMode} from '@minecraft/server';
const wait=n=>new Promise(resolve=>system.runTimeout(resolve,n));
async function run(){
 const dim=world.getDimension('overworld');
 dim.runCommand('tickingarea add circle 12 200 12 2 re12_capture true');
 await wait(60);
 const a=dim.spawnEntity('minecraft:armor_stand',{x:4.5,y:201,z:4.5});a.addTag('capture_inside');
 const b=dim.spawnEntity('minecraft:armor_stand',{x:9.5,y:201,z:4.5});b.addTag('capture_outside');
 const count=x=>['capture_inside','capture_outside'].map(tag=>dim.getEntities({location:{x,y:201,z:4.5},maxDistance:8,tags:[tag]}).length);
 const rows=[];
 for(const [includeEntities,x] of [[true,20],[false,36]]){
  const before=count(x);
  const s=world.structureManager.createFromWorld('re12:capture_'+x,dim,{x:3,y:200,z:3},{x:6,y:203,z:6},{includeEntities,includeBlocks:false,saveMode:StructureSaveMode.Memory});
  world.structureManager.place(s,dim,{x:x-1,y:200,z:3},{includeEntities:true,includeBlocks:false});
  await wait(5);
  rows.push({includeEntities,before,after:count(x)});
 }
 console.warn('RE12_CAPTURE '+JSON.stringify(rows));
}
system.afterEvents.scriptEventReceive.subscribe(e=>{if(e.id==='re12:capture')run().catch(e=>console.warn('RE12_ERROR '+e.stack));});
