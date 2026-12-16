import { system, world, GameMode } from "@minecraft/server";
import { spawnSimulatedPlayer } from "@minecraft/server-gametest";

const wait = ticks => new Promise(resolve => system.runTimeout(resolve, ticks));
system.afterEvents.scriptEventReceive.subscribe(async event => {
  if (event.id !== "re12:block" || event.sourceType !== "Server") return;
  const dim = world.getDimension("overworld");
  const target = { x: 2, y: 201, z: 2 };
  let player, listener, floor, block, objective;
  let ownsCells = false;
  try {
    const area = dim.runCommand("tickingarea add circle 2 200 2 1 re12_block true");
    if (!area.successCount) throw Error("Test area unavailable");
    await wait(40);
    floor = dim.getBlock({ x: 2, y: 200, z: 1 });
    block = dim.getBlock(target);
    if (!floor?.isAir || !block?.isAir) throw Error("Expected empty test cells");
    ownsCells = true;
    floor.setType("minecraft:stone");
    for (const id of ["minecraft:basic_smoke_particle", "re12:missing_effect"]) {
      const result = dim.runCommand("particle " + id + " 2 201 2");
      console.warn("RE12_PARTICLE " + JSON.stringify([id, result.successCount]));
    }
    if (world.scoreboard.getObjective("re12_square")) throw Error("Test objective already exists");
    objective = world.scoreboard.addObjective("re12_square", "re12_square");
    for (const value of [46340, 46341]) {
      objective.setScore("lhs", value);
      objective.setScore("rhs", value);
      const result = dim.runCommand("scoreboard players operation lhs re12_square *= rhs re12_square");
      console.warn("RE12_SQUARE " + JSON.stringify([value, objective.getScore("lhs"), result.successCount]));
    }
    player = spawnSimulatedPlayer({ dimension:dim, x:2.5, y:201, z:1.5 }, "RE12Probe", GameMode.Creative);
    await wait(10);
    for (const mode of ["none","immediate","deferred","deferred","immediate","none"]) {
      block.setType("minecraft:dirt");
      const row = { mode, before:0, deferred:0 };
      listener = world.beforeEvents.playerBreakBlock.subscribe(e => {
        if(e.player.id !== player.id || e.block.x !== target.x || e.block.y !== target.y || e.block.z !== target.z) return;
        row.before++;
        if(mode === "immediate") e.cancel = true;
        if(mode === "deferred") system.run(() => {
          row.deferred++;
          row.atCallback = block.typeId;
          try { e.cancel = true; } catch(error) { row.setterError = String(error); }
        });
      });
      row.request = player.breakBlock(target);
      await wait(8);
      player.stopBreakingBlock();
      row.final = block.typeId;
      console.warn("RE12_BLOCK " + JSON.stringify(row));
      world.beforeEvents.playerBreakBlock.unsubscribe(listener);
      listener = undefined;
    }
  } catch(error) { console.warn("RE12_BLOCK_ERROR " + String(error)); }
  finally {
    if(listener) world.beforeEvents.playerBreakBlock.unsubscribe(listener);
    if(player) player.disconnect();
    if(objective) world.scoreboard.removeObjective(objective);
    if(ownsCells) { block.setType("minecraft:air"); floor.setType("minecraft:air"); }
    if(ownsCells) dim.runCommand("tickingarea remove re12_block");
    console.warn("RE12_BLOCK_DONE");
  }
});
