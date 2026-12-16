import { system, world } from "@minecraft/server";

const PACK_VERSION = "v1.0.0";
const EVENTS = {
  playerButtonInput: (e) => `${e.button} ${e.newButtonState}`,
  playerHotbarSelectedSlotChange: (e) => `${e.previousSlotSelected} -> ${e.newSlotSelected}`,
  playerInventoryItemChange: (e) => `slot ${e.slot}`,
  playerInputModeChange: (e) => `${e.previousInputModeUsed} -> ${e.newInputModeUsed}`,
  playerEmote: (e) => e.personaPieceId,
  playerSwingStart: (e) => e.swingSource,
  blockContainerOpened: (e) => e.block?.typeId,
  blockContainerClosed: (e) => e.block?.typeId,
  entityContainerOpened: (e) => e.entity?.typeId,
  entityContainerClosed: (e) => e.entity?.typeId,
};

let watching = false;

function report(name, describe) {
  return (event) => {
    if (!watching) return;
    world.sendMessage(`[Screen Signal ${system.currentTick}] ${name} ${describe(event) ?? ""}`);
  };
}

for (const [name, describe] of Object.entries(EVENTS)) {
  const signal = world.afterEvents[name];
  if (signal) signal.subscribe(report(name, describe));
  else console.warn(`[Screen Signal] ${name} is not available`);
}

function toggle(player) {
  watching = !watching;
  player.sendMessage(`[Screen Signal ${PACK_VERSION}] watch ${watching ? "on" : "off"}`);
}

world.afterEvents.itemUse.subscribe(({ source, itemStack }) => {
  if (itemStack?.typeId === "bwiki:screen_signal_test") toggle(source);
});
system.afterEvents.scriptEventReceive.subscribe(({ id, sourceEntity }) => {
  if (id === "bwiki:screen_signal" && sourceEntity?.typeId === "minecraft:player") toggle(sourceEntity);
});
