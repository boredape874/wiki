import { EntityInventoryComponent, ItemStack, system, world } from "@minecraft/server";

const PACK_VERSION = "v1.0.0";
const TEST_ITEM = "bwiki:container_button_probes_test";
const STORE = "bwiki:container_button_probes_v1";
const TAG = "bwiki_cbp";
const SPACING = 5;
const FILL_ITEM = "minecraft:diamond";
const FILL_COUNT = 16;
const TRADER = "minecraft:wandering_trader";

const STATIONS = [
  ["stonecutter", { block: "minecraft:stonecutter_block" }],
  ["crafter", { block: "minecraft:crafter" }],
  ["crafting_table", { block: "minecraft:crafting_table" }],
  ["chest", { block: "minecraft:chest" }],
  ["large_chest", { block: "minecraft:chest", pair: true }],
  ["barrel", { block: "minecraft:barrel" }],
  ["ender_chest", { block: "minecraft:ender_chest" }],
  ["shulker_box", { block: "minecraft:undyed_shulker_box" }],
  ["hopper", { block: "minecraft:hopper" }],
  ["dispenser", { block: "minecraft:dispenser" }],
  ["dropper", { block: "minecraft:dropper" }],
  ["furnace", { block: "minecraft:furnace" }],
  ["blast_furnace", { block: "minecraft:blast_furnace" }],
  ["smoker", { block: "minecraft:smoker" }],
  ["brewing_stand", { block: "minecraft:brewing_stand" }],
  ["anvil", { block: "minecraft:anvil" }],
  ["enchanting_table", { block: "minecraft:enchanting_table" }],
  ["grindstone", { block: "minecraft:grindstone" }],
  ["smithing_table", { block: "minecraft:smithing_table" }],
  ["loom", { block: "minecraft:loom" }],
  ["cartography_table", { block: "minecraft:cartography_table" }],
  ["beacon", { block: "minecraft:beacon" }],
  ["chest_minecart", { entity: "minecraft:chest_minecart", floor: "minecraft:rail" }],
  ["hopper_minecart", { entity: "minecraft:hopper_minecart", floor: "minecraft:rail" }],
  ["entity_box_27", { entity: "bwiki:container_button_probes_box" }],
  ["entity_box_54", { entity: "bwiki:container_button_probes_box_large" }],
  ["wandering_trader", { entity: TRADER }],
];

let origin;

const say = (text) => world.sendMessage(`[Container Button Probes ${PACK_VERSION}] ${text}`);
const dimension = () => world.getDimension(origin.dimension);
const spot = (index) => ({ x: origin.x + index * SPACING, y: origin.y, z: origin.z });
const center = ({ x, y, z }) => ({ x: x + 0.5, y, z: z + 0.5 });
const nearby = (index) => dimension().getEntities({ tags: [TAG], location: center(spot(index)), maxDistance: 2 });

function containerAt(index) {
  const [, { entity }] = STATIONS[index];
  const holder = entity ? nearby(index)[0] : dimension().getBlock(spot(index));
  return holder?.getComponent(EntityInventoryComponent.componentId)?.container;
}

function holdStill(trader) {
  trader.addEffect("slowness", 20000000, { amplifier: 255, showParticles: false });
  system.runTimeout(() => {
    for (const llama of dimension().getEntities({ type: "minecraft:trader_llama" })) llama.remove();
  }, 5);
}

function build(index) {
  const [, { block, pair, entity, floor }] = STATIONS[index];
  const at = spot(index);
  if (block) {
    dimension().getBlock(at).setType(block);
    if (pair) dimension().getBlock({ ...at, x: at.x + 1 }).setType(block);
    return;
  }
  for (const old of nearby(index)) old.remove();
  if (floor) dimension().getBlock(at).setType(floor);
  const spawned = dimension().spawnEntity(entity, center(at));
  spawned.addTag(TAG);
  if (entity === TRADER) holdStill(spawned);
}

function place(player) {
  const { x, y, z } = player.location;
  origin = { dimension: player.dimension.id, x: Math.floor(x), y: Math.floor(y), z: Math.floor(z) + 3 };
  world.setDynamicProperty(STORE, JSON.stringify(origin));
  say(`stations: ${STATIONS.map(([name], index) => `${index} ${name}`).join(", ")}`);
}

function go(player, index) {
  const at = center(spot(index));
  player.teleport({ x: at.x, y: at.y, z: at.z - 2 }, { rotation: { x: 32, y: 0 } });
  system.runTimeout(() => {
    build(index);
    say(`ready ${index} ${STATIONS[index][0]}`);
  }, 20);
}

function fill(index, full) {
  const container = containerAt(index);
  if (!container) return say(`fill ${index} no container`);
  for (let slot = 0; slot < Math.min(container.size, 9); slot++) {
    container.setItem(slot, full ? new ItemStack(FILL_ITEM, FILL_COUNT) : undefined);
  }
  say(`fill ${index} ${full ? "items" : "empty"} size ${container.size}`);
}

world.afterEvents.worldLoad.subscribe(() => {
  const saved = world.getDynamicProperty(STORE);
  if (saved) origin = JSON.parse(saved);
});

world.afterEvents.itemUse.subscribe(({ source, itemStack }) => {
  if (itemStack?.typeId === TEST_ITEM) place(source);
});

system.afterEvents.scriptEventReceive.subscribe(({ id, sourceEntity, message }) => {
  if (id !== "bwiki:cbp" || sourceEntity?.typeId !== "minecraft:player") return;
  const [command, argument] = message.trim().split(/\s+/);
  const index = Number(argument);
  if (command === "place") return place(sourceEntity);
  if (!origin || !STATIONS[index]) return say("use the test item first, then pass a station number");
  if (command === "go") go(sourceEntity, index);
  if (command === "fill") fill(index, true);
  if (command === "empty") fill(index, false);
});
