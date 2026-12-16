import { MolangVariableMap, system, TextPrimitive, world } from "@minecraft/server";

const FLOOR = -60;
const overworld = () => world.getDimension("overworld");
const run = (command) => overworld().runCommand(command);

let visits = 0;
const place = ({ x, y, z }) => ({ x: x + visits * 64, y: y + FLOOR, z });
const later = (seconds, action) => system.runTimeout(action, seconds * 20);

const stand = (position = { x: 0, y: 0, z: 0 }, target = { x: 0, y: 1.62, z: 10 }) => {
  for (const player of world.getAllPlayers()) player.teleport(place(position), { facingLocation: place(target) });
};

const fill = (from, to, block) => {
  const [a, b] = [place(from), place(to)];
  run(`fill ${a.x} ${a.y} ${a.z} ${b.x} ${b.y} ${b.z} ${block}`);
};

const label = (value, x, y, z) => {
  const text = new TextPrimitive(place({ x, y, z }), value);
  text.scale = 0.6;
  world.primitiveShapesManager.addText(text, overworld());
};

const spawn = (name, x, y = 0.5, z = 6) =>
  overworld().spawnEntity(`cec:${name}`, place({ x, y, z }), { initialRotation: 180 });

const named = (name, x, y = 0.5, z = 6) => {
  label(name, x, y - 0.2, z - 0.6);
  return spawn(name, x, y, z);
};

const row = (names, gap = 2, y = 0.5) =>
  names.map((name, index) => named(name, ((names.length - 1) / 2 - index) * gap, y));

const PAIRS = ["alpha", "add", "multiply", "opaque", "exclude", "multiply_twice", "add_alpha", "premultiplied",
  "zero_source_color", "dest_color_one", "zero_one", "dest_alpha_zero", "unknown_one", "unknown_zero"];

const wall = () => {
  for (let x = -8; x < 8; x++) fill({ x, y: 0, z: 8 }, { x, y: 8, z: 8 }, x % 2 ? "blue_concrete" : "white_concrete");
};

const slot = (index) => ({ x: 6 - (index % 7) * 2, y: 0.5 + Math.floor(index / 7) * 1.6 });

const play = (entity, name, options) => entity.playAnimation(`animation.cec.${name}`, options);

