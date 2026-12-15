import { system, world } from '@minecraft/server';

const wait=n=>new Promise(resolve=>system.runTimeout(resolve,n));
const score=id=>world.scoreboard.getObjective(id)??world.scoreboard.addObjective(id);
async function timing(d,rows){
  const obj=score('btc_branch');
  const inputs=[0,1,499,500,998,999];
  for(const [index,input] of inputs.entries()){
    for(const method of index%2?['tree','flat']:['flat','tree']){
      obj.setScore('input',input); obj.setScore('choice',-1); obj.setScore('visits',0);
      const before=system.currentTick,start=Date.now();
      const result=d.runCommand('function btc/'+(method==='flat'?'flat':'n_0_999'));
      const millis=Date.now()-start,after=system.currentTick;
      const selected=obj.getScore('choice'),visits=obj.getScore('visits');
      rows.push({input,method,millis,before,after,selected,visits,success:result.successCount});
      await wait(1);
    }
  }
  if(!rows.every(r=>r.selected===r.input&&(r.method==='flat'?r.visits===1:[10,11].includes(r.visits))))throw Error('Function dispatch control failed');
}
async function coordinates(d,rows){
  for(const [i,x] of [0,-12346,12345].entries())d.runCommand('tickingarea add circle '+x+' 250 0 1 sq_area'+i+' true');
  await wait(80);
  const origin={x:0,y:250,z:0};
  if(!d.getBlock(origin))throw Error('Origin unloaded');
  const actor=d.spawnEntity('sq:marker',origin);
  const obj=score('sq_coordinate');
  try{
    for(const [i,x] of [0,-12345.678,12345.678,0].entries()){
      const block=d.getBlock({...origin,x:Math.floor(x)});
      if(!block)throw Error('Destination unloaded: '+x);
      actor.teleport({...origin,x});
      await wait(2);
      const actual=actor.location.x,scaled=actual*1000,expected=Math.round(x*1000);
      for(const [method,fn] of [['round',Math.round],['trunc',Math.trunc]]){
        const integer=fn(scaled)||0,key=method+i;
        obj.setScore(key,integer);
        const read=obj.getScore(key);
        rows.push({input:x,actual,method,scaled,integer,read,expected,offset:read-expected});
      }
    }
  }finally{actor.remove();}
  if(rows.some(r=>r.read!==r.integer||r.input===0&&r.actual!==0))throw Error('Origin or score round-trip control failed');
}
function subtract(d,rows){
  const obj=score('sq_subtract');
  for(const left of [8,-8])for(const right of [5,0,-5]){
    obj.setScore('left',left);obj.setScore('right',right);
    const command='scoreboard players operation left sq_subtract -= right sq_subtract';
    const success=d.runCommand(command).successCount;
    rows.push({left,right,success,result:obj.getScore('left'),rightAfter:obj.getScore('right')});
  }
  if(!rows.every(r=>r.success===1&&r.result===r.left-r.right&&r.rightAfter===r.right))throw Error('Vanilla subtraction control failed');
}
let started=false;
system.afterEvents.scriptEventReceive.subscribe(async e=>{
  if(e.sourceType!=='Server'||e.id!=='re12:batch'||started)return;
  started=true;
  const d=world.getDimension('overworld');
  const result={source:e.sourceType,cases:{}};
  for(const [name,run] of Object.entries({timing,coordinates,subtract})){
    const rows=[];
    try{await run(d,rows);result.cases[name]={rows,marker:'DONE'};}
    catch(error){result.cases[name]={rows,marker:'FAIL',error:String(error)};}
  }
  console.warn('RE12_CAPTURE '+JSON.stringify(result));
});
