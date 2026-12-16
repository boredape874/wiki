import { system, world } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { GRID_TITLE, VISIBLE, chosen, rowText, sliderTitle } from "./data.js";

const PACK_VERSION = "v1.0.0";
const TEST_ITEM = "bwiki:virtual_list_test";
const MAX_ROWS = 10000;

function report(player, mode, count, built, indexes) {
  const result = indexes.map((index) => `${index + 1} = ${rowText(index).trim()}`).join("; ") || "none";
  player.sendMessage(`[Virtual List ${PACK_VERSION}] ${mode} ${count} built=${built}ms picked ${result}`);
}

async function openGrid(player, count) {
  const begin = Date.now();
  const form = new ActionFormData().title(GRID_TITLE).body("");
  for (let index = 0; index < count; index++) form.button(rowText(index));
  const built = Date.now() - begin;
  const response = await form.show(player);
  report(player, "grid", count, built, response.canceled ? [] : [response.selection]);
}

async function openSlider(player, count, start) {
  const begin = Date.now();
  const last = count - VISIBLE;
  const form = new ModalFormData().title(sliderTitle(count)).slider("R", 0, last, { valueStep: 1, defaultValue: Math.min(start, last) });
  for (let row = 0; row < VISIBLE; row++) form.toggle("", { defaultValue: false });
  const built = Date.now() - begin;
  const response = await form.show(player);
  report(player, "slider", count, built, response.canceled ? [] : chosen(response.formValues, count));
}

function run(player, message) {
  const [mode, countText = "10000", startText = "0"] = message.trim().split(/\s+/);
  const count = Number(countText);
  const start = Number(startText);
  if (!Number.isInteger(count) || count < VISIBLE * 2 || count > MAX_ROWS || !Number.isInteger(start) || start < 0) return;
  const open = mode === "grid" ? openGrid : mode === "slider" ? openSlider : undefined;
  open?.(player, count, start).catch((error) => console.warn(`[Virtual List] ${error}`));
}

world.afterEvents.itemUse.subscribe(({ source, itemStack }) => {
  if (itemStack?.typeId === TEST_ITEM) system.run(() => run(source, source.isSneaking ? "grid" : "slider"));
});

system.afterEvents.scriptEventReceive.subscribe(({ id, sourceEntity, message }) => {
  if (id === "bwiki:vlist" && sourceEntity?.typeId === "minecraft:player") system.runTimeout(() => run(sourceEntity, message), 10);
});
