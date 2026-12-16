import { system, world } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { VARIANTS, titleFor } from "./variants.js";

const PACK_VERSION = "v1.0.0";
const TEST_ITEM = "bwiki:ui_cost_lab_test";
const names = Object.keys(VARIANTS);
const nextIndex = new Map();

function open(player, name) {
  const code = VARIANTS[name];
  if (!code) return;
  player.sendMessage(`[UI Cost Lab ${PACK_VERSION}] ${name}`);
  new ActionFormData()
    .title(titleFor(code))
    .body("")
    .button("Close")
    .show(player)
    .catch((error) => console.warn(`[UI Cost Lab] ${error}`));
}

world.afterEvents.itemUse.subscribe(({ source, itemStack }) => {
  if (itemStack?.typeId !== TEST_ITEM) return;
  const index = nextIndex.get(source.id) ?? 0;
  nextIndex.set(source.id, (index + 1) % names.length);
  system.run(() => open(source, names[index]));
});

system.afterEvents.scriptEventReceive.subscribe(({ id, sourceEntity, message }) => {
  if (id === "bwiki:cost" && sourceEntity?.typeId === "minecraft:player") system.runTimeout(() => open(sourceEntity, message.trim()), 10);
});

world.afterEvents.playerLeave.subscribe(({ playerId }) => nextIndex.delete(playerId));
