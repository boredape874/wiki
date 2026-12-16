import { BlockPermutation, ItemStack, system, world } from "@minecraft/server";

const overworld = () => world.getDimension("overworld");
const put = (x, y, z, id, states) =>
  overworld().getBlock({ x, y, z }).setPermutation(BlockPermutation.resolve(id, states));
const row = (y, z, ...entries) => entries.forEach(([x, id, states]) => put(x, y, z, id, states));
const move = (player, z) => player.teleport({ x: 0.5, y: -60, z }, { rotation: { x: 0, y: 0 } });

const scenes = {
  clear() {},
  flip: () => row(-59, 405, [2, "cbc:flip_even"], [0, "cbc:flip_repeat"], [-2, "cbc:flip_ghost"]),
  wide: () => row(-59, 405, [4, "cbc:wide_30"], [0, "cbc:reach_13"], [-4, "cbc:reach_14"]),
  over: (_, name) => row(-59, 405, [1, "cbc:flag"], [4, `cbc:${name}`], [-3, "cbc:flag"]),
  glass() {
    row(-59, 405, [4, "cbc:glass_plain"], [3, "cbc:glass_plain"], [1, "cbc:glass_culled"], [0, "cbc:glass_culled"],
      [-2, "cbc:glass_hidden"], [-3, "cbc:glass_hidden"]);
  },
  bones() {
    row(-59, 405, [4, "cbc:flag", { "cbc:on": false }], [3, "cbc:flag", { "cbc:on": true }],
      ...[[15, 0], [1, 8], [10, 5], [7, 15]].map(([low, high], index) =>
        [1 - index * 2, "cbc:parts", { "cbc:low": low, "cbc:high": high }]));
  },
  far(player, z) {
    row(-59, 405, [2, "cbc:far_alpha_test"], [0, "cbc:far_alpha_test_single_sided"],
      [-2, "cbc:far_alpha_test_single_sided_to_opaque"]);
    move(player, Number(z));
  },
  gap(player, z) {
    row(-59, 405, [1, "cbc:gap_0"], [-1, "cbc:gap_25"]);
    move(player, Number(z));
  },
  faces() {
    row(-59, 405, [3, "cbc:named"], [1, "cbc:turned_plain"], [-1, "cbc:turned_free"], [-3, "cbc:turned_locked"]);
  },
  smoke() {
    for (let x = -3; x < 4; x++) put(x, -59, 406, "minecraft:white_concrete");
    put(0, -59, 405, "cbc:smoke");
  },
  items(player) {
    const { container } = player.getComponent("minecraft:inventory");
    container.clearAll();
    ["cbc:shown", "cbc:turned_plain", "cbc:flip_item", "cbc:flip_even", "cbc:locked_item", "cbc:named"]
      .forEach((id, slot) => container.setItem(slot, new ItemStack(id)));
  },
  signs(_, text) {
    for (let x = -1; x < 2; x++) {
      for (let y = -59; y < -57; y++) {
        put(x, y, 409, "minecraft:wall_sign", { facing_direction: 2 });
        overworld().getBlock({ x, y, z: 409 }).getComponent("minecraft:sign").setText(Array(4).fill(text).join("\n"));
      }
    }
  },
};

system.afterEvents.scriptEventReceive.subscribe(({ id, message }) => {
  const [scope, name] = id.split(":");
  if (scope !== "cbc") return;
  const [player] = world.getAllPlayers();
  overworld().runCommand("fill -8 -60 401 8 -56 409 air");
  move(player, 400.5);
  scenes[name](player, message);
});
