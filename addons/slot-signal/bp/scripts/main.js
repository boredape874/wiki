import { system, world } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";

const PACK_VERSION = "v1.0.0";
const runs = new Map();
const elapsed = r => system.currentTick - r.start;

function snapshot(owner) {
  try {
    const bag = owner.getComponent("minecraft:inventory")?.container;
    if (!bag) return;
    return Array.from({ length: bag.size }, (_, i) => {
      const item = bag.getItem(i);
      return item ? item.typeId + ":" + item.amount : "";
    });
  } catch { return; }
}

function diff(before, owner) {
  if (!before) return "n/a";
  const after = snapshot(owner);
  if (!after || after.length !== before.length) return "unknown";
  return before.reduce((n, value, i) => n + Number(value !== after[i]), 0);
}

function log(r, text) {
  const line = "[Signal " + r.start + " +" + elapsed(r) + "] " + text;
  console.warn(line);
  try { r.player.sendMessage(line); } catch { /* disconnected */ }
}

function finish(r, why) {
  if (runs.get(r.id) !== r) return;
  runs.delete(r.id);
  const key = r.mode==="jump"?"Jump":r.mode==="sneak"?"Sneak":"";
  const expected=r.events.filter(e=>e[1]===key && e[2]==="Pressed").length;
  log(r, JSON.stringify({trial:r.mode,expected,events:r.events,truncated:r.inputs>40}));
  log(r, why + " busy=" + r.busy + " inputs=" + r.inputs +
    " playerDiff=" + diff(r.before, r.player) + " chestDiff=" + diff(r.chestBefore, r.block));
}

async function offer(r) {
  if (runs.get(r.id) !== r) return;
  const attempt = elapsed(r);
  try {
    const response = await new ActionFormData().title("Slot Signal " + PACK_VERSION)
      .body("Separate server form. Choose here to confirm.")
      .button("Info").button("Help").show(r.player);
    if (runs.get(r.id) !== r) return;
    if (response.canceled && response.cancelationReason === "UserBusy") {
      if (++r.busy === 1) log(r, "UserBusy");
      if (r.busy >= 30) return finish(r, "busy-limit");
      system.runTimeout(() => offer(r), 10);
      return;
    }
    if (response.canceled) return finish(r, "cancelled");
    if (response.selection !== 0 && response.selection !== 1) return finish(r, "invalid");
    finish(r, "form=" + response.selection + " attempt=" + attempt);
  } catch (e) { finish(r, "error " + e); }
}

function start(player, mode) {
  const old = runs.get(player.id);
  if (old) finish(old, "stopped");
  if (mode === "stop") return;
  const r = { player, id:player.id, start:system.currentTick, busy:0, inputs:0, mode, events:[], before:snapshot(player) };
  runs.set(r.id, r);
  const trial=["jump","sneak","idle","control"].includes(mode);
  log(r,mode+" "+(trial?200:600)+" ticks");
  if (mode === "bridge") system.runTimeout(() => offer(r), 100);
  system.runTimeout(() => finish(r, "timeout"), trial?200:600);
}

world.afterEvents.itemUse.subscribe(({ source, itemStack }) => {
  if (itemStack?.typeId === "bwiki:slot_signal_test") start(source, source.isSneaking ? "bridge" : "watch");
});
system.afterEvents.scriptEventReceive.subscribe(({ id, sourceEntity, message }) => {
  if (id === "bwiki:signal" && sourceEntity?.typeId === "minecraft:player" &&
      ["watch","bridge","stop","jump","sneak","idle","control"].includes(message)) start(sourceEntity, message);
});
world.afterEvents.playerLeave.subscribe(({ playerId }) => runs.delete(playerId));
world.afterEvents.playerInteractWithBlock.subscribe(({ player, block }) => {
  const r = runs.get(player.id);
  if (!r || r.block || !["minecraft:chest","minecraft:trapped_chest"].includes(block.typeId)) return;
  r.block = block;
  r.chestBefore = snapshot(block);
  log(r, "chest-interact size=" + (r.chestBefore?.length ?? "unknown"));
});
world.afterEvents.playerButtonInput.subscribe(({ player, button, newButtonState }) => {
  const r = runs.get(player.id);
  if (!r) return;
  r.inputs++;
  if(r.events.length<40) r.events.push([elapsed(r),button,newButtonState]);
  if (r.inputs <= 40) log(r, button + " " + newButtonState);
});
