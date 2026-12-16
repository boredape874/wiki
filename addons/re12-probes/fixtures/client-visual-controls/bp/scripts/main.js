import { MolangVariableMap, system, TextPrimitive, world } from "@minecraft/server";

const FLOOR = -60;
const overworld = () => world.getDimension("overworld");
const log = (kind, value) => console.warn(`CVC_ROW ${JSON.stringify({ kind, ...value })}`);

const clear = () => {
  world.primitiveShapesManager.removeAll();
  for (const entity of overworld().getEntities({ excludeTypes: ["minecraft:player"] })) entity.remove();
  overworld().runCommand(`fill -12 ${FLOOR} 2 12 ${FLOOR + 10} 16 air`);
};

const stand = (z = 0.5, y = FLOOR) => {
  for (const player of world.getAllPlayers()) {
    player.teleport({ x: 0.5, y, z }, { facingLocation: { x: 0.5, y: y + 1.62, z: 10 } });
  }
};

const text = (value, x, y, options = {}) => {
  const shape = new TextPrimitive({ x, y: FLOOR + y, z: 6 }, value);
  Object.assign(shape, options);
  world.primitiveShapesManager.addText(shape, overworld());
};

const spawn = (name, x) => overworld().spawnEntity(`cvc:${name}`, { x, y: FLOOR, z: 5.5 }).setRotation({ x: 0, y: 180 });
const place = (name, x, z = 6) => world.structureManager.place(`cvc:${name}`, overworld(), { x, y: FLOOR + 1, z });
const hold = (item) => overworld().runCommand(`replaceitem entity @e[family=!player,type=!player] slot.weapon.mainhand 0 ${item}`);

const vector = (id, name, x, value) => {
  const variables = new MolangVariableMap();
  if (name === "color") variables.setColorRGB("variable.color", value);
  else if (name) variables.setVector3(`variable.${name}`, value);
  overworld().spawnParticle(id, { x, y: FLOOR + 1.5, z: 5.5 }, variables);
};

const report = (name) => system.runTimeout(() => log("ready", { name, entities: overworld().getEntities({ excludeTypes: ["minecraft:player"] })
  .map(({ typeId, location }) => `${typeId.split(":")[1]} ${location.x.toFixed(1)} ${location.y.toFixed(2)}`) }), 20);

