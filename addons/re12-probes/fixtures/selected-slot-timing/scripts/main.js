import { EquipmentSlot, ItemStack, Player, ScriptEventSource, system } from "@minecraft/server";

const active = new Set();
const nextTick = () => new Promise(resolve => system.runTimeout(resolve, 1));
const log = (marker, data) => console.warn(`${marker} ${JSON.stringify(data)}`);

async function probe(player, run) {
  const from = 0;
  const to = 1;
  const originalIndex = player.selectedSlotIndex;
  const inventory = player.getComponent("minecraft:inventory")?.container;
  const equipment = player.getComponent("minecraft:equippable");
  if (!inventory || !equipment || originalIndex !== from) {
    throw new Error("Select hotbar slot 1 and confirm inventory is available");
  }
  const originalFrom = inventory.getItem(from);
  const originalTo = inventory.getItem(to);
  if (originalFrom !== undefined || originalTo !== undefined) {
    throw new Error("Hotbar slots 1 and 2 must both be empty");
  }

  const rows = [];
  const restoreErrors = [];
  let failure;
  function sample(phase, offset, start) {
    const tick = system.currentTick;
    const hand = equipment.getEquipment(EquipmentSlot.Mainhand);
    const row = {
      phase, offset, tick, elapsedTicks: tick - start,
      selectedSlotIndex: player.selectedSlotIndex,
      mainhand: hand?.typeId ?? null,
      amount: hand?.amount ?? null,
    };
    rows.push(row);
    if (row.elapsedTicks !== offset) throw new Error(`${phase}: missed tick ${offset}`);
    return row;
  }

  try {
    inventory.setItem(from, new ItemStack("minecraft:stick"));
    inventory.setItem(to, new ItemStack("minecraft:apple"));
    const target = inventory.getItem(to);
    if (target?.typeId !== "minecraft:apple" || target.amount !== 1) {
      throw new Error("Target slot did not contain the test apple");
    }
    await nextTick();
    await nextTick();

    const controlStart = system.currentTick;
    for (let offset = 0; offset <= 2; offset++) {
      if (offset > 0) await nextTick();
      const row = sample("control", offset, controlStart);
      if (row.selectedSlotIndex !== from || row.mainhand !== "minecraft:stick" || row.amount !== 1) {
        throw new Error(`No-change control failed at tick ${offset}`);
      }
    }
    const changeStart = system.currentTick;
    player.selectedSlotIndex = to;
    for (let offset = 0; offset <= 2; offset++) {
      if (offset > 0) await nextTick();
      sample("change", offset, changeStart);
    }
  } catch (error) {
    failure = String(error);
  } finally {
    for (const [label, restore] of [
      ["slot 1", () => inventory.setItem(from, originalFrom)],
      ["slot 2", () => inventory.setItem(to, originalTo)],
      ["selected index", () => { player.selectedSlotIndex = originalIndex; }],
    ]) {
      try { restore(); }
      catch (error) { restoreErrors.push(`${label}: ${String(error)}`); }
    }
    try {
      if (inventory.getItem(from) !== undefined ||
          inventory.getItem(to) !== undefined ||
          player.selectedSlotIndex !== originalIndex) {
        restoreErrors.push("Readback did not match the original slots and index");
      }
    } catch (error) {
      restoreErrors.push(`Readback: ${String(error)}`);
    }
  }

  log("SLOT_CAPTURE", { run, rows });
  if (restoreErrors.length) log("SLOT_RESTORE_FAIL", { run, restoreErrors });
  if (failure || restoreErrors.length) throw new Error(failure ?? "Restore failed");

  const change = rows.filter(row => row.phase === "change");
  const firstIndex = change.find(row => row.selectedSlotIndex === to);
  const firstMainhand = change.find(row => row.mainhand === "minecraft:apple" && row.amount === 1);
  log("SLOT_DONE", {
    run,
    firstIndexOffset: firstIndex?.offset ?? null,
    firstMainhandOffset: firstMainhand?.offset ?? null,
  });
}

system.afterEvents.scriptEventReceive.subscribe(event => {
  if (event.id !== "slottiming:run") return;
  const player = event.sourceEntity;
  const match = /^dedicated-world ([1-3])$/.exec(event.message);
  if (event.sourceType !== ScriptEventSource.Entity || !(player instanceof Player) || !match) return;
  const run = Number(match[1]);
  const id = player.id;
  if (active.has(id)) {
    log("SLOT_FAIL", { run, error: "A probe is already running" });
    return;
  }
  active.add(id);
  probe(player, run)
    .catch(error => log("SLOT_FAIL", { run, error: String(error) }))
    .finally(() => active.delete(id));
});
