// Exercise the generated BP entry points. This is a lifecycle/dispatch test,
// not a substitute for the game, its UI or its API schema validation.
import {unzipSync,strFromU8} from 'fflate';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const suite=unzipSync(readFileSync(new URL('../../build-preview/runtime/runtime-kit.zip',import.meta.url)));
const original=console.warn;
const commands=new Map();
for(const row of strFromU8(suite['runs.csv']).trim().split('\n').slice(1)){
  const [,kit,cmd]=row.split(',');
  commands.set(cmd,kit);
}
let sessions=0;
function hooks(){
  const fns=[];
  return {subscribe:fn=>fns.push(fn),emit:e=>fns.forEach(fn=>fn(e))};
}
class Form{
  title(){return this} body(){return this} toggle(){return this} slider(){return this}
  label(){return this} closeButton(){return this} button(){return this}
  async show(){return {selection:0,canceled:false,formValues:[0,true]}}
}
class ObservableString{setData(){}}
async function replay(name,runs){
  const pack=unzipSync(suite[name+'.mcaddon']);
  const data=js=>'data:text/javascript;base64,'+Buffer.from(js).toString('base64');
  const events=new Proxy({},{get:(o,k)=>o[k]??=hooks()});
  const interval=[],timers=new Map();
  const system={currentTick:0,afterEvents:events,runInterval:f=>interval.push(f),
    runTimeout(f,n){const t=this.currentTick+n;timers.set(t,[...timers.get(t)||[],f])},
    waitTicks:()=>Promise.resolve(),run(f){this.runTimeout(f,1)}};
  const world={afterEvents:events,getAllPlayers:()=>[]};
  const api={system,world,InputPermissionCategory:{Movement:'Movement'},ActionFormData:Form,ModalFormData:Form,ObservableString,CustomForm:Form};
  globalThis.rtMock=api;
  const mod=data('export const {'+Object.keys(api).join(',')+'}=globalThis.rtMock; // '+name);
  function link(file){
    const src=strFromU8(pack['bp/scripts/'+file]);
    return data(src.replace(/from ['"]([^'"]+)['"]/g,(_,ref)=>"from '"+(ref.startsWith('@minecraft/')?mod:link(ref.slice(2)))+"'"));
  }
  const logs=[];
  console.warn=msg=>{if(msg.startsWith('RT {'))logs.push(JSON.parse(msg.slice(3)))};
  try{
    await import(link('main.js'));
    const zero={x:0,y:8,z:0},cells=new Map(),units=new Set(),properties=new Map();
    let allowed=true;
    const p={id:'test',isValid:true,typeId:'minecraft:player',location:zero,getRotation:()=>zero,getViewDirection:()=>({...zero,z:1}),
      onScreenDisplay:{setTitle:value=>assert.equal(typeof value,'string')},
      inputInfo:{getMovementVector:()=>zero},sendMessage:()=>{},getComponent:()=>({container:{size:0}}),
      setDynamicProperty:(k,v)=>properties.set(k,v),getDynamicProperty:k=>properties.get(k),
      inputPermissions:{isPermissionCategoryEnabled:()=>allowed,setPermissionCategory:(_,v)=>{allowed=v}},
      dimension:{id:'overworld',getTopmostBlock:()=>({typeId:'minecraft:stone',y:1}),
        getBlock(q){const key=JSON.stringify(q);return {typeId:cells.get(key)||'minecraft:air',setType:t=>cells.set(key,t)}},
        spawnEntity(type){
          const entity={isValid:true,getTags:()=>[],setProperty(k,v){assert(Number.isInteger(v))},remove(){units.delete(this)}};
          units.add(entity);return entity;
        }}};
    for(const command of runs){
      const [, ,id,m]=command.split(' '),key=id+m;
      logs.length=0;
      const extra=['105','106'].includes(id)?' 31 32':'';
      events.scriptEventReceive.emit({id:'rt:go',sourceEntity:p,message:id+' '+m+extra});
      for(let i=0;i<1900;i++){
        const t=++system.currentTick;
        for(const fn of timers.get(t)||[])fn();
        timers.delete(t);
        for(const fn of interval)fn();
        if(i===20&&id==='147')events.playerHotbarSelectedSlotChange.emit({player:p,previousSlotSelected:3,newSlotSelected:7});
        await Promise.resolve();
        if(logs.at(-1)?.event==='end')break;
      }
      assert.equal(logs[0]?.key,key,name+' '+key);
      assert.equal(logs.at(-1).event,'end',key);
      assert.deepEqual(logs.filter(e=>e.event.includes('error')),[],key);
      assert.equal(units.size,0);assert([...cells.values()].every(v=>v==='minecraft:air'));
      assert(allowed);
      if(id==='101')assert.equal(logs.at(-1).data.calls,{A:200,B:44,C:40}[m]);
      if(id==='130')assert.equal(logs.find(e=>e.event==='writes').data,m==='A'?3840:1008);
      sessions++;
    }
  }finally{console.warn=original;delete globalThis.rtMock}
}
for(const kit of new Set(commands.values()))await replay(kit,[...commands].filter(([,k])=>k===kit).map(([cmd])=>cmd));
await replay('cost-switch',[...commands].filter(([,k])=>k.startsWith('cost-')).map(([cmd])=>cmd));
console.log('PASS scripted entry, dispatch, finite exit and cleanup',sessions,'mock sessions');
