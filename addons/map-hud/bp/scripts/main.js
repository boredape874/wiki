import { EquipmentSlot, ItemStack, system, world } from "@minecraft/server";
import { covers, frame, mapCenter, mapIdBetween } from "./map-id.js";

const PACK_VERSION = "v1.0.0";
const TEST_ITEM = "bwiki:map_hud_test";
const MAP = "minecraft:filled_map";
const STORE = "bwiki:map_hud_v1";
const INTERVAL = 4;
const ATTEMPTS = 5;
const users = new Map();

const say = (player, text) => player.sendMessage(`[Map HUD ${PACK_VERSION}] ${text}`);
const offhand = (player) => player.getComponent("minecraft:equippable").getEquipmentSlot(EquipmentSlot.Offhand);
const title = (player, text, stayDuration) => player.onScreenDisplay.setTitle(text, { fadeInDuration: 0, stayDuration, fadeOutDuration: 0 });

function nextEntityId(player) {
  const probe = player.dimension.spawnEntity("minecraft:armor_stand", player.location);
  const id = BigInt(probe.id);
  probe.remove();
  return id;
}

async function createMap(player) {
  const container = player.getComponent("minecraft:inventory").container;
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    const slot = container.firstEmptySlot();
    if (slot === undefined) return undefined;
    const before = nextEntityId(player);
    const origin = { ...player.location };
    container.setItem(slot, new ItemStack(MAP));
    await system.waitTicks(2);
    const id = mapIdBetween(before, nextEntityId(player));
    const item = container.getItem(slot);
    container.setItem(slot);
    if (id === undefined || item?.typeId !== MAP) continue;
    offhand(player).setItem(item);
    return { id: String(id), dimension: player.dimension.id, x: mapCenter(origin.x), z: mapCenter(origin.z), attempt };
  }
  return undefined;
}

function stop(player) {
  if (!users.delete(player.id)) return;
  if (offhand(player).getItem()?.typeId === MAP) offhand(player).setItem();
  player.setDynamicProperty(STORE);
  title(player, " ", 1);
}

async function renew(player, state) {
  state.busy = true;
  const map = await createMap(player);
  state.busy = false;
  if (!users.has(player.id)) return;
  if (!map) {
    stop(player);
    return say(player, "could not work out the map ID");
  }
  state.map = map;
  player.setDynamicProperty(STORE, JSON.stringify(map));
  say(player, `map ${map.id} center ${map.x},${map.z} attempt ${map.attempt}`);
}

function start(player) {
  const held = offhand(player).getItem();
  const saved = player.getDynamicProperty(STORE);
  if (held && !(held.typeId === MAP && saved)) return say(player, "empty the offhand slot first");
  users.set(player.id, { map: held ? JSON.parse(saved) : undefined, busy: false });
}

function run(player, mode) {
  if (mode === "off") return stop(player);
  if (mode === "on" && !users.has(player.id)) start(player);
}

world.afterEvents.itemUse.subscribe(({ source, itemStack }) => {
  if (itemStack?.typeId === TEST_ITEM) system.run(() => run(source, users.has(source.id) ? "off" : "on"));
});

system.afterEvents.scriptEventReceive.subscribe(({ id, sourceEntity, message }) => {
  if (id === "bwiki:maphud" && sourceEntity?.typeId === "minecraft:player") run(sourceEntity, message.trim());
});

world.afterEvents.playerLeave.subscribe(({ playerId }) => users.delete(playerId));

system.runInterval(() => {
  for (const player of world.getAllPlayers()) {
    const state = users.get(player.id);
    if (!state || state.busy) continue;
    if (!state.map || !covers(state.map, player.dimension.id, player.location)) {
      renew(player, state).catch((error) => {
        users.delete(player.id);
        console.warn(`[Map HUD] ${error}`);
      });
      continue;
    }
    title(player, frame(state.map, player.location), 20);
  }
}, INTERVAL);
