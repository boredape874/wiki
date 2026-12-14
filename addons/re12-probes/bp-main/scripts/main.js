import { world, system, WeatherType, ItemStack, MolangVariableMap } from "@minecraft/server";
const PACK_VERSION = "v1.0.2";
const later = (ticks=1) => new Promise(resolve => system.runTimeout(resolve,ticks));
const emit=(player,k,o)=>player.sendMessage("RE12:"+k+" "+JSON.stringify(o));
const cleanError=e=>String(e?.message??e).slice(0,125);
const base=(p,dx=0)=>({x:Math.floor(p.location.x)+dx,y:Math.floor(p.location.y),z:Math.floor(p.location.z)});
async function selector(p) {
 const d=p.dimension, p0=base(p);
 const names=[2,4,8].map(n=>[n,d.spawnEntity("minecraft:armor_stand",{x:p0.x+n+.5,y:p0.y,z:p0.z+.5})]);
 const sample="re12_selector_sample", picked="re12_selector_pick";
 for(const [,x] of names)x.addTag(sample);
 const cases=[];
 try {
  for(const x of [p0.x+.5,p0.x+10.5]){
   for(const c of [1,-1]){
    for(const [,e] of names)e.removeTag(picked);
    const r=d.runCommand("execute positioned "+x+" "+p0.y+" "+(p0.z+.5)+" run tag @e[tag="+sample+",c="+c+"] add "+picked);
    cases.push({origin:x-p0.x-.5,count:c,success:r.successCount,matched:names.filter(([,e])=>e.hasTag(picked)).map(([n])=>n)});
   }
  }
  emit(p,"selector",cases);
 } finally { for(const [,x] of names)if(x.isValid)x.remove(); }
}
function command(p) {
 const r=p.dimension.runCommand("testfor @a");
 emit(p,"command",{success:r.successCount,thenType:typeof r.then,catchType:typeof r.catch});
 let caught=false;
 try { p.dimension.runCommand("__re12_unknown_command__"); }
 catch(e){ caught=true; emit(p,"command_error",{caught,error:cleanError(e)}); }
 if(!caught)emit(p,"command_error",{caught});
}
async function weather(p) {
 const d=p.dimension;
 if(typeof d.getWeather!=="function"){emit(p,"weather",{available:false});return;}
 const actual=[];
 try{
  for(const w of [WeatherType.Clear,WeatherType.Rain,WeatherType.Thunder]){
   d.setWeather(w,240);
   await later(2);
   actual.push({set:w,read:d.getWeather()});
  }
  emit(p,"weather",{available:true,actual});
 }finally{d.setWeather(WeatherType.Clear,200);}
}
async function impulse(p) {
 const old=p.getVelocity();
 p.applyImpulse({x:0,y:0.18,z:0});
 const immediate=p.getVelocity();
 await later();
 emit(p,"impulse",{beforeY:old.y,immediateY:immediate.y,nextY:p.getVelocity().y});
}
function armSwing(p){
 if(!world.afterEvents.playerSwingStart){emit(p,"swing",{available:false});return;}
 let seen=false;
 const event=world.afterEvents.playerSwingStart;
 const h=event.subscribe(e=>{
  if(e.player?.id!==p.id)return;
  seen=true;emit(p,"swing",{seen:true,source:e.swingSource??null});
  event.unsubscribe(h);
 });
 emit(p,"swing",{armed:true});
 system.runTimeout(()=>{if(!seen){event.unsubscribe(h);emit(p,"swing",{seen:false});}},100);
}
function armFilter(p){
 const d=p.dimension, a=base(p), one=d.spawnEntity("minecraft:sheep",{x:a.x+.5,y:a.y,z:a.z+2.3});
 const s=world.afterEvents.entityHitEntity;
 const output={baseline:0,player:0,sheep:0},handles=[];
 for(const [name,type] of [["baseline",null],["player","minecraft:player"],["sheep","minecraft:sheep"]]){
  handles.push(s.subscribe(e=>{ if(e.damagingEntity?.id===p.id&&e.hitEntity?.id===one.id)output[name]++; },type?{entityTypes:[type]}:undefined));
 }
 emit(p,"hit_filter",{armed:true});
 system.runTimeout(()=>{for(const h of handles)s.unsubscribe(h);if(one.isValid)one.remove();emit(p,"hit_filter",output);},140);
}
function particles(p) {
 const o=base(p),d=p.dimension;
 const center=p.location.x;
 const z=o.z+7;
 for(let x=o.x-4;x<=o.x+5;x++)for(let y=o.y;y<=o.y+4;y++)d.getBlock({x,y,z})?.setType("minecraft:stone");
 for(const [x,id] of [[center-1.25,"contact_expire"],[center+1.25,"contact_bounce"]]){
  p.spawnParticle("re12:"+id,{x,y:o.y+2,z:o.z+3});
 }
 emit(p,"particles",{wall:z,scope:"left expires on contact; right does not"});
}
async function offsets(p,mode) {
 const d=p.dimension,o=base(p);
 const spots=[];
 for(let i=-3;i<=3;i++)for(const [z,n] of [[o.z+8,"offset_on"],[o.z+11,"offset_off"]])spots.push([{x:o.x+i,y:o.y,z},"re12:"+n]);
 if(mode==="reset"){for(const [p0] of spots)d.getBlock(p0)?.setType("minecraft:air"); await later(2);}
 for(const [p0,n] of spots)d.getBlock(p0)?.setType(n);
 emit(p,"offsets",{mode:mode||"base",columns:7,rows:[o.z+8,o.z+11]});
}

