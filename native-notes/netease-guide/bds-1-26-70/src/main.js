import { world, system, ItemStack, ItemTypes, BlockTypes, EntityTypes } from "@minecraft/server";
import * as GameTest from "@minecraft/server-gametest";
import { IDS } from "./ids.js";
const log = (...a) => console.warn("[NE] " + a.join(" "));
const f = (v) => JSON.stringify(v);
const ov = () => world.getDimension("overworld");
const at = (t, fn) => system.runTimeout(() => { try { fn(); } catch (e) { log("ERR", e, e?.stack); } }, t);
const r3 = (v) => v ? { x: +v.x.toFixed(3), y: +v.y.toFixed(3), z: +v.z.toFixed(3) } : v;
const off = (a, b) => r3({ x: a.location.x - b.location.x, y: a.location.y - b.location.y, z: a.location.z - b.location.z });
let Y0 = -60;
log("script loaded");

world.afterEvents.itemCompleteUse.subscribe((ev) => log("EVT itemCompleteUse " + ev.source.name + " " + ev.itemStack?.typeId));
world.afterEvents.itemStartUse.subscribe((ev) => log("EVT itemStartUse " + ev.source.name + " " + ev.itemStack?.typeId));
world.afterEvents.itemStopUse.subscribe((ev) => log("EVT itemStopUse " + ev.source.name + " " + ev.itemStack?.typeId + " useDuration=" + ev.useDuration));
world.afterEvents.playerSpawn.subscribe((ev) => log("EVT playerSpawn " + ev.player.name + " initial=" + ev.initialSpawn));
world.afterEvents.entityDie.subscribe((ev) => log("EVT entityDie " + ev.deadEntity.typeId + " " + (ev.deadEntity.name ?? "")));

// ---------- registration checks ----------
at(20, () => ov().runCommand("tickingarea add 0 -64 0 95 0 95 main"));
at(80, () => {
  const d = ov();
  Y0 = d.getTopmostBlock({ x: 5, z: 5 }).location.y + 1;
  log("Y0=" + Y0 + " top=" + d.getTopmostBlock({ x: 5, z: 5 }).typeId);
  for (const i of IDS.items) log("REG item " + i + " ItemTypes.get=" + (ItemTypes.get(i) ? "REG" : "MISSING"));
  for (const i of ["minecraft:caomei"]) log("REG item " + i + " ItemTypes.get=" + (ItemTypes.get(i) ? "REG" : "MISSING"));
  for (const i of IDS.blocks) log("REG block " + i + " BlockTypes.get=" + (BlockTypes.get(i) ? "REG" : "MISSING"));
  for (const i of IDS.ents) log("REG entity " + i + " EntityTypes.get=" + (EntityTypes.get(i) ? "REG" : "MISSING"));
  // N02 / N03 maxAmount + item types of blocks
  for (const i of IDS.items.filter((x) => x.startsWith("ne:n02_") || x.startsWith("ne:n01_"))) {
    try { const s = new ItemStack(i, 1); log("N02/N01 maxAmount " + i + "=" + s.maxAmount + " durability=" + (s.getComponent("minecraft:durability") ? f({ max: s.getComponent("minecraft:durability").maxDurability }) : "none")); } catch (e) { log("N02 ItemStack " + i + " THROW " + e); }
  }
  for (const i of IDS.blocks.filter((x) => x.startsWith("ne:n03_"))) {
    try { const s = new ItemStack(i, 1); log("N03 new ItemStack(" + i + ").maxAmount=" + s.maxAmount); } catch (e) { log("N03 ItemStack " + i + " THROW " + e); }
  }
  for (const i of ["caomei", "minecraft:caomei", "ne:caomei"]) { try { const s = new ItemStack(i, 1); log("N09 new ItemStack(" + i + ") ok maxAmount=" + s.maxAmount); } catch (e) { log("N09 new ItemStack(" + i + ") THROW " + e); } }
  try { const s = new ItemStack("ne:nothing", 1); log("N10 ItemStack ne:nothing ok"); } catch (e) { log("N10 ItemStack ne:nothing THROW " + e); }
});

// ---------- N13 features ----------
at(90, () => {
  for (const id of ["ne:n13_hellcave", "ne:n13_ctl", "ne:n14_sb", "ne:n13_does_not_exist", "ne:nonexistent_feature"]) {
    try { const r = ov().runCommand(`place feature ${id} 30 ${Y0 + 3} 30`); log("N13 place feature " + id + " successCount=" + r.successCount); } catch (e) { log("N13 place feature " + id + " THROW " + e); }
  }
});
// ---------- N11 entities ----------
at(100, () => {
  const d = ov();
  IDS.ents.filter((x) => /n11_|n20_cet/.test(x)).forEach((id, i) => {
    try { const e = d.spawnEntity(id, { x: 60.5 + (i % 8) * 3, y: Y0, z: 5.5 + Math.floor(i / 8) * 3 }); log("N11/N20 spawn " + id + " OK typeId=" + e.typeId + " valid=" + e.isValid); }
    catch (e) { log("N11/N20 spawn " + id + " THROW " + e); }
  });
});
at(160, () => {
  for (const e of ov().getEntities({ location: { x: 60, y: Y0, z: 5 }, maxDistance: 40 })) log("N11 alive " + e.typeId + " at " + f(r3(e.location)));
});

