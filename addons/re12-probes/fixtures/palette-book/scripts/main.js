import { ItemStack, system, world } from "@minecraft/server";
const wait = ticks => new Promise(done => system.runTimeout(done, ticks));
const emit = (name, result) => console.warn("RE12_PB " + JSON.stringify({name,result}));
function snapshot(book, expectedPages) {
  const count = book.pageCount;
  const pages = Array.from({length:count}, (_,i) => book.getPageContent(i));
  return {title:book.title, signed:book.isSigned, count, exactPages:JSON.stringify(pages) === JSON.stringify(expectedPages)};
}
function books(container) {
  for (const [name,title,pages] of [
    ["title16","A".repeat(16),["x"]], ["title17","A".repeat(17),["x"]],
    ["hangul5","가".repeat(5),["x"]], ["hangul6","가".repeat(6),["x"]],
    ["mixedTitle16","가".repeat(5)+"a",["x"]], ["mixedTitle17","가".repeat(5)+"aa",["x"]],
    ["mixedPage256",null,["가".repeat(85)+"a"]], ["mixedPage257",null,["가".repeat(85)+"aa"]],
    ["page256",null,["a".repeat(256)]], ["page257",null,["a".repeat(257)]],
    ["page85ko",null,["가".repeat(85)]], ["page86ko",null,["가".repeat(86)]],
    ["count50",null,Array(50).fill("x")], ["count51",null,Array(51).fill("x")]
  ]) {
    const stack = new ItemStack("minecraft:written_book");
    const book = stack.getComponent("minecraft:book");
    if (!book) { emit("book_api",{available:false}); return; }
    let error=null;
    try { book.setContents(pages); if(title !== null) book.signBook(title,"RE12"); }
    catch(e) { error={type:e.name,reason:e.reason}; }
    const memory=snapshot(book,pages);
    container.setItem(0,stack);
    const reread=container.getItem(0);
    emit(name,{error,memory,slot:snapshot(reread.getComponent("minecraft:book"),pages)});
  }
}
system.afterEvents.scriptEventReceive.subscribe(async e => {
  if(e.id !== "re12:palette_book" || e.sourceType !== "Server") return;
  const dim=world.getDimension("overworld");
  try {
    dim.runCommand("tickingarea add circle 12 200 12 2 re12_palette true"); await wait(40);
    let x=4;
    for(const palette of ["empty","stone"]) for(const entities of [0,1]) {
      const cell=dim.getBlock({x,y:201,z:10});
      if(!cell?.isAir) throw Error("Expected unused test cell");
      dim.getBlock({x,y:200,z:10}).setType("minecraft:stone");cell.setType("minecraft:gold_block");
      const count=()=>dim.getEntities({type:"minecraft:armor_stand",location:cell.location,maxDistance:2}).length;
      const before=count(), id=palette+"_"+entities;
      const success=dim.runCommand("structure load re12:"+id+" "+x+" 201 10").successCount;
      await wait(2);emit(id,{before,after:count(),block:cell.typeId,success});x+=5;
    }
    const barrel=dim.getBlock({x:12,y:201,z:15});if(!barrel?.isAir) throw Error("Expected unused barrel cell");
    barrel.setType("minecraft:barrel");books(barrel.getComponent("minecraft:inventory").container);
  } catch(error) { emit("error",String(error)); }
  finally {dim.runCommand("tickingarea remove re12_palette");console.warn("RE12_PB_DONE");}
});
