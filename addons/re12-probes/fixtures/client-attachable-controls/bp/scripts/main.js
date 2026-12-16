import { EquipmentSlot, ItemStack, system, world } from "@minecraft/server";

const say = (...parts) => world.sendMessage(parts.join(" "));
const scenes = {
  clear(player) {
    player.camera.clear();
    player.runCommand("playanimation @s animation.cac.player.none none 0 \"1\"");
    for (const slot of Object.values(EquipmentSlot)) player.getComponent("equippable").setEquipment(slot);
  },
  view(player, x, y, z) {
    const { location } = player;
    player.camera.setCamera("minecraft:free", {
      location: { x: location.x + Number(x), y: location.y + Number(y), z: location.z + Number(z) },
      facingLocation: { x: location.x, y: location.y + 1, z: location.z },
    });
  },
  hold(player, id, slot = "Mainhand") {
    player.getComponent("equippable").setEquipment(slot, new ItemStack(id));
  },
  set(player, synced, local) {
    player.setProperty("cac:synced", Number(synced));
    player.setProperty("cac:local", Number(local));
  },
  ramp(player) {
    const start = system.currentTick;
    const run = system.runInterval(() => {
      const elapsed = system.currentTick - start;
      player.setProperty("cac:smooth", elapsed);
      if (elapsed >= 400) system.clearRun(run);
    });
  },
  cool: (player, category, ticks) => player.startItemCooldown(category, Number(ticks)),
  left: (player, category) => say(category, player.getItemCooldown(category)),
  anim(player, name) {
    player.playAnimation(name.includes(".") ? name : `animation.cac.player.${name}`, { controller: "cac", stopExpression: "0" });
  },
  box(player) {
    const { extent } = player.getAABB?.() ?? {};
    say("box", extent?.x, extent?.y);
  },
  log: (_, ...parts) => say(system.currentTick, ...parts),
};

system.afterEvents.scriptEventReceive.subscribe(({ id, message }) => {
  const [scope, name] = id.split(":");
  if (scope === "cac") scenes[name](world.getAllPlayers()[0], ...message.split(" ").filter(Boolean));
});
