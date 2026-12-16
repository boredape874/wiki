import { BlockPermutation, ScriptEventSource, system, world } from "@minecraft/server";
const wait = (ticks) => new Promise(resolve => system.runTimeout(resolve,ticks));
const snapshot = block => ({id:block.typeId,states:block.permutation.getAllStates(),tags:block.permutation.getTags()});
const id="cornerprobe:stair";
let used=false;
system.afterEvents.scriptEventReceive.subscribe(async event=>{
 if(event.sourceType!==ScriptEventSource.Server || event.id!=="cornerprobe:run" || used)return;
 used=true;
 try {
 const d=world.getDimension("overworld");
 const rows=[];
 const get=(x,z)=>d.getBlock({x,y:80,z});
 for(const kind of ["air","untagged","custom","vanilla"]){
  for(const side of [-1,1]){
   for(const direction of [0,1,2,3]){
    const x=8+4*(rows.length%8), z=8+4*Math.floor(rows.length/8);
    const target=get(x,z), neighbor=get(x,z+side);
    if(!target?.isAir || !neighbor?.isAir)throw Error("Control cells not empty or loaded");
    target.setType(id);
    const defaults=snapshot(target);
    const {states}=defaults;
    if(!("minecraft:corner" in states) || !("minecraft:cardinal_direction" in states))throw Error("Missing states "+JSON.stringify(defaults));
    target.setPermutation(target.permutation.withState("minecraft:cardinal_direction","north").withState("minecraft:vertical_half","bottom"));
    await wait(2);
    const before=snapshot(target);
    if(kind==="vanilla")neighbor.setPermutation(BlockPermutation.resolve("minecraft:oak_stairs",{weirdo_direction:direction,upside_down_bit:false}));
    if(kind==="custom")neighbor.setPermutation(BlockPermutation.resolve(id).withState("minecraft:cardinal_direction",["east","west","south","north"][direction]).withState("minecraft:vertical_half","bottom"));
    if(kind==="untagged")neighbor.setType("minecraft:stone");
    await wait(3);
    rows.push({kind,side,direction,x,z,before,neighbor:snapshot(neighbor),after:snapshot(target)});
   }
  }
 }
 console.warn("CORNER_RESULT "+JSON.stringify(rows));
 }catch(error){console.warn("CORNER_FAIL "+String(error));}
});
