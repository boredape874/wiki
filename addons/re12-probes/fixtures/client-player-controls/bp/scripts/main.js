import { ButtonState, EasingType, InputButton, InputPermissionCategory, ItemStack, system, world } from "@minecraft/server";

const FLOOR = -60;
const ORIGIN = { x: 0, y: FLOOR, z: 400 };
const log = (...values) => console.warn("cpl", ...values);
const at = (x, y, z) => ({ x: ORIGIN.x + x, y: ORIGIN.y + y, z: ORIGIN.z + z });
const later = (seconds, action) => system.runTimeout(action, seconds * 20);
const round = ({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`;

const repeat = (seconds, interval, action) => {
  const handle = system.runInterval(action, interval);
  later(seconds, () => system.clearRun(handle));
};

const backdrop = (player) => {
  const { dimension } = player;
  for (let x = -8; x < 8; x++) {
    const [low, high] = [at(x, 0, 10), at(x, 8, 10)];
    dimension.runCommand(`fill ${low.x} ${low.y} ${low.z} ${high.x} ${high.y} ${high.z} ${x % 2 ? "blue" : "white"}_concrete`);
  }
};

const scenes = {
  free(player) {
    player.camera.setCamera("minecraft:free", { location: at(0, 4, 0), facingLocation: at(0, 1, 10) });
    repeat(6, 10, () => log("free rotation", round(player.getRotation())));
    later(7, () => player.camera.clear());
  },
  locked(player) {
    player.camera.setCamera("minecraft:free", { location: at(0, 4, 0), facingLocation: at(0, 1, 10) });
    player.inputPermissions.setPermissionCategory(InputPermissionCategory.Camera, false);
    repeat(6, 10, () => log("locked rotation", round(player.getRotation())));
    later(7, () => {
      player.camera.clear();
      log("after clear", player.inputPermissions.isPermissionCategoryEnabled(InputPermissionCategory.Camera));
    });
    later(8, () => repeat(5, 10, () => log("cleared rotation", round(player.getRotation()))));
    later(14, () => player.inputPermissions.setPermissionCategory(InputPermissionCategory.Camera, true));
  },
  fov(player) {
    player.camera.setFov({ fov: 30, easeOptions: { easeTime: 4, easeType: EasingType.Linear } });
    later(8, () => player.camera.clear());
  },
  timeline(player) {
    const director = player.dimension.spawnEntity("cpl:director", at(0, 0, 5));
    later(10, () => director.remove());
    log("spawned", system.currentTick);
  },
  jump(player) {
    const categories = [InputPermissionCategory.Movement, InputPermissionCategory.Jump];
    categories.forEach((category) => player.inputPermissions.setPermissionCategory(category, false));
    repeat(8, 5, () => log("jump", player.inputInfo.getButtonState(InputButton.Jump) === ButtonState.Pressed, player.location.y.toFixed(2)));
    later(9, () => categories.forEach((category) => player.inputPermissions.setPermissionCategory(category, true)));
  },
  hold(player) {
    player.getComponent("minecraft:inventory").container.setItem(0, new ItemStack("cpl:hold"));
    player.selectedSlotIndex = 0;
  },
  fog(player) {
    player.runCommand("fog @s push cpl:air cpl_air");
  },
  nofog(player) {
    player.runCommand("fog @s remove cpl_air");
    player.runCommand("fog @s remove cpl_water");
  },
  tank(player) {
    const { dimension } = player;
    const fill = (from, to, block) => dimension.runCommand(
      `fill ${from.x} ${from.y} ${from.z} ${to.x} ${to.y} ${to.z} ${block}`);
    dimension.runCommand(`tickingarea remove cpl_tank`);
    fill(at(-6, 0, -4), at(6, 7, 50), "glass");
    fill(at(-5, 0, -3), at(5, 6, 49), "water");
    for (const z of [10, 20, 30, 40, 49]) fill(at(-5, 0, z), at(-5 + Math.floor(z / 5), 6, z), "red_concrete");
    player.teleport(at(0, 1, -1), { facingLocation: at(0, 2.6, 49) });
    later(6, () => player.runCommand("fog @s push cpl:water cpl_water"));
  },
};

for (const name of ["itemStartUse", "itemStopUse", "itemReleaseUse", "itemCompleteUse", "itemUse"])
  world.afterEvents[name].subscribe(({ itemStack, useDuration }) => log(name, itemStack?.typeId, useDuration, system.currentTick));

system.afterEvents.scriptEventReceive.subscribe(({ id, message }) => {
  const [scope, name] = id.split(":");
  if (scope !== "cpl") return;
  if (name === "log") return log(message, system.currentTick);
  const [player] = world.getAllPlayers();
  player.runCommand("gamerule sendcommandfeedback false");
  player.teleport(at(0, 0, 0), { facingLocation: at(0, 1.62, 10) });
  system.runTimeout(() => {
    if (name !== "tank") backdrop(player);
    scenes[name](player);
  }, 30);
});
