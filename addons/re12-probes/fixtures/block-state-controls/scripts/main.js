import { BlockPermutation, system, world } from '@minecraft/server';

const directions=['north','east','south','west'];
const wait=n=>new Promise(resolve=>system.runTimeout(resolve,n));
const negative={x:14,y:200,z:10};
let busy=false;
let loaded=false;
function check(p,id,expected){
  const actual=p.getAllStates();
  if(p.type.id!==id||Object.entries(expected).some(([k,v])=>actual[k]!==v))throw Error('State readback mismatch');
  return actual;
}
async function run(d,facing,result){
  const id=facing?'bscheck:part_facing':'bscheck:part';
  result.id=id;
  result.resolved=[];
  result.placed=[];
  const cases=[];
  const keys=new Set();
  for(let bank=0;bank<3;bank++)for(let index=0;index<6;index++)for(const direction of facing?directions:[null]){
    const expected={'bscheck:bank':bank,'bscheck:index':index};
    if(direction!==null)expected['bscheck:facing']=direction;
    const perm=BlockPermutation.resolve(id,expected);
    const actual=check(perm,id,expected);
    keys.add(JSON.stringify(Object.keys(expected).map(k=>actual[k])));
    cases.push({expected,perm});
    result.resolved.push(actual);
  }
  result.distinct=keys.size;
  if(keys.size!==(facing?72:18))throw Error('Resolved states not distinct');
  const samples=facing?[...cases.slice(0,4),...cases.slice(-4)]:cases;
  const cells=samples.map((sample,i)=>({...sample,position:{x:8+i%6,y:200,z:6+Math.floor(i/6)}}));
  for(const pos of [...cells.map(c=>c.position),negative])if(!d.getBlock(pos)?.isAir)throw Error('Expected loaded air at '+JSON.stringify(pos));
  const touched=[];
  try{
    for(const {position,perm} of cells){
      const block=d.getBlock(position);
      touched.push({position,original:block.permutation});
      block.setPermutation(perm);
    }
    await wait(2);
    for(const {position,expected} of cells){
      result.placed.push({position,expected,actual:check(d.getBlock(position).permutation,id,expected)});
    }
    const air=d.getBlock(negative);
    result.air={position:negative,id:air.typeId,hasPartState:air.permutation.getState('bscheck:bank')!==undefined};
    if(!air.isAir||result.air.hasPartState)throw Error('Air control failed');
  }finally{
    result.restore=[];
    for(const {position,original} of touched){
      try{
        const block=d.getBlock(position);
        block.setPermutation(original);
        result.restore.push({position,id:block.typeId,air:block.isAir});
      }catch(error){result.restore.push({position,error:String(error)});}
    }
    if(result.restore.some(r=>!r.air))throw Error('Restore readback failed');
  }
}
system.afterEvents.scriptEventReceive.subscribe(async e=>{
  if(e.sourceType!=='Server'||!['re12:batch','bscheck:parts','bscheck:facing'].includes(e.id)||busy)return;
  busy=true;
  const d=world.getDimension('overworld');
  const result={source:e.sourceType,cases:{}};
  try{
    if(!loaded){
      d.runCommand('tickingarea add 8 200 6 14 200 10 bscheck true');
      await wait(60);
      loaded=true;
    }
    for(const key of e.id==='re12:batch'?['parts','facing']:[e.id.split(':')[1]]){
      const details={};
      try{await run(d,key==='facing',details);result.cases[key]={marker:'DONE',...details};}
      catch(error){result.cases[key]={marker:'FAIL',error:String(error),...details};}
    }
  }catch(error){result.setupError=String(error);}
  finally{busy=false;}
  console.warn('RE12_CAPTURE '+JSON.stringify(result));
});
