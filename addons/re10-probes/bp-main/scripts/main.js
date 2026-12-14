import { system, world, ItemStack } from "@minecraft/server";

console.warn("RE10 loaded");

function firstPlayer() {
  return world.getAllPlayers()[0];
}

function out(player, line) {
  player.sendMessage(line);
  console.warn(`RE10 ${line.replace(/§./g, "")}`);
}

const verdict = (ok) => (ok ? "§aPASS§r" : "§cFAIL§r");

function run(source, cmd) {
  try {
    return { n: source.runCommand(cmd).successCount };
  } catch (e) {
    return { err: String(e?.message ?? e) };
  }
}

function title(player, text, subtitle, ticks) {
  player.onScreenDisplay.setTitle(text, { subtitle, fadeInDuration: 0, stayDuration: ticks, fadeOutDuration: 0 });
}

// V-01: dialogue file + minecraft:npc on the player + interact block.

function v01(p) {
  out(p, `[V-01] player hasComponent("minecraft:npc") = ${p.hasComponent("minecraft:npc")}`);
  const r = run(p, "dialogue open @s @s re10_probe");
  out(p, `[V-01a] /dialogue open @s @s re10_probe -> ${r.err ? "ERR " + r.err : "successCount=" + r.n} (want 1 and a "Probe NPC" window)`);
}

function v01block(p, msg) {
  const on = msg !== "off";
  p.triggerEvent(on ? "re10:npc_block_add" : "re10:npc_block_remove");
  out(p, `[V-01c] interact block ${on ? "ON" : "OFF"}`);
}

function npcEcho(event) {
  const src = event.sourceEntity;
  const who = src ? `${src.typeId}${src.typeId === "minecraft:player" ? " " + src.name : ""}` : event.sourceType;
  world.sendMessage(`[V-01] ${event.message} ran (source=${who})`);
  console.warn(`RE10 [V-01] ${event.message} ran (source=${who})`);
}

// V-02: hasitem rules. Wants: T match, F no match, E command error, !T anything but a match, ? value only.

const has = (a) => `execute if entity @s[hasitem=${a}]`;
const V02 = [
  ["item omitted", has("{quantity=1}"), "E"],
  ["defaults", has("{item=emerald}"), "T"],
  ["location omitted reaches inventory", has("{item=diamond}"), "T"],
  ["quantity exact", has("{item=emerald,quantity=3}"), "T"],
  ["quantity exact, wrong", has("{item=emerald,quantity=4}"), "F"],
  ["quantity range 2..", has("{item=emerald,quantity=2..}"), "T"],
  ["quantity negation !3", has("{item=emerald,quantity=!3}"), "F"],
  ["slot exact", has("{item=diamond,location=slot.inventory,slot=4}"), "T"],
  ["slot range 0..3", has("{item=diamond,location=slot.inventory,slot=0..3}"), "F"],
  ["slot negation !4", has("{item=diamond,location=slot.inventory,slot=!4}"), "F"],
  ["slot without location", has("{item=emerald,slot=0}"), "?"],
  ["data exact", has("{item=potion,data=5}"), "T"],
  ["data exact, wrong", has("{item=potion,data=0}"), "F"],
  ["data range 0..5 (claim: not accepted)", has("{item=potion,data=0..5}"), "!T"],
  ["data negation !0 (claim: not accepted)", has("{item=potion,data=!0}"), "!T"],
  ["data -1 (claim: not accepted)", has("{item=potion,data=-1}"), "!T"],
  ["none: quantity=0", has("{item=gold_ingot,quantity=0}"), "T"],
  ["none: quantity=0 while held", has("{item=emerald,quantity=0}"), "F"],
  ["none: quantity=!1..", has("{item=gold_ingot,quantity=!1..}"), "T"],
  ["AND, both held", has("[{item=emerald},{item=diamond}]"), "T"],
  ["AND, one missing", has("[{item=emerald},{item=gold_ingot}]"), "F"],
  ["OR via unless, one held", "execute unless entity @s[hasitem=[{item=emerald,quantity=0},{item=gold_ingot,quantity=0}]]", "T"],
  ["OR via unless, none held", "execute unless entity @s[hasitem=[{item=gold_ingot,quantity=0},{item=iron_ingot,quantity=0}]]", "F"],
  ["empty hand: item=air mainhand", has("{item=air,location=slot.weapon.mainhand}"), "?"],
];

