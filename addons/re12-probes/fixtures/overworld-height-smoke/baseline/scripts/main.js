import { system, world } from '@minecraft/server';

function read(d,x,y,z) {
  try {
    const block=d.getBlock({x,y,z});
    return block?{status:'block',typeId:block.typeId}:{status:'undefined'};
  } catch(error){return {status:'exception',name:error.name,message:String(error)};}
}
let started=false;
system.afterEvents.scriptEventReceive.subscribe(async event=>{
  if(event.sourceType!=='Server'||event.id!=='height:read'||started)return;
  started=true;
  const result={variant:event.message,source:event.sourceType};
  try{
    const d=world.getDimension('overworld');
    d.runCommand('tickingarea add 8 64 8 8 64 8 height_smoke true');
    await new Promise(resolve=>system.runTimeout(resolve,60));
    const {min,max}=d.heightRange;
    result.range={min,max};
    result.blocks=[64,-64,-17,-16,0,255,256,257,319,320].map(y=>({x:8,y,z:8,...read(d,8,y,8)}));
    result.heightMarker=result.blocks[0].status==='block'?'DONE':'FAIL';
  }catch(error){result.heightMarker='FAIL';result.heightError=String(error);}
  try{
    const obj=world.scoreboard.addObjective('height_score');
    result.scores=[];
    for(const [i,x] of [0,-12345.678,12345.678].entries()){
      for(const [label,fn] of [['round',Math.round],['trunc',Math.trunc]]){
        const scaled=x*1000,computed=fn(scaled)||0,key=label+i;
        obj.setScore(key,computed);
        result.scores.push({x,scaled,method:label,computed,read:obj.getScore(key)});
      }
    }
  }catch(error){result.scoreError=String(error);}
  console.warn('HEIGHT_CAPTURE '+JSON.stringify(result));
});
