import { system, world } from '@minecraft/server';
console.warn('LCC_STABLE_ENTRY');
const wait=n=>new Promise(resolve=>system.runTimeout(resolve,n));
let used=false;
system.afterEvents.scriptEventReceive.subscribe(async e=>{
  if(e.sourceType!=='Server'||e.id!=='re12:batch'||used)return;
  used=true;
  const d=world.getDimension('overworld');
  const result={source:e.sourceType,players:world.getAllPlayers().length,camera:[],vertical:[]};
  for(const preset of ['minecraft:free','lcc:lower','lcc:upper','lcc:missing']){
    const command='camera @a set '+preset;
    try{result.camera.push({preset,success:d.runCommand(command).successCount});}
    catch(error){result.camera.push({preset,error:String(error)});}
  }
  try{
    d.runCommand('tickingarea add 8 64 8 8 64 8 lcc_height true');
    await wait(60);
    const {min,max}=d.heightRange;
    result.height={min,max,rows:[]};
    for(const y of [64,-17,-16,-15,254,255,256,257]){
      try{
        const b=d.getBlock({x:8,y,z:8});
        result.height.rows.push({y,status:b?'block':'undefined',type:b?.typeId});
      }catch(error){result.height.rows.push({y,status:'exception',error:error.name});}
    }
  }catch(error){result.heightError=String(error);}
  for(const mode of ['still','fall','rise']){
    const row={mode};
    result.vertical.push(row);
    let actor;
    try{
      const loc={x:8.5,y:200,z:8.5};
      if(!d.getBlock({x:8,y:200,z:8})?.isAir)throw Error('Position unavailable');
      actor=d.spawnEntity('lcc:'+mode,loc);
      if(mode==='rise')actor.applyImpulse({x:0,y:.45,z:0});
      await wait(2);
      row.initial=actor.getProperty('lcc:value');
      row.before=actor.getVelocity().y;
      actor.triggerEvent('lcc:read');
      await wait(1);
      row.value=actor.getProperty('lcc:value');
      row.after=actor.getVelocity().y;
    }catch(error){row.error=String(error);}
    finally{actor?.remove();}
  }
  console.warn('RE12_CAPTURE '+JSON.stringify(result));
});