function got(r) {
  if (r.err) return /fail|no targets/i.test(r.err) ? "F" : "E";
  return r.n > 0 ? "T" : "F";
}

function check(want, g) {
  return want === "!T" ? g !== "T" : g === want;
}

function v02(p) {
  const setup = [
    "clear @s",
    "replaceitem entity @s slot.hotbar 0 emerald 3",
    "replaceitem entity @s slot.hotbar 2 potion 1 5",
    "replaceitem entity @s slot.inventory 4 diamond 2",
  ];
  for (const cmd of setup) {
    const r = run(p, cmd);
    if (r.err) out(p, `[V-02] setup "${cmd}" ERR ${r.err}`);
  }
  p.selectedSlotIndex = 8;
  out(p, "[V-02] inventory: hotbar0 emerald x3, hotbar2 potion data 5, inventory4 diamond x2, hotbar8 empty (selected)");
  let pass = 0;
  let total = 0;
  V02.forEach(([label, cmd, want], i) => {
    const r = run(p, cmd);
    const g = got(r);
    const n = String(i + 1).padStart(2, "0");
    const err = r.err ? ` (${r.err.slice(0, 60)})` : "";
    if (want === "?") {
      out(p, `[V-02] ${n} VALUE ${label}: ${g}${err}`);
      return;
    }
    total++;
    const ok = check(want, g);
    if (ok) pass++;
    out(p, `[V-02] ${n} ${verdict(ok)} ${label}: got ${g} want ${want}${err}`);
  });

  const l = p.location;
  const cart = p.dimension.spawnEntity("minecraft:hopper_minecart", { x: l.x, y: l.y + 0.5, z: l.z + 2 });
  const c = cart.getComponent("minecraft:inventory").container;
  c.setItem(0, new ItemStack("minecraft:cobblestone", 5));
  c.setItem(3, new ItemStack("minecraft:cobblestone", 2));
  for (const [q, want] of [[7, "T"], [5, "F"]]) {
    const g = got(run(cart, has(`{item=cobblestone,quantity=${q}}`)));
    total++;
    if (g === want) pass++;
    out(p, `[V-02] cart ${verdict(g === want)} hopper minecart (5+2 cobblestone) quantity=${q}: got ${g} want ${want}`);
  }
  cart.remove();

  for (const cmd of ["clear @s potion -1 0", "clear @s potion 5 0"]) {
    const r = run(p, cmd);
    out(p, `[V-02] VALUE /${cmd}: ${r.err ? "ERR " + r.err.slice(0, 60) : "successCount=" + r.n}`);
  }
  out(p, `[V-02] summary ${pass}/${total} PASS`);
}

// V-03: written book through the minecraft:book component.

function tryDo(f) {
  try {
    f();
    return "ok";
  } catch (e) {
    return `throw ${e?.reason ?? ""} ${e?.message ?? e}`.replace(/\s+/g, " ").trim();
  }
}

