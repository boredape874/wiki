import { DisplaySlotId, ObjectiveSortOrder, system, world } from "@minecraft/server";

const pad = (text) => text.padEnd(100, "\t");
const times = { fadeInDuration: 0, stayDuration: 40, fadeOutDuration: 0 };

const scenes = {
  title: (player, text) => player.onScreenDisplay.setTitle(text, times),
  fields: (player) => player.onScreenDisplay.setTitle(pad("alpha  one") + pad("beta") + pad("gamma"), times),
  bar: (player, text) => player.onScreenDisplay.setActionBar(text),
  scores(player, count) {
    const objective = world.scoreboard.getObjective("cjh") ?? world.scoreboard.addObjective("cjh", "cjh");
    for (let index = 1; index <= Number(count); index++) objective.setScore(`name ${index}`, index);
    world.scoreboard.setObjectiveAtDisplaySlot(DisplaySlotId.Sidebar, { objective, sortOrder: ObjectiveSortOrder.Ascending });
  },
  noscores: () => world.scoreboard.removeObjective("cjh"),
};

system.afterEvents.scriptEventReceive.subscribe(({ id, message }) => {
  const [scope, name] = id.split(":");
  if (scope === "cjh") scenes[name](world.getAllPlayers()[0], message);
});
