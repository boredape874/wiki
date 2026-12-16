import { BlockPermutation, ItemStack, system, world } from "@minecraft/server";

const say = (...parts) => world.sendMessage(`${system.currentTick} ${parts.join(" ")}`);
const overworld = () => world.getDimension("overworld");
const every = (ticks, step) => {
  let count = 0;
  const run = system.runInterval(() => {
    step(count++);
    if (count >= ticks) system.clearRun(run);
  });
};

const scenes = {
  spawn(player, id, distance = 4) {
    const { x, y, z } = player.location;
    overworld().spawnEntity(id, { x, y, z: z + Number(distance) });
  },
  show: (player, ...text) => player.onScreenDisplay.setActionBar(text.join(" ").replace(/\\u(\w{4})/g, (_, code) => String.fromCharCode(parseInt(code, 16)))),
  layer(player) {
    player.sendMessage({ rawtext: [{ translate: "cpk.layer" }, { text: " " }, { translate: "cpk.only_base" }] });
  },
  clear: (player) => player.camera.clear(),
  give: (player, id) => player.getComponent("inventory").container.setItem(0, new ItemStack(id, 64)),
  corners() {
    const put = (id, x, y, z, states) => overworld().getBlock({ x, y, z }).setPermutation(BlockPermutation.resolve(id, states));
    const rows = [
      ["cpk:stairs", "cpk:stairs", "bottom", -60], ["cpk:stairs", "minecraft:oak_stairs", "bottom", -60],
      ["cpk:stairs", "cpk:stairs", "top", -54], ["cpk:stairs_swapped", "cpk:stairs_swapped", "top", -54],
      ["cpk:stairs", "minecraft:oak_stairs", "top", -54], ["minecraft:oak_stairs", "minecraft:oak_stairs", "top", -54],
    ];
    const stair = (id, side, half) => id.startsWith("cpk")
      ? { "minecraft:cardinal_direction": side, "minecraft:vertical_half": half }
      : { weirdo_direction: { east: 0, west: 1, south: 2, north: 3 }[side], upside_down_bit: half === "top" };
    rows.forEach(([id, neighbor, half, y], row) => {
      [[-1, "west"], [-1, "east"], [1, "west"], [1, "east"]].forEach(([dz, side], column) => {
        const x = 141 + column * 3;
        const z = 345 + (row % 2) * 5 + (row > 3 ? 10 : 0);
        put(id, x, y, z, stair(id, "north", half));
        put(neighbor, x, y, z + dz, stair(neighbor, side, half));
      });
    });
    system.runTimeout(() => rows.forEach(([id, neighbor, half, y], row) => say(id, neighbor, half,
      [0, 1, 2, 3].map((column) => overworld().getBlock({ x: 141 + column * 3, y, z: 345 + (row % 2) * 5 + (row > 3 ? 10 : 0) })
        .permutation.getState("minecraft:corner")).join(" "))), 5);
  },
  states(player) {
    const { block } = player.getBlockFromViewDirection({ maxDistance: 8 });
    say(block.typeId, JSON.stringify(block.permutation.getAllStates()));
  },
  sync(player, kind) {
    const { x, y, z } = player.location;
    const target = overworld().spawnEntity("cpk:sync", { x, y, z: z + 4 });
    system.runTimeout(() => {
      say("start", kind);
      every(200, (count) => {
        if (kind !== "idle") target.setProperty("cpk:state", kind === "same" ? 1 : count);
        if (count === 199) say("end", kind);
      });
    }, 40);
  },
  track(player, id) {
    const { x, y, z } = player.location;
    const target = overworld().spawnEntity(id, { x, y, z: z + 5 });
    every(400, () => {
      const at = target.location;
      overworld().spawnParticle("minecraft:basic_flame_particle", at);
      player.camera.setCamera("minecraft:free", { location: { x: at.x, y: at.y + 2, z: at.z - 4 }, facingLocation: at });
    });
    const { center, extent } = target.getAABB();
    say("offset", center.x - x, center.y - y, center.z - z - 5, "extent", extent.x, extent.y, extent.z);
  },
  players() {
    const count = (options) => overworld().getEntities(options).length;
    say("script players", world.getAllPlayers().length, "entities of type player", count({ type: "minecraft:player" }),
      "all", overworld().getEntities().map((entity) => `${entity.typeId}:${entity.nameTag}`).join(","));
  },
};

system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity }) => {
  const [player] = world.getAllPlayers();
  try {
    scenes[id.slice(4)](sourceEntity ?? player, ...message.split(" ").filter(Boolean));
  } catch (error) {
    say(id, String(error));
  }
}, { namespaces: ["cpk"] });
