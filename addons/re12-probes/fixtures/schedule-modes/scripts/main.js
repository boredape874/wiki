import {system,world} from "@minecraft/server";
let started=false;
let mode;
const report=(data)=>console.warn("SCHEDULE_RESULT "+JSON.stringify({...data,tick:system.currentTick}));
system.afterEvents.scriptEventReceive.subscribe(event=>{
  if(event.id==="re12:schedule_hit" && mode){report({kind:"hit",mode});return;}
  if(event.id!=="re12:schedule_test" || event.sourceType!=="Server" || started)return;
  started=true;
  const dim=world.getDimension("overworld");
  const submit=(value)=>{
    mode=value;
    for(const delay of [4,8]){
      const successCount=dim.runCommand("schedule delay add re12_schedule/probe "+delay+" "+mode).successCount;
      report({kind:"submit",mode,delay,successCount});
    }
  };
  submit("append");
  system.runTimeout(()=>submit("replace"),20);
  system.runTimeout(()=>report({kind:"done"}),40);
});
