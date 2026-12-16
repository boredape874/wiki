import { BlockPermutation, system, world } from "@minecraft/server";
import { read, signal } from "./signal.js";

const PACK_VERSION = "v1.0.0";
const TEST_ITEM = "bwiki:block_buttons_test";
const STORE = "bwiki:block_buttons_v1";
const CRAFTER = { x: 0, z: 3 };
const COMPARATOR = { x: 1, z: 3 };
const WIRE = { x: 2, z: 3 };
const STONECUTTER = { x: -2, z: 3 };

let station;
let state = signal();

const at = ({ x, z }) => ({ x: station.x + x, y: station.y, z: station.z + z });
const block = (offset) => world.getDimension(station.dimension).getBlock(at(offset));
const say = (text) => world.sendMessage(`[Block Buttons ${PACK_VERSION}] ${text}`);

function clear() {
  if (!station) return;
  for (const offset of [WIRE, COMPARATOR, CRAFTER, STONECUTTER]) block(offset)?.setType("minecraft:air");
  station = undefined;
  world.setDynamicProperty(STORE);
}

function place(player) {
  clear();
  const { x, y, z } = player.location;
  station = { dimension: player.dimension.id, x: Math.floor(x), y: Math.floor(y), z: Math.floor(z) };
  block(CRAFTER).setType("minecraft:crafter");
  block(COMPARATOR).setPermutation(BlockPermutation.resolve("minecraft:unpowered_comparator", { "minecraft:cardinal_direction": "west" }));
  block(WIRE).setType("minecraft:redstone_wire");
  block(STONECUTTER).setType("minecraft:stonecutter_block");
  state = signal();
  world.setDynamicProperty(STORE, JSON.stringify(station));
  say("placed a crafter and a stonecutter 3 blocks south");
}

world.afterEvents.worldLoad.subscribe(() => {
  const saved = world.getDynamicProperty(STORE);
  if (saved) station = JSON.parse(saved);
});

world.afterEvents.itemUse.subscribe(({ source, itemStack }) => {
  if (itemStack?.typeId === TEST_ITEM) system.run(() => place(source));
});

system.afterEvents.scriptEventReceive.subscribe(({ id, sourceEntity, message }) => {
  if (id !== "bwiki:blockbuttons" || sourceEntity?.typeId !== "minecraft:player") return;
  if (message.trim() === "off") clear();
  if (message.trim() === "on") place(sourceEntity);
});

system.runInterval(() => {
  if (!station) return;
  const power = block(WIRE)?.getRedstonePower();
  if (power === undefined) return;
  const button = read(state, power, system.currentTick);
  if (button) say(`crafter button ${button} tick ${system.currentTick}`);
}, 1);
