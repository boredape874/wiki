import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ORE, KIND, rect, heading, bevel, card, pixels, ICON } from "../../_shared/ore-ui.mjs";

const NS = "emf_box";
const TITLE = "§b§w§m§f";
const READY_SECONDS = 10;
const GAMES = 4;
const FIGURE_COLUMNS = 4;
const FIGURE_ROWS = 2;
const EMOTES = ["Hi", "Clap", "Jump", "Nod"];
const SLOT = { rows: 1, rowSize: 5, title: 21, description: 22, header: 23, timer: 24, estimate: 25, count: 26, feed: 27, footer: 28, primary: 29, secondary: 30, readyBar: 31, primaryLabel: 42, secondaryLabel: 43, figures: 44, figureSize: 3, emotes: 68, emoteLabels: 72 };
const FIGURE_PART = { id: 0, badge: 1, name: 2 };
const ROW_PART = { button: 0, name: 1, subtitle: 2, online: 3, state: 4 };

const WINDOW = [312, 226];
const ROW = [120, 34];
const ROW_GAP = 3;
const LIST = [8, 27];
const DETAIL_X = 136;
const DETAIL_W = 168;
const FIGURE_CELL = [DETAIL_W / FIGURE_COLUMNS, 41];
const FIGURES_Y = 79;
const DOLL = 16;
const BOT_DROP = 1.35;
const BADGE = 10;
const BAR = [DETAIL_W, 4];
const BUTTON = [80, 20];
const BUTTON_Y = 186;
const EMOTE_BUTTON = [BUTTON[0] / EMOTES.length, BUTTON[1]];
const TITLE_BAR = { height: 19, shadow: 2, button: 21 };
const FOOTER_Y = 210;

const out = join(dirname(fileURLToPath(import.meta.url)), "..", "rp", "ui", `${NS}.json`);

const CLEAN = "(#hover_text - '§o' - '§f' - '§r')";
const slotText = { binding_type: "collection", binding_collection_name: "container_items", binding_name: "#hover_text", binding_condition: "always" };
const topLeft = { anchor_from: "top_left", anchor_to: "top_left" };

function anims() {
  return {
    pop: { anim_type: "size", easing: "out_back", from: [0, 0], to: [BADGE, BADGE], duration: 0.18 },
    pulse_out: { anim_type: "alpha", easing: "in_sine", from: 1, to: 0.25, duration: 0.6, next: `@${NS}.pulse_in` },
    pulse_in: { anim_type: "alpha", easing: "out_sine", from: 0.25, to: 1, duration: 0.6, next: `@${NS}.pulse_out` },
    ready_drain: { anim_type: "size", from: BAR, to: [0, BAR[1]], duration: READY_SECONDS },
  };
}

function keyedDefs(prefix, bodies) {
  const defs = {};
  const ids = {};
  const bag = { "#k": [] };
  for (const [key, body] of Object.entries(bodies)) {
    const def = `${prefix}_${key}`;
    defs[def] = body;
    ids[key] = `@${NS}.${def}`;
    bag[`#k${key}`] = [key];
  }
  return { defs, ids, bag };
}

function keyedCell(name, size, keyed) {
  return {
    type: "stack_panel",
    size,
    factory: { name, control_ids: keyed.ids },
    property_bag: keyed.bag,
    bindings: [
      slotText,
      { binding_type: "view", binding_condition: "always", source_property_name: `('#k' + ${CLEAN})`, target_property_name: "#collection_length" },
    ],
  };
}

function badgeBody(frame, mark) {
  const controls = [{ frame: { type: "image", texture: `textures/ui/emf/${frame}`, size: FIGURE_CELL, ...topLeft, layer: 1 } }];
  if (mark) {
    controls.push({
      holder: {
        type: "panel", size: [BADGE, BADGE], anchor_from: "top_right", anchor_to: "top_right", offset: [-1, 1], layer: 2,
        controls: [{ mark: { type: "image", texture: `textures/ui/emf/${mark}`, size: [BADGE, BADGE], anims: [`@${NS}.pop`] } }],
      },
    });
  }
  return { type: "panel", size: FIGURE_CELL, controls };
}

const badges = keyedDefs("badge", {
  E: badgeBody("figure_empty"),
  M: badgeBody("figure_member"),
  Y: badgeBody("figure_you"),
  MA: badgeBody("figure_member", "pip_accepted"),
  YA: badgeBody("figure_you", "pip_accepted"),
  MX: badgeBody("figure_member", "pip_declined"),
  YX: badgeBody("figure_you", "pip_declined"),
});

const rowFrame = (texture, extra = []) => ({
  type: "panel",
  size: ROW,
  controls: [{ frame: { type: "image", texture: `textures/ui/emf/${texture}`, size: ROW, layer: 1 } }, ...extra],
});

