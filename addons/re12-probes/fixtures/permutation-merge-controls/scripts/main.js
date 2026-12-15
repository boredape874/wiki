import {BlockPermutation, ItemStack, ScriptEventSource, system, world} from '@minecraft/server';

console.warn('PMC_BOOT Permutation and Merge Controls 1.0.1');
let started=false;

function permutations(dimension) {
  const id='pmc:marker';
  const a=BlockPermutation.resolve(id,{'pmc:lit':true,'pmc:stage':0});
  const b=a.withState('pmc:stage',1);
  const block=dimension.getBlock({x:8,y:200,z:8});
  if (!block?.isAir) throw Error('Expected loaded air at the probe cell');
  block.setPermutation(b);
  const placed=dimension.getBlock({x:8,y:200,z:8}).permutation;
  return {
    original:a.getAllStates(), changed:b.getAllStates(),
    world:placed.getAllStates(),
    checks:[
      [id,{},placed.matches(id,{})],
      [id,{'pmc:lit':true},placed.matches(id,{'pmc:lit':true})],
      [id,{'pmc:stage':1},placed.matches(id,{'pmc:stage':1})],
      [id,{'pmc:stage':0},placed.matches(id,{'pmc:stage':0})],
      ['minecraft:stone',{},placed.matches('minecraft:stone',{})]
    ]
  };
}

function merges(dimension,result) {
  const block=dimension.getBlock({x:11,y:200,z:8});
  if (!block?.isAir) throw Error('Expected loaded air at the chest cell');
  block.setType('minecraft:chest');
  const chest=block.getComponent('minecraft:inventory')?.container;
  if (chest?.size!==27) throw Error('Expected a single chest');
  const make=(amount,name,lore)=>{
    const item=new ItemStack('pmc:token',amount);
    if(name)item.nameTag=name;
    if(lore)item.setLore([lore]);
    return item;
  };
  for(const [label,left,right] of [
    ['amount',make(3),make(2)],
    ['same_name',make(3,'Marked'),make(2,'Marked')],
    ['different_name',make(3,'Marked'),make(2,'Other')],
    ['different_lore',make(3,undefined,'One'),make(2,undefined,'Two')],
  ]) {
    const row={label,matches:left.isStackableWith(right),reverse:right.isStackableWith(left)};
    result.push(row);
    chest.clearAll();
    chest.setItem(0,left);
    row.remainder=chest.addItem(right)?.amount??null;
    row.slots=[0,1].map(index=>chest.getItem(index)?.amount??null);
  }
}

function dynamicProperties() {
  return ['pmc:token','pmc:single'].map(id=>{
    const stack=new ItemStack(id,1);
    const row={id,amount:stack.amount,maximum:stack.maxAmount};
    try {stack.setDynamicProperty('pmc:mark','One'); row.value=stack.getDynamicProperty('pmc:mark');}
    catch(error){row.error=String(error);}
    return row;
  });
}

system.afterEvents.scriptEventReceive.subscribe(async event=>{
  if(event.id!=='re12:batch'||event.sourceType!==ScriptEventSource.Server||started)return;
  started=true;
  const dimension=world.getDimension('overworld');
  const result={merges:[]};
  try {
    dimension.runCommand('tickingarea add circle 8 200 8 1 pmc_test true');
    await new Promise(resolve=>system.runTimeout(resolve,60));
    try {result.permutation=permutations(dimension);}
    catch(error){result.permutationError=String(error);}
    try {merges(dimension,result.merges);}
    catch(error){result.mergeError=String(error);}
    try {result.dynamic=dynamicProperties();}
    catch(error){result.dynamicError=String(error);}
  } catch(error){result.setupError=String(error);}
  console.warn('RE12_CAPTURE '+JSON.stringify(result));
});
