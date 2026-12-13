import { world, system, BlockTypes } from "@minecraft/server";
const log = (...a) => console.warn("[NE19] " + a.join(" "));
const POS = [{ x: 100, y: -60, z: 100 }, { x: 200, y: -60, z: 100 }, { x: 300, y: -60, z: 100 }, { x: 202, y: -60, z: 102 }];
let run = 0;
system.runTimeout(() => { run = (world.getDynamicProperty("run") ?? 0) + 1; world.setDynamicProperty("run", run); log("chk pack loaded run=" + run); }, 5);
const tfb = (p) => { try { return world.getDimension("overworld").runCommand(`testforblock ${p.x} ${p.y} ${p.z} ne:persist`).successCount; } catch (e) { return "THROW " + e; } };
const snap = (tag) => { const d = world.getDimension("overworld"); POS.forEach((p, i) => { const b = d.getBlock(p); log(`chk run=${run} ${tag} P${i + 1} ${JSON.stringify(p)} typeId=${b ? b.typeId : "UNLOADED"} registered(BlockTypes.get)=${BlockTypes.get("ne:persist") ? "yes" : "NO"} isAir=${b?.isAir} permType=${b?.permutation.type.id} testforblock=${tfb(p)} neighbours=${d.getBlock({x:p.x+1,y:p.y,z:p.z})?.typeId},${d.getBlock({x:p.x,y:p.y+1,z:p.z})?.typeId}`); }); };
system.runTimeout(() => {
  const d = world.getDimension("overworld");
  POS.forEach((p, i) => d.runCommand(`tickingarea add ${p.x} ${p.y} ${p.z} ${p.x} ${p.y} ${p.z} c${i}`));
}, 20);
system.runTimeout(() => snap("t+100"), 100);
system.runTimeout(() => {
  if (run === 2) {
    const d = world.getDimension("overworld");
    d.setBlockType({ x: 201, y: -60, z: 100 }, "minecraft:stone");
    d.setBlockType({ x: 200, y: -59, z: 100 }, "minecraft:stone");
    log("chk run=2 placed stone neighbours of P2 (201,-60,100) and (200,-59,100)");
  }
}, 140);
system.runTimeout(() => snap("t+200"), 200);
