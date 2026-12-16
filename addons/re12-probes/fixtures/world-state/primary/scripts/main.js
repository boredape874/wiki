import { system, world } from "@minecraft/server";

const record = (name, result) => console.warn("STATE_RESULT " + JSON.stringify({ name, result }));
const wait = ticks => new Promise(resolve => system.runTimeout(resolve, ticks));

world.afterEvents.weatherChange.subscribe(event => {
  record("weatherChange", { tick: system.currentTick, dimension: event.dimension, previous: event.previousWeather, current: event.newWeather });
});

system.afterEvents.scriptEventReceive.subscribe(async event => {
  if (event.id !== "re12:state" || event.sourceType !== "Server") return;
  const dim = world.getDimension("overworld");
  const run = command => dim.runCommand(command);
  function commandResult(command) {
    try { record("command", { command, successCount: run(command).successCount }); }
    catch (error) { record("command", { command, error: error.name, message: error.message }); }
  }
  const cycle = event.message === "cycle-true" || event.message === "cycle-false" || event.message === "cycle";
  const requestedRule = event.message === "cycle-true";
  const mode = cycle ? "doWeatherCycle=" + requestedRule : "default";
  const rules = cycle ? world.gameRules : undefined;
  const originalRule = rules?.doWeatherCycle;
  if (cycle && typeof originalRule !== "boolean") throw Error("Cannot read doWeatherCycle");

  try {
    if (rules) rules.doWeatherCycle = requestedRule;
    record("weatherStart", { mode, originalRule, tick: system.currentTick, durationSeconds: 60 });
    for (const [index, weather] of ["clear", "rain", "thunder", "clear"].entries()) {
      const commandTick = system.currentTick;
      commandResult("weather " + weather + " 60");
      record("weatherCommand", { mode, index, requested: weather, commandTick, durationSeconds: 60 });
      await wait(2);
      const query = run("weather query");
      record("weather", { mode, requested: weather, getter: typeof dim.getWeather, queryCount: query.successCount, observedTick: system.currentTick });
    }
    if (cycle) {
      record("weatherWindow", { mode, startTick: system.currentTick, durationTicks: 1200 });
      await wait(1200);
      record("weatherWindowEnd", { mode, tick: system.currentTick });
    }
  } finally {
    if (rules) {
      rules.doWeatherCycle = originalRule;
      record("weatherRuleRestored", { mode, value: rules.doWeatherCycle, tick: system.currentTick });
    }
  }
  if (cycle) return;
  run("scoreboard objectives add re12_state dummy");
  run("scoreboard players set probe re12_state 1");
  for (const condition of [1, 2]) commandResult("execute if score probe re12_state matches " + condition + " run scoreboard players add probe re12_state 0");
  commandResult("scoreboard players");
  run("tickingarea add 0 200 0 15 200 15 re12_state");
  await wait(60);
  dim.getBlock({ x: 8, y: 199, z: 8 }).setType("minecraft:stone");
  const stand = dim.spawnEntity("minecraft:armor_stand", { x: 8.5, y: 200, z: 8.5 });
  for (const [yaw, pitch] of [[0, 0], [90, 0], [0, 90], [0, -90]]) {
    stand.setRotation({ x: pitch, y: yaw });
    const view = stand.getViewDirection();
    const horizontal = Math.hypot(view.x, view.z);
    record("view", { yaw, pitch, view, horizontal, normalizedX: String(view.x / horizontal), normalizedZ: String(view.z / horizontal) });
    if (pitch === 0) {
      for (const [label, lateral] of [["left", 1], ["right", -1]]) {
        const tag = "re12_lateral";
        run("execute positioned 8.5 200 8.5 rotated " + yaw + " 0 run summon armor_stand ^" + lateral + " ^ ^2");
        const target = dim.getEntities({ type: "minecraft:armor_stand", location: stand.location, maxDistance: 3 }).find(entity => entity.id !== stand.id && !entity.hasTag(tag));
        target.addTag(tag);
        const dx = target.location.x - stand.location.x, dz = target.location.z - stand.location.z;
        record("side", { yaw, label, dx, dz, radians: Math.atan2(view.x * dz - view.z * dx, view.x * dx + view.z * dz) });
      }
    }
  }
  world.setDynamicProperty("re12:shared", "primary");
  run("scriptevent re12:peer seed");
  await wait(5);
  record("primaryBefore", { value: world.getDynamicProperty("re12:shared") });
  world.clearDynamicProperties();
  record("primaryAfter", { present: world.getDynamicProperty("re12:shared") !== undefined });
  run("scriptevent re12:peer read");
  await wait(5);
  record("done", {});
});
