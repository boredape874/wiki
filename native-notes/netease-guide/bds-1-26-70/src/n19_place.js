import { world, system } from "@minecraft/server";
const log = (...a) => console.warn("[NE19] " + a.join(" "));
export const POS = [{ x: 100, y: -60, z: 100 }, { x: 200, y: -60, z: 100 }, { x: 300, y: -60, z: 100 }, { x: 202, y: -60, z: 102 }];
system.runTimeout(() => {
  const d = world.getDimension("overworld");
  POS.forEach((p, i) => d.runCommand(`tickingarea add ${p.x} ${p.y} ${p.z} ${p.x} ${p.y} ${p.z} t${i}`));
}, 20);
system.runTimeout(() => {
  const d = world.getDimension("overworld");
  const done = world.getDynamicProperty("n19placed");
  POS.forEach((p, i) => {
    const b = d.getBlock(p);
    log("n19pack before-place P" + (i + 1) + " " + JSON.stringify(p) + " block=" + (b ? b.typeId : "UNLOADED") + " placed=" + done);
    if (!done && b) { d.setBlockType(p, "ne:persist"); log("placed P" + (i + 1) + " -> " + d.getBlock(p).typeId); }
  });
  if (!done) world.setDynamicProperty("n19placed", true);
}, 100);
system.runTimeout(() => {
  const d = world.getDimension("overworld");
  POS.forEach((p, i) => log("n19pack t+200 P" + (i + 1) + " block=" + d.getBlock(p)?.typeId));
}, 200);