// ---------- N15 / N16 riders ----------
function rideTest(tag, vehId, x, z, nRiders) {
  const d = ov();
  let veh;
  try { veh = d.spawnEntity(vehId, { x, y: Y0, z }); } catch (e) { log(tag + " spawn veh THROW " + e); return; }
  const riders = [];
  for (let i = 0; i < nRiders; i++) riders.push(d.spawnEntity("ne:n15_rider", { x: x + 3 + i, y: Y0, z }));
  const rc = veh.getComponent("minecraft:rideable");
  log(tag + " veh=" + vehId + " rideable comp=" + (rc ? "yes seatCount=" + rc.seatCount + " controllingSeat=" + rc.controllingSeat + " seats=" + f(rc.getSeats?.() ?? "n/a") + " familyTypes=" + f(rc.familyTypes) : "NONE") + " vehLoc=" + f(r3(veh.location)) + " rot=" + f(veh.getRotation()));
  riders.forEach((r, i) => {
    at(20 + 30 * i, () => {
      let ret; try { ret = rc.addRider(r); } catch (e) { ret = "THROW " + e; }
      log(tag + " addRider(r" + (i + 1) + ") returned " + ret);
    });
    at(30 + 30 * i, () => {
      const offs = riders.slice(0, i + 1).map((x, j) => ({ r: "r" + (j + 1), off: off(x, veh), ridingOn: x.getComponent("minecraft:riding")?.entityRidingOn?.typeId ?? null }));
      log(tag + " after r" + (i + 1) + ": getRiders().length=" + rc.getRiders().length + " offsets=" + f(offs));
    });
  });
}
at(200, () => rideTest("N15-default", "ne:n15_veh", 10.5, 20.5, 3));
at(350, () => rideTest("N15-seatcount3", "ne:n15_veh_sc3", 20.5, 20.5, 4));
at(560, () => rideTest("N15-max2-fmt1160", "ne:n15_veh_max_1160", 50.5, 30.5, 3));
at(560, () => rideTest("N15-max2-fmt1200", "ne:n15_veh_max_1200", 30.5, 30.5, 3));
at(500, () => rideTest("N16", "ne:n16_veh", 40.5, 20.5, 3));

// ---------- N17 falling block ----------
at(700, () => {
  const d = ov();
  const X = 70, Z = 40;
  const sy = Y0 + 20;
  try { const r = d.runCommand(`setblock ${X} ${sy} ${Z} sand`); log("N17 setblock cmd successCount=" + r.successCount); } catch (e) { log("N17 setblock THROW " + e); }
  d.setBlockType({ x: X + 1, y: sy, z: Z }, "minecraft:stone"); d.setBlockType({ x: X + 1, y: sy, z: Z }, "minecraft:air");
  log("N17 placed sand at y=" + sy + " ground block below=" + d.getBlock({ x: X, y: Y0 - 1, z: Z }).typeId);
  let n = 0, landed = false, seen = false;
  const id = system.runInterval(() => {
    n++;
    const es = d.getEntities({ type: "minecraft:falling_block", location: { x: X + 0.5, y: sy, z: Z + 0.5 }, maxDistance: 40 });
    if (es.length) {
      seen = true;
      const e = es[0];
      log("N17 tick=" + system.currentTick + " n=" + n + " y=" + e.location.y + " vy=" + e.getVelocity().y);
    } else if (seen || n > 200) {
      log("N17 end n=" + n + " seen=" + seen + " sand at ground? " + d.getBlock({ x: X, y: Y0, z: Z }).typeId + " at start? " + d.getBlock({ x: X, y: sy, z: Z }).typeId);
      system.clearRun(id);
    }
  }, 1);
});

// ---------- sim player part (N01, N18) ----------
GameTest.register("ne", "sim", (test) => {
  const sim = test.spawnSimulatedPlayer({ x: 1, y: 1, z: 1 }, "SimBot");
  log("sim spawned at " + f(r3(sim.location)) + " gamemode=" + sim.getGameMode?.());
  simPart(sim);
  test.startSequence().thenIdle(3000).thenSucceed();
}).maxTicks(3500).structureName("a:empty");

