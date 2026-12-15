import { system, world, CustomCommandParamType, CommandPermissionLevel } from "@minecraft/server";

const xs = [-1728, 1728];
const emit = (name,result) => console.warn("RE12_RESTART " + JSON.stringify({name,result}));
const wait = ticks => new Promise(done => system.runTimeout(done,ticks));

system.beforeEvents.startup.subscribe(({customCommandRegistry}) => {
  for (const [id,type] of [["enum",CustomCommandParamType.Float],["literal","Float"]]) {
    try {
      customCommandRegistry.registerCommand({name:"re12:"+id,description:"Float registration control",
        permissionLevel:CommandPermissionLevel.Any,mandatoryParameters:[{name:"value",type}]},
        (_,value)=>{emit("argument",{id,value});});
      emit("registration",{id,type,registered:true});
    } catch(error) {emit("registration",{id,type,registered:false,error:String(error)});}
  }
});

world.afterEvents.worldLoad.subscribe(() => {
  const swapped=world.getDynamicProperty("re12:swapped");
  if(typeof swapped !== "boolean")return;
  const dim=world.getDimension("overworld"), first=system.currentTick;
  const probes=xs.map((x,i)=>({x,preload:Boolean(i)!==swapped,firstAttempt:first,firstSuccess:null}));
  function sample() {
    for(const p of probes) {
      if(p.firstSuccess!==null)continue;
      try {
        const id=dim.getBlock({x:p.x,y:200,z:16})?.typeId;
        if(system.currentTick===first)p.initial=id??"undefined";
        if(id){p.firstSuccess=system.currentTick;p.block=id;}
      } catch(error){if(system.currentTick===first)p.initial=error.name;}
    }
    if(probes.every(p=>p.firstSuccess!==null) || system.currentTick-first>=100)emit("restart",{first,probes});
    else system.run(sample);
  }
  sample();
});

system.afterEvents.scriptEventReceive.subscribe(async e=>{
  if(e.id!=="re12:prepare" || e.sourceType!=="Server")return;
  const d=world.getDimension("overworld"),swapped=e.message==="swap";
  for(const [i,x] of xs.entries()){
    const preload=Boolean(i)!==swapped;
    const success=d.runCommand("tickingarea add "+x+" 200 16 "+x+" 200 16 re12_saved"+i+" "+preload).successCount;
    if(!success)throw Error("Expected new area");
  }
  await wait(60);
  for(const [i,x] of xs.entries())d.getBlock({x,y:200,z:16}).setType(i?"minecraft:gold_block":"minecraft:iron_block");
  const x=xs[1];
  for(const [offset,id] of [[1,"stone"],[2,"dirt"],[3,"stone"]])d.getBlock({x:x+offset,y:200,z:16}).setType("minecraft:"+id);
  for(const offset of [1.51,1.99,2.01,2.49]) {
    const success=d.runCommand("execute positioned "+(x+offset)+" 200 16 if blocks ~ ~ ~ ~ ~ ~ "+(x+3)+" 200 16 all run testforblock "+(x+3)+" 200 16 stone").successCount;
    emit("grid",{offset,success});
  }
  world.setDynamicProperty("re12:swapped",swapped);
  const other={read:world.getDynamicProperty};
  for(const [method,read] of [["world",()=>world.getDynamicProperty("re12:swapped")],["other",()=>other.read("re12:swapped")],["bound",()=>other.read.call(world,"re12:swapped")]]) {
    try{emit("receiver",{method,value:read()});}catch(error){emit("receiver",{method,error:error.name});}
  }
  for(const id of ["enum","literal"]) {
    try{emit("call",{id,success:d.runCommand("re12:"+id+" 1.25").successCount});}
    catch(error){emit("call",{id,error:String(error)});}
  }
  await wait(2);emit("prepared",{swapped});
});
