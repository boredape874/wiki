import { ItemStack, system, world } from "@minecraft/server";

const wait = ticks => new Promise(resolve => system.runTimeout(resolve, ticks));
const emit = (name, result) => console.warn("RE12_CONTROL " + JSON.stringify({name,result}));
const bytes = text => encodeURIComponent(text).replace(/%[0-9A-F]{2}/gi, "_").length;

function comparePages(container) {
  for (const family of ["literal","nested"]) {
    for (const symbol of ["a","가",'"']) {
      const overhead = family === "literal" ? 11 : 25;
      for (const target of [241,242]) {
        const room = target - overhead;
        const cost = bytes(JSON.stringify(symbol)) - 2;
        const text = symbol.repeat(Math.floor(room / cost)) + "a".repeat(room % cost);
        for (const form of ["plain",family]) {
          const page = form === "plain" ? text : form === "literal" ? {text} : {rawtext:[{text}]};
          for (const seeded of [false,true]) {
            const stack = new ItemStack("minecraft:written_book");
            const book = stack.getComponent("minecraft:book");
            if (seeded) book.setContents(["control"]);
            let reason = null;
            try { book.setContents([page]); } catch (error) { reason = error.reason ?? error.name; }
            const read = b => b.pageCount ? {count:b.pageCount,text:b.getPageContent(0),raw:b.getRawPageContent(0)} : {count:0};
            const memory = read(book);
            container.setItem(0,stack);
            const reread = container.getItem(0);
            emit("page",{family,form,symbol,seeded,target,textUnits:text.length,textBytes:bytes(text),
              compactBytes:bytes(JSON.stringify(page)),reason,memory,slot:read(reread.getComponent("minecraft:book"))});
          }
        }
      }
    }
  }
}

system.afterEvents.scriptEventReceive.subscribe(async event => {
  if (event.id !== "re12:controls" || event.sourceType !== "Server") return;
  const dim = world.getDimension("overworld");
  try {
    if(!dim.runCommand("tickingarea add circle 16 200 12 2 re12_place true").successCount) throw Error("Test area unavailable");
    await wait(40);
    const pos = x => ({x,y:201,z:12});
    const barrel = dim.getBlock(pos(7));
    if(!barrel?.isAir) throw Error("Expected empty barrel cell");
    barrel.setType("minecraft:barrel");
    comparePages(barrel.getComponent("minecraft:inventory").container);
    const source = dim.getBlock(pos(10));
    if(!source?.isAir) throw Error("Expected empty structure source");
    source.setType("minecraft:stone");
    dim.getBlock({x:10,y:200,z:12}).setType("minecraft:stone");
    const stand = dim.spawnEntity("minecraft:armor_stand",{x:10.5,y:202,z:12.5});
    stand.addTag("re12_place_control");
    const manager=world.structureManager;
    const structure=manager.createFromWorld("re12:place_control",dim,pos(10),{x:10,y:203,z:12},{includeEntities:true,includeBlocks:true});
    for (const [x,includeEntities,includeBlocks] of [[16,false,false],[21,true,false],[26,false,true]]) {
      const cell=dim.getBlock(pos(x));
      if(!cell?.isAir) throw Error("Expected empty destination");
      cell.setType("minecraft:gold_block");
      const count=()=>dim.getEntities({type:"minecraft:armor_stand",tags:["re12_place_control"],location:{x:x+0.5,y:202,z:12.5},maxDistance:2}).length;
      const before=count(),start=system.currentTick;
      manager.place(structure,dim,pos(x),{includeEntities,includeBlocks});
      const samples=[];
      for(const delay of [0,1,4]) {
        if(delay) await wait(delay);
        samples.push({tick:system.currentTick-start,count:count(),block:cell.typeId});
      }
      emit("structure",{includeEntities,includeBlocks,before,samples});
    }
  } catch(error) {emit("error",String(error));}
  finally {dim.runCommand("tickingarea remove re12_place");console.warn("RE12_CONTROL_DONE");}
});