function inv(p) { return p.getComponent("minecraft:inventory").container; }
function dumpInv(tag, p) {
  const c = inv(p); const out = [];
  for (let i = 0; i < c.size; i++) { const s = c.getItem(i); if (s) out.push({ slot: i, id: s.typeId, n: s.amount, keepOnDeath: s.keepOnDeath, lockMode: s.lockMode }); }
  log(tag + " inventory=" + f(out));
}
function simPart(sim0) {
  let sim = sim0;
  at(10, () => { sim.teleport({ x: 20.5, y: Y0, z: 60.5 }); });
  at(30, () => { log("N01 sim at " + f(r3(sim.location)) + " gm=" + sim.getGameMode?.()); });
  // N01
  const foods = ["ne:n01_ctl", "ne:n01_chorus", "ne:n01_cooldown", "ne:n01_cooldown_chorus"];
  foods.forEach((id, i) => {
    const t0 = 60 + i * 120;
    at(t0, () => {
      try { sim.teleport({ x: 20.5, y: Y0, z: 60.5 }); } catch (e) {}
      try { sim.runCommand("effect @s hunger 3 100 true"); } catch (e) {}
    });
    at(t0 + 10, () => {
      let s; try { s = new ItemStack(id, 2); } catch (e) { log("N01 " + id + " ItemStack THROW " + e); return; }
      inv(sim).setItem(i, s);
      sim.selectedSlot = i;
      const before = r3(sim.location);
      log("N01 " + id + " before pos=" + f(before) + " hunger=" + sim.getComponent("minecraft:player.hunger")?.currentValue + " sel=" + sim.selectedSlot);
      let ok; try { ok = sim.useItemInSlot(i); } catch (e) { ok = "THROW " + e; }
      log("N01 " + id + " useItemInSlot returned " + ok);
    });
    at(t0 + 50, () => {
      const c = inv(sim).getItem(i);
      log("N01 " + id + " after 40 ticks pos=" + f(r3(sim.location)) + " slotItemAmount=" + (c ? c.amount : "empty") + " hunger=" + sim.getComponent("minecraft:player.hunger")?.currentValue);
    });
    at(t0 + 70, () => {
      const c = inv(sim).getItem(i);
      log("N01 " + id + " after 60 ticks pos=" + f(r3(sim.location)) + " slotItemAmount=" + (c ? c.amount : "empty"));
    });
  });
  // N18 at ~700
  at(700, () => {
    const c = inv(sim);
    for (let i = 0; i < c.size; i++) c.setItem(i, undefined);
    sim.runCommand("gamerule keepinventory false");
    const cmds = [
      'give @s apple 1 0 {"minecraft:keep_on_death":{}}',
      'give @s stick 1 0 {"minecraft:item_lock":{"mode":"lock_in_inventory"}}',
      'give @s carrot 1',
      'give @s bread 1 0 {"minecraft:item_lock":{"mode":"lock_in_slot"}}',
    ];
    for (const cmd of cmds) { try { const r = sim.runCommand(cmd); log("N18 cmd [" + cmd + "] successCount=" + r.successCount); } catch (e) { log("N18 cmd [" + cmd + "] THROW " + e); } }
    for (const cmd of ["give SimBot apple 1 0 {\"minecraft:keep_on_death\":{}}"]) { try { const r = ov().runCommand(cmd); log("N18 dim cmd [" + cmd + "] successCount=" + r.successCount); } catch (e) { log("N18 dim cmd [" + cmd + "] THROW " + e); } }
    dumpInv("N18 before death", sim);
  });
  at(720, () => {
    log("N18 health before=" + sim.getComponent("minecraft:health").currentValue + " pos=" + f(r3(sim.location)));
    try { const r = sim.runCommand("kill @s"); log("N18 kill @s successCount=" + r.successCount); } catch (e) { log("N18 kill THROW " + e); }
  });
  at(735, () => {
    log("N18 after kill isValid=" + sim.isValid + " health=" + (sim.isValid ? sim.getComponent("minecraft:health").currentValue : "n/a"));
    const drops = ov().getEntities({ type: "minecraft:item", location: { x: 20.5, y: Y0, z: 60.5 }, maxDistance: 8 });
    log("N18 dropped item entities=" + f(drops.map((e) => e.getComponent("minecraft:item").itemStack.typeId + " x" + e.getComponent("minecraft:item").itemStack.amount)));
  });
  at(760, () => {
    const ps = world.getPlayers({ name: "SimBot" });
    log("N18 players named SimBot=" + ps.length + " sim.isValid=" + sim.isValid + " respawn fn=" + typeof sim.respawn);
    try { sim.respawn?.(); } catch (e) { log("N18 respawn THROW " + e); }
  });
  at(820, () => {
    const ps = world.getPlayers({ name: "SimBot" });
    log("N18 after respawn attempt players=" + ps.length);
    if (ps.length) { sim = ps[0]; dumpInv("N18 after death/respawn", sim); log("N18 sim health=" + sim.getComponent("minecraft:health").currentValue); }
  });
}