const stages = {
  text() {
    stand();
    const red = { red: 1, green: 0, blue: 0, alpha: 1 };
    text(" ".repeat(10), 3, 3, { backgroundColorOverride: red });
    text(" ".repeat(30), 0, 3, { backgroundColorOverride: red });
    text("ABC", -3, 3, { backgroundColorOverride: red });
    text("HALF", 3, 2, { backgroundColorOverride: { red: 0.5, green: 0, blue: 0, alpha: 1 } });
    text("SMALL", 0, 2, { backgroundColorOverride: { red: 0.05, green: 0, blue: 0, alpha: 1 } });
    overworld().runCommand(`fill -4 ${FLOOR} 4 4 ${FLOOR} 4 stone`);
    overworld().runCommand(`fill -4 ${FLOOR + 1} 4 4 ${FLOOR + 1} 4 stone`);
    text("BEHIND OFF", 2, 1, { depthTest: false });
    text("BEHIND ON", -2, 1, { depthTest: true });
  },
  particles() {
    stand();
    vector("cvc:vector", "dir", 4, { x: 1, y: 0, z: 0 });
    vector("cvc:vector", "dir", 3, { x: 0, y: 1, z: 0 });
    vector("cvc:vector", "dir", 2, { x: 0, y: 0, z: 1 });
    vector("cvc:plain", null, 1, null);
    vector("cvc:parametric", null, 1, null);
    vector("cvc:glass", null, 0.5, null);
    overworld().runCommand(`setblock -2 ${FLOOR + 1} 5 glass`);
    vector("cvc:glass", null, -1.5, null);
    overworld().runCommand(`setblock -4 ${FLOOR + 1} 5 glass`);
    vector("cvc:plain", null, -3.5, null);
  },
  dust() {
    stand();
    const repeat = system.runInterval(() => {
      for (const [id, x] of [["minecraft:colored_flame_particle", 3], ["minecraft:redstone_wire_dust_particle", -1]]) {
        vector(id, "color", x, { red: 0, green: 1, blue: 0 });
        vector(id, "color", x - 1, { red: 0, green: 0, blue: 1 });
      }
      overworld().runCommand(`particle minecraft:colored_flame_particle 0.5 ${FLOOR + 1.5} 5.5`);
    }, 2);
    system.runTimeout(() => system.clearRun(repeat), 200);
  },
  poses() {
    stand();
    ["still", "constant", "statements", "hangul", "hangul_still", "comma", "poly"]
      .forEach((name, index) => spawn(name, 4.5 - index * 1.3));
  },
  hands() {
    stand(2.5);
    ["hand_on", "hand_off", "hand_lower", "hand_other"].forEach((name, index) => spawn(name, 2 - index));
    hold("stone");
  },
  swords() {
    stages.hands();
    hold("diamond_sword");
  },
  carts() {
    stand();
    place("cart_low", 3);
    place("cart_high", 0);
    place("cart_off", -3);
  },
  offset() {
    stand();
    overworld().runCommand(`setblock 2 ${FLOOR} 6 stone`);
    overworld().runCommand(`setblock 2 ${FLOOR + 1} 6 smooth_stone_slab`);
    overworld().runCommand(`fill -2 ${FLOOR} 6 -2 ${FLOOR + 1} 6 stone`);
    for (const [name, x, y] of [["cart_high", 0, 1], ["cart_low", 2, 2], ["cart_low", -2, 3]]) {
      world.structureManager.place(`cvc:${name}`, overworld(), { x, y: FLOOR + y, z: 6 });
    }
  },
  clouds() {
    stand();
    place("cloud_green", 2);
    place("cloud_red", -3);
  },
  slimes() {
    stand(-6);
    overworld().runCommand("difficulty easy");
    place("slime_4", 4, 8);
    place("slime_80", -4, 8);
  },
  raw() {
    stand();
    const tell = (translate, score) => {
      overworld().runCommand("scoreboard objectives add cvc dummy");
      overworld().runCommand(`scoreboard players set pick cvc ${score}`);
      const message = { rawtext: [{ text: `${translate.length}/${score} ` }, { translate, with: { rawtext: [
        { score: { name: "pick", objective: "cvc" } }, { text: "ALPHA" }, { text: "BRAVO" }, { text: "CHARLIE" }] } }] };
      overworld().runCommand(`tellraw @a ${JSON.stringify(message)}`);
    };
    for (const score of [1, 2, 3, 4]) ["%%s", "%%%%s"].forEach((pattern) => tell(pattern, score));
    world.sendMessage({ rawtext: [{ text: "KEY " }, { translate: "createWorldScreen.tileDrops" }] });
    world.sendMessage({ rawtext: [{ text: "MISSING " }, { translate: "cvc.no.such.key" }] });
    world.sendMessage("GLYPH ᴀʙᴄᴅᴇꜰɢʜɪ ₀₁₂₃₄₅₆₇₈₉ END");
  },
  title() {
    stand();
    overworld().runCommand("scoreboard objectives add cvc dummy");
    [1, 2, 3].forEach((score, index) => system.runTimeout(() => {
      overworld().runCommand(`scoreboard players set pick cvc ${score}`);
      const message = { rawtext: [{ text: `${score} ` }, { translate: "%%%%s", with: { rawtext: [
        { score: { name: "pick", objective: "cvc" } }, { text: "ALPHA" }, { text: "BRAVO" }, { text: "CHARLIE" }] } }] };
      overworld().runCommand(`titleraw @a title ${JSON.stringify(message)}`);
    }, 1 + index * 60));
  },
  actionbar() {
    stand();
    const show = (value) => world.getAllPlayers().forEach((player) => player.onScreenDisplay.setActionBar(value));
    const repeat = system.runInterval(() => show(`TOP LINE${"\n".repeat(12)}`), 10);
    system.runTimeout(() => system.clearRun(repeat), 200);
    system.runTimeout(() => {
      const plain = system.runInterval(() => show("TOP LINE"), 10);
      system.runTimeout(() => system.clearRun(plain), 200);
    }, 260);
  },
};

system.afterEvents.scriptEventReceive.subscribe(({ id }) => {
  const [scope, name] = id.split(":");
  if (scope !== "cvc") return;
  try {
    if (name !== "all") return void (clear(), stages[name](), report(name));
    for (const stage of Object.keys(stages)) {
      clear();
      try {
        stages[stage]();
        log("ready", { name: stage, entities: overworld().getEntities().map(({ typeId }) => typeId) });
      } catch (error) {
        log("error", { name: stage, message: String(error) });
      }
    }
    log("done", {});
  } catch (error) {
    log("error", { name, message: String(error) });
  }
});
