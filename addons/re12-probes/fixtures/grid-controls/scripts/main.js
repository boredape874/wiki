import { system, world } from "@minecraft/server";

const wait = ticks => new Promise(resolve => system.runTimeout(resolve, ticks));
const record = (name, result) => console.warn("GRID_RESULT " + JSON.stringify({ name, result }));

system.afterEvents.scriptEventReceive.subscribe(async event => {
  if (event.id !== "re12:grid" || event.sourceType !== "Server") return;
  const dimension = world.getDimension("overworld");
  dimension.runCommand("tickingarea add -16 200 -16 16 200 16 re12_grid");
  await wait(60);
  function set(x, y, z, block) {
    dimension.getBlock({ x, y, z }).setType("minecraft:" + block);
  }
  set(6, 200, 0, "stone");
  for (const boundary of [-4, 4]) {
    set(boundary - 1, 200, 0, "stone");
    set(boundary, 200, 0, "dirt");
    for (const delta of [-0.01, 0, 0.01]) {
      const x = boundary + delta;
      const success = dimension.runCommand("execute positioned " + x + " 200.5 0.5 if blocks ~ ~ ~ ~ ~ ~ 6 200 0 all run testforblock 6 200 0 stone").successCount;
      record("boundary", { x, success });
    }
  }
  set(0, 200, 2, "stone");
  set(-2, 200, 0, "dirt");
  set(0, 198, 0, "dirt");
  for (const [yaw, pitch] of [[0, 0], [90, 0], [0, 90]]) {
    for (const coord of ["~ ~ ~2", "^ ^ ^2"]) {
      const success = dimension.runCommand("execute positioned 0.5 200.5 0.5 rotated " + yaw + " " + pitch + " if blocks " + coord + " " + coord + " 6 200 0 all run testforblock 6 200 0 stone").successCount;
      record("rotation", { yaw, pitch, coord, success });
    }
  }
  const keys = [];
  for (const name in world.afterEvents) keys.push(name);
  record("enumeration", { keys: keys.sort(), directlyAccessible: typeof world.afterEvents.entitySpawn.subscribe });
  try {
    record("constructor", { value: new Function("return 2 + 3")() });
  } catch (error) {
    record("constructor", { name: error.name, message: error.message });
  }
  record("ordinaryFunction", { value: (() => 2 + 3)() });
  set(8, 199, 0, "stone");
  const cow = dimension.spawnEntity("minecraft:cow", { x: 8.5, y: 200, z: 0.5 });
  const health = cow.getComponent("minecraft:health");
  const start = system.currentTick;
  for (let i = 0; i < 20; i++) {
    const before = health.currentValue;
    const accepted = cow.applyDamage(1);
    record("damage", { elapsed: system.currentTick - start, before, accepted, after: health.currentValue });
    await wait(1);
  }
  record("done", {});
});