function v03(p) {
  const inv = p.getComponent("minecraft:inventory").container;
  const fresh = () => new ItemStack("minecraft:written_book", 1);
  const book = (stack) => stack.getComponent("minecraft:book");
  const sign = (t) => tryDo(() => book(fresh()).signBook(t, p.name));

  const first = fresh();
  const b = book(first);
  out(p, `[V-03] written_book getComponent("minecraft:book"): ${verdict(!!b)}`);
  if (!b) return;
  const pages = ["§cRED§r plain\nsecond line §9BLUE", "page 2 §lBOLD§r\n\nafter a blank line"];
  out(p, `[V-03] setContents with \\n and § -> ${tryDo(() => b.setContents(pages))}`);
  out(p, `[V-03] signBook("Probe Book") -> ${tryDo(() => b.signBook("Probe Book", p.name))}, isSigned=${b.isSigned} title=${b.title} pages=${b.pageCount}`);
  inv.addItem(first);

  const a16 = sign("A".repeat(16));
  const a17 = sign("A".repeat(17));
  out(p, `[V-03] ASCII title 16 -> ${a16} ${verdict(a16 === "ok")}`);
  out(p, `[V-03] ASCII title 17 -> ${a17} ${verdict(a17 !== "ok")}`);
  out(p, `[V-03] Hangul title "스크립트" (4) -> ${sign("스크립트")}`);
  let maxOk = 0;
  let firstFail = "none";
  for (let n = 1; n <= 16; n++) {
    const r = sign("가".repeat(n));
    if (r === "ok") maxOk = n;
    else if (firstFail === "none") firstFail = `n=${n} ${r}`;
  }
  out(p, `[V-03] Hangul title: longest accepted ${maxOk} chars (${maxOk * 3} UTF-8 bytes), first failure ${firstFail}`);
  const h15 = sign("가".repeat(15));
  out(p, `[V-03] claim "15 Hangul title throws" -> ${h15} ${verdict(h15 !== "ok")}`);

  for (const [label, text, wantOk] of [
    ["page 256 ASCII", "a".repeat(256), true],
    ["page 257 ASCII", "a".repeat(257), false],
    ["page 85 Hangul (255 bytes)", "가".repeat(85), null],
    ["page 86 Hangul (258 bytes)", "가".repeat(86), null],
    ["page 256 Hangul", "가".repeat(256), null],
  ]) {
    const r = tryDo(() => book(fresh()).setContents([text]));
    out(p, `[V-03] ${label} -> ${r}${wantOk === null ? "" : " " + verdict((r === "ok") === wantOk)}`);
  }
  const p50 = tryDo(() => book(fresh()).setContents(Array(50).fill("x")));
  const p51 = tryDo(() => book(fresh()).setContents(Array(51).fill("x")));
  out(p, `[V-03] 50 pages -> ${p50} ${verdict(p50 === "ok")}; 51 pages -> ${p51} ${verdict(p51 !== "ok")}`);

  if (maxOk > 0) {
    const k = fresh();
    tryDo(() => book(k).setContents(["한글 페이지\n§a초록 줄"]));
    tryDo(() => book(k).signBook("가".repeat(maxOk), p.name));
    inv.addItem(k);
  }
  out(p, `[V-03] gave "Probe Book"${maxOk > 0 ? " and a Hangul-titled book" : ""}: open them and check colours and line breaks`);
}

// V-04: /controlscheme acceptance per camera preset.

const PRESETS = [
  "minecraft:first_person",
  "minecraft:third_person",
  "minecraft:third_person_front",
  "minecraft:free",
  "minecraft:follow_orbit",
  "minecraft:fixed_boom",
  "re10:free_tilt",
];
const SCHEMES = [
  ["locked_player_relative_strafe", "LockedPlayerRelativeStrafe", "LPRS"],
  ["camera_relative", "CameraRelative", "CR"],
  ["player_relative", "PlayerRelative", "PR"],
  ["camera_relative_strafe", "CameraRelativeStrafe", "CRS"],
  ["player_relative_strafe", "PlayerRelativeStrafe", "PRS"],
];
const short = (en) => SCHEMES.find((s) => s[1] === en)?.[2] ?? String(en);

function scheme(p) {
  try {
    return p.getControlScheme();
  } catch (e) {
    return "?";
  }
}

async function v04(p) {
  out(p, "[V-04] o=accepted and read back, x=error, x0=successCount 0, ?XX=accepted but reads XX");
  for (const preset of PRESETS) {
    const c = run(p, `camera @s set ${preset}`);
    if (c.err || !c.n) {
      out(p, `[V-04] ${preset}: camera set failed ${c.err ?? "successCount=0"}`);
      continue;
    }
    await system.waitTicks(4);
    const cells = [];
    for (const [cmd, en, ab] of SCHEMES) {
      const r = run(p, `controlscheme @s set ${cmd}`);
      await system.waitTicks(1);
      const now = scheme(p);
      cells.push(`${ab}=${r.err ? "x" : !r.n ? "x0" : now === en ? "o" : "?" + short(now)}`);
    }
    run(p, "controlscheme @s clear");
    await system.waitTicks(1);
    cells.push(`clear->${short(scheme(p))}`);
    out(p, `[V-04] ${preset}: ${cells.join(" ")}`);
  }
  run(p, "controlscheme @s clear");
  run(p, "camera @s clear");
  out(p, "[V-04] matrix done, camera and control scheme cleared");
}

let watchRun;

