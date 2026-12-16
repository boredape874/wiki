import { system, world } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { ranges, page, selectedId } from "./catalog.js";

const PACK_VERSION = "v1.0.0";

async function choose(player, title, labels) {
  const form = new ActionFormData().title(title);
  for (const label of labels) form.button(label);
  const res = await form.show(player);
  if (!res.canceled) return res.selection;
}

async function open(player) {
  const sizes = [10, 100, 500, 2000];
  const count = sizes[await choose(player, "Catalog Lab " + PACK_VERSION, sizes.map(n => n + " items"))];
  if (!count) return;
  const index = await choose(player, "Catalog / " + count, [
    "A   Separate labels + bar", "B   Compact + bar", "C   Compact + number", "D   Pick a range, then B"
  ]);
  const mode = ["A", "B", "C", "B"][index];
  if (!mode) return;
  let range = { start: 0, end: count };
  if (index === 3) {
    const groups = ranges(count);
    range = groups[await choose(player, "Item range", groups.map(g => `Items ${g.start + 1} - ${g.end}`))];
    if (!range) return;
  }
  const rows = page(mode, range.start, range.end);
  const form = new ActionFormData().title("§b§wcl:" + mode).body(String(rows.length));
  for (const { text, texture } of rows) form.button(text, texture);
  const res = await form.show(player);
  const id = selectedId(rows, res);
  if (id !== undefined) player.sendMessage(`[Catalog ${"ABCD"[index]}] Item ${id} / ${count} (index ${res.selection})`);
}

world.afterEvents.itemUse.subscribe(({ source, itemStack }) => {
  if (itemStack?.typeId !== "bwiki:catalog_lab_test") return;
  system.run(() => open(source).catch(error => console.warn("[Catalog Lab] " + error)));
});
