import { BlockPermutation, EquipmentSlot, ItemStack, system, world } from "@minecraft/server";

const say = (...parts) => world.sendMessage(`${system.currentTick} ${parts.join(" ")}`);
const overworld = () => world.getDimension("overworld");
const spawn = (id, x, y, z) => {
  const entity = overworld().spawnEntity(id, { x, y, z });
  entity.addTag("cgp");
  return entity;
};
const every = (ticks, step) => {
  let count = 0;
  const run = system.runInterval(() => {
    step(count++);
    if (count >= ticks) system.clearRun(run);
  });
};
const speed = ({ x, y, z }) => Math.hypot(x, y, z).toFixed(3);

const scenes = {
  clear(player) {
    player.camera.clear();
    player.playAnimation("animation.cgp.player.none", { controller: "cgp" });
  },
  hold(player, id, slot = "Mainhand") {
    player.getComponent("equippable").setEquipment(EquipmentSlot[slot], new ItemStack(id, 1));
  },
  gauge: (player, name) =>
    player.playAnimation(`animation.cgp.player.${name}`, { controller: "cgp", stopExpression: "0" }),
  target: (player, distance = 4) => spawn("cgp:target", player.location.x, -60, player.location.z + Number(distance)),
  rider(player, distance) {
    const seat = spawn("cgp:seat", player.location.x, -60, player.location.z + Number(distance));
    seat.getComponent("minecraft:rideable").addRider(spawn("cgp:rider", seat.location.x, -60, seat.location.z));
  },
  push(player, strength) {
    player.applyKnockback({ x: 0, z: Number(strength) }, 0.1);
    every(10, () => say("speed", (Number(speed(player.getVelocity())) * 20).toFixed(1)));
  },
  pair() {
    const pair = spawn("cgp:pair", 0.5, -60, 405.5);
    every(400, (count) => pair.triggerEvent(`cgp:look${count % 2}`));
  },
  hop() {
    const target = spawn("cgp:target", -2.5, -60, 405.5);
    every(50, (count) => system.runTimeout(() => target.teleport({ x: count % 2 ? -2.5 : 3.5, y: -60, z: 405.5 }), count * 7));
  },
  respawn() {
    let target;
    every(50, (count) => system.runTimeout(() => {
      target?.remove();
      target = spawn("cgp:target", count % 2 ? -2.5 : 3.5, -60, 405.5);
    }, count * 7));
  },
  shove() {
    const target = spawn("cgp:target", -6.5, -60, 405.5);
    every(60, () => target.applyImpulse({ x: 0.1, y: 0, z: 0 }));
  },
  glidepast() {
    const target = spawn("cgp:target", -6.5, -60, 405.5);
    every(60, (count) => target.teleport({ x: -6.5 + count * 0.2, y: -60, z: 405.5 }));
  },
  carry: (player, ticks, step) => every(Number(ticks), (count) =>
    player.teleport({ x: -7 + count * Number(step) % 14, y: -60, z: 400.5 }, { rotation: { x: 0, y: 0 } })),
  dragon(_, distance) {
    const dragon = spawn("minecraft:ender_dragon", 2.5, -60, 400.5 + Number(distance));
    every(120, (count) => count % 20 || say("dragon", ...Object.values(dragon.location).map((value) => value.toFixed(1))));
    spawn("cgp:target", -1.5, -60, 400.5 + Number(distance));
  },
  particle: (player, id) => player.dimension.spawnParticle(id, { x: 0.5, y: -59, z: 403.5 }),
  bulk(_, size) {
    const stone = BlockPermutation.resolve("minecraft:stone");
    const started = Date.now();
    let placed = 0;
    for (let y = -20; y < 20; y++) {
      for (let x = 0; x < Number(size); x++) {
        for (let z = 0; z < Number(size); z++, placed++) {
          overworld().getBlock({ x: 20 + x, y, z: 400 + z }).setPermutation(stone);
        }
      }
    }
    say("placed", placed, "in", Date.now() - started, "ms");
  },
  slots(player) {
    let last = player.selectedSlotIndex;
    every(400, () => {
      const slot = player.selectedSlotIndex;
      if (slot !== last) say("slot", last, slot);
      last = slot;
    });
  },
  glide(player, push) {
    every(60, (count) => {
      player.applyImpulse({ x: 0, y: 0, z: Number(push) });
      if (count % 10 === 0) say("gliding", player.isGliding, "speed", speed(player.getVelocity()));
    });
  },
  signs(_, ticks) {
    const cells = Array.from({ length: 49 }, (_, index) => ({ x: index % 7 - 3, y: Math.floor(index / 7) - 59, z: 409 }));
    for (const cell of cells) {
      overworld().getBlock(cell).setPermutation(BlockPermutation.resolve("minecraft:wall_sign", { facing_direction: 2 }));
    }
    every(Number(ticks), (count) => {
      if (count % 8) return;
      const line = String.fromCharCode(65 + count / 8 % 26).repeat(9);
      for (const cell of cells) overworld().getBlock(cell).getComponent("minecraft:sign").setText(Array(4).fill(line).join("\n"));
    });
  },
  orbit: (player, preset) => player.runCommand(`camera @s set ${preset}`),
  title(player, size) {
    const result = player.runCommand(`titleraw @s actionbar {"rawtext":[{"text":"${"a".repeat(Number(size))}"}]}`);
    say("title", result.successCount);
  },
  log: (_, ...parts) => say(...parts),
};

system.afterEvents.scriptEventReceive.subscribe(({ id, message }) => {
  const [scope, name] = id.split(":");
  if (scope !== "cgp") return;
  if (name === "clear") for (const entity of overworld().getEntities({ tags: ["cgp"] })) entity.remove();
  scenes[name](world.getAllPlayers()[0], ...message.split(" ").filter(Boolean));
});

const cooldowns = (player) => ["cgp_attack", "cgp_use"].map((category) => player.getItemCooldown(category)).join("/");
for (const name of ["itemStartUse", "itemCompleteUse", "itemReleaseUse", "itemUse"]) {
  world.afterEvents[name].subscribe(({ source, itemStack }) =>
    system.run(() => say(name, itemStack?.typeId, "cooldown", cooldowns(source))));
}
world.afterEvents.playerSwingStart.subscribe(({ player }) => system.run(() => say("swing cooldown", cooldowns(player))));
world.afterEvents.entityHurt.subscribe(({ hurtEntity, damage, damageSource }) =>
  say("hurt", hurtEntity.typeId, damage.toFixed(2), damageSource.cause));
system.runInterval(() => {
  for (const rider of overworld().getEntities({ type: "cgp:rider" })) {
    const riding = Boolean(rider.getComponent("minecraft:riding"));
    if (rider.getDynamicProperty("riding") !== riding) say("rider riding", riding);
    rider.setDynamicProperty("riding", riding);
  }
});
