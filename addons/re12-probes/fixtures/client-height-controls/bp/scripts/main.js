import { system, world } from "@minecraft/server";

const attempt = (read) => {
  try {
    return read();
  } catch (error) {
    return error.name;
  }
};

system.afterEvents.scriptEventReceive.subscribe(({ message, sourceEntity }) => {
  const { dimension, location } = sourceEntity;
  const x = Math.floor(location.x);
  const z = Math.floor(location.z);
  const at = (y) => dimension.getBlock({ x, y, z });
  const { min, max } = dimension.heightRange;
  const blocks = [-513, -512, -64, -61, 320, 511, 512].map((y) => `${y}:${attempt(() => at(y)?.typeId)}`);
  const placed = [-512, 511].map((y) => `${y}:${attempt(() => {
    at(y).setType("minecraft:stone");
    return at(y).typeId;
  })}`);
  world.sendMessage(`${message} range ${min}..${max} at ${x} ${z}\nread ${blocks.join(" ")}\nplaced ${placed.join(" ")}`);
}, { namespaces: ["chc"] });
