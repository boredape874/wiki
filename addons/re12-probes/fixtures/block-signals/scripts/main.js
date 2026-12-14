import { BlockPermutation, GameMode, system, world } from "@minecraft/server";
import { spawnSimulatedPlayer } from "@minecraft/server-gametest";

const state = "re12:alternate";
const wait = ticks => new Promise(resolve => system.runTimeout(resolve, ticks));
let phase = "idle";
const log = (kind, values) => console.warn("RE12_SIGNAL " + JSON.stringify({phase, kind, ...values}));
system.beforeEvents.startup.subscribe(({blockComponentRegistry: registry}) => {
  registry.registerCustomComponent("re12:registered", {});
  for (const name of ["root", "variant"]) {
    registry.registerCustomComponent("re12:" + name, {
      onBreak(e) {
        log("break", {name, previous: e.brokenBlockPermutation.getState(state), current: e.block.typeId});
      },
      onRedstoneUpdate(e) { log("power", {name, powerLevel: e.powerLevel}); }
    });
  }
});
system.afterEvents.scriptEventReceive.subscribe(async event => {
  if (event.id !== "re12:signals" || event.sourceType !== "Server" || phase !== "idle") return;
  const dim = world.getDimension("overworld");
  let player;
  try {
    phase = "setup";
    dim.runCommand("tickingarea add circle 6 200 6 1 re12_signals true");
    await wait(40);
    const target = dim.getBlock({x:6,y:201,z:6});
    const floor = dim.getBlock({x:6,y:200,z:5});
    const source = dim.getBlock({x:7,y:201,z:6});
    if (![target,floor,source].every(b => b?.isAir)) throw Error("Expected empty fixture cells");
    floor.setType("minecraft:stone");
    player = spawnSimulatedPlayer({dimension:dim,x:6.5,y:201,z:5.5},"RE12Signals",GameMode.Creative);
    await wait(10);
    for (const alternate of [false,true,true,false]) {
      phase = alternate ? "variant" : "base";
      target.setPermutation(BlockPermutation.resolve("re12:signal_block",{[state]:alternate}));
      await wait(5);
      source.setType("minecraft:redstone_block"); await wait(5);
      source.setType("minecraft:air"); await wait(5);
      log("request",{alternate,accepted:player.breakBlock(target.location)});
      await wait(8); player.stopBreakingBlock();
      log("settled",{current:target.typeId});
    }
    floor.setType("minecraft:air");
  } catch (error) { log("error",{message:String(error)}); }
  finally {
    if(player) player.disconnect();
    dim.runCommand("tickingarea remove re12_signals");
    phase = "idle";
    console.warn("RE12_SIGNALS_DONE");
  }
});