const liveDot = {
  dot: {
    type: "image", texture: "textures/ui/emf/dot", size: [6, 6], layer: 2,
    anchor_from: "top_right", anchor_to: "top_right", offset: [-6, 6], anims: [`@${NS}.pulse_out`],
  },
};

const rowStates = keyedDefs("row", { S: rowFrame("row_selected"), Q: rowFrame("row_queued", [liveDot]) });

const readyBody = {
  type: "panel",
  size: BAR,
  controls: [
    { track: { type: "image", texture: "textures/ui/emf/bar_track", size: BAR, layer: 1 } },
    { fill: { type: "image", texture: "textures/ui/emf/bar_fill", size: BAR, layer: 2, ...topLeft, anims: [`@${NS}.ready_drain`] } },
  ],
};

const readyBars = keyedDefs("ready", { Ta: readyBody, Tb: readyBody });

const slotWrap = (name, size, offset, layer, child) => ({
  [name]: {
    type: "stack_panel", orientation: "vertical", collection_name: "container_items", size, offset, ...topLeft, layer,
    controls: [child],
  },
});

function text(name, index, size, offset, scale = 1, align = "left", { color = ORE.text, def = "slot_label", layer = 8 } = {}) {
  return slotWrap(name, size, offset, layer, {
    [`slot@${NS}.${def}`]: { collection_index: index, size, $emf_scale: scale, $emf_align: align, $emf_color: color },
  });
}

function keyed(name, index, size, offset, layer, cellDef) {
  return slotWrap(name, size, offset, layer, { [`slot@${NS}.${cellDef}`]: { collection_index: index, size } });
}

// Game rows are Ore UI cards; the action and emote buttons are general bevel buttons whose label is drawn from another slot.
const LOOKS = {
  card: { default: card("default"), hover: card("hover"), pressed: card("selected") },
  general: { default: bevel("general", "default"), hover: bevel("general", "hover"), pressed: bevel("general", "pressed") },
};

function quickButton(index, size, hideWhenEmpty, look) {
  const bindings = [{ binding_type: "collection_details", binding_collection_name: "container_items" }];
  if (hideWhenEmpty) {
    bindings.push(slotText, { binding_type: "view", binding_condition: "always", source_property_name: `(not (${CLEAN} = ''))`, target_property_name: "#visible" });
  }
  return {
    b: {
      type: "button",
      size,
      collection_index: index,
      default_control: "default",
      hover_control: "hover",
      pressed_control: "pressed",
      sound_name: "random.click",
      sound_volume: 1.0,
      sound_pitch: 1.0,
      bindings,
      button_mappings: [
        { from_button_id: "button.menu_select", to_button_id: "button.container_auto_place", mapping_type: "pressed", consume_event: false },
        { from_button_id: "button.menu_ok", to_button_id: "button.container_auto_place", mapping_type: "focused", consume_event: false },
      ],
      controls: Object.entries(LOOKS[look]).map(([state, body]) => ({ [state]: body })),
    },
  };
}

const slotButton = (name, index, size, offset, hideWhenEmpty, look) => slotWrap(name, size, offset, 2, quickButton(index, size, hideWhenEmpty, look));

function row(g) {
  const base = SLOT.rows + g * SLOT.rowSize;
  const at = (part) => base + ROW_PART[part];
  return {
    [`row${g}`]: {
      type: "panel",
      size: ROW,
      offset: [LIST[0], LIST[1] + g * (ROW[1] + ROW_GAP)],
      ...topLeft,
      layer: 2,
      controls: [
        slotButton("button", at("button"), ROW, [0, 0], false, "card"),
        keyed("state", at("state"), ROW, [0, 0], 6, "row_cell"),
        text("name", at("name"), [ROW[0] - 16, 10], [6, 4], 1),
        text("subtitle", at("subtitle"), [ROW[0] - 10, 9], [6, 15], 0.7, "left", { color: ORE.textSecondary }),
        text("online", at("online"), [ROW[0] - 10, 9], [6, 24], 0.7, "left", { color: ORE.textSecondary }),
      ],
    },
  };
}

function doll(name, index, prefix, drop) {
  const id = `(#emf_id - '${prefix}')`;
  return slotWrap(name, [DOLL, DOLL], [(FIGURE_CELL[0] - DOLL) / 2, 1 + Math.round(DOLL * drop)], 5, {
    renderer: {
      type: "custom",
      renderer: "live_horse_renderer",
      size: [DOLL, DOLL],
      collection_index: index,
      bindings: [
        slotText,
        { binding_type: "view", binding_condition: "always", source_property_name: CLEAN, target_property_name: "#emf_id" },
        { binding_type: "view", binding_condition: "always", source_property_name: id, target_property_name: "#entity_id" },
        { binding_type: "view", binding_condition: "always", source_property_name: `(not (${id} = #emf_id))`, target_property_name: "#visible" },
      ],
    },
  });
}