function watch(p, on) {
  if (watchRun !== undefined) system.clearRun(watchRun);
  watchRun = undefined;
  if (!on) return;
  watchRun = system.runInterval(() => {
    if (!p.isValid) return;
    const r = p.getRotation();
    p.onScreenDisplay.setActionBar(`rx=${r.x.toFixed(1)} ry=${r.y.toFixed(1)} scheme=${short(scheme(p))}`);
  }, 2);
}

async function v04set(p, msg) {
  const [preset, cmd] = msg.split(" ");
  if (!preset || preset === "clear") {
    run(p, "controlscheme @s clear");
    run(p, "camera @s clear");
    watch(p, false);
    out(p, "[V-04] cleared");
    return;
  }
  const c = run(p, `camera @s set ${preset}`);
  await system.waitTicks(4);
  const r = cmd ? run(p, `controlscheme @s set ${cmd}`) : { n: 0 };
  watch(p, true);
  out(p, `[V-04] camera ${preset} -> ${c.err ?? "ok"}; controlscheme ${cmd ?? "-"} -> ${r.err ?? "successCount=" + r.n}; now ${scheme(p)}`);
}

// V-05: sky cubemap face order. Bedrock yaw: 0 south, 90 west, 180 north, -90 east.

const V05 = [
  ["NORTH (-Z)", 0, 180, "screen top = up"],
  ["EAST (+X)", 0, -90, "screen top = up"],
  ["SOUTH (+Z)", 0, 0, "screen top = up"],
  ["WEST (-X)", 0, 90, "screen top = up"],
  ["UP", -90, 180, "screen top = SOUTH"],
  ["DOWN", 90, 180, "screen top = NORTH"],
];

async function v05(p, msg) {
  const l = p.location;
  const location = { x: l.x, y: msg === "low" ? l.y + 1.62 : l.y + 800, z: l.z };
  out(p, `[V-05] camera at y=${location.y.toFixed(0)}; for each view record the face digit, the label at the screen top and whether the text is mirrored`);
  for (let i = 0; i < V05.length; i++) {
    const [name, pitch, yaw, top] = V05[i];
    p.camera.setCamera("minecraft:free", { location, rotation: { x: pitch, y: yaw } });
    title(p, `§l${name}`, `${i + 1}/6  ${top}`, 100);
    out(p, `[V-05] ${i + 1}/6 looking ${name}, ${top}`);
    await system.waitTicks(100);
  }
  p.camera.clear();
  out(p, "[V-05] tour done, camera cleared");
}

// V-06: Vibrant Visuals cubemap settings applied through client_biome.

async function v06(p) {
  let biome = "n/a";
  try {
    biome = p.dimension.getBiome(p.location).id;
  } catch (e) {
    biome = `n/a (${e})`;
  }
  const cube = { "minecraft:plains": "re10:cube_a", "minecraft:desert": "re10:cube_b" }[biome] ?? "none (control)";
  out(p, `[V-06] Vibrant Visuals must be ON. biome=${biome}, cubemap from this pack: ${cube}`);
  const keep = world.getTimeOfDay();
  for (const [name, t] of [["noon", 6000], ["sunset", 12000], ["midnight", 18000], ["sunrise", 23000]]) {
    world.setTimeOfDay(t);
    title(p, `§l${name}`, `time ${t}  ${biome}`, 100);
    out(p, `[V-06] ${name} (time ${t}): record sky brightness, colour and horizon`);
    await system.waitTicks(100);
  }
  world.setTimeOfDay(keep);
  out(p, "[V-06] tour done, time restored");
}

const handlers = {
  "re10:v01": v01,
  "re10:v01block": v01block,
  "re10:v02": v02,
  "re10:v03": v03,
  "re10:v04": v04,
  "re10:v04set": v04set,
  "re10:watch": (p, msg) => watch(p, msg !== "off"),
  "re10:v05": v05,
  "re10:v06": v06,
};

system.afterEvents.scriptEventReceive.subscribe((event) => {
  if (event.id === "re10:npc") {
    npcEcho(event);
    return;
  }
  const handler = handlers[event.id];
  if (!handler) return;
  const src = event.sourceEntity;
  const player = src?.typeId === "minecraft:player" ? src : firstPlayer();
  Promise.resolve()
    .then(() => handler(player, event.message))
    .catch((e) => out(player, `[${event.id}] error ${e}`));
});
