import * as mc from "@minecraft/server";
import * as ui from "@minecraft/server-ui";

const PACK_VERSION = "v1.0.1";
const { world, system, ItemStack, MolangVariableMap, BlockVolume } = mc;
const wait = (ticks = 1) => new Promise(resolve => system.runTimeout(resolve, ticks));
const err = e => String(e?.message ?? e).slice(0, 145);
const emit = (p, key, value) => {
  const line = "RE11:" + key + " " + JSON.stringify(value);
  p.sendMessage(line);
  console.warn(line);
};
const anchor = (p, dx = 0, dy = 0, dz = 0) => ({
  x: Math.floor(p.location.x) + dx,
  y: Math.floor(p.location.y) + dy,
  z: Math.floor(p.location.z) + dz,
});
function marker(d, pos) {
  const e = d.spawnEntity("re11:marker", pos);
  e.addTag("re11_probe");
  return e;
}
function place(d, pos, id) {
  const b = d.getBlock(pos);
  if (!b) throw new Error("Test position is not loaded");
  b.setType(id);
  return b;
}
function watch(signal, cb) {
  if (!signal || typeof signal.subscribe !== "function") return null;
  const h = signal.subscribe(cb);
  return () => signal.unsubscribe(h);
}
function dp(p) {
  const key = "re11:temporary_size";
  if (world.getDynamicProperty(key) !== undefined) throw new Error("Scratch property already exists");
  const rows = [
    ["ascii", "A".repeat(32767), 32767],
    ["ascii", "A".repeat(32768), 32768],
    ["hangul", "가".repeat(10922) + "A", 32767],
    ["hangul", "가".repeat(10922) + "AA", 32768],
    ["emoji", "😀".repeat(8191) + "AAA", 32767],
    ["emoji", "😀".repeat(8192), 32768],
  ];
  try {
    for (const [alphabet, sample, bytes] of rows) {
      const info = { alphabet, bytes, utf16: sample.length };
      try {
        world.setDynamicProperty(key, sample);
        emit(p, "dp", { ...info, exact: world.getDynamicProperty(key) === sample });
      } catch (e) { emit(p, "dp", { ...info, error: err(e) }); }
    }
  } finally { world.setDynamicProperty(key, undefined); }
}
async function structure(p) {
  if (!world.structureManager) throw new Error("StructureManager unavailable");
  const d = p.dimension, a = anchor(p, 4, 2, 4), b = anchor(p, 10, 2, 4);
  const key = "re11:entity_copy";
  if (world.structureManager.get(key)) throw new Error("Structure name already in use");
  const entity = d.spawnEntity("minecraft:armor_stand", { x: a.x + .5, y: a.y, z: a.z + .5 });
  const around = () => d.getEntities({ type: "minecraft:armor_stand", location: b, maxDistance: 3 });
  await wait();
  let s;
  try {
    s = world.structureManager.createFromWorld(key,d,a,{ x:a.x+2,y:a.y+2,z:a.z+2 },
      {includeEntities:true,includeBlocks:false,saveMode:mc.StructureSaveMode.Memory});
    entity.remove();
    const before = around().length;
    if (before !== 0) throw new Error("Destination has an armor stand");
    world.structureManager.place(s,d,b,{includeBlocks:false,includeEntities:true});
    const sameTick = around().length;
    await wait();
    const nextTick = around().length;
    await wait(5);
    const final = around();
    emit(p,"structure",{before,sameTick,nextTick,afterFive:final.length});
    for (const e of final) e.remove();
  } finally {
    if (entity.isValid) entity.remove();
    if (s) world.structureManager.delete(key);
  }
}
async function fill(p) {
  const d=p.dimension;
  if (d.id !== "minecraft:overworld") throw new Error("Use a flat disposable Overworld");
  const x=Math.floor(p.location.x/16)*16+16,z=Math.floor(p.location.z/16)*16;
  const areas=[
    [{x,y:64,z},{x:x+15,y:191,z:z+15},32768],
    [{x:x-16,y:-56,z},{x:x-8,y:274,z:z+10},32769],
  ];
  const fmt=o=>o.x+" "+o.y+" "+o.z;
  function count(a,b) {
    if (!BlockVolume || !d.getBlocks) return null;
    return d.getBlocks(new BlockVolume(a,b),{includeTypes:["minecraft:gold_block"]},false).getCapacity();
  }
  for (const [a,b,volume] of areas) {
    if (!d.getBlock(a)||!d.getBlock(b)) throw new Error("Unloaded endpoint");
    const before=count(a,b), points=[a,b].map(t=>d.getBlock(t)?.typeId);
    let command,error;
    try { command=d.runCommand("fill "+fmt(a)+" "+fmt(b)+" minecraft:gold_block").successCount; }
    catch(e){error=err(e);}
    await wait();
    emit(p,"fill",{volume,before,after:count(a,b),points,ends:[a,b].map(t=>d.getBlock(t)?.typeId),command,error});
  }
}
async function signals(p, useLoot) {
  const d=p.dimension, center=anchor(p,11,1,0), rows={}, offs=[];
  const target=useLoot?place(d,anchor(p,10,1,0),"minecraft:stone"):null;
  const tool=useLoot?new ItemStack("minecraft:iron_pickaxe"):null;
  let cow, item;
  const mark = (name, callback) => {
    const o=rows[name]={registered:false,hits:0};
    try {
      const off=watch(world.beforeEvents[name],e=>callback(e,o));
      o.registered=Boolean(off);
      if(off)offs.push(off);
    } catch(e) {o.error=err(e);}
  };
  if (!useLoot) {
    cow=d.spawnEntity("minecraft:cow",anchor(p,3,1,0));
    mark("entityHurt",(e,o)=>{if(e.hurtEntity?.id===cow.id)o.hits++;});
    mark("entityItemPickup",(e,o)=>{if(e.entity?.id===p.id&&e.item?.id===item?.id)o.hits++;});
  }
  mark("explosion",(e,o)=>{
    if(e.dimension?.id!==d.id)return;
    o.hits++;
    if(!useLoot)return;
    try {o.loot=world.getLootTableManager().generateLootFromBlock(target,tool)?.map(x=>[x.typeId,x.amount])??null;}
    catch(e){o.lootError=err(e);}
  });
  try {
    if(cow)cow.applyDamage(1);
    if(!useLoot)item=d.spawnItem(new ItemStack("minecraft:paper",1),p.location);
    if(useLoot){
      try {rows.baseline=world.getLootTableManager().generateLootFromBlock(target,tool)?.map(x=>[x.typeId,x.amount])??null;}
      catch(e){rows.baselineError=err(e);}
    }
    const trigger=d.createExplosion(center,1,{breaksBlocks:false,causesFire:false,allowUnderwater:false});
    await wait(useLoot?4:80);
    emit(p,useLoot?"loot":"signals",{trigger,rows});
  } finally {
    for(const off of offs)off();
    if(cow?.isValid)cow.remove();
    if(item?.isValid)item.remove();
    if(target?.isValid)target.setType("minecraft:air");
  }
}
function ddui(p) {
  if(typeof ui.CustomForm!=="function"){emit(p,"ddui",{available:false});return;}
  const form=new ui.CustomForm(p,"RE11 form");
  form.label("Stable API probe");
  form.button("Record",()=>{emit(p,"ddui",{hit:true});form.close();});
  form.show();
  emit(p,"ddui",{available:true,shown:true});
}
function primitive(p) {
  if(typeof mc.TextPrimitive!=="function"||!world.primitiveShapesManager){emit(p,"primitive",{available:false});return;}
  const at=anchor(p,0,3,5);
  for(const [i,str,depth] of [[0,"   ",true],[1,"   ",false],[2,"XXX",true],[3,"XXX",false]]) {
    const o=new mc.TextPrimitive({...at,x:at.x+i*2,dimension:p.dimension},str);
    o.backgroundColorOverride={red:1,green:0,blue:1,alpha:1};o.depthTest=depth;
    world.primitiveShapesManager.addText(o);
  }
  emit(p,"primitive",{created:4});
}
async function pose(p, mode) {
  const e=marker(p.dimension,anchor(p,0,1,4));
  e.setProperty("re11:pose","roll");
  await wait(14);
  emit(p,"pose",{stage:"baseline",value:e.getProperty("re11:pose")});
  await wait(35);
  e.setProperty("re11:pose","idle");
  if(mode==="separated")await wait(8);
  e.setProperty("re11:pose","roll");
  await wait(14);
  emit(p,"pose",{stage:mode||"same-tick",value:e.getProperty("re11:pose")});
}
async function stop(p, mode) {
  const isPlayer=mode==="player";
  const e=isPlayer?p:marker(p.dimension,anchor(p,0,1,4));
  await wait(12);
  const aabb=()=>{try {return e.getAABB?.()??null;}catch{return null;}};
  const before=aabb();
  const expression=isPlayer?"v.swelling_scale1 = 2; return 0.0;":"v.rx = 10; return 0.0;";
  const id=isPlayer?"animation.creeper.swelling":"animation.re11.angle";
  if(mode==="control")e.playAnimation(id,{stopExpression:"return 0.0;"});
  else e.playAnimation(id,{stopExpression:expression});
  await wait(5);
  emit(p,"stop",{mode:mode||"marker",before,during:aabb()});
}
function speed(p) {
  ["speed_only","speed_dynamic","zero_dynamic"].forEach((n,i)=>p.spawnParticle("re11:"+n,anchor(p,0,2+i,5)));
  emit(p,"speed",{rows:["speed_only","speed_dynamic","zero_dynamic"]});
}
function precision(p, mode) {
  const map=new MolangVariableMap();
  const values=mode==="wide"?[[1037149213,1037149056,0.01]]:[16777215,16777216,16777217].map(v=>[v,16777216,1]);
  values.forEach(([v,b,s],i)=>{
    map.setFloat("variable.re11_value",v);map.setFloat("variable.re11_base",b);map.setFloat("variable.re11_scale",s);
    p.spawnParticle("re11:precision",anchor(p,0,2+i,5),map);
  });
  emit(p,"precision",{values:values.map(([v])=>[v,Math.fround(v)])});
}
function trail(p, mode) {
  const m=new MolangVariableMap();
  for(const i of [0,1]){
    m.setColorRGB("variable.color",{red:(mode==="color"&&i)?0:1,green:(mode==="color"&&i)?1:0,blue:0});
    m.setVector3("variable.direction",{x:(mode==="direction"&&i)?0:1,y:(mode==="direction"&&i)?1:0,z:0});
    m.setFloat("variable.particle_initial_speed",(mode==="speed"&&i)?4:2);
    m.setFloat("variable.max_lifetime",(mode==="lifetime"&&i)?1:2);
    p.spawnParticle("minecraft:creaking_heart_trail",anchor(p,0,2+i,5),m);
  }
  emit(p,"trail",{mode});
}
function blend(p, mode) {
  const d=p.dimension;
  if(mode==="mask"){
    const f=marker(d,anchor(p,0,1,4));f.setProperty("re11:mask",true);
    const behind=marker(d,anchor(p,0,1,6));behind.setProperty("re11:blend",30);
  } else {
    const row=Number(mode||"0"); if(!Number.isInteger(row)||row<0||row>8)throw new Error("Blend row must be 0–8");
    for(let i=0;i<9;i++){const e=marker(d,anchor(p,2*i-8,1,6));e.setProperty("re11:use_blend",true);e.setProperty("re11:blend",row*9+i);}
  }
  emit(p,"blend",{mode});
}
function attachments(p, bone) {
  const cases=["root","body","marker"];
  if(!cases.includes(bone))throw new Error("Use root, body, or marker");
  const inv=p.getComponent("minecraft:inventory")?.container;
  if(!inv)throw new Error("Inventory is unavailable");
  inv.addItem(new ItemStack("re11:marker_"+bone));
  emit(p,"attachments",{bone});
}
function fence(p) {
  for(const [i,name] of ["fence_base","fence_turn","fence_control"].entries()){
    const pos=anchor(p,4+i*4,1,4);
    place(p.dimension,pos,"re11:"+name);
    for(const [x,z] of [[-1,0],[1,0],[0,-1],[0,1]])place(p.dimension,{...pos,x:pos.x+x,z:pos.z+z},"minecraft:oak_fence");
  }
  emit(p,"fence",{control:true});
}
async function collision(p) {
  const e=[];
  for(const [i,n] of ["height_low","height_mid","height_high","height_legacy","height_empty"].entries()){
    const pos=anchor(p,3+i*3,1,4);
    place(p.dimension,pos,"re11:"+n);
    e.push([n,pos,marker(p.dimension,{x:pos.x+0.5,y:pos.y+3,z:pos.z+0.5})]);
  }
  await wait(45);
  emit(p,"collision",e.map(([name,pos,v])=>({name,block:p.dimension.getBlock(pos)?.typeId,top:v.location.y-pos.y})));
}
function lights(p) {
  place(p.dimension,anchor(p,4,1,5),"re11:lamp_point");
  place(p.dimension,anchor(p,8,1,5),"re11:lamp_static");
  emit(p,"lights",{point:true,static:true});
}
function tagTitle(p,s) {
  if(!/^(re11:(on|off)|r11:(amber|violet)|zzz:cobalt)$/.test(s))throw new Error("Use the title controls in the README");
  p.onScreenDisplay.setTitle(s,{fadeInDuration:0,stayDuration:500,fadeOutDuration:0});
  emit(p,"title",{value:s});
}
const commands={dp,structure,fill,signals:p=>signals(p,false),loot:p=>signals(p,true),ddui,primitive,pose,stop,speed,precision,trail,blend,attachments,fence,collision,lights,title:tagTitle,version:p=>emit(p,"version",{pack:PACK_VERSION})};
let active=false;
system.afterEvents.scriptEventReceive.subscribe(e=>{
  if(e.id!=="re11:run"||e.sourceEntity?.typeId!=="minecraft:player")return;
  const p=e.sourceEntity,[key,...rest]=e.message.trim().split(/\s+/),run=commands[key];
  if(!run){emit(p,"help",{commands:Object.keys(commands)});return;}
  if(active){emit(p,key,{busy:true});return;}
  active=true;
  system.run(async()=>{try{await run(p,rest.join(" "));}catch(e){emit(p,key,{error:err(e)});}finally{active=false;}});
});
console.warn("RE11 boot "+PACK_VERSION);
