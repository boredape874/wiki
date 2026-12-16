import { MolangVariableMap, system, TextPrimitive, world } from "@minecraft/server";

const FLOOR = -60;
const DEPTH = 5.5;
const X = { x: 1, y: 0, z: 0 };
const Y = { x: 0, y: 1, z: 0 };
const Z = { x: 0, y: 0, z: 1 };
const overworld = () => world.getDimension("overworld");
const run = (command) => overworld().runCommand(command);

let visits = 0;
const originX = () => visits * 64;
const place = ({ x, y, z }) => ({ x: x + originX(), y, z });

const stand = (position = { x: 0.5, y: FLOOR, z: 0.5 }, target = { x: 0.5, y: FLOOR + 1.62, z: 10 }) => {
  for (const player of world.getAllPlayers()) player.teleport(place(position), { facingLocation: place(target) });
};

const fill = (from, to, block) => {
  const [a, b] = [place(from), place(to)];
  run(`fill ${a.x} ${a.y} ${a.z} ${b.x} ${b.y} ${b.z} ${block}`);
};

const label = (value, x, y = 0.5) =>
  world.primitiveShapesManager.addText(new TextPrimitive(place({ x, y: FLOOR + y, z: DEPTH }), value), overworld());

const show = (name, x, { y = 1.5, z = DEPTH, set } = {}) => {
  const variables = new MolangVariableMap();
  set?.(variables);
  overworld().spawnParticle(`cpc:${name}`, place({ x, y: FLOOR + y, z }), variables);
};

const line = (names, gap = 1.2) => names.forEach((name, index) => {
  const x = 0.5 + ((names.length - 1) / 2 - index) * gap;
  label(name, x, index % 2 ? 0.2 : 0.6);
  show(name, x);
});

