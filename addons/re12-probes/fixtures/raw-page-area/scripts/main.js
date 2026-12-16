import { ItemStack, system, world } from "@minecraft/server";
const wait = ticks => new Promise(done => system.runTimeout(done,ticks));
const emit = (name,result) => console.warn("RE12_RAW " + JSON.stringify({name,result}));

function writePage(container,page) {
  const stack=new ItemStack("minecraft:written_book");
  const book=stack.getComponent("minecraft:book");
  let reason=null;
  try {book.setContents([page]);} catch(error) {reason=error.reason ?? error.name;}
  const read = component => component.pageCount ? {
    count:component.pageCount, text:component.getPageContent(0), raw:component.getRawPageContent(0)
  } : {count:0};
  const memory=read(book);container.setItem(0,stack);
  const copy=container.getItem(0), slot=read(copy.getComponent("minecraft:book"));
  return {reason,memory,slotEqual:JSON.stringify(memory)===JSON.stringify(slot)};
}

function testBooks(container) {
  const families = {
    literal:n=>({text:"a".repeat(n)}),
    nested:n=>({rawtext:[{text:"a".repeat(n)}]}),
    translation:n=>({translate:"chat.type.text",with:["A","a".repeat(n)]})
  };
  for(const [family,make] of Object.entries(families)) {
    let low=0,high=251;
    while(high-low>1) {
      const mid=Math.floor((high+low)/2);
      if(writePage(container,make(mid)).reason===null) low=mid; else high=mid;
    }
    for(const n of [1,low,high]) {
      const page=make(n), plain=family==="translation"?"<A> "+"a".repeat(n):"a".repeat(n);
      emit("book",{family,n,compactJsonBytes:JSON.stringify(page).length,plainBytes:plain.length,
        raw:writePage(container,page),plain:writePage(container,plain)});
    }
  }
}

system.afterEvents.scriptEventReceive.subscribe(async event => {
  if(event.id!=="re12:raw_area" || event.sourceType!=="Server")return;
  const dim=world.getDimension("overworld");
  const owned=[];
  function add(name,x,preload) {
    try {
      const success=dim.runCommand("tickingarea add "+x+" 200 16 "+x+" 200 16 "+name+" "+preload).successCount;
      if(success) owned.push(name);
      return {success};
    } catch(e) {return {error:e.name};}
  }
  function block(x) {
    try {return dim.getBlock({x,y:200,z:16})?.typeId ?? "undefined";}
    catch(e) {return e.name;}
  }
  try {
    const points=[{x:1216,preload:false},{x:1728,preload:true}];
    for(const [i,p] of points.entries()){
      const before=block(p.x),start=system.currentTick;
      const added=add("re12_first"+i,p.x,p.preload);
      const samples=[[system.currentTick-start,block(p.x)]];
      for(const ticks of [2,38]) {await wait(ticks);samples.push([system.currentTick-start,block(p.x)]);}
      emit("preload",{...p,before,added,samples});
    }
    const barrel=dim.getBlock({x:1728,y:200,z:16});
    if(!barrel?.isAir)throw Error("Expected unused barrel cell");
    barrel.setType("minecraft:barrel");testBooks(barrel.getComponent("minecraft:inventory").container);
    for(let i=2;i<=10;i++) {
      const previous=owned.length;
      emit("area_limit",{previous,added:add("re12_limit"+i,2048+32*i,false),total:owned.length});
    }
    const freed=owned.pop();
    const removed=dim.runCommand("tickingarea remove "+freed).successCount;
    emit("retry",{removed,added:add("re12_retry",2592,false),total:owned.length});
  }catch(e){emit("error",String(e));}
  finally{for(const name of owned)dim.runCommand("tickingarea remove "+name);console.warn("RE12_RAW_DONE");}
});
