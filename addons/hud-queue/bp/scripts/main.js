import { world, system } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { simulate as steps } from "./model.js";

const PACK_VERSION = "v1.0.1";
const tag = "hud-queue";
const active = new Map();
const policies = ["fifo", "latest", "ring"];
const loads = ["normal", "alert", "hot"];

async function choose(player, options) {
  const form = new ActionFormData().title(tag + " " + PACK_VERSION);
  for (const label of options) form.button(label);
  const response = await form.show(player);
  if (!response.canceled) return options[response.selection];
}

function stop(id) {
  const state = active.get(id);
  if (state?.timer !== undefined) system.clearRun(state.timer);
  active.delete(id);
}

async function start(player, id, state) {
  const load = await choose(player, loads);
  if (!load || active.get(id) !== state) return;
  const policy = await choose(player, policies);
  if (!policy || active.get(id) !== state) return;
  const iterator = steps(policy, load === "hot" ? 2 : 5, load === "alert" ? 20 : 0);
  const begin = Date.now();
  const tick = system.currentTick;
  state.timer = system.runInterval(() => {
    try {
      const step = iterator.next();
      const { tick: t, label } = step.value;
      player.onScreenDisplay.setActionBar([policy, load, t, label].join(" "));
      if (t !== 399) return;
      const result = iterator.next().value;
      result.load = load;
      result.elapsedMs = Date.now() - begin;
      result.gameTicks = system.currentTick - tick;
      stop(id);
      const line = "[" + tag + "] " + JSON.stringify(result);
      player.sendMessage(line);
      console.warn(line);
    } catch (e) {
      stop(id);
      console.warn(tag + " " + e);
    }
  }, 1);
}

world.afterEvents.playerLeave.subscribe(({ playerId }) => stop(playerId));
world.afterEvents.itemUse.subscribe(({ source, itemStack }) => {
  if (itemStack?.typeId !== "bwiki:hud_queue_test") return;
  const id = source.id;
  if (active.has(id)) {
    stop(id);
    source.sendMessage(tag + " stopped");
    return;
  }
  const state = {};
  active.set(id, state);
  system.run(() => start(source, id, state).catch(e => console.warn(tag + " " + e))
    .finally(() => {
      if (active.get(id) === state && state.timer === undefined) stop(id);
    }));
});