const scenes = {
  instant() {
    stand({ x: 0.5, y: FLOOR, z: -2.5 });
    ["instant_500", "instant_1000", "instant_2000"].forEach((name, index) => {
      label(name, 5.5 - index * 4.5, 0.2);
      show(name, 3.5 - index * 4.5, { y: 0.5 });
    });
  },
  steady() {
    stand({ x: 0.5, y: FLOOR, z: -2.5 });
    ["instant_500", "steady_burst", "steady_capped"].forEach((name, index) => {
      label(name, 5.5 - index * 4.5, 0.2);
      show(name, 3.5 - index * 4.5, { y: 0.5 });
    });
  },
  order: () => (stand(), line(["order_forward", "order_reverse", "order_none", "tint_after", "tint_before", "tint_kept"])),
  unknown: () => (stand(), line(["unknown_add", "unknown_multiply", "unknown_control", "unknown_size"])),
  uv: () => (stand(), line(["uv_moving", "uv_still", "uv_growing"])),
  packed: () => (stand(), line(["packed_large", "packed_small", "packed_control", "packed_color", "packed_color_control"])),
  life: () => (stand(), line(["long_life", "long_expired", "long_expired_late", "kill_control", "kill_timeline"])),
  children() {
    stand();
    line(["event_literal", "event_parent"], 2);
    label("child variable.got=1", -3);
    label("child v.got=1", 4);
    show("child", 4, { set: (map) => map.setFloat("v.got", 1) });
    show("child", -3, { set: (map) => map.setFloat("variable.got", 1) });
  },
  values() {
    stand();
    [["speed 1 X", 1, X], ["speed 3 Y", 3, Y], ["speed 5 Z", 5, Z]].forEach(([text, speed, direction], index) => {
      label(text, 4 - index * 1.4);
      show("speed_direction", 4 - index * 1.4, { set: (map) => map.setSpeedAndDirection("variable.mv", speed, direction) });
    });
    [[0.2, 0], [0.5, 0], [0.5, 45]].forEach(([wide, turn], index) => {
      label(`w${wide} r${turn}`, -0.2 - index * 1.4);
      show("float_pair", -0.2 - index * 1.4, { set: (map) => (map.setFloat("variable.wide", wide), map.setFloat("variable.turn", turn)) });
    });
  },
  travel() {
    stand();
    fill({ x: 0, y: FLOOR, z: 6 }, { x: 0, y: FLOOR + 2, z: 6 }, "stone");
    [[1, 1.4], [4, 2.2]].forEach(([speed, y]) => show("travel", 4.5, { y, z: 6.5, set: (map) => {
      map.setFloat("variable.speed", speed);
      map.setFloat("variable.distance", 3.2);
      map.setVector3("variable.dir", { x: -1, y: 0, z: 0 });
    } }));
  },
  facing() {
    stand();
    ["direction_x", "direction_y", "direction_z", "lookat_direction"].forEach((mode, column) => {
      label(mode, 4 - column * 2.2, 0.2);
      [X, Y].forEach((direction, row) => show(`facing_${mode}`, 4 - column * 2.2, { y: 1.1 + row * 1.6,
        set: (map) => map.setVector3("variable.dir", direction) }));
    });
  },
  scale() {
    stand();
    for (let x = -3; x <= 3; x++) for (let y = 0; y < 5; y++) {
      const cell = { x, y: FLOOR + y, z: 7 };
      fill(cell, cell, `${(x + y) % 2 ? "black" : "white"}_concrete`);
    }
    show("scale_one", 0.5, { y: 2.5, z: 8.05 });
    stand({ x: 0.5, y: FLOOR, z: 14.5 }, { x: 0.5, y: FLOOR + 1.62, z: 7 });
  },
  planes() {
    ["alpha", "opaque", "blend"].forEach((material, row) => ["xy", "xz", "yz"].forEach((plane, column) =>
      show(`plane_${plane}${material === "alpha" ? "" : `_${material}`}`, 2.5 - column * 2, { y: 1 + row * 1.2 })));
    const views = [[0.5, FLOOR, 0.5], [-5.5, FLOOR, DEPTH], [0.5, FLOOR, 10.5], [6.5, FLOOR, DEPTH]];
    views.forEach(([x, y, z], index) => system.runTimeout(() =>
      stand({ x, y, z }, { x: 0.5, y: FLOOR + 1.62, z: DEPTH }), index * 80 + 1));
  },
  cube() {
    fill({ x: 3, y: FLOOR, z: 2 }, { x: 3, y: FLOOR + 1, z: 2 }, "stone");
    fill({ x: -3, y: FLOOR, z: 8 }, { x: -3, y: FLOOR + 1, z: 8 }, "stone");
    stand({ x: 3.5, y: FLOOR + 2, z: 2.5 }, { x: 0.5, y: FLOOR + 1.5, z: DEPTH });
    system.runTimeout(() => stand({ x: -2.5, y: FLOOR + 2, z: 8.5 }, { x: 0.5, y: FLOOR + 1.5, z: DEPTH }), 80);
    for (const plane of ["xy", "xz", "yz"]) for (const side of ["near", "far"]) show(`cube_${plane}_${side}`, 0.5);
  },
  tall() {
    stand(undefined, { x: 0.5, y: FLOOR + 1.62, z: 10 });
    show("tall", 0.5, { y: 1, z: 10.5 });
    show("tall_center", 0.5, { y: 1, z: 10 });
    system.runTimeout(() => stand(undefined, { x: 0.5, y: FLOOR + 20, z: 10.5 }), 60);
  },
  command: () => (stand(), run(`particle cpc:speed_direction ${originX() + 0.5} ${FLOOR + 1.5} 5.5`)),
};

system.afterEvents.scriptEventReceive.subscribe(({ id }) => {
  const [scope, name] = id.split(":");
  if (scope !== "cpc") return;
  visits += 1;
  world.primitiveShapesManager.removeAll();
  run("gamerule sendcommandfeedback false");
  run("hud @a hide all");
  stand();
  system.runTimeout(() => {
    fill({ x: -12, y: FLOOR, z: 1 }, { x: 12, y: FLOOR + 10, z: 16 }, "air");
    scenes[name]();
  }, 30);
});