function figure(k) {
  const base = SLOT.figures + k * SLOT.figureSize;
  const at = (part) => base + FIGURE_PART[part];
  const column = k % FIGURE_COLUMNS;
  const row = Math.floor(k / FIGURE_COLUMNS);
  return {
    [`figure${k}`]: {
      type: "panel",
      size: FIGURE_CELL,
      offset: [DETAIL_X + column * FIGURE_CELL[0], FIGURES_Y + row * FIGURE_CELL[1]],
      ...topLeft,
      layer: 3,
      clips_children: true,
      controls: [
        keyed("badge", at("badge"), FIGURE_CELL, [0, 0], 1, "badge_cell"),
        doll("player", at("id"), "p", 0),
        doll("bot", at("id"), "b", BOT_DROP),
        text("name", at("name"), [FIGURE_CELL[0], 7], [0, FIGURE_CELL[1] - 7], 0.5, "center", { layer: 4 }),
      ],
    },
  };
}

function actionButton(name, index, labelIndex, x, size = BUTTON, scale = 1) {
  return {
    [name]: {
      type: "panel",
      size,
      offset: [x, BUTTON_Y],
      ...topLeft,
      layer: 2,
      controls: [slotButton("button", index, size, [0, 0], true, "general"), text("label", labelIndex, [size[0], 10], [0, (size[1] - 10 * scale) / 2], scale, "center", { color: ORE.textDark })],
    },
  };
}

const emoteButtons = () =>
  EMOTES.map((_, e) => actionButton(`emote${e}`, SLOT.emotes + e, SLOT.emoteLabels + e, DETAIL_X + e * EMOTE_BUTTON[0], [EMOTE_BUTTON[0] - 1, EMOTE_BUTTON[1]], 0.6));

function barFace(state) {
  const pressed = state === "pressed";
  const face = state === "default" ? KIND.general.face : KIND.general.hover;
  return {
    type: "panel", size: ["100%", "100%"],
    controls: [
      { face: rect(face, ["100%", "100% - 2px"], [0, pressed ? 2 : 0], { layer: 1 }) },
      ...(pressed ? [] : [{ shadow: rect(KIND.general.hover, ["100%", 2], [0, 0], { layer: 1, anchor_from: "bottom_left", anchor_to: "bottom_left" }) }]),
      { icon: { type: "panel", size: [7, 7], offset: [0, pressed ? 1 : -1], anchor_from: "center", anchor_to: "center", layer: 2, controls: pixels(ICON.close, ORE.textDark) } },
    ],
  };
}

function closeButton(x) {
  return {
    close: {
      type: "button", size: [TITLE_BAR.button, TITLE_BAR.height + TITLE_BAR.shadow], offset: [x, 1], ...topLeft, layer: 4,
      default_control: "default", hover_control: "hover", pressed_control: "pressed",
      sound_name: "random.click", sound_volume: 1.0, sound_pitch: 1.0,
      button_mappings: [
        { from_button_id: "button.menu_select", to_button_id: "button.menu_exit", mapping_type: "pressed" },
        { from_button_id: "button.menu_ok", to_button_id: "button.menu_exit", mapping_type: "focused" },
      ],
      controls: ["default", "hover", "pressed"].map((state) => ({ [state]: barFace(state) })),
    },
  };
}

// Light title bar with a MinecraftTen title and a bar-style close button, as in the InvUI DDUI add-ons.
function titleBar(title) {
  const close = WINDOW[0] - 1 - TITLE_BAR.button;
  return [
    { bar: rect(KIND.general.face, [WINDOW[0] - 2, TITLE_BAR.height], [1, 1], { layer: 2 }) },
    { bar_shadow: rect(KIND.general.hover, [WINDOW[0] - 2, TITLE_BAR.shadow], [1, 1 + TITLE_BAR.height], { layer: 2 }) },
    { title: heading(title, [8, 6], { color: ORE.textDark }) },
    { close_edge: rect(ORE.outline, [1, TITLE_BAR.height + TITLE_BAR.shadow], [close - 1, 1], { layer: 3 }) },
    closeButton(close),
  ];
}

// Two 1 px lines, dark then light, as the Ore UI divider turned upright.
const upright = (name, x, y, height) => [
  { [`${name}_dark`]: rect(ORE.dividerDark, [1, height], [x, y], { layer: 2 }) },
  { [`${name}_light`]: rect(ORE.dividerLight, [1, height], [x + 1, y], { layer: 2 }) },
];

