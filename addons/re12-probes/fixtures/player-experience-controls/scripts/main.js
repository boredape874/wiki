import { system, world } from "@minecraft/server";
import { spawnSimulatedPlayer } from "@minecraft/server-gametest";

const report = (kind, value) => console.warn(`XP_ROW ${JSON.stringify({ kind, ...value })}`);

const read = (player) => ({
  level: player.level,
  earned: player.xpEarnedAtCurrentLevel,
  needed: player.totalXpNeededForNextLevel,
  total: player.getTotalXp(),
});

const formula = (level) => {
  if (level <= 16) return level * level + 6 * level;
  if (level <= 31) return 2.5 * level * level - 40.5 * level + 360;
  return 4.5 * level * level - 162.5 * level + 2220;
};

const setTo = (player, level, extra) => {
  player.resetLevel();
  player.addLevels(level);
  player.addExperience(extra);
};

const change = (player, level, extra, amount) => {
  setTo(player, level, extra);
  const before = read(player);
  const returned = player.addExperience(amount);
  report("change", { amount, before, returned, after: read(player) });
};

const levelTable = (player) => {
  const rows = [];
  for (let level = 0; level <= 40; level++) {
    player.resetLevel();
    if (level > 0) player.addLevels(level);
    const state = read(player);
    rows.push({ level: state.level, total: state.total, formula: formula(level), needed: state.needed });
  }
  return rows;
};

const pointTable = (player) =>
  [1, 6, 7, 8, 100, 352, 353, 1507, 1508, 2000].map((amount) => {
    player.resetLevel();
    player.addExperience(amount);
    return { amount, ...read(player) };
  });

system.afterEvents.scriptEventReceive.subscribe(({ id }) => {
  if (id !== "xp:run") return;
  const player = spawnSimulatedPlayer({ dimension: world.getDimension("overworld"), x: 2.5, y: 200, z: 2.5 }, "XpProbe", "Survival");
  system.runTimeout(() => {
    try {
      report("levels", { rows: levelTable(player) });
      report("points", { rows: pointTable(player) });
      change(player, 5, 10, 3);
      change(player, 5, 10, -3);
      change(player, 5, 10, -10);
      change(player, 5, 10, -11);
      change(player, 5, 10, -1000);
      change(player, 0, 3, -5);
      change(player, 20, 0, -1);
    } catch (error) {
      report("error", { message: String(error) });
    }
    report("done", {});
  }, 20);
});
