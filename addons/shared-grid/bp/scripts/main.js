import { system, world } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { row } from "./rows.js";

const PACK_VERSION = "v1.0.0";
const modes = ["A", "B", "C"];
const counts = [10, 100, 500, 2000];

async function choose(player, title, options) {
  const form = new ActionFormData().title(title);
  for (const text of options) form.button(text);
  const response = await form.show(player);
  if (!response.canceled) return response.selection;
}

async function run(player) {
  const size = await choose(player, "Shared Grid " + PACK_VERSION, counts.map(n => n + " buttons"));
  const count = counts[size];
  if (!count) return;
  const choice = await choose(player, count + " buttons", ["A / Repeated faces", "B / Shared content", "C / Shared + feedback"]);
  const mode = modes[choice];
  if (!mode) return;
  const list = new ActionFormData().title("§b§wsl:" + mode).body(String(count));
  for (let i = 0; i < count; ++i) {
    const { text, texture } = row(i);
    list.button(text, texture);
  }
  const { canceled, selection } = await list.show(player);
  if (!canceled && Number.isInteger(selection) && selection >= 0 && selection < count) {
    player.sendMessage(`[Grid ${mode}] Item ${selection + 1} / ${count}  (index ${selection})`);
  }
}

world.afterEvents.itemUse.subscribe(({ source, itemStack }) => {
  if (itemStack?.typeId !== "bwiki:shared_grid_test") return;
  system.run(() => run(source).catch(error => console.warn("[Shared Grid] " + error)));
});
