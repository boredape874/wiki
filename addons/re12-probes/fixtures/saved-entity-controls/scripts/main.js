import { system, world } from "@minecraft/server";
import { spawnSimulatedPlayer } from "@minecraft/server-gametest";

const report = (kind, value) => console.warn(`SAVED_ROW ${JSON.stringify({ kind, ...value })}`);
const overworld = () => world.getDimension("overworld");

const near = (type, x) => overworld().getEntities({ type, location: { x: x + 0.5, y: 200, z: 4.5 }, maxDistance: 30 });

const place = (name, x) => world.structureManager.place(`re12:saved_${name}`, overworld(), { x, y: 200, z: 4 });

const describe = (entity) => {
  const health = entity.getComponent("minecraft:health");
  return { box: entity.getAABB?.(), health: health?.currentValue, max: health?.effectiveMax };
};

const slime = async (name, x) => {
  overworld().runCommand(`fill ${x - 1} 199 3 ${x + 1} 199 5 stone`);
  place(name, x);
  await system.waitTicks(2);
  const found = near("minecraft:slime", x);
  report("slime", { name, count: found.length, entities: found.map(describe) });
  found.forEach((entity) => entity.remove());
  await system.waitTicks(5);
};

const clouds = async () => {
  place("cloud_short", 2);
  await system.waitTicks(2);
  const short = near("minecraft:area_effect_cloud", 2)[0];
  place("cloud_long", 2);
  await system.waitTicks(2);
  const long = near("minecraft:area_effect_cloud", 2).find((entity) => entity.id !== short?.id);
  for (const ticks of [20, 80, 1200]) {
    await system.waitTicks(ticks);
    report("cloud", { waited: ticks, shortSeen: !!short, short: !!short?.isValid, longSeen: !!long, long: !!long?.isValid });
  }
};

const attack = async (player, name, x) => {
  overworld().runCommand(`fill ${x - 1} 199 3 ${x + 1} 199 5 stone`);
  place(name, x);
  await system.waitTicks(2);
  const pig = near("minecraft:pig", x)[0];
  const signals = [];
  const hit = world.afterEvents.entityHitEntity.subscribe((event) => event.hitEntity.id === pig?.id && signals.push("hit"));
  const hurt = world.afterEvents.entityHurt.subscribe((event) => event.hurtEntity.id === pig?.id && signals.push("hurt"));
  player.teleport({ x: x + 0.5, y: 200, z: 3.2 }, { facingLocation: pig.location });
  await system.waitTicks(5);
  const before = describe(pig).health;
  const returned = player.attackEntity(pig);
  await system.waitTicks(10);
  report("attack", { name, returned, before, after: pig.isValid ? describe(pig).health : null, signals, mode: player.getGameMode() });
  world.afterEvents.entityHitEntity.unsubscribe(hit);
  world.afterEvents.entityHurt.unsubscribe(hurt);
  if (pig.isValid) pig.remove();
};

const run = async () => {
  const player = spawnSimulatedPlayer({ dimension: overworld(), x: 2.5, y: 200, z: 2.5 }, "SavedProbe", "Survival");
  overworld().runCommand("fill -2 199 0 24 199 8 stone");
  await system.waitTicks(20);
  await slime("slime_1", 12);
  await slime("slime_4", 12);
  await attack(player, "pig_open", 8);
  await attack(player, "pig_saved", 8);
  await clouds();
  await slime("slime_80", 12);
};

system.afterEvents.scriptEventReceive.subscribe(({ id }) => {
  if (id !== "saved:run") return;
  run()
    .catch((error) => report("error", { message: String(error) }))
    .then(() => report("done", {}));
});