const across = (name, y) => [
  { [`${name}_dark`]: rect(ORE.dividerDark, [WINDOW[0] - 2, 1], [1, y], { layer: 2 }) },
  { [`${name}_light`]: rect(ORE.dividerLight, [WINDOW[0] - 2, 1], [1, y + 1], { layer: 2 }) },
];

function window() {
  const d = (y, h) => [[DETAIL_W, h], [DETAIL_X, y]];
  const listBottom = LIST[1] + GAMES * (ROW[1] + ROW_GAP) - ROW_GAP;
  return {
    type: "panel",
    size: WINDOW,
    layer: 2,
    controls: [
      { outline: rect(ORE.outline, WINDOW, [0, 0], { layer: 1 }) },
      { body: rect(ORE.surface, [WINDOW[0] - 2, WINDOW[1] - 24], [1, 23], { layer: 1 }) },
      ...titleBar("Minigame Lobby"),
      ...upright("split", LIST[0] + ROW[0] + 3, LIST[1], BUTTON_Y + BUTTON[1] - LIST[1]),
      ...across("footer_divider", FOOTER_Y),
      text("footer", SLOT.footer, [WINDOW[0] - 16, 9], [8, FOOTER_Y + 5], 0.7, "left", { color: ORE.textInput }),
      ...Array.from({ length: GAMES }, (_, g) => row(g)),
      text("game", SLOT.title, ...d(28, 10), 1, "center", { def: "slot_heading" }),
      text("header", SLOT.header, ...d(41, 10), 1, "center"),
      text("timer", SLOT.timer, ...d(52, 14), 1.4, "center", { def: "slot_heading" }),
      text("estimate", SLOT.estimate, ...d(67, 9), 0.7, "center", { color: ORE.textSecondary }),
      text("description", SLOT.description, ...d(99, 18), 0.7, "center", { color: ORE.textSecondary }),
      ...Array.from({ length: FIGURE_COLUMNS * FIGURE_ROWS }, (_, k) => figure(k)),
      text("count", SLOT.count, ...d(163, 9), 0.8, "center"),
      text("feed", SLOT.feed, ...d(172, 9), 0.7, "center", { color: ORE.textSecondary }),
      keyed("ready", SLOT.readyBar, BAR, [DETAIL_X, 181], 3, "ready_cell"),
      ...emoteButtons(),
      actionButton("secondary", SLOT.secondary, SLOT.secondaryLabel, DETAIL_X),
      actionButton("primary", SLOT.primary, SLOT.primaryLabel, DETAIL_X + DETAIL_W - BUTTON[0]),
    ],
  };
}

function overlay() {
  return {
    type: "panel",
    size: ["100%", "100%"],
    layer: 1,
    $bwiki_title: "$container_title",
    controls: [
      {
        host: {
          type: "panel",
          size: ["100%", "100%"],
          ignored: `(not ($bwiki_title = '${TITLE}'))`,
          controls: [
            { entity_ui_hide_vanilla: { type: "panel", size: [0, 0], property_bag: { "#entity_ui_vanilla_visible": false } } },
            {
              cover: {
                type: "input_panel", modal: true, size: ["100%", "100%"], layer: 1,
                controls: [
                  {
                    sync_grid: {
                      type: "grid",
                      size: [162, 54],
                      layer: 1,
                      grid_rescaling_type: "horizontal",
                      maximum_grid_items: 27,
                      collection_name: "container_items",
                      grid_item_template: `${NS}.empty_cell`,
                    },
                  },
                  { [`window@${NS}.window`]: { layer: 2 } },
                ],
              },
            },
          ],
        },
      },
    ],
  };
}

const ui = {
  namespace: NS,
  ...anims(),
  ...badges.defs,
  ...rowStates.defs,
  ...readyBars.defs,
  slot_label: {
    type: "label", localize: false, text: "#text",
    "$emf_scale|default": 1, "$emf_align|default": "left", "$emf_color|default": ORE.text,
    font_scale_factor: "$emf_scale", text_alignment: "$emf_align", color: "$emf_color",
    bindings: [slotText, { binding_type: "view", source_property_name: CLEAN, target_property_name: "#text" }],
  },
  "slot_heading@emf_box.slot_label": { font_type: "MinecraftTen" },
  empty_cell: { type: "panel", size: [18, 18] },
  badge_cell: keyedCell("emf_badge", FIGURE_CELL, badges),
  row_cell: keyedCell("emf_row", ROW, rowStates),
  ready_cell: keyedCell("emf_ready", BAR, readyBars),
  window: window(),
  overlay: overlay(),
};

writeFileSync(out, JSON.stringify(ui, null, 2) + "\n");
console.log(`wrote ${out}`);