const scenes = {
  blend() {
    wall();
    [...PAIRS, "alpha_one_one", "alpha_zero_zero"].forEach((name, index) => {
      const { x, y } = slot(index);
      label(name, x, y - 0.15, 7.3);
      spawn(`blend_${name}`, x, y, 7.5);
    });
  },
  particles() {
    wall();
    PAIRS.forEach((name, index) => {
      const { x, y } = slot(index);
      label(name, x, y - 0.15, 7.3);
      overworld().spawnParticle(`cec:${name}`, place({ x, y: y + 0.5, z: 7.5 }), new MolangVariableMap());
    });
  },
  faces() {
    row(["triangle", "triangle_culled", "arrows"], 2.5);
    row(["triangle", "triangle_culled", "arrows"], 2.5, 3.5);
  },
  overlap() {
    row(["halves", "halves_culled"], 2.5);
    later(4, () => stand({ x: 3, y: 1, z: 1 }, { x: 0, y: 1, z: 6 }));
    later(8, () => stand({ x: 0, y: 0, z: 12 }, { x: 0, y: 1, z: 6 }));
  },
  shear() {
    row(["turned", "sheared"], 4);
    fill({ x: 0, y: 5, z: 3 }, { x: 0, y: 5, z: 3 }, "barrier");
    stand({ x: 0.5, y: 6, z: 3.5 }, { x: 0, y: 0, z: 6 });
  },
  scroll: () => row(["uv_plain", "uv_defined", "uv_undefined"]),
  mask() {
    fill({ x: -8, y: 0, z: 10 }, { x: 8, y: 1, z: 10 }, "white_concrete");
    label("mask, then box", 3, 0.2, 3.5);
    spawn("mask", 2.5, 0.5, 4);
    spawn("box", 3.5, 0.5, 6);
    label("box, then mask", -3, 0.2, 3.5);
    spawn("box", -3.5, 0.5, 6);
    spawn("mask", -2.5, 0.5, 4);
  },
  outlines: () => row(["outlined_none", "outlined_1", "outlined_2", "outlined_32"], 3),
  bounds() {
    row(["bounds_small", "bounds_large"], 5);
    later(4, () => stand(undefined, { x: 0, y: 14, z: 6 }));
  },
  controllers() {
    const entities = [0, 1, 2].map((index) => spawn("sides", 4 - index * 4));
    ["different", "same", "omitted"].forEach((name, index) => label(name, 4 - index * 4, 2.6, 6));
    const [different, same, omitted] = entities;
    later(1, () => {
      play(different, "sides.left", { controller: "cec_a" });
      play(different, "sides.right", { controller: "cec_b" });
      play(same, "sides.left", { controller: "cec_a" });
      play(omitted, "sides.left");
    });
    later(5, () => {
      play(same, "sides.right", { controller: "cec_a" });
      play(omitted, "sides.right");
    });
  },
  endings() {
    ["timeless", "once", "hold"].forEach((name, column) => [undefined, "0"].forEach((stopExpression, row) => {
      const entity = spawn("sides", 4 - column * 4, 0.5 + row * 2.2);
      label(`${name} ${stopExpression ?? "default"}`, 4 - column * 4, 0.3 + row * 2.2, 5.4);
      later(1, () => play(entity, `sides.${name}`, { controller: "cec_end", ...stopExpression && { stopExpression } }));
    }));
  },
  early() {
    [0, 1, 2, 5, 20].forEach((ticks, index) => {
      const x = 5 - index * 2.5;
      label(`${ticks} ticks`, x, 0.3, 5.4);
      const entity = spawn("sides", x);
      const lift = () => play(entity, "sides.left", { controller: "cec_early" });
      if (ticks) system.runTimeout(lift, ticks);
      else lift();
    });
  },
  runtime() {
    const [, stand] = row(["sides", "stand", "crystal"], 3);
    later(1, () => play(stand, "sides.left", { controller: "cec_stand" }));
  },
  variables() {
    const [plain, struct] = row(["variables", "variables", "variables"], 3);
    later(1, () => {
      play(plain, "variables.none", { stopExpression: "v.rx = 45;", controller: "cec_rx" });
      play(struct, "variables.none", { stopExpression: "v.uhead.xrot = 45;", controller: "cec_rx" });
    });
  },
  clocks() {
    row(["clocks"]);
    later(5, () => {
      stand(undefined, { x: 0, y: 1.62, z: -10 });
      spawn("clocks", 3);
    });
    later(13, () => stand());
  },
  dice() {
    const [before, during, reset] = row(["dice", "dice", "dice"], 3);
    ["90 before", "90 at 4 s", "0 at 10 s"].forEach((name, index) => label(name, 3 - index * 3, 2.4, 6));
    before.setProperty("cec:p", 90);
    reset.setProperty("cec:p", 90);
    later(1, () => [before, during, reset].forEach((entity) => play(entity, "dice.roll", { controller: "cec_roll" })));
    later(5, () => during.setProperty("cec:p", 90));
    later(11, () => reset.setProperty("cec:p", 0));
  },
  properties() {
    row(["synced", "unsynced", "synced"], 2).slice(0, 2).forEach((entity) => {
      entity.setProperty("cec:p", 16);
      entity.setProperty("cec:u", 16);
    });
    [262143, 174763, 131073].forEach((value, index) => {
      label(String(value), 4 - index * 4, 4, 5.8);
      spawn("bits", 4 - index * 4, 4.2).setProperty("cec:w", value);
    });
  },
  offscreen() {
    spawn("offscreen_on", 1.5, 0, -6);
    spawn("offscreen_off", -1.5, 0, -6);
    later(6, () => stand({ x: 0, y: 0, z: -12 }, { x: 0, y: 1.62, z: 10 }));
  },
};

system.afterEvents.scriptEventReceive.subscribe(({ id }) => {
  const [scope, name] = id.split(":");
  if (scope !== "cec") return;
  visits += 1;
  world.primitiveShapesManager.removeAll();
  for (const entity of overworld().getEntities()) if (entity.typeId.startsWith("cec:")) entity.remove();
  run("gamerule sendcommandfeedback false");
  run("hud @a hide all");
  stand();
  system.runTimeout(() => {
    fill({ x: -12, y: 0, z: -12 }, { x: 12, y: 10, z: 16 }, "air");
    scenes[name]();
  }, 30);
});
