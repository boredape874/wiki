import { world, system, WeatherType } from "@minecraft/server";
const PACK_VERSION = "v1.0.1";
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
const routes={particles,offsets,version:p=>emit(p,"version",{pack:PACK_VERSION}),selector,command,weather,impulse,swing:armSwing,hit:armFilter};
system.afterEvents.scriptEventReceive.subscribe(e=>{
 if(e.id!=="re12:run"||e.sourceEntity?.typeId!=="minecraft:player")return;
 const p=e.sourceEntity,k=e.message.trim().split(/\s+/)[0],fn=routes[k];
 if(!fn){emit(p,"help",{commands:Object.keys(routes)});return;}
 system.run(async()=>{try{await fn(p, e.message.trim().split(/\s+/).slice(1).join(" "));}catch(e){emit(p,k,{error:cleanError(e)});}});
});