async function runtime(p) {
 const d=p.dimension,pos=p.location;
 const result={};
 const measure=async (name,f)=>{try{result[name]=await f();}catch(e){result[name]={error:cleanError(e)};}};
 const loc={x:Math.floor(pos.x)+2,y:Math.floor(pos.y)+3,z:Math.floor(pos.z)};
 await measure("item_copy",()=>{
  const b=d.getBlock(loc);
  if(!b?.isAir)throw Error("test cell not air");
  b.setType("minecraft:barrel");
  try{
   const c=b.getComponent("minecraft:inventory").container;
   c.setItem(0,new ItemStack("minecraft:stick",4));
   const item=c.getItem(0);
   item.amount=2;item.nameTag="Probe copy";
   const snapshot=()=>{const s=c.getItem(0);return [s.amount,s.nameTag??null];};
   const beforeWrite=snapshot();
   c.setItem(0,item);
   return {beforeWrite,afterWrite:snapshot()};
  }finally{b.getComponent("minecraft:inventory").container.clearAll();b.setType("minecraft:air");}
 });
 await measure("invalid_entity",async ()=>{
  const e=d.spawnEntity("minecraft:armor_stand",pos);
  const original=e.id;
  e.remove();await later();
  const out={};
  for(const k of ["id","typeId","isValid","location","nameTag","dimension"]){
   try{const v=e[k];out[k]=k==="id"?v===original:k==="dimension"?v.id:v;}
   catch(err){out[k]={throws:err.name};}
  }
  return out;
 });
 await measure("item_entity_property",()=>{
  const e=d.spawnItem(new ItemStack("minecraft:stick"),{x:pos.x,y:pos.y+3,z:pos.z});
  try{
   e.setDynamicProperty("re12:runtime_value","probe");
   return {type:e.typeId,value:e.getDynamicProperty("re12:runtime_value")};
  }finally{if(e.isValid)e.remove();}
 });
 await measure("molang_methods",()=>{
  const map=new MolangVariableMap();
  return Object.fromEntries(["setRGBA","setColorRGB","setColorRGBA","setVector3"].map(k=>[k,typeof map[k]]));
 });
 await measure("sign_text",()=>{
  const b=d.getBlock(loc);
  if(!b?.isAir)throw Error("test cell not air");
  b.setType("minecraft:standing_sign");
  try{
   const s=b.getComponent("minecraft:sign");
   const line="\u00a7aA".repeat(9),sample=Array(4).fill(line).join("\n");
   s.setText(sample);
   return {visible:36,characters:sample.length,exact:s.getText()===sample};
  }finally{b.setType("minecraft:air");}
 });
 await measure("distant_facing",()=>{
  const e=d.spawnEntity("minecraft:armor_stand",pos); const tag="re12_facing_test";
  try{
   e.addTag(tag);const dest=[pos.x,pos.y,pos.z].join(" ");
   const tail=" run tp @e[tag="+tag+",c=1] "+dest+" ~ ~";
   const rows=[];
   for(const yaw of [0,90]){
    const run=(dist)=>{const r=d.runCommand("execute positioned "+dest+" rotated "+yaw+" 0 positioned ^ ^ ^"+dist+" facing "+dest+tail); return {success:r.successCount,rotation:e.getRotation()};};
    rows.push({yaw,near:run(10),far:run(100000)});
   }
   return rows;
  }finally{if(e.isValid)e.remove();}
 });
 for(const [k,v] of Object.entries(result))emit(p,k,v);
}

const routes={runtime,particles,offsets,version:p=>emit(p,"version",{pack:PACK_VERSION}),selector,command,weather,impulse,swing:armSwing,hit:armFilter};
system.afterEvents.scriptEventReceive.subscribe(e=>{
 if(e.id!=="re12:run"||e.sourceEntity?.typeId!=="minecraft:player")return;
 const p=e.sourceEntity,k=e.message.trim().split(/\s+/)[0],fn=routes[k];
 if(!fn){emit(p,"help",{commands:Object.keys(routes)});return;}
 system.run(async()=>{try{await fn(p, e.message.trim().split(/\s+/).slice(1).join(" "));}catch(e){emit(p,k,{error:cleanError(e)});}});
});
