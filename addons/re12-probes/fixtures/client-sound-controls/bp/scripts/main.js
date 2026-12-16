import { ItemStack, system, world } from "@minecraft/server";

const scenes = {
  music: (player, track, fade, loop, volume) => player.playMusic(`csc.${track}`, { fade: Number(fade), loop: loop === "true", volume: Number(volume) }),
  stop: (player) => player.stopMusic(),
  give: (player, id) => player.getComponent("inventory").container.setItem(0, new ItemStack(id, 1)),
  disc(player, id, dx, dz) {
    const { x, y, z } = player.location;
    const block = player.dimension.getBlock({ x: Math.floor(x) + Number(dx), y: Math.floor(y), z: Math.floor(z) + Number(dz) });
    block.setType("minecraft:jukebox");
    block.getComponent("minecraft:record_player").setRecord(id, true);
  },
};

system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity }) => {
  try {
    scenes[id.slice(4)](sourceEntity, ...message.split(" ").filter(Boolean));
  } catch (error) {
    world.sendMessage(`${id} ${error}`);
  }
}, { namespaces: ["csc"] });
