import { system, world } from "@minecraft/server";

const PACK_VERSION = "v1.0.0";
const watched = new Map();

function log(player, text) {
  player.sendMessage(`[Inventory Buttons +${system.currentTick - watched.get(player.id)}] ${text}`);
}

function toggle(player) {
  if (watched.delete(player.id)) return player.sendMessage(`[Inventory Buttons ${PACK_VERSION}] watch off`);
  watched.set(player.id, system.currentTick);
  player.sendMessage(`[Inventory Buttons ${PACK_VERSION}] watch on. Open the inventory and press the buttons on the left.`);
}

const report = (state) => ({ entity }) => {
  if (entity?.typeId === "minecraft:player" && watched.has(entity.id)) log(entity, `inventory ${state}`);
};

world.afterEvents.entityContainerOpened.subscribe(report("opened"));
world.afterEvents.entityContainerClosed.subscribe(report("closed"));
world.afterEvents.playerInventoryItemChange.subscribe(({ player, slot }) => {
  if (watched.has(player.id)) log(player, `item changed in slot ${slot}`);
});
world.afterEvents.playerLeave.subscribe(({ playerId }) => watched.delete(playerId));
world.afterEvents.itemUse.subscribe(({ source, itemStack }) => {
  if (itemStack?.typeId === "bwiki:inventory_buttons_test") toggle(source);
});
system.afterEvents.scriptEventReceive.subscribe(({ id, sourceEntity }) => {
  if (id === "bwiki:inventory_buttons" && sourceEntity?.typeId === "minecraft:player") toggle(sourceEntity);
});
