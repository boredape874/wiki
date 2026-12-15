import {world,system} from '@minecraft/server';
const wait=n=>new Promise(resolve=>system.runTimeout(resolve,n));
async function run(){
 const d=world.getDimension('overworld'), cmd=s=>d.runCommand(s);
 cmd('tickingarea add circle 16 200 16 2 re12_batch true');
 await wait(60);
 cmd('setblock 2 100 2 stone');
 const start={x:2.5,y:300.5,z:2.5};
 const ray=()=>d.getBlockFromRay(start,{x:0,y:-1,z:0},{maxDistance:201})?.block.location.y;
 const scan=()=>{for(let y=300;y>=100;y--)if(!d.getBlock({x:2,y,z:2})?.isAir)return y;};
 cmd('fill 2 101 2 2 300 2 air');
 if(ray()!==100||scan()!==100)throw Error('ray/scan control failed');
 const rows={ray:[],loot:[],boat:[]};
 for(let i=0;i<8;i++){
   const row={};
   for(const [name,lookup] of (i%2?[['scan',scan],['ray',ray]]:[['ray',ray],['scan',scan]])){
     const t=Date.now();let matches=0;
     for(let j=0;j<128;j++)if(lookup()===100)matches++;
     row[name]={ms:Date.now()-t,matches};
   }
   rows.ray.push(row);await wait(1);
 }
 cmd('gamerule doTileDrops true');
 cmd('fill 8 198 8 17 198 10 stone');
 for(const [x,mode,block] of [[8,'destroy','re12:loot_probe'],[12,'replace','re12:loot_probe'],[16,'destroy','minecraft:stone']]){
   cmd('fill '+x+' 199 9 '+(x+1)+' 199 9 '+block);
   const count=()=>d.getEntities({type:'minecraft:item',location:{x:x+1,y:199,z:9.5},maxDistance:1.8}).map(e=>e.getComponent('minecraft:item').itemStack).map(s=>[s.typeId,s.amount]);
   const before=count();
   const changed=cmd('fill '+x+' 199 9 '+(x+1)+' 199 9 air '+mode).successCount;
   await wait(3);
   rows.loot.push({block,mode,before,changed,after:count()});
 }
 for(const x of [20,28]){
   cmd('fill '+(x-2)+' 194 14 '+(x+2)+' 201 18 glass hollow');
   cmd('fill '+(x-1)+' 195 15 '+(x+1)+' 199 17 water');
   cmd('fill '+(x-1)+' 201 15 '+(x+1)+' 201 17 air');
 }
 const control=d.spawnEntity('minecraft:boat',{x:20.5,y:200,z:16.5});
 const treatment=d.spawnEntity('minecraft:boat',{x:28.5,y:200,z:16.5});
 await wait(20);
 for(let tick=0;tick<=60;tick++){
   if(tick%10===0)rows.boat.push({tick,controlY:control.location.y,treatmentY:treatment.location.y});
   if(tick<60){treatment.applyImpulse({x:0,y:-0.03,z:0});await wait(1);}
 }
 console.warn('RE12_CAPTURE '+JSON.stringify(rows));
}
system.afterEvents.scriptEventReceive.subscribe(e=>{if(e.id==='re12:batch')run().catch(e=>console.warn('RE12_ERROR '+e.stack));});
